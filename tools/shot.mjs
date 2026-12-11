// Screenshot a page (or one element) of the site with headless Chrome and print console errors.
//
//   node tools/shot.mjs "dev/viz.html?id=weinberg-mixing" --out /tmp/x.png
//   node tools/shot.mjs "graduate/strong.html" --selector "#fig-su3-weights" --hide-chrome --out shot.png --theme dark
//   options: --width 1280 --height 900 --theme light|dark --selector CSS --full --wait ms
//            --eval "JS run in the page before the shot (may be async)" --scroll (scroll through the page first)
//            --hide-chrome (hide the sticky header and the progress bar, which otherwise cover tall elements)
// With --selector the element is scrolled into view (instantly) until its position and size are stable, and
// every interactive figure in it has mounted, before the shot.
import puppeteer from 'puppeteer-core';
import { startServer, CHROME } from './lib/server.mjs';

const FLAGS = ['--full', '--scroll', '--hide-chrome'];
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--') && !isOpt(args[args.indexOf(a) - 1]));
function isOpt(a) { return a && a.startsWith('--') && !FLAGS.includes(a); }
const opt = (name, d) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : d; };
const flag = (name) => args.includes('--' + name);
if (!target) { console.error('usage: node tools/shot.mjs <path> --out file.png [...]'); process.exit(2); }

const out = opt('out', 'shot.png');
const width = +opt('width', 1280), height = +opt('height', 900);
const theme = opt('theme', 'light');
const { server, url } = await startServer(0);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--hide-scrollbars'] });
const errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: +opt('dpr', 1.5) });
  page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) errors.push(`[console.${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()} ${r.failure() && r.failure().errorText}`));
  await page.evaluateOnNewDocument((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
  const full = target.startsWith('http') ? target : url + target.replace(/^\//, '');
  await page.goto(full, { waitUntil: 'networkidle0', timeout: 60000 });
  // instant scrolling from here on: a smooth scroll would still be running when the shot is taken
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  if (flag('scroll')) {
    await page.evaluate(async () => {
      const H = document.documentElement.scrollHeight;
      for (let y = 0; y < Math.max(H, document.documentElement.scrollHeight); y += 600) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    await new Promise((r) => setTimeout(r, 800));
  }
  const sel = opt('selector', null);
  if (sel) {
    await page.waitForSelector(sel, { timeout: 15000 }).catch(() => { throw new Error(`no element matches ${sel}`); });
    // lazily mounted figures above the element change its position: scroll again until nothing moves
    const settled = await page.evaluate(async (sel) => {
      const el = document.querySelector(sel);
      // a tall element (a whole section): bring each of its figures near the viewport once, so they mount
      for (const f of el.querySelectorAll('figure.viz[data-viz]')) {
        if (f.querySelector('.vk-root, .viz-error')) continue;
        f.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 250));
      }
      let last = '';
      for (let i = 0; i < 40; i++) {
        el.scrollIntoView({ block: el.getBoundingClientRect().height > innerHeight ? 'start' : 'center', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 200));
        const r = el.getBoundingClientRect(), now = Math.round(r.top + scrollY) + ':' + Math.round(r.height);
        if (now === last) return true;
        last = now;
      }
      return false;
    }, sel);
    if (!settled) console.log('warning: the element kept moving; the shot may be off');
    // every interactive figure in (or equal to) the element has mounted (or shows its error box)
    await page.waitForFunction((sel) => {
      const el = document.querySelector(sel);
      const figs = el.matches('figure.viz[data-viz]') ? [el] : [...el.querySelectorAll('figure.viz[data-viz]')];
      return figs.every((f) => f.querySelector('.vk-root, .viz-error'));
    }, { timeout: 15000 }, sel).catch(() => console.log('warning: an interactive figure in the element did not mount'));
  }
  await new Promise((r) => setTimeout(r, +opt('wait', 900)));
  const code = opt('eval', null);
  if (code) { const r = await page.evaluate(`(async () => { ${code} })()`); if (r !== undefined) console.log('eval →', JSON.stringify(r)); await new Promise((r2) => setTimeout(r2, 500)); }
  if (flag('hide-chrome')) {
    await page.addStyleTag({ content: '.site-header, .progress { visibility: hidden !important; }' });
  }
  if (sel) { const elh = await page.$(sel); await elh.screenshot({ path: out }); }
  else await page.screenshot({ path: out, fullPage: flag('full') });
  console.log('saved', out);
} catch (e) {
  console.error('error: ' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close(); server.close();
}
if (errors.length) { console.log(`\n${errors.length} console problem(s):`); errors.forEach((e) => console.log('  ' + e)); }
else console.log('no console errors');
