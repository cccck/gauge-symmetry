/*
 * core.js — page runtime.
 *   1. theme toggle (light/dark, remembered)            5. contents rail + scrollspy + mobile drawer
 *   2. KaTeX rendering of $..$, $$..$$, \(..\), \[..\]  6. track switch keeps your place (same section id)
 *   3. numbering: sections, equations, figures,          7. glossary popovers for <span class="gloss" data-term>
 *      callouts, citations; fills cross-references     8. lazy-mounts interactive figures (VizKit)
 *   4. reading time & progress bar                      9. heading anchors
 * Load order (all `defer`): katex, auto-render, macros.js, glossary-data.js, viz-kit.js, core.js
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var body = document.body;
  var siteRoot = body.getAttribute('data-root') || '';

  /* ---------------------------------------------------------------- theme */
  function currentTheme() { return root.getAttribute('data-theme') || 'light'; }
  function setTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (persist) { try { localStorage.setItem('theme', t); } catch (e) { /* ignore */ } }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  }
  document.querySelectorAll('[data-action="theme"]').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function (e) {
      var stored = null; try { stored = localStorage.getItem('theme'); } catch (err) { /* ignore */ }
      if (!stored) setTheme(e.matches ? 'dark' : 'light', false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
  }

  /* ------------------------------------------------------- remember track */
  (function () {
    var tr = body.getAttribute('data-track');
    try {
      if (tr) localStorage.setItem('track', tr);
      else {
        var last = localStorage.getItem('track');
        if (last === 'explorer' || last === 'graduate') {
          document.querySelectorAll('a[data-chapter-link]').forEach(function (a) { a.href = siteRoot + last + '/' + a.getAttribute('data-chapter-link'); });
        }
      }
    } catch (e) { /* storage unavailable */ }
  })();

  /* ---------------------------------------------------------------- math */
  function renderMath(scope) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(scope, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
        { left: '$', right: '$', display: false }
      ],
      macros: Object.assign({}, window.KATEX_MACROS || {}),
      throwOnError: false,
      strict: 'ignore',
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
      ignoredClasses: ['no-math', 'viz-mount']
    });
  }
  renderMath(body);

  /* ------------------------------------------- keep punctuation with its formula */
  // Browsers may break a line between an inline formula (KaTeX's row of inline-blocks) and the character
  // right after it, so a line can start with ",", ")" or "-dependent", or end with "(" before a formula.
  // glueMath() moves that run of characters into the formula's host span (the plain <span> auto-render
  // creates, outside KaTeX's aria-hidden HTML, so the text content is unchanged) and makes the host
  // unbreakable (.mg). Only formulas that are one KaTeX box, or short, are glued: long formulas keep
  // KaTeX's own break points. A single box plus a stop needs no measuring and is glued at once; the rest is
  // measured once KaTeX's fonts have loaded (widths before that are a fallback font's), reading all widths
  // first and then writing. Idempotent; formulas not rendered yet (closed <details>) are glued when they open.
  var GLUE_SKIP = '.katex-display, .viz-mount, .vk-root';
  var GLUE_BLOCK = 'p,li,dd,dt,td,th,figcaption,caption,blockquote,aside,summary,h1,h2,h3,h4,h5,h6,div,section,article,details,nav,body';
  var GLUE_AFTER = /^[^\s(\[{“‘]+/;       // the run touching the formula: ",", ").", "-dependent", "’s"
  var GLUE_PUNCT = /^[,.;:!?)\]}’”…]+/;    // its leading punctuation, used when the run is long
  var GLUE_BEFORE = /[(\[{“‘]+$/;          // an opening bracket or quote touching the formula
  function textWidth(node, end) {
    var r = document.createRange(), w = 0;
    r.setStart(node, 0); r.setEnd(node, end);
    var rs = r.getClientRects();
    for (var i = 0; i < rs.length; i++) w += rs[i].width;
    return w;
  }
  function glueWrite(j) {
    j.host.className = 'mg';
    if (j.pre) { j.prev.nodeValue = j.prev.nodeValue.slice(0, -j.pre.length); j.host.insertBefore(document.createTextNode(j.pre), j.k); }
    if (j.suf) { j.next.nodeValue = j.next.nodeValue.slice(j.suf.length); j.host.appendChild(document.createTextNode(j.suf)); }
  }
  function glueUndo(j) {
    j.host.className = '';
    if (j.pre) { j.host.removeChild(j.host.firstChild); j.prev.nodeValue += j.pre; }
    if (j.suf) { j.host.removeChild(j.host.lastChild); j.next.nodeValue = j.suf + j.next.nodeValue; }
  }
  function glueMark(name, t0, detail) {
    try { performance.measure(name, { start: t0, end: performance.now(), detail: detail }); } catch (e) { /* no User Timing L3 */ }
  }
  /** Glue what is safe at once; measure the rest once fonts are final. Resolves to the number glued. */
  function glueMath(scope) {
    scope = scope || body;
    var t0 = performance.now(), list = scope.querySelectorAll('.katex'), jobs = [], safe = 0;
    for (var i = 0; i < list.length; i++) {
      var k = list[i], host = k.parentNode;
      // auto-render's host: a bare <span> holding only the formula (glued hosts get class "mg")
      if (!host || host.nodeName !== 'SPAN' || host.className || host.childNodes.length !== 1 || k.closest(GLUE_SKIP)) continue;
      var next = host.nextSibling, prev = host.previousSibling;
      var suf = next && next.nodeType === 3 ? (next.nodeValue.match(GLUE_AFTER) || [''])[0] : '';
      if (suf.length > 24) suf = (suf.match(GLUE_PUNCT) || [''])[0];
      var pre = prev && prev.nodeType === 3 ? (prev.nodeValue.match(GLUE_BEFORE) || [''])[0] : '';
      if (!suf && !pre) continue;
      var j = { host: host, k: k, next: next, prev: prev, suf: suf, pre: pre, cell: k.closest('td, th') };
      // one KaTeX box (already unbreakable) plus a stop such as "," ")." "”,": safe without measuring (not in tables)
      if (!j.cell && (suf.match(GLUE_PUNCT) || [''])[0] === suf && suf.length <= 3 && !k.querySelector('.katex-newline, .newline') &&
          k.querySelectorAll(':scope > .katex-html > .katex-base, :scope > .katex-html > .base').length <= 1) { glueWrite(j); safe++; }
      else jobs.push(j);
    }
    glueMark('core:glue-math', t0, { formulas: list.length, glued: safe, toMeasure: jobs.length });
    if (!jobs.length) return Promise.resolve(safe);
    void scope.offsetHeight;   // lay the text out, so the fonts it needs start loading (KaTeX: font-display block)
    var fonts = document.fonts;
    if (fonts && fonts.status === 'loading') return fonts.ready.then(function () { return safe + glueMeasured(jobs); });
    return Promise.resolve(safe + glueMeasured(jobs));
  }
  /** In a closed <details> (outside its summary): not rendered yet. Measuring it would force a layout of
   *  each closed box (Chrome keeps their content laid out lazily); the toggle listener glues it on opening. */
  function inClosedDetails(n) {
    for (var d = n.closest('details'); d; d = d.parentNode && d.parentNode.closest('details')) {
      var s = d.querySelector(':scope > summary');
      if (!d.open && !(s && s.contains(n))) return true;
    }
    return false;
  }
  function glueMeasured(jobs) {
    var t0 = performance.now(), cols = new Map(), fits = new Map(), glue = [];
    jobs.forEach(function (j) {
      // skip a job whose surroundings changed while the fonts loaded
      if (j.host.className || !j.host.isConnected || j.host.childNodes.length !== 1 ||
          (j.suf && (j.host.nextSibling !== j.next || j.next.nodeValue.slice(0, j.suf.length) !== j.suf)) ||
          (j.pre && (j.host.previousSibling !== j.prev || j.prev.nodeValue.slice(-j.pre.length) !== j.pre)) ||
          inClosedDetails(j.host)) return;
      var rs = j.host.getClientRects();
      if (!rs.length) return;                                       // not rendered (hidden): glued when shown
      var w = 0;
      for (var r = 0; r < rs.length; r++) w += rs[r].width;
      if (j.suf) w += textWidth(j.next, j.suf.length);
      var box = j.cell || j.host.parentNode.closest(GLUE_BLOCK), col = cols.get(box);
      if (col === undefined) {
        if (!box) col = 0;
        else if (j.cell) {
          // in a table cell, glue only what fits the cell's current width (checked again after writing)
          var cs = getComputedStyle(box);
          col = (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 0.6;
        } else col = box.clientWidth;
        cols.set(box, col);
      }
      if (j.cell) {
        j.wrap = j.cell.closest('.table-wrap') || j.cell.closest('table').parentNode;
        if (!fits.has(j.wrap)) fits.set(j.wrap, j.wrap.scrollWidth <= j.wrap.clientWidth + 1);
      }
      if (w <= Math.min(240, 0.6 * col)) glue.push(j);
    });
    var t1 = performance.now();
    glue.forEach(glueWrite);
    // A glued chunk raises its column's minimum width, so a table that fitted its column could now scroll:
    // undo the glue in such a table's cells (this reads the layout the page needs next anyway).
    var grown = new Map(), undone = 0;
    glue.forEach(function (j) {
      if (!j.wrap || !fits.get(j.wrap)) return;
      if (!grown.has(j.wrap)) grown.set(j.wrap, j.wrap.scrollWidth > j.wrap.clientWidth + 1);
      if (grown.get(j.wrap)) { glueUndo(j); undone++; }
    });
    glueMark('core:glue-math-measured', t0, { measured: jobs.length, glued: glue.length - undone, undoneInTables: undone,
      msMeasure: +(t1 - t0).toFixed(1), msWrite: +(performance.now() - t1).toFixed(1) });
    return glue.length - undone;
  }
  document.addEventListener('toggle', function (e) {
    if (e.target && e.target.nodeName === 'DETAILS' && e.target.open) glueMath(e.target);
  }, true);

  var article = document.querySelector('article.chapter, article.prose');

  /* ------------------------------------------------------------ numbering */
  var KIND = {
    definition: 'Definition', theorem: 'Theorem', proposition: 'Proposition', lemma: 'Lemma',
    corollary: 'Corollary', example: 'Example', exercise: 'Exercise', remark: 'Remark',
    caution: 'Common pitfall', history: 'Historical note', summary: 'Key points',
    tryit: 'Try it', intuition: 'Intuition'
  };
  var NUMBERED = ['definition', 'theorem', 'proposition', 'lemma', 'corollary', 'example', 'exercise'];
  var labels = {};   // id -> label text used by cross-references

  if (article) {
    var sections = Array.prototype.slice.call(article.querySelectorAll('section.sec'));
    sections.forEach(function (sec, i) {
      var n = i + 1;
      sec.setAttribute('data-num', n);
      var h2 = sec.querySelector(':scope > h2');
      if (h2 && !h2.querySelector('.secnum')) h2.insertAdjacentHTML('afterbegin', '<span class="secnum">' + n + '</span>');
      if (sec.id) labels[sec.id] = '§' + n;
      var h3s = Array.prototype.slice.call(sec.querySelectorAll('h3'));
      h3s.forEach(function (h3, j) {
        var sn = n + '.' + (j + 1);
        h3.setAttribute('data-num', sn);
        if (!h3.querySelector('.secnum')) h3.insertAdjacentHTML('afterbegin', '<span class="secnum">' + sn + '</span>');
        if (h3.id) labels[h3.id] = '§' + sn;
      });
      // equations
      var k = 0;
      sec.querySelectorAll('.eq').forEach(function (eq) {
        if (eq.classList.contains('nonum')) return;
        k += 1;
        var lab = '(' + n + '.' + k + ')';
        eq.insertAdjacentHTML('beforeend', '<span class="eq-num">' + lab + '</span>');
        if (eq.id) labels[eq.id] = lab;
      });
      // numbered callouts share one counter per section
      var c = 0;
      sec.querySelectorAll('.callout').forEach(function (box) {
        var kind = NUMBERED.concat(Object.keys(KIND)).filter(function (kk) { return box.classList.contains(kk); })[0];
        if (!kind) return;
        var title = box.querySelector(':scope > .callout-title');
        var name = title ? title.innerHTML.trim() : '';
        var head = KIND[kind];
        if (NUMBERED.indexOf(kind) >= 0) { c += 1; head += ' ' + n + '.' + c; if (box.id) labels[box.id] = KIND[kind] + ' ' + n + '.' + c; }
        if (!title) { title = document.createElement('p'); title.className = 'callout-title'; box.insertBefore(title, box.firstChild); }
        var sep = NUMBERED.indexOf(kind) >= 0 ? (name ? ' <span class="name">(' + name + ')</span>' : '') : (name ? ' <span class="name">— ' + name + '</span>' : '');
        title.innerHTML = '<span class="kind">' + head + '</span>' + sep;
      });
    });
    // figures (whole chapter, sequential)
    var fnum = 0;
    article.querySelectorAll('figure').forEach(function (fig) {
      var cap = fig.querySelector(':scope > figcaption');
      if (!cap) return;
      fnum += 1;
      var lab = 'Figure ' + fnum;
      if (!cap.querySelector('.fig-label')) cap.insertAdjacentHTML('afterbegin', '<span class="fig-label">' + lab + '.</span>');
      if (fig.id) labels[fig.id] = lab;
    });
    // citations
    var refs = {};
    article.querySelectorAll('section.references li[id]').forEach(function (li, i) { refs[li.id] = i + 1; });
    article.querySelectorAll('a.cite').forEach(function (a) {
      var id = (a.getAttribute('href') || '').replace(/^#/, '');
      if (refs[id]) { if (!a.textContent.trim()) a.textContent = '[' + refs[id] + ']'; }
      else console.warn('[core] citation target missing: #' + id);
      // keep the number on the line of the word it follows ("condition [29]"), as LaTeX's "~\cite" does
      var prev = a.previousSibling;
      if (prev && prev.nodeType === 3 && (/\S $/.test(prev.nodeValue) || (prev.nodeValue === ' ' && prev.previousSibling))) {
        prev.nodeValue = prev.nodeValue.slice(0, -1) + ' ';
      }
    });
    // cross-references
    article.querySelectorAll('a.eqref, a.figref, a.secref, a.ref').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href[0] !== '#') return;   // cross-page refs keep their authored text
      var id = href.slice(1);
      if (labels[id]) { if (!a.textContent.trim()) a.textContent = labels[id]; }
      else { console.warn('[core] cross-reference target missing: #' + id); if (!a.textContent.trim()) a.textContent = '(?)'; }
    });
    // heading anchors
    article.querySelectorAll('section.sec > h2, h3[id]').forEach(function (h) {
      var id = h.id || (h.parentElement && h.parentElement.id);
      if (!id || h.querySelector('.anchor')) return;
      var a = document.createElement('a');
      a.className = 'anchor'; a.href = '#' + id; a.setAttribute('aria-label', 'Link to this section'); a.textContent = '#';
      h.insertBefore(a, h.firstChild);
    });
    // external links open in a new tab
    article.querySelectorAll('a[href^="http"]').forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; });
  }

  /* ------------------------------------------------------------ reading time */
  var rt = document.querySelector('[data-reading-time]');
  if (rt && article) {
    // Count prose words only: rendered KaTeX carries a hidden MathML copy of every formula, and
    // figure UI / reference lists are not read linearly. Each inline formula counts as one word,
    // each display formula as eight (they take a while to read).
    var SKIP = '.katex, figure.viz, .viz-mount, section.references, .eq-num, script, style';
    var words = 0;
    var walker = document.createTreeWalker(article, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (node.nodeType === 1) return node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) { var m = walker.currentNode.nodeValue.match(/\S+/g); if (m) words += m.length; }
    var displays = article.querySelectorAll('.katex-display').length;
    words += article.querySelectorAll('.katex').length - displays + 8 * displays;
    var wpm = body.getAttribute('data-track') === 'explorer' ? 180 : 140;
    var mins = Math.max(1, Math.round(words / wpm));
    if (mins >= 60) { mins = Math.round(mins / 5) * 5; }
    rt.textContent = '≈ ' + (mins >= 60 ? Math.floor(mins / 60) + ' h' + (mins % 60 ? ' ' + (mins % 60) + ' min' : '') : mins + ' min') + ' read';
    rt.title = 'About ' + words.toLocaleString('en') + ' words; formulas weighted';
  }

  /* ---------------------------------------------------------------- TOC */
  var toc = document.querySelector('nav.toc');
  var tocLinks = [];
  if (toc && article) {
    var list = document.createElement('ol');
    article.querySelectorAll('section.sec').forEach(function (sec) {
      var h2 = sec.querySelector(':scope > h2');
      if (!h2 || !sec.id) return;
      var li = document.createElement('li');
      li.innerHTML = '<a href="#' + sec.id + '"><span class="n">' + sec.getAttribute('data-num') + '</span><span>' + textOf(h2) + '</span></a>';
      tocLinks.push({ a: li.firstChild, target: sec, li: li, top: true });
      var subs = Array.prototype.slice.call(sec.querySelectorAll('h3[id]'));
      if (subs.length) {
        var ol = document.createElement('ol');
        subs.forEach(function (h3) {
          var sli = document.createElement('li');
          sli.innerHTML = '<a href="#' + h3.id + '"><span class="n">' + h3.getAttribute('data-num') + '</span><span>' + textOf(h3) + '</span></a>';
          tocLinks.push({ a: sli.firstChild, target: h3, li: li, top: false });
          ol.appendChild(sli);
        });
        li.appendChild(ol);
      }
      list.appendChild(li);
    });
    if (tocLinks.some(function (t) { return t.top && +t.target.getAttribute('data-num') >= 10; })) list.className = 'n2';
    var refsSec = article.querySelector('section.references');
    if (refsSec && refsSec.id) {
      var rli = document.createElement('li');
      rli.innerHTML = '<a href="#' + refsSec.id + '"><span class="n">·</span><span>References</span></a>';
      tocLinks.push({ a: rli.firstChild, target: refsSec, li: rli, top: true });
      list.appendChild(rli);
    }
    var holder = toc.querySelector('[data-toc]') || toc;
    holder.appendChild(list);
    toc.addEventListener('click', function (e) { if (e.target.closest('a')) body.classList.remove('toc-open'); });
  }
  function textOf(h) {
    var c = h.cloneNode(true);
    c.querySelectorAll('.secnum, .anchor').forEach(function (n) { n.remove(); });
    return c.innerHTML.trim();
  }
  document.querySelectorAll('[data-action="toc"]').forEach(function (b) {
    b.addEventListener('click', function () { body.classList.toggle('toc-open'); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') body.classList.remove('toc-open'); });

  // after numbering and the contents list exist, so both are covered and layout is read once
  glueMath(body);

  /* ------------------------------------------------- scrollspy + progress */
  var bar = document.querySelector('.progress > span');
  var currentSectionId = null;
  function onScroll() {
    var y = window.scrollY, H = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (H > 0 ? Math.min(100, 100 * y / H) : 0) + '%';
    if (!tocLinks.length) return;
    var line = 140, active = null;
    for (var i = 0; i < tocLinks.length; i++) {
      if (tocLinks[i].target.getBoundingClientRect().top - line <= 0) active = tocLinks[i];
    }
    tocLinks.forEach(function (t) { t.a.classList.toggle('active', t === active); t.li.classList.remove('open'); });
    if (active) {
      active.li.classList.add('open');
      var secEl = active.top ? active.target : active.target.closest('section.sec');
      currentSectionId = active.top ? active.target.id : active.target.id;
      if (!currentSectionId && secEl) currentSectionId = secEl.id;
    } else currentSectionId = null;
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* ------------------------------------------------------------ track switch */
  document.querySelectorAll('.track-switch a, a[data-keep-place]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (a.getAttribute('aria-current') === 'true') return;
      var base = a.getAttribute('href').split('#')[0];
      // Map an h3 id to its section id: subsection ids may differ between tracks; section ids never do.
      var id = currentSectionId;
      var node = id && document.getElementById(id);
      if (node && node.tagName === 'H3') { var s = node.closest('section.sec'); if (s) id = s.id; }
      if (id) a.setAttribute('href', base + '#' + id);
    });
  });

  /* ------------------------------------------------------------ glossary */
  var pop = null, popFor = null, hideTimer = 0;
  function glossaryHref(key) { return siteRoot + 'glossary.html#term-' + key; }
  function showGloss(span) {
    var key = span.getAttribute('data-term');
    var G = window.GLOSSARY || {};
    var entry = G[key];
    clearTimeout(hideTimer);
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'gloss-pop'; pop.setAttribute('role', 'tooltip');
      pop.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
      pop.addEventListener('mouseleave', scheduleHide);
      document.body.appendChild(pop);
    }
    popFor = span;
    pop.innerHTML = entry
      ? '<span class="gp-term">' + entry.term + '</span>' + entry.short + '<br><a class="gp-more" href="' + glossaryHref(key) + '">Glossary entry →</a>'
      : '<span class="gp-term">' + span.textContent + '</span><a class="gp-more" href="' + siteRoot + 'glossary.html">Open the glossary →</a>';
    renderMath(pop);
    var r = span.getBoundingClientRect();
    pop.style.left = '0px'; pop.style.top = '0px'; pop.style.display = 'block';
    glueMath(pop);
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(window.innerWidth - pw - 12, Math.max(12, r.left + r.width / 2 - pw / 2));
    var top = r.bottom + 8;
    if (top + ph > window.innerHeight - 8) top = r.top - ph - 8;
    pop.style.left = (left + window.scrollX) + 'px';
    pop.style.top = (top + window.scrollY) + 'px';
  }
  function scheduleHide() { clearTimeout(hideTimer); hideTimer = setTimeout(function () { if (pop) pop.style.display = 'none'; popFor = null; }, 220); }
  document.querySelectorAll('.gloss[data-term]').forEach(function (s) {
    s.setAttribute('tabindex', '0');
    s.addEventListener('mouseenter', function () { showGloss(s); });
    s.addEventListener('mouseleave', scheduleHide);
    s.addEventListener('focus', function () { showGloss(s); });
    s.addEventListener('blur', scheduleHide);
    s.addEventListener('click', function (e) { e.preventDefault(); if (popFor === s && pop && pop.style.display !== 'none') scheduleHide(); else showGloss(s); });
  });

  /* ------------------------------------------------------ wide tables: scroll cue */
  // A .table-wrap scrolls sideways when its table is wider than the column. Mark the edges that hide columns
  // (.more-left / .more-right) so the stylesheet can draw a soft shadow there.
  (function () {
    var wraps = Array.prototype.slice.call(document.querySelectorAll('.table-wrap'));
    if (!wraps.length) return;
    function update(w) {
      var max = w.scrollWidth - w.clientWidth;
      w.classList.toggle('more-left', max > 1 && w.scrollLeft > 1);
      w.classList.toggle('more-right', max > 1 && w.scrollLeft < max - 1);
    }
    var ro = window.ResizeObserver && new ResizeObserver(function (es) {
      es.forEach(function (e) { var w = e.target.closest('.table-wrap'); if (w) update(w); });
    });
    wraps.forEach(function (w) {
      w.addEventListener('scroll', function () { update(w); }, { passive: true });
      if (ro) { ro.observe(w); if (w.firstElementChild) ro.observe(w.firstElementChild); }   // the column and the table
      else update(w);
    });
    if (!ro) window.addEventListener('resize', function () { wraps.forEach(update); });
  })();

  /* ------------------------------------------------ in-page jumps land on target */
  // The browser fixes a jump's destination when it starts, but lazily mounted figures above the target
  // (up to ~2400 px each on phones), KaTeX and late fonts keep changing heights, so a (smooth) jump can stop
  // short and the target figure may never mount. After a click on an in-page link, or a fresh load with a
  // #hash, keep the target where the browser puts it (scroll-padding-top + scroll-margin-top) until layout
  // has been quiet for a moment: corrections are instant (no extra animation), wait for a running smooth
  // scroll to finish, and stop at once when the reader scrolls by hand. History and :target stay native.
  (function () {
    var job = null, lastScroll = 0, ro = null;
    var HAND = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    function wanted(el) {
      return (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    }
    function stop() {
      if (!job) return;
      clearTimeout(job.timer);
      HAND.forEach(function (t) { window.removeEventListener(t, stop, true); });
      if (ro) ro.disconnect();
      job = null;
    }
    function correct() {
      if (!job.el.isConnected || !job.el.getClientRects().length) { stop(); return; }   // gone or hidden
      var t = job.el.getBoundingClientRect().top;
      // a scroll without wheel, touch, key or mouse events (assistive technology, find in page, a tap on the phone's
      // status bar): once settled, if the page has moved from where the job left it and the target is out of view, the
      // reader has moved on (a figure mounting above the target moves only the target; scroll anchoring moves both)
      if (job.settled && Math.abs(window.scrollY - job.y) >= 2 && (t < 0 || t > window.innerHeight)) { stop(); return; }
      var max = root.scrollHeight - window.innerHeight;
      var y = Math.max(0, Math.min(max, Math.round(window.scrollY + t - wanted(job.el))));
      if (Math.abs(y - window.scrollY) >= 2) {
        var sb = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';   // instant, whatever the stylesheet says
        window.scrollTo(0, y);
        root.style.scrollBehavior = sb;
        job.quiet = Date.now();
      }
      job.y = window.scrollY;   // where the job left the page
    }
    function tick() {
      if (!job) return;
      clearTimeout(job.timer);                                     // tick() is also called from scrollend
      var now = Date.now();
      if (now - lastScroll > 120) { correct(); if (job) job.settled = true; }   // not while a smooth scroll runs
      if (!job) return;
      if (now > job.until || (now - job.quiet > 900 && now - lastScroll > 120 && document.readyState === 'complete')) { stop(); return; }
      job.timer = setTimeout(tick, 100);
    }
    function follow(el, hash, ms) {
      stop();
      job = { el: el, hash: hash, quiet: Date.now(), until: Date.now() + ms, settled: false, timer: setTimeout(tick, 100) };
      HAND.forEach(function (t) { window.addEventListener(t, stop, { capture: true, passive: true }); });
      if (window.ResizeObserver) {
        // layout changed (a figure mounted, a font arrived): once the jump has settled, fix the position before the next paint
        ro = ro || new ResizeObserver(function () {
          if (!job) return;
          job.quiet = Date.now();
          if (job.settled && Date.now() - lastScroll > 120) correct();
        });
        ro.observe(body);
      }
    }
    function byId(hash) {
      var id = (hash || '').slice(1);
      try { id = decodeURIComponent(id); } catch (e) { /* keep raw */ }
      return id ? document.getElementById(id) : null;
    }
    window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });
    window.addEventListener('scrollend', function () { lastScroll = 0; if (job) tick(); });
    // back/forward restores its own position (Chrome also fires popstate for the jump itself: same hash)
    window.addEventListener('popstate', function () { if (job && location.hash !== job.hash) stop(); });
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !a.hash || (a.target && a.target !== '_self') || a.host !== location.host ||
          a.pathname !== location.pathname || a.search !== location.search) return;
      var el = byId(a.hash);
      if (el) follow(el, a.hash, 5000);
    });
    // a fresh load with a hash (not a reload or back/forward, where the browser restores the old position)
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (location.hash.length > 1 && !(nav && (nav.type === 'reload' || nav.type === 'back_forward'))) {
      var start = function () { var el = byId(location.hash); if (el) follow(el, location.hash, 8000); };
      if (byId(location.hash)) start(); else window.addEventListener('load', start);   // e.g. glossary entries are built later
    }
  })();

  /* ------------------------------------------------------- interactive figs */
  if (window.VizKit) window.VizKit.autoMount(document);

  /* expose for pages that render content late (glossary page) */
  window.SiteCore = {
    renderMath: function (scope) { renderMath(scope); return glueMath(scope); },
    glueMath: glueMath, setTheme: setTheme
  };
})();
