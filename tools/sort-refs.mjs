#!/usr/bin/env node
// Put every page's reference list in order of first citation, as physics journals do.
// core.js numbers a citation by the position of its entry in the list, so this makes the
// numbers read [1], [2], [3], … down the page. Uncited entries ("further reading") go last,
// in their existing order. Only whole <li id="ref-…"> lines are moved; nothing else changes.
//
//   node tools/sort-refs.mjs           rewrite the pages that are out of order
//   node tools/sort-refs.mjs --dry     only report
//   node tools/sort-refs.mjs <dir>     work on another copy of the site
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as cheerio from 'cheerio';
import { SITE as DEFAULT_SITE } from './lib/server.mjs';

const dry = process.argv.includes('--dry');
const SITE = process.argv.slice(2).find((a) => !a.startsWith('--')) || DEFAULT_SITE;
const pages = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (f !== 'dev' && f !== 'assets') walk(p); }
    else if (f.endsWith('.html')) pages.push(p);
  }
})(SITE);

let changed = 0;
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const $ = cheerio.load(html);
  const listIds = $('section.references li[id]').map((_, li) => $(li).attr('id')).get();
  if (!listIds.length) continue;
  const cited = [...new Set($('a.cite').map((_, a) => ($(a).attr('href') || '').slice(1)).get())].filter((id) => listIds.includes(id));
  const want = [...cited, ...listIds.filter((id) => !cited.includes(id))];
  if (want.every((id, i) => id === listIds[i])) continue;
  const page = relative(SITE, file);
  const sec = html.indexOf('<section class="references"');
  const olOpen = html.indexOf('<ol', sec), olBody = html.indexOf('>', olOpen) + 1, olEnd = html.indexOf('</ol>', olBody);
  const lines = html.slice(olBody, olEnd).split('\n');
  const byId = new Map();
  for (const line of lines) {
    const m = line.match(/^\s*<li id="([^"]+)"/);
    if (m && line.trimEnd().endsWith('</li>')) byId.set(m[1], line);
    else if (line.trim()) { console.error(`${page}: cannot sort, the reference list must have one <li> per line (found “${line.trim().slice(0, 60)}”)`); process.exitCode = 1; byId.clear(); break; }
  }
  if (byId.size !== listIds.length) continue;
  const indent = (lines[lines.length - 1].match(/^\s*$/) || [''])[0];
  const out = html.slice(0, olBody) + '\n' + want.map((id) => byId.get(id)).join('\n') + '\n' + indent + html.slice(olEnd);
  changed++;
  console.log(`${dry ? 'would sort' : 'sorted'} ${page}`);
  if (!dry) writeFileSync(file, out);
}
console.log(changed ? `${changed} page(s) ${dry ? 'out of order' : 'sorted'}` : 'all reference lists are in order of first citation');
if (dry && changed) process.exitCode = 1;
