// Static validation of the site. Run: npm run check  (also runs in CI before deploying)
//
//   node tools/check.mjs                      all pages; placeholders are errors
//   node tools/check.mjs --page graduate/strong.html   one page (others still used for link targets)
//   node tools/check.mjs --allow-placeholders do not fail on <!-- WRITE --> / <!-- BRIEF --> leftovers
//   node tools/check.mjs --quiet              only errors
//
// Checks: KaTeX compiles every formula exactly as auto-render would split it; unmatched $ delimiters;
// section ids/order and figure placements match tools/content-plan.mjs in BOTH tracks; every data-viz
// module exists and parses; duplicate ids; internal links and #anchors (also across pages);
// glossary keys; citations and cross-references; leftover authoring placeholders.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as cheerio from 'cheerio';
import katex from 'katex';
import { CHAPTERS, TRACKS, VIZ_IDS } from './content-plan.mjs';
import { ALL_KEYS } from './glossary-keys.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const args = process.argv.slice(2);
const onlyPage = args.includes('--page') ? args[args.indexOf('--page') + 1] : null;
const allowPH = args.includes('--allow-placeholders');
const quiet = args.includes('--quiet');

const errors = [], warnings = [];
const err = (page, msg) => errors.push(`${page}: ${msg}`);
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);

// ---- shared data -------------------------------------------------------------------------
function loadGlobal(file, name) {
  if (!existsSync(file)) return null;
  const ctx = { window: {}, globalThis: {} };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  try { vm.runInContext(readFileSync(file, 'utf8'), ctx, { filename: file }); }
  catch (e) { errors.push(`${relative(ROOT, file)}: does not evaluate: ${e.message}`); return null; }
  return ctx.window[name] || ctx[name] || null;
}
const MACROS = loadGlobal(join(SITE, 'assets/js/macros.js'), 'KATEX_MACROS') || {};
const GLOSSARY = loadGlobal(join(SITE, 'assets/js/glossary-data.js'), 'GLOSSARY') || {};

// ---- KaTeX auto-render emulation (same algorithm as contrib/auto-render) -----------------
const DELIMS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
];
function findEndOfMath(delimiter, text, startIndex) {
  let index = startIndex, braceLevel = 0;
  const L = delimiter.length;
  while (index < text.length) {
    const ch = text[index];
    if (braceLevel <= 0 && text.slice(index, index + L) === delimiter) return index;
    else if (ch === '\\') index++;
    else if (ch === '{') braceLevel++;
    else if (ch === '}') braceLevel--;
    index++;
  }
  return -1;
}
const escapeRegex = (s) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
const regexLeft = new RegExp('(' + DELIMS.map((d) => escapeRegex(d.left)).join('|') + ')');
function splitAtDelimiters(text) {
  const data = [];
  let index;
  while (true) {
    index = text.search(regexLeft);
    if (index === -1) break;
    if (index > 0) { data.push({ type: 'text', data: text.slice(0, index) }); text = text.slice(index); }
    const i = DELIMS.findIndex((d) => text.startsWith(d.left));
    index = findEndOfMath(DELIMS[i].right, text, DELIMS[i].left.length);
    if (index === -1) { data.push({ type: 'unmatched', data: text }); text = ''; break; }
    data.push({ type: 'math', data: text.slice(DELIMS[i].left.length, index), display: DELIMS[i].display });
    text = text.slice(index + DELIMS[i].right.length);
  }
  if (text !== '') data.push({ type: 'text', data: text });
  return data;
}
const IGNORED_TAGS = new Set(['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option']);
const IGNORED_CLASSES = ['no-math', 'viz-mount'];
function checkMath($, page) {
  let count = 0;
  function walk(node) {
    if (node.type === 'text') {
      const parts = splitAtDelimiters(node.data);
      for (const p of parts) {
        if (p.type === 'math') {
          count++;
          try { katex.renderToString(p.data, { displayMode: p.display, throwOnError: true, strict: 'ignore', macros: { ...MACROS } }); }
          catch (e) { err(page, `KaTeX: ${e.message.replace(/\s+/g, ' ').slice(0, 220)}\n      in: ${p.data.replace(/\s+/g, ' ').slice(0, 200)}`); }
        } else if (p.type === 'unmatched') {
          err(page, `unmatched math delimiter near: “${p.data.replace(/\s+/g, ' ').slice(0, 120)}”`);
        }
      }
      return;
    }
    if (node.type !== 'tag' && node.type !== 'root') return;
    if (node.name && IGNORED_TAGS.has(node.name.toLowerCase())) return;
    const cls = (node.attribs && node.attribs.class) || '';
    if (IGNORED_CLASSES.some((c) => cls.split(/\s+/).includes(c))) return;
    (node.children || []).forEach(walk);
  }
  walk($('body')[0]);
  return count;
}

// ---- page inventory ------------------------------------------------------------------------
function listHtml(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (!['dev', 'vendor', 'assets'].includes(f)) out.push(...listHtml(p)); }
    else if (f.endsWith('.html')) out.push(p);
  }
  return out;
}
const pages = listHtml(SITE);
const parsed = new Map();
const idsOf = new Map();
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const $ = cheerio.load(html);
  parsed.set(file, { $, html });
  const ids = new Set();
  $('[id]').each((_, el) => ids.add($(el).attr('id')));
  idsOf.set(file, ids);
}

// ---- viz modules ---------------------------------------------------------------------------
const VIZ_DIR = join(SITE, 'assets/js/viz');
const vizFiles = existsSync(VIZ_DIR) ? readdirSync(VIZ_DIR).filter((f) => f.endsWith('.js')) : [];
for (const f of vizFiles) {
  const src = readFileSync(join(VIZ_DIR, f), 'utf8');
  try { new vm.Script(src, { filename: f }); } catch (e) { errors.push(`assets/js/viz/${f}: syntax error: ${e.message}`); }
  const id = f.replace(/\.js$/, '');
  if (!src.includes(`register('${id}'`) && !src.includes(`register("${id}"`)) errors.push(`assets/js/viz/${f}: does not call VizKit.register('${id}', …)`);
}
const missingViz = VIZ_IDS.filter((id) => !vizFiles.includes(id + '.js'));

// ---- per-page checks -----------------------------------------------------------------------
let totalMath = 0;
const stats = [];
for (const file of pages) {
  const page = relative(SITE, file);
  if (onlyPage && page !== onlyPage) continue;
  const { $, html } = parsed.get(file);

  totalMath += checkMath($, page);

  // duplicate ids
  const seen = new Map();
  $('[id]').each((_, el) => { const id = $(el).attr('id'); seen.set(id, (seen.get(id) || 0) + 1); });
  for (const [id, n] of seen) if (n > 1) err(page, `duplicate id “${id}” (${n}×)`);

  // placeholders
  const ph = (html.match(/<!-- (WRITE|BRIEF)[^>]*/g) || []).length + (html.match(/\bTODO\b|\bTBD\b|lorem ipsum/gi) || []).length;
  if (ph) (allowPH ? warn : err)(page, `${ph} authoring placeholder(s) left (<!-- WRITE/BRIEF -->, TODO, TBD)`);

  // chapter structure vs plan
  const track = $('body').attr('data-track');
  const chSlug = $('body').attr('data-chapter');
  const ch = CHAPTERS.find((c) => c.slug === chSlug);
  if (track && TRACKS[track] && ch) {
    const secIds = $('section.sec').map((_, s) => $(s).attr('id')).get();
    const want = ch.sections.map((s) => s.id);
    if (JSON.stringify(secIds) !== JSON.stringify(want)) err(page, `section ids differ from plan.\n      got:  ${secIds.join(', ')}\n      want: ${want.join(', ')}`);
    for (const s of ch.sections) {
      const wantFigs = s.figures.map((f) => f.split(':')[0]).sort();
      const gotFigs = $(`section#${s.id} figure.viz[data-viz]`).map((_, f) => $(f).attr('data-viz')).get().sort();
      if (JSON.stringify(wantFigs) !== JSON.stringify(gotFigs)) err(page, `figures in #${s.id}: got [${gotFigs}] want [${wantFigs}]`);
    }
    if (!$('.chapter-intro ul').length) warn(page, 'chapter intro cards have no lists yet');
    if ($('section.references li[id^="ref-"]').length < 5) warn(page, `only ${$('section.references li[id^="ref-"]').length} references`);
    $('figure.viz').each((_, f) => {
      const cap = $(f).find('figcaption').text().trim();
      if (cap.length < 40) warn(page, `figure #${$(f).attr('id')} has a very short caption`);
    });
    const words = $('article').text().split(/\s+/).length;
    stats.push({ page, words, notes: $('aside.note').length, eqs: $('.eq').length, callouts: $('.callout').length, details: $('details').length, gloss: $('.gloss').length, cites: $('a.cite').length });
  }

  // figures
  $('figure.viz[data-viz]').each((_, f) => {
    const id = $(f).attr('data-viz');
    if (!VIZ_IDS.includes(id)) err(page, `unknown data-viz “${id}”`);
    else if (!vizFiles.includes(id + '.js')) warn(page, `viz module ${id}.js not written yet`);
  });

  // glossary keys
  $('.gloss').each((_, g) => {
    const k = $(g).attr('data-term');
    if (!k) err(page, `.gloss without data-term: “${$(g).text()}”`);
    else if (!ALL_KEYS[k]) err(page, `glossary key “${k}” is not registered in tools/glossary-keys.mjs`);
    else if (!GLOSSARY[k]) (allowPH ? warn : err)(page, `glossary key “${k}” not yet defined in assets/js/glossary-data.js`);
  });

  // citations and cross-references (same page)
  const ids = idsOf.get(file);
  $('a.cite').each((_, a) => {
    const h = $(a).attr('href') || '';
    if (!h.startsWith('#ref-') || !ids.has(h.slice(1))) err(page, `citation to missing reference ${h}`);
  });
  // core.js numbers citations by their position in the reference list, so the list must follow the
  // order of first citation in the page (uncited further reading last); `npm run refs:sort` fixes it.
  {
    const listIds = $('section.references li[id]').map((_, li) => $(li).attr('id')).get();
    const cited = [...new Set($('a.cite').map((_, a) => ($(a).attr('href') || '').slice(1)).get())].filter((id) => listIds.includes(id));
    const want = [...cited, ...listIds.filter((id) => !cited.includes(id))];
    const at = listIds.findIndex((id, i) => id !== want[i]);
    if (at >= 0) err(page, `reference list is not in order of first citation (entry ${at + 1} is ${listIds[at]}, expected ${want[at]}); run npm run refs:sort`);
  }
  // Empty same-page cross-references are filled by core.js with the full label ("§3.2", "Figure 4",
  // "(2.3)", "Proposition 7.3"), so the text in front of them must not repeat that word.
  const NUMBERED_KINDS = ['definition', 'theorem', 'proposition', 'lemma', 'corollary', 'example', 'exercise'];
  $('a.eqref, a.figref, a.secref, a.ref').each((_, a) => {
    const h = $(a).attr('href') || '';
    if (!h.startsWith('#')) return;
    if (!ids.has(h.slice(1))) { err(page, `cross-reference to missing id ${h}`); return; }
    if ($(a).text().trim()) return;
    const t = $(`[id="${h.slice(1)}"]`).first();
    let word = null;
    if (t.is('section, h2, h3')) word = /(?:\b(?:sections?|§)\s*|§)$/i;
    else if (t.is('figure')) word = /\b(?:figures?|figs?\.)\s*$/i;
    else if (t.hasClass('eq')) word = /\(\s*$/;
    else { const k = NUMBERED_KINDS.find((c) => t.hasClass(c)); if (k) word = new RegExp(`\\b${k}s?\\s*$`, 'i'); }
    const prev = a.prev && a.prev.type === 'text' ? a.prev.data : '';
    if (word && word.test(prev)) err(page, `label written twice before ${h}: “…${prev.slice(-30).replace(/\s+/g, ' ')}” + auto label (leave the word out, or give the link its own text)`);
  });

  // links
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href');
    if (/^(https?:|mailto:|data:|javascript:)/.test(href)) return;
    const [path, hash] = href.split('#');
    let target = file;
    if (path) {
      target = normalize(join(dirname(file), path));
      if (!existsSync(target)) { err(page, `broken link → ${href}`); return; }
    }
    if (hash && target.endsWith('.html')) {
      const tids = idsOf.get(target);
      if (tids && !tids.has(hash) && !hash.startsWith('term-')) err(page, `missing anchor → ${href}`);
      if (hash.startsWith('term-') && !GLOSSARY[hash.slice(5)]) err(page, `glossary anchor for undefined key → ${href}`);
    }
  });
  $('[src]').each((_, s) => {
    const src = $(s).attr('src');
    if (/^(https?:|data:)/.test(src)) return;
    if (!existsSync(normalize(join(dirname(file), src.split('?')[0])))) err(page, `missing asset → ${src}`);
  });
}

// ---- track parity ---------------------------------------------------------------------------
for (const ch of CHAPTERS) {
  const files = Object.keys(TRACKS).map((t) => join(SITE, t, ch.file));
  if (files.some((f) => !existsSync(f))) { err(ch.file, 'missing in one of the tracks'); continue; }
  const figs = files.map((f) => parsed.get(f).$('figure.viz').map((_, x) => parsed.get(f).$(x).attr('id')).get().join(','));
  if (figs[0] !== figs[1]) err(ch.file, `figure ids differ between tracks:\n      ${figs.join('\n      ')}`);
}

// ---- glossary sanity ---------------------------------------------------------------------------
if (!onlyPage) {
  const missing = Object.keys(ALL_KEYS).filter((k) => !GLOSSARY[k]);
  if (missing.length) (allowPH ? warnings : errors).push(`glossary-data.js: ${missing.length} registered key(s) not defined (e.g. ${missing.slice(0, 6).join(', ')})`);
}
for (const [k, v] of Object.entries(GLOSSARY)) {
  if (!v || !v.term || !v.short) errors.push(`glossary-data.js: entry “${k}” needs term and short`);
  for (const field of ['term', 'short', 'long']) {
    if (!v || !v[field]) continue;
    for (const p of splitAtDelimiters(v[field])) {
      if (p.type === 'math') { try { katex.renderToString(p.data, { displayMode: p.display, throwOnError: true, strict: 'ignore', macros: { ...MACROS } }); } catch (e) { errors.push(`glossary-data.js [${k}.${field}]: KaTeX: ${e.message.slice(0, 160)}`); } }
      if (p.type === 'unmatched') errors.push(`glossary-data.js [${k}.${field}]: unmatched $`);
    }
  }
}

// ---- report -----------------------------------------------------------------------------------
if (!quiet) {
  if (stats.length) {
    console.log('page'.padEnd(26) + 'words'.padStart(7) + 'notes'.padStart(7) + 'eqs'.padStart(6) + 'boxes'.padStart(7) + 'details'.padStart(9) + 'gloss'.padStart(7) + 'cites'.padStart(7));
    for (const s of stats) console.log(s.page.padEnd(26) + String(s.words).padStart(7) + String(s.notes).padStart(7) + String(s.eqs).padStart(6) + String(s.callouts).padStart(7) + String(s.details).padStart(9) + String(s.gloss).padStart(7) + String(s.cites).padStart(7));
  }
  console.log(`\n${totalMath} formulas compiled · ${vizFiles.length}/${VIZ_IDS.length} figure modules present · ${Object.keys(GLOSSARY).length} glossary entries`);
  if (missingViz.length) console.log('missing figure modules: ' + missingViz.join(', '));
  if (warnings.length) { console.log(`\n${warnings.length} warning(s):`); warnings.forEach((w) => console.log('  ⚠ ' + w)); }
}
if (errors.length) { console.log(`\n${errors.length} error(s):`); errors.forEach((e) => console.log('  ✗ ' + e)); process.exit(1); }
console.log('\n✓ check passed');
