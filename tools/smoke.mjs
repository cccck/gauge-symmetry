// Browser smoke test for every page: loads each page in headless Chrome, scrolls through it so
// every interactive figure mounts, and reports console errors, failed requests, unmounted figures
// and KaTeX render errors. Optionally saves a screenshot of every figure.
//
//   node tools/smoke.mjs                      all pages, light theme
//   node tools/smoke.mjs --shots out/dir      also screenshot each figure
//   node tools/smoke.mjs --theme dark --only graduate/strong.html
//   node tools/smoke.mjs --width 390          phone-sized viewport (wide displays then only reported as info)
//   node tools/smoke.mjs --report /path.json  write the JSON report somewhere other than ./smoke-report.json
// Info only (never a problem): lines that start with punctuation right after inline maths ("punct-after-math"),
// which core.js prevents where it safely can (long formulas keep their own line breaks).
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, CHROME } from './lib/server.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const theme = opt('theme', 'light');
const shots = opt('shots', null);
const only = opt('only', null);
const width = Number(opt('width', 1440));   // e.g. --width 390 for a phone-sized run
const PAGES = ['index.html', 'glossary.html', 'conventions.html',
  ...['graduate', 'explorer'].flatMap((t) => ['prelude', 'electroweak', 'strong', 'higgs'].map((c) => `${t}/${c}.html`))];

const { server, url } = await startServer(0);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--hide-scrollbars'] });
const report = [];
let problems = 0;
try {
  for (const p of PAGES.filter((x) => !only || x === only)) {
    const page = await browser.newPage();
    await page.setViewport({ width, height: width < 700 ? 844 : 900, deviceScaleFactor: 1, isMobile: width < 700, hasTouch: width < 700 });
    const errs = [];
    page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) errs.push(`[console.${m.type()}] ${m.text()}`); });
    page.on('pageerror', (e) => errs.push(`[pageerror] ${e.message}`));
    page.on('requestfailed', (r) => errs.push(`[requestfailed] ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400) errs.push(`[http ${r.status()}] ${r.url()}`); });
    await page.evaluateOnNewDocument((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
    await page.goto(url + p, { waitUntil: 'networkidle0', timeout: 90000 });
    await page.evaluate(async () => {
      const H = document.documentElement.scrollHeight;
      document.documentElement.style.scrollBehavior = 'auto';
      for (let y = 0; y < Math.max(H, document.documentElement.scrollHeight); y += 500) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 40)); }
    });
    await new Promise((r) => setTimeout(r, 1500));
    const info = await page.evaluate(() => {
      const figs = [...document.querySelectorAll('figure.viz[data-viz]')].map((f) => ({
        id: f.id, viz: f.getAttribute('data-viz'),
        mounted: !!f.querySelector('.vk-root'), error: !!f.querySelector('.viz-error'),
        height: Math.round(f.getBoundingClientRect().height),
      }));
      const katexErrors = [...document.querySelectorAll('.katex-error')].map((e) => (e.getAttribute('title') || e.textContent).slice(0, 160));
      const unrendered = [...document.querySelectorAll('article p, article li, article td, figcaption, aside.note')]
        .filter((n) => /(^|[^\\])\$[^$\s][^$]*\$/.test(n.textContent)).map((n) => n.textContent.slice(0, 120));
      const art = document.querySelector('article') || document.body;
      const words = art.innerText.split(/\s+/).length;
      // display formulas wider than their box (they scroll, but at desktop widths none should)
      const overflow = [...document.querySelectorAll('.katex-display')]
        .filter((d) => d.offsetParent && d.scrollWidth > d.clientWidth + 2)
        .map((d) => { const s = d.closest('[id]'); return `#${s ? s.id : '?'} (${d.scrollWidth}>${d.clientWidth}px): ` + (d.querySelector('annotation') || d).textContent.slice(0, 70); });
      // duplicated or unresolved cross-reference labels
      const txt = art.innerText;
      const dupRe = /\b(Definition|Theorem|Proposition|Lemma|Corollary|Example|Exercise|Figure|Fig\.|Equation|Eq\.|Section)\s+\1\b|\b(?:Sections?|section|sections|§)\s*§|\bFigures?\s+Figure|\(\?\)/g;
      const dups = []; let m;
      while ((m = dupRe.exec(txt)) && dups.length < 12) dups.push(txt.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' '));
      // layout: margin notes colliding with figures / other notes, notes far from their anchor, page-wide overflow
      const layout = [];
      const R = (e) => e.getBoundingClientRect();
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const notes = [...document.querySelectorAll('aside.note')].filter((n) => n.offsetParent && getComputedStyle(n).float !== 'none');
      const figsEl = [...document.querySelectorAll('figure.viz, .table-wrap, .eq.key')];
      notes.forEach((n, i) => {
        const r = R(n), id = (n.closest('[id]') || {}).id;
        figsEl.forEach((f) => { if (hit(r, R(f))) layout.push(`note in #${id} overlaps ${f.tagName.toLowerCase()}#${f.id || f.className}`); });
        notes.slice(i + 1).forEach((m) => { if (hit(r, R(m))) layout.push(`notes overlap in #${id}`); });
        const anchor = n.nextElementSibling;
        if (anchor) { const d = r.top - R(anchor).top; if (d > 260) layout.push(`note in #${id} sits ${Math.round(d)}px below its paragraph (“${n.textContent.trim().slice(0, 50)}”)`); }
      });
      if (document.documentElement.scrollWidth > window.innerWidth + 1) layout.push(`page scrolls horizontally (${document.documentElement.scrollWidth}px > ${window.innerWidth}px)`);
      [...document.querySelectorAll('article .table-wrap, article .callout, article details, article p')].forEach((e) => {
        if (e.offsetParent && R(e).right > window.innerWidth + 1) layout.push(`element sticks out of the viewport: ${e.tagName.toLowerCase()}.${e.className} in #${(e.closest('[id]') || {}).id}`);
      });
      // lines that start with punctuation ("," ")" "-dependent" …) right after an inline formula, and lines that end
      // with an opening bracket right before one: compare the first/last character's box with the formula's last/first
      const punct = { count: 0, open: 0, samples: [] };
      {
        const PUNCT = /^[,.;:!?)\]}’”…\-‐‑–—\/%]/, OPEN = /[(\[{“‘]$/;
        const inl = (n) => n.nodeType !== 1 || getComputedStyle(n).display === 'inline';
        // the nearest text in document order (dir = 'next' | 'previous') within the same line box context
        const near = (el, dir) => {
          const sib = dir + 'Sibling', kid = dir === 'next' ? 'firstChild' : 'lastChild';
          let n = el;
          while (n && n !== art && !n[sib]) { n = n.parentNode; if (n && !inl(n)) return null; }
          if (!n || n === art) return null;
          n = n[sib];
          while (n) {
            if (n.nodeType === 3) { if (n.nodeValue.length) return n; }
            else if (n.nodeType === 1) {
              if (n.matches('.katex, .katex-display, br') || !inl(n)) return null;
              if (n[kid]) { n = n[kid]; continue; }
            }
            while (n && n !== art && !n[sib]) { n = n.parentNode; if (n && !inl(n)) return null; }
            if (!n || n === art) return null;
            n = n[sib];
          }
          return null;
        };
        const charBox = (t, i) => { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); return r.getClientRects()[0]; };
        // content of a closed <details> (outside its summary) is not on screen; core.js glues it when it opens
        const hidden = (n) => { for (let d = n.closest('details'); d; d = d.parentNode && d.parentNode.closest('details')) { const s = d.querySelector(':scope > summary'); if (!d.open && !(s && s.contains(n))) return true; } return false; };
        const tex = (k) => ((k.querySelector('annotation') || {}).textContent || '').slice(0, 50);
        for (const k of art.querySelectorAll('.katex')) {
          if (k.closest('.katex-display, .viz-mount, .vk-root') || hidden(k)) continue;
          const rs = k.getClientRects();
          if (!rs.length) continue;
          const first = rs[0], last = rs[rs.length - 1], t = near(k, 'next'), p = near(k, 'previous');
          if (t && PUNCT.test(t.nodeValue[0])) {
            const b = charBox(t, 0);
            if (b && b.top > (last.top + last.bottom) / 2 && b.left < last.right) {
              punct.count++;
              if (punct.samples.length < 8) punct.samples.push(`#${(k.closest('[id]') || {}).id}: $${tex(k)}$${t.nodeValue.slice(0, 12)}`);
            }
          }
          if (p && OPEN.test(p.nodeValue)) {
            const b = charBox(p, p.nodeValue.length - 1);
            if (b && first.top > (b.top + b.bottom) / 2 && first.left < b.right) {
              punct.open++;
              if (punct.samples.length < 8) punct.samples.push(`#${(k.closest('[id]') || {}).id}: ${p.nodeValue.slice(-8)}$${tex(k)}$ (bracket ends the line)`);
            }
          }
        }
      }
      return { figs, katexErrors, unrendered, words, overflow, dups, layout: [...new Set(layout)], punct };
    });
    const bad = info.figs.filter((f) => !f.mounted || f.error);
    const n = errs.length + bad.length + info.katexErrors.length + info.unrendered.length + info.dups.length + info.layout.length + (width >= 1100 ? info.overflow.length : 0);
    problems += n;
    report.push({ page: p, words: info.words, figures: info.figs.length, unmounted: bad, katexErrors: info.katexErrors, unrendered: info.unrendered, overflow: info.overflow, labels: info.dups, layout: info.layout, punctAfterMath: info.punct, console: errs });
    console.log(`${n ? '✗' : '✓'} ${p}  words≈${info.words}  figures=${info.figs.length}  problems=${n}  (info) punct-after-math=${info.punct.count}${info.punct.open ? ` bracket-before-math=${info.punct.open}` : ''}`);
    errs.forEach((e) => console.log('    ' + e));
    bad.forEach((f) => console.log(`    figure not mounted: #${f.id} (${f.viz})${f.error ? ' [error box]' : ''}`));
    info.katexErrors.forEach((e) => console.log('    KaTeX: ' + e));
    info.unrendered.slice(0, 8).forEach((e) => console.log('    unrendered $: ' + e));
    info.overflow.slice(0, 12).forEach((e) => console.log(`    ${width >= 1100 ? 'wide display' : '(info) scrolls on narrow screen'}: ` + e));
    info.dups.forEach((e) => console.log('    label problem: …' + e + '…'));
    info.layout.slice(0, 15).forEach((e) => console.log('    layout: ' + e));
    info.punct.samples.slice(0, 5).forEach((e) => console.log('    (info) line break at inline maths: ' + e));
    if (shots) {
      mkdirSync(shots, { recursive: true });
      for (const f of info.figs) {
        const h = await page.$('#' + f.id);
        if (!h) continue;
        await h.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await new Promise((r) => setTimeout(r, 350));
        await h.screenshot({ path: join(shots, `${p.replace(/[\/.]/g, '_')}__${f.id}.png`) });
      }
    }
    await page.close();
  }
} finally {
  await browser.close(); server.close();
}
writeFileSync(opt('report', join(process.cwd(), 'smoke-report.json')), JSON.stringify(report, null, 2));
console.log(problems ? `\n${problems} problem(s) — see smoke-report.json` : '\nAll pages clean.');
process.exit(problems ? 1 : 0);
