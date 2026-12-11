// Page scaffolding and chrome management.
//
//   node tools/scaffold.mjs            create missing chapter skeletons (never overwrites prose)
//   node tools/scaffold.mjs --chrome   re-render shared chrome (head assets, header, toc foot, pager,
//                                      footer) between <!-- BEGIN:x --> / <!-- END:x --> markers in
//                                      every page, leaving the authored content untouched.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAPTERS, TRACKS } from './content-plan.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
export const SITE_TITLE = 'Gauge Symmetry & the Standard Model';
export const SITE_TAGLINE = 'Lie groups at work';

const SUBTITLE_TEX = {
  electroweak: 'How electromagnetism and the weak force emerge from one gauge theory, $\\SU(2)_L\\times\\U(1)_Y$, and why only a $\\U(1)$ survives at low energies.',
  strong: '$\\SU(3)$ colour, gluons that carry charge, asymptotic freedom and confinement — the Lie-algebraic anatomy of quantum chromodynamics.',
};

export const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"><path d="M16 3.5 26.8 9.75v12.5L16 28.5 5.2 22.25V9.75z"/><path d="M16 3.5v25M5.2 9.75l21.6 12.5M26.8 9.75 5.2 22.25" stroke-width=".9" opacity=".6"/></g><g fill="var(--accent)"><circle cx="16" cy="3.5" r="2.4"/><circle cx="26.8" cy="9.75" r="2.4"/><circle cx="26.8" cy="22.25" r="2.4"/><circle cx="16" cy="28.5" r="2.4"/><circle cx="5.2" cy="22.25" r="2.4"/><circle cx="5.2" cy="9.75" r="2.4"/></g><circle cx="16" cy="16" r="3.1" fill="none" stroke="var(--accent)" stroke-width="1.6"/><circle cx="16" cy="16" r="1.3" fill="var(--accent)"/></svg>`;

const ICONS = {
  moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>',
  sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h10"/></svg>',
};

export const THEME_INIT = `<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(!t)t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)})();</script>`;

export function headAssets(rootRel) {
  return [
    `<link rel="icon" href="${rootRel}assets/img/favicon.svg" type="image/svg+xml">`,
    `<link rel="stylesheet" href="${rootRel}assets/vendor/katex/katex.min.css">`,
    `<link rel="stylesheet" href="${rootRel}assets/css/main.css">`,
    THEME_INIT,
    `<script defer src="${rootRel}assets/vendor/katex/katex.min.js"></script>`,
    `<script defer src="${rootRel}assets/vendor/katex/contrib/auto-render.min.js"></script>`,
    `<script defer src="${rootRel}assets/js/macros.js"></script>`,
    `<script defer src="${rootRel}assets/js/glossary-data.js"></script>`,
    `<script defer src="${rootRel}assets/js/viz-kit.js"></script>`,
    `<script defer src="${rootRel}assets/js/core.js"></script>`,
  ].join('\n');
}

/** Header. track = 'graduate' | 'explorer' | null ; chapter slug or null. */
export function header(rootRel, track, chapterSlug) {
  const trackFor = track || 'graduate';
  const nav = CHAPTERS.map((c) => {
    const cur = c.slug === chapterSlug ? ' aria-current="page"' : '';
    const href = `${rootRel}${trackFor}/${c.file}`;
    return `<a href="${href}" data-chapter-link="${c.file}"${cur}><span class="num">${c.roman}</span>${c.slug === 'prelude' ? 'Prelude' : c.title.replace('Electroweak Unification', 'Electroweak').replace('The Strong Force', 'Strong force').replace('The Higgs Mechanism', 'Higgs mechanism')}</a>`;
  }).join('');
  let switcher = '';
  if (track && chapterSlug) {
    const file = CHAPTERS.find((c) => c.slug === chapterSlug).file;
    switcher = `<nav class="track-switch" aria-label="Choose track">` +
      Object.entries(TRACKS).map(([k, t]) => `<a href="${rootRel}${k}/${file}"${k === track ? ' aria-current="true"' : ''} title="${t.blurb}">${t.label}</a>`).join('') +
      `</nav>`;
  }
  return `<header class="site-header">
  ${track ? `<button class="icon-btn toc-toggle" data-action="toc" aria-label="Show contents">${ICONS.menu}</button>` : ''}
  <a class="brand" href="${rootRel}index.html">${LOGO}<span><span class="long">${SITE_TITLE}</span><small>${SITE_TAGLINE}</small></span></a>
  <nav class="chapter-nav" aria-label="Chapters">${nav}</nav>
  <span class="header-spacer"></span>
  ${switcher}
  <button class="icon-btn" data-action="theme" aria-label="Toggle dark mode">${ICONS.moon}${ICONS.sun}</button>
</header>`;
}

export function footer(rootRel) {
  return `<footer class="site-footer">
  <p>${SITE_TITLE} — interactive notes on the Lie-algebraic structure of the Standard Model.</p>
  <p><a href="${rootRel}index.html">Home</a> · <a href="${rootRel}glossary.html">Glossary</a> · <a href="${rootRel}conventions.html">Notation &amp; conventions</a> · Experimental values follow the Particle Data Group’s <em>Review of Particle Physics</em> · Mathematics typeset with KaTeX</p>
</footer>`;
}

function tocFoot(rootRel, track, chapter) {
  const other = track === 'graduate' ? 'explorer' : 'graduate';
  return `<div class="toc-foot">Reading the <strong>${TRACKS[track].long}</strong>. Prefer ${other === 'explorer' ? 'more scaffolding' : 'a denser treatment'}? <a href="${rootRel}${other}/${chapter.file}" data-keep-place>Switch to ${TRACKS[other].long}</a>.<br><a href="${rootRel}glossary.html">Glossary</a> · <a href="${rootRel}conventions.html">Conventions</a></div>`;
}

function pager(rootRel, track, chapter) {
  const i = CHAPTERS.indexOf(chapter);
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
  const link = (c, dir) => `<a class="${dir}" href="${c.file}"><span class="dir">${dir === 'prev' ? '← Previous' : 'Next →'}</span>${c.kicker}: ${c.title}</a>`;
  return `<nav class="chapter-pager" aria-label="Chapter navigation">${prev ? link(prev, 'prev') : `<a class="prev" href="${rootRel}index.html"><span class="dir">← Home</span>Overview of the course</a>`}${next ? link(next, 'next') : `<a class="next" href="${rootRel}glossary.html"><span class="dir">Reference →</span>Glossary of terms</a>`}</nav>`;
}

const stripTex = (s) => s.replace(/\$([^$]*)\$/g, (_, m) => m.replace(/\\(SU|U|times)/g, (x, n) => ({ SU: 'SU', U: 'U', times: '×' }[n])).replace(/[{}\\]/g, ''));

function skeleton(track, ch) {
  const rootRel = '../';
  const subtitle = SUBTITLE_TEX[ch.slug] || ch.subtitle;
  const sections = ch.sections.map((s) => {
    const figs = s.figures.map((f) => {
      const [id, preset] = f.split(':');
      return `
  <figure class="viz" data-viz="${id}"${preset ? ` data-preset="${preset}"` : ''} id="fig-${id}${preset ? '-' + preset : ''}">
    <figcaption><!-- WRITE caption for ${id}${preset ? ' (preset ' + preset + ')' : ''} --></figcaption>
  </figure>`;
    }).join('\n');
    return `
<section class="sec" id="${s.id}">
  <h2>${s.title}</h2>
  <!-- BRIEF (shared by both tracks — delete this comment when the section is written):
${s.brief.map((b) => '    • ' + b.replace(/--/g, '—')).join('\n')}
  -->
  <!-- WRITE:${s.id} -->
${figs}
</section>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ch.title} · ${TRACKS[track].long} · ${SITE_TITLE}</title>
<meta name="description" content="${stripTex(subtitle)}">
<!-- BEGIN:head -->
${headAssets(rootRel)}
<!-- END:head -->
</head>
<body data-track="${track}" data-chapter="${ch.slug}" data-root="${rootRel}">
<div class="progress" aria-hidden="true"><span></span></div>
<!-- BEGIN:header -->
${header(rootRel, track, ch.slug)}
<!-- END:header -->
<div class="page">
<nav class="toc" aria-label="Contents">
  <p class="toc-title">Contents</p>
  <div data-toc></div>
  <!-- BEGIN:tocfoot -->
  ${tocFoot(rootRel, track, ch)}
  <!-- END:tocfoot -->
</nav>
<main id="main">
<article class="chapter">
<header class="chapter-head">
  <p class="chapter-kicker">${ch.kicker} · ${TRACKS[track].long}</p>
  <h1>${ch.title}</h1>
  <p class="chapter-sub">${subtitle}</p>
  <div class="chapter-meta"><span>${TRACKS[track].blurb}</span><span data-reading-time></span><span>${ch.sections.length} sections · ${ch.sections.reduce((n, s) => n + s.figures.length, 0)} interactive figures</span></div>
</header>
<div class="chapter-intro">
  <div class="intro-card"><p class="intro-title">Before you start</p><!-- WRITE:prerequisites (ul) --></div>
  <div class="intro-card"><p class="intro-title">In this chapter</p><!-- WRITE:goals (ul) --></div>
</div>
${sections}

<section class="references" id="references">
  <h2>References &amp; further reading</h2>
  <ol>
    <!-- WRITE:references (li elements with id="ref-…") -->
  </ol>
</section>
<!-- BEGIN:pager -->
${pager(rootRel, track, ch)}
<!-- END:pager -->
</article>
</main>
</div>
<!-- BEGIN:footer -->
${footer(rootRel)}
<!-- END:footer -->
</body>
</html>
`;
}

function replaceBlock(html, name, content) {
  const re = new RegExp(`(<!-- BEGIN:${name} -->)[\\s\\S]*?(<!-- END:${name} -->)`);
  if (!re.test(html)) return html;
  return html.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
}

export function refreshChrome(file, { rootRel, track, chapter }) {
  let html = readFileSync(file, 'utf8');
  html = replaceBlock(html, 'head', headAssets(rootRel));
  html = replaceBlock(html, 'header', header(rootRel, track, chapter && chapter.slug));
  html = replaceBlock(html, 'footer', footer(rootRel));
  if (track && chapter) {
    html = replaceBlock(html, 'tocfoot', tocFoot(rootRel, track, chapter));
    html = replaceBlock(html, 'pager', pager(rootRel, track, chapter));
  }
  writeFileSync(file, html);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chromeOnly = process.argv.includes('--chrome');
  for (const track of Object.keys(TRACKS)) {
    mkdirSync(join(SITE, track), { recursive: true });
    for (const ch of CHAPTERS) {
      const file = join(SITE, track, ch.file);
      if (chromeOnly) {
        if (existsSync(file)) { refreshChrome(file, { rootRel: '../', track, chapter: ch }); console.log('chrome refreshed', file); }
        continue;
      }
      if (existsSync(file)) { console.log('exists, skipped', file); continue; }
      writeFileSync(file, skeleton(track, ch));
      console.log('created', file);
    }
  }
  if (chromeOnly) {
    for (const f of ['index.html', 'glossary.html', 'conventions.html']) {
      const file = join(SITE, f);
      if (existsSync(file)) { refreshChrome(file, { rootRel: '', track: null, chapter: null }); console.log('chrome refreshed', file); }
    }
  }
}
