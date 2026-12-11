/*
 * VizKit — tiny shared toolkit for the interactive figures.
 *
 * Contract for a figure module (site/assets/js/viz/<id>.js):
 *
 *   VizKit.register('<id>', function mount(el, opts) {
 *     // el   : empty <div class="viz-mount"> inside <figure class="viz" data-viz="<id>">
 *     // opts : { id, track: 'graduate'|'explorer'|'', chapter, figure, dataset }
 *     const f = VizKit.frame(el, { title: '...', layout: 'side' });
 *     ... build into f.stage and f.panel ...
 *     return { destroy() {} };          // optional
 *   });
 *
 * Pages never include figure scripts directly: core.js lazy-loads
 * assets/js/viz/<id>.js when <figure class="viz" data-viz="<id>"> approaches the viewport.
 * Classic scripts only (no ES modules) so pages also work from file://.
 */
(function () {
  'use strict';

  var registry = {};
  var pending = {};          // id -> [figure elements waiting for the module]
  var loading = {};          // id -> true while the script loads
  var scriptBase = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^\/]*$/, '') : 'assets/js/';
  })();
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ DOM */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    appendChildren(n, children);
    return n;
  }
  function appendChildren(n, children) {
    if (children == null) return;
    if (!Array.isArray(children)) children = [children];
    children.forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.setAttribute('class', v);
      else n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function attrs(n, a) { for (var k in a) { if (a[k] == null) n.removeAttribute(k); else n.setAttribute(k, a[k]); } return n; }

  /* ---------------------------------------------------------------- TeX */
  function tex(src, display) {
    if (!window.katex) return escapeHtml(src);
    try {
      return window.katex.renderToString(String(src), {
        displayMode: !!display, throwOnError: true, strict: 'ignore',
        macros: Object.assign({}, window.KATEX_MACROS || {})
      });
    } catch (e) {
      console.error('[VizKit] KaTeX error in "' + src + '": ' + e.message);
      return '<span style="color:var(--series-8)">' + escapeHtml(src) + '</span>';
    }
  }
  /** Render a string that mixes text and $...$ inline math into HTML. */
  function rich(s) {
    return String(s).split(/(\$[^$]+\$)/g).map(function (part) {
      if (part.length > 1 && part[0] === '$' && part[part.length - 1] === '$') return tex(part.slice(1, -1));
      return part;   // trusted (authored) HTML
    }).join('');
  }
  function setTex(node, src, display) { node.innerHTML = tex(src, display); return node; }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ------------------------------------------------------------- colours */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function accentOf(node) {
    var host = (node && node.closest && node.closest('body')) || document.body;
    return getComputedStyle(host).getPropertyValue('--accent').trim() || cssVar('--accent');
  }
  function colors(node) {
    var s = [];
    for (var i = 1; i <= 8; i++) s.push(cssVar('--series-' + i));
    return {
      series: s,                       // categorical, fixed order — never cycle past 8
      surface: cssVar('--chart-surface'),
      ink: cssVar('--chart-ink'),
      ink2: cssVar('--chart-ink-2'),
      grid: cssVar('--chart-grid'),
      axis: cssVar('--chart-axis'),
      bg: cssVar('--bg'),
      rule: cssVar('--rule'),
      accent: accentOf(node),
      red: cssVar('--color-r'), green: cssVar('--color-g'), blue: cssVar('--color-b'),
      antired: cssVar('--color-rbar'), antigreen: cssVar('--color-gbar'), antiblue: cssVar('--color-bbar'),
      dark: document.documentElement.getAttribute('data-theme') === 'dark'
    };
  }
  function onTheme(fn) { document.addEventListener('themechange', fn); return function () { document.removeEventListener('themechange', fn); }; }
  /** rgba() from a hex/rgb colour string and alpha. */
  function alpha(color, a) {
    color = String(color).trim();
    if (color[0] === '#') {
      var h = color.slice(1);
      if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
      var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
    }
    var m = color.match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(',').map(function (x) { return x.trim(); }); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
    return color;
  }
  /** Linear interpolation between two hex colours, t in [0,1]. */
  function mix(c1, c2, t) {
    function rgb(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(function (x) { return x + x; }).join(''); return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
    var a = rgb(c1), b = rgb(c2);
    return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')';
  }

  /* --------------------------------------------------------------- frame */
  function frame(mountEl, o) {
    o = o || {};
    var root = el('div', { class: 'vk-root ' + (o.layout === 'side' ? 'side' : 'below'), role: 'group' });
    var head = null;
    if (o.title) {
      head = el('div', { class: 'vk-head' }, [
        el('div', { class: 'vk-title', html: rich(o.title) }),
        o.subtitle ? el('div', { class: 'vk-subtitle', html: rich(o.subtitle) }) : null
      ]);
      root.appendChild(head);
      root.setAttribute('aria-label', o.title.replace(/\$/g, ''));
    }
    var body = el('div', { class: 'vk-body' });
    var stage = el('div', { class: 'vk-stage' });
    var panel = el('div', { class: 'vk-panel' + (o.panelCols ? ' cols' : '') });
    body.appendChild(stage);
    if (o.panel !== false) body.appendChild(panel);
    root.appendChild(body);
    mountEl.innerHTML = '';
    mountEl.appendChild(root);
    return { root: root, head: head, body: body, stage: stage, panel: panel };
  }

  /* ------------------------------------------------------------- widgets */
  var uid = 0;
  function nextId(p) { uid += 1; return (p || 'vk') + '-' + uid; }

  /** Range slider. label may contain $TeX$. format(v) -> string (HTML allowed). */
  function slider(o) {
    var id = nextId('sl');
    var input = el('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || 'any', value: o.value });
    var out = el('output', { for: id });
    var fmtf = o.format || function (v) { return fmt(v, 3); };
    var wrap = el('label', { class: 'vk-slider', for: id }, [el('span', { class: 'vk-label', html: rich(o.label || '') }), out, input]);
    if (o.title) wrap.title = o.title;
    function show() { out.innerHTML = fmtf(+input.value); }
    input.addEventListener('input', function () { show(); if (o.onInput) o.onInput(+input.value); });
    input.addEventListener('change', function () { if (o.onChange) o.onChange(+input.value); });
    show();
    if (o.parent) o.parent.appendChild(wrap);
    return {
      el: wrap, input: input,
      get: function () { return +input.value; },
      set: function (v, silent) { input.value = v; show(); if (!silent && o.onInput) o.onInput(+input.value); },
      setRange: function (min, max, step) { input.min = min; input.max = max; if (step) input.step = step; show(); }
    };
  }
  /** Segmented control (radio-like). options: [{value, label}] (labels may contain $TeX$). */
  function segmented(o) {
    var wrap = el('div', { class: 'vk-seg', role: 'radiogroup', 'aria-label': o.ariaLabel || o.label || 'options' });
    var current = o.value;
    var buttons = o.options.map(function (opt) {
      var b = el('button', { type: 'button', 'aria-pressed': String(opt.value === current), html: rich(opt.label), title: opt.title || null });
      b.addEventListener('click', function () { set(opt.value); });
      wrap.appendChild(b);
      return b;
    });
    function set(v, silent) {
      current = v;
      o.options.forEach(function (opt, i) { buttons[i].setAttribute('aria-pressed', String(opt.value === v)); });
      if (!silent && o.onChange) o.onChange(v);
    }
    var outer = o.label ? el('div', { class: 'vk-group' }, [el('div', { class: 'vk-group-title', html: rich(o.label) }), wrap]) : wrap;
    if (o.parent) o.parent.appendChild(outer);
    return { el: outer, get: function () { return current; }, set: set };
  }
  function checkbox(o) {
    var input = el('input', { type: 'checkbox' });
    input.checked = !!o.value;
    var wrap = el('label', { class: 'vk-check' }, [input, el('span', { html: rich(o.label) })]);
    input.addEventListener('change', function () { if (o.onChange) o.onChange(input.checked); });
    if (o.parent) o.parent.appendChild(wrap);
    return { el: wrap, input: input, get: function () { return input.checked; }, set: function (v, silent) { input.checked = !!v; if (!silent && o.onChange) o.onChange(input.checked); } };
  }
  function select(o) {
    var s = el('select');
    o.options.forEach(function (opt) { var op = el('option', { value: opt.value, text: opt.label }); s.appendChild(op); });
    s.value = o.value;
    var wrap = el('label', { class: 'vk-select' }, [o.label ? el('span', { class: 'vk-group-title', html: rich(o.label) }) : null, s]);
    s.addEventListener('change', function () { if (o.onChange) o.onChange(s.value); });
    if (o.parent) o.parent.appendChild(wrap);
    return { el: wrap, select: s, get: function () { return s.value; }, set: function (v, silent) { s.value = v; if (!silent && o.onChange) o.onChange(v); } };
  }
  function button(o) {
    var b = el('button', { type: 'button', class: 'vk-btn' + (o.primary ? ' primary' : ''), html: rich(o.label), title: o.title || null });
    b.addEventListener('click', function (e) { if (o.onClick) o.onClick(e); });
    if (o.parent) o.parent.appendChild(b);
    return b;
  }
  /** Key/value readout grid. rows: [{key: 'TeX or text', id}] ; set(id, html). Keys may contain $TeX$. */
  function readout(o) {
    var wrap = el('div', { class: 'vk-readout' });
    var cells = {};
    (o.rows || []).forEach(function (r) {
      wrap.appendChild(el('div', { class: 'k', html: rich(r.key) }));
      var v = el('div', { class: 'v' });
      wrap.appendChild(v);
      cells[r.id] = v;
    });
    if (o.parent) o.parent.appendChild(wrap);
    return {
      el: wrap,
      set: function (id, html) { if (cells[id]) cells[id].innerHTML = html; },
      setTex: function (id, src) { if (cells[id]) cells[id].innerHTML = tex(src); }
    };
  }
  function group(parent, title) {
    var g = el('div', { class: 'vk-group' }, title ? [el('div', { class: 'vk-group-title', html: rich(title) })] : null);
    if (parent) parent.appendChild(g);
    return g;
  }
  function note(parent, html) { var n = el('div', { class: 'vk-note', html: rich(html) }); if (parent) parent.appendChild(n); return n; }
  function legend(parent, items) {
    // items: [{label, color, kind: 'line'|'dot'|'dash'}]
    var L = el('div', { class: 'vk-legend' });
    items.forEach(function (it) {
      var sw = el('i', { class: it.kind === 'dot' ? 'dot' : it.kind === 'dash' ? 'dash' : '' });
      sw.style.background = it.color; sw.style.color = it.color;
      L.appendChild(el('span', null, [sw, el('span', { html: rich(it.label) })]));
    });
    if (parent) parent.appendChild(L);
    return L;
  }
  function tooltip(container) {
    var t = el('div', { class: 'vk-tip', role: 'tooltip' });
    container.style.position = container.style.position || 'relative';
    container.appendChild(t);
    return {
      el: t,
      show: function (html, x, y) {
        t.innerHTML = html; t.classList.add('on');
        var cw = container.clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
        var left = x + 14, top = y - th - 10;
        if (left + tw > cw - 6) left = x - tw - 14;
        if (left < 6) left = 6;
        if (top < 6) top = y + 16;
        t.style.left = left + 'px'; t.style.top = top + 'px';
      },
      hide: function () { t.classList.remove('on'); }
    };
  }

  /* --------------------------------------------------------- canvas/svg */
  /** Responsive HiDPI canvas. o: {aspect (w/h), height (px, fixed), minHeight, maxHeight} */
  function canvas(parent, o) {
    o = o || {};
    var c = el('canvas');
    parent.appendChild(c);
    var ctx = c.getContext('2d');
    var api = { canvas: c, ctx: ctx, width: 0, height: 0, dpr: 1, _cbs: [] };
    function layout() {
      var w = Math.max(50, Math.floor(parent.clientWidth - pad(parent)));
      var h = o.height || Math.round(w / (o.aspect || 16 / 9));
      if (o.minHeight) h = Math.max(o.minHeight, h);
      if (o.maxHeight) h = Math.min(o.maxHeight, h);
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (w === api.width && h === api.height && dpr === api.dpr) return;
      api.width = w; api.height = h; api.dpr = dpr;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.style.width = w + 'px'; c.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      api._cbs.forEach(function (f) { f(w, h); });
    }
    api.onResize = function (f) { api._cbs.push(f); return api; };
    api.clear = function (fill) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, c.width, c.height); } else ctx.clearRect(0, 0, c.width, c.height);
      ctx.restore();
    };
    api.layout = layout;
    layout();
    if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(parent);
    else window.addEventListener('resize', layout);
    return api;
  }
  function pad(node) { var s = getComputedStyle(node); return (parseFloat(s.paddingLeft) || 0) + (parseFloat(s.paddingRight) || 0); }

  /**
   * SVG chart with axes, hairline grid and HTML label overlay (labels may contain $TeX$).
   * o: { aspect | height, margin:{t,r,b,l}, x:{min,max,log,label,ticks,format}, y:{...}, onResize(chart) }
   * returns { svg, plot, x(v), y(v), xInv(px), yInv(py), setX(min,max), setY(min,max), redraw(), w, h, iw, ih, labels }
   */
  function chart(parent, o) {
    o = o || {};
    var m = Object.assign({ t: 14, r: 18, b: 44, l: 58 }, o.margin || {});
    var holder = el('div', { style: { position: 'relative' } });
    parent.appendChild(holder);
    var s = svg('svg', { class: 'vk-chart', role: 'img' }, holder);
    if (o.ariaLabel) s.setAttribute('aria-label', o.ariaLabel);
    var gGrid = svg('g', { class: 'grid' }, s);
    var gAxis = svg('g', { class: 'axis' }, s);
    var defs = svg('defs', null, s);
    var clipId = nextId('clip');
    var clipRect = svg('rect', null, svg('clipPath', { id: clipId }, defs));
    var plot = svg('g', { 'clip-path': 'url(#' + clipId + ')' }, s);
    var over = svg('g', null, s);       // unclipped overlay (markers, annotations)
    var labels = el('div', { class: 'vk-label-layer' });
    holder.appendChild(labels);
    var X = Object.assign({ min: 0, max: 1, log: false }, o.x || {});
    var Y = Object.assign({ min: 0, max: 1, log: false }, o.y || {});
    var api = { svg: s, plot: plot, overlay: over, labels: labels, holder: holder, margin: m, xAxis: X, yAxis: Y };

    function scale(A, a, b) {
      if (A.log) { var l0 = Math.log10(A.min), l1 = Math.log10(A.max); return function (v) { return a + (Math.log10(v) - l0) / (l1 - l0) * (b - a); }; }
      return function (v) { return a + (v - A.min) / (A.max - A.min) * (b - a); };
    }
    function inv(A, a, b) {
      var d = (b - a) || 1;   // a zero-size plot (container not laid out yet) must not give ±Infinity
      if (A.log) { var l0 = Math.log10(A.min), l1 = Math.log10(A.max); return function (p) { return Math.pow(10, l0 + (p - a) / d * (l1 - l0)); }; }
      return function (p) { return A.min + (p - a) / d * (A.max - A.min); };
    }
    var ready = false;
    function draw() {
      var w = Math.max(120, holder.clientWidth);
      var h = o.height || Math.round(w / (o.aspect || 1.8));
      if (o.minHeight) h = Math.max(o.minHeight, h);
      if (o.maxHeight) h = Math.min(o.maxHeight, h);
      // While the container is transiently 0 px wide (lazy mounting, element screenshots, ResizeObserver passes),
      // large margins exceed the width: clamp the plot box to >= 0 so no SVG size goes negative.
      api.w = w; api.h = h; api.iw = Math.max(0, w - m.l - m.r); api.ih = Math.max(0, h - m.t - m.b);
      var pr = m.l + api.iw, pb = m.t + api.ih;   // right and bottom edges of the plot box
      s.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      s.setAttribute('width', w); s.setAttribute('height', h);
      attrs(clipRect, { x: m.l, y: m.t, width: api.iw, height: api.ih });
      api.x = scale(X, m.l, pr); api.y = scale(Y, pb, m.t);
      api.xInv = inv(X, m.l, pr); api.yInv = inv(Y, pb, m.t);
      gGrid.innerHTML = ''; gAxis.innerHTML = '';
      Array.prototype.slice.call(labels.querySelectorAll('.vk-tick,.vk-axis-label')).forEach(function (n) { n.remove(); });
      var xt = X.ticks || ticks(X), yt = Y.ticks || ticks(Y);
      xt.forEach(function (t) {
        var v = typeof t === 'object' ? t.v : t, px = api.x(v);
        if (!(px >= m.l - 0.5 && px <= pr + 0.5)) return;
        if (!(typeof t === 'object' && t.minor)) svg('line', { x1: px, x2: px, y1: m.t, y2: pb }, gGrid);
        svg('line', { x1: px, x2: px, y1: pb, y2: pb + (t.minor ? 3 : 5) }, gAxis);
        if (!(typeof t === 'object' && t.minor)) {
          var lab = el('div', { class: 'vk-tick', html: (X.format || defaultTickFormat(X))(v) });
          lab.style.left = px + 'px'; lab.style.top = (pb + 16) + 'px'; lab.style.color = 'var(--chart-ink-2)'; lab.style.fontSize = '.72rem';
          labels.appendChild(lab);
        }
      });
      yt.forEach(function (t) {
        var v = typeof t === 'object' ? t.v : t, py = api.y(v);
        if (!(py >= m.t - 0.5 && py <= pb + 0.5)) return;
        if (!(typeof t === 'object' && t.minor)) svg('line', { x1: m.l, x2: pr, y1: py, y2: py }, gGrid);
        svg('line', { x1: m.l - (t.minor ? 3 : 5), x2: m.l, y1: py, y2: py }, gAxis);
        if (!(typeof t === 'object' && t.minor)) {
          var lab = el('div', { class: 'vk-tick', html: (Y.format || defaultTickFormat(Y))(v) });
          lab.style.left = (m.l - 8) + 'px'; lab.style.top = py + 'px'; lab.style.transform = 'translate(-100%,-50%)'; lab.style.color = 'var(--chart-ink-2)'; lab.style.fontSize = '.72rem';
          labels.appendChild(lab);
        }
      });
      svg('line', { x1: m.l, x2: pr, y1: pb, y2: pb }, gAxis);
      svg('line', { x1: m.l, x2: m.l, y1: m.t, y2: pb }, gAxis);
      if (X.label) {
        var xl = el('div', { class: 'vk-axis-label', html: rich(X.label) });
        xl.style.left = (m.l + api.iw / 2) + 'px'; xl.style.top = (h - 9) + 'px';
        labels.appendChild(xl);
      }
      if (Y.label) {
        var yl = el('div', { class: 'vk-axis-label', html: rich(Y.label) });
        yl.style.left = '12px'; yl.style.top = (m.t + api.ih / 2) + 'px'; yl.style.transform = 'translate(-50%,-50%) rotate(-90deg)';
        labels.appendChild(yl);
      }
      holder.style.height = h + 'px';
      if (ready && o.onResize) o.onResize(api);
    }
    api.setX = function (min, max) { X.min = min; X.max = max; draw(); };
    api.setY = function (min, max) { Y.min = min; Y.max = max; draw(); };
    api.redraw = draw;
    /** Place an HTML label (may contain $TeX$) at data coords. Returns the node. */
    api.label = function (html, xv, yv, style) {
      var n = el('div', { html: rich(html) });
      n.style.left = api.x(xv) + 'px'; n.style.top = api.y(yv) + 'px';
      if (style) Object.assign(n.style, style);
      labels.appendChild(n);
      return n;
    };
    draw();
    ready = true;   // onResize fires only for later re-layouts, never during construction
    if (window.ResizeObserver) { var lastW = holder.clientWidth; new ResizeObserver(function () { var w = holder.clientWidth; if (Math.abs(w - lastW) > 1) { lastW = w; draw(); } }).observe(holder); }
    return api;
  }
  function defaultTickFormat(A) {
    if (A.log) return function (v) {
      var e = Math.round(Math.log10(v));
      if (Math.abs(Math.log10(v) - e) < 1e-9) {
        if (e >= -2 && e <= 3) return fmt(v, 4);
        return '10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>';
      }
      return fmt(v, 3);
    };
    return function (v) { return fmt(v, 4); };
  }
  /** Nice linear ticks or log decade ticks (with minor ticks). */
  function ticks(A, count) {
    count = count || 6;
    if (A.log) {
      var out = [], e0 = Math.floor(Math.log10(A.min)), e1 = Math.ceil(Math.log10(A.max));
      var span = e1 - e0, stepE = span > 8 ? Math.ceil(span / 8) : 1;
      for (var e = e0; e <= e1; e++) {
        if ((e - e0) % stepE === 0) out.push({ v: Math.pow(10, e) });
        if (span <= 6) for (var k = 2; k <= 9; k++) out.push({ v: k * Math.pow(10, e), minor: true });
      }
      return out.filter(function (t) { return t.v >= A.min * 0.999 && t.v <= A.max * 1.001; });
    }
    var span2 = A.max - A.min, step = niceStep(span2 / count);
    var start = Math.ceil(A.min / step - 1e-9) * step, res = [];
    for (var v = start; v <= A.max + step * 1e-9; v += step) res.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
    return res;
  }
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
  }
  /** SVG path 'd' from arrays of data points using scales; breaks at non-finite values. */
  function path(points, xs, ys) {
    var d = '', pen = false;
    for (var i = 0; i < points.length; i++) {
      var p = points[i], X = xs(p[0]), Y = ys(p[1]);
      if (!isFinite(X) || !isFinite(Y)) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + X.toFixed(2) + ',' + Y.toFixed(2);
      pen = true;
    }
    return d;
  }

  /* ---------------------------------------------------------- animation */
  /** rAF loop that only runs while `node` is on screen and the tab is visible. fn(dt seconds, t seconds). */
  function loop(node, fn) {
    var running = false, visible = true, raf = 0, last = 0, t = 0, wanted = false;
    function tick(now) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; t += dt;
      fn(dt, t);
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      var should = wanted && visible && !document.hidden;
      if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(tick); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }
    var io = null;
    if (window.IntersectionObserver) { io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { rootMargin: '100px' }); io.observe(node); }
    document.addEventListener('visibilitychange', sync);
    return {
      start: function () { wanted = true; sync(); },
      stop: function () { wanted = false; sync(); },
      /** Stop and release the observer and listener (call from a module's destroy()). */
      destroy: function () { wanted = false; sync(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', sync); },
      get running() { return running; }
    };
  }

  /* ------------------------------------------------------------------ 3D */
  /** Attach drag-to-rotate to a canvas. state: {yaw, pitch}; onChange() called on drag. */
  function drag3d(target, state, onChange, o) {
    o = o || {};
    var down = false, lx = 0, ly = 0;
    target.style.cursor = 'grab';
    target.style.touchAction = 'none';   // orbiting needs vertical drags too, so the page must not pan here
    target.addEventListener('pointerdown', function (e) { down = true; lx = e.clientX; ly = e.clientY; target.setPointerCapture(e.pointerId); target.style.cursor = 'grabbing'; });
    target.addEventListener('pointermove', function (e) {
      if (!down) return;
      state.yaw += (e.clientX - lx) * 0.008;
      state.pitch += (e.clientY - ly) * 0.008;
      var lim = o.pitchLimit == null ? 1.45 : o.pitchLimit;
      state.pitch = Math.max(-lim, Math.min(lim, state.pitch));
      lx = e.clientX; ly = e.clientY;
      if (onChange) onChange();
    });
    function up() { down = false; target.style.cursor = 'grab'; }
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }
  /**
   * Project a 3D point (z up) to screen. cam: {yaw, pitch, dist, scale, cx, cy}.
   * Returns {x, y, depth} — larger depth = farther from viewer.
   * Sign convention: pitch < 0 looks DOWN onto the xy-plane (eye above it); pitch > 0 looks from below.
   * drag3d increases pitch when dragging downward, i.e. it tilts the scene away from the viewer.
   */
  function project(p, cam) {
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var x1 = cy * p[0] - sy * p[1], y1 = sy * p[0] + cy * p[1], z1 = p[2];
    var depth = cp * y1 + sp * z1;          // toward/away from viewer
    var up = -sp * y1 + cp * z1;
    var d = cam.dist || 8, f = d / (d + depth);
    return { x: cam.cx + x1 * cam.scale * f, y: cam.cy - up * cam.scale * f, depth: depth };
  }

  /* ---------------------------------------------------------------- math */
  var m3 = {
    mul: function (A, B) { var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; },
    apply: function (A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; },
    transpose: function (A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; },
    identity: function () { return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; },
    /** Rodrigues rotation matrix for unit axis n and angle th. */
    axisAngle: function (n, th) {
      var c = Math.cos(th), s = Math.sin(th), t = 1 - c, x = n[0], y = n[1], z = n[2];
      return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
    },
    /** Axis-angle (n, th in [0, pi]) of a rotation matrix. */
    toAxisAngle: function (R) {
      var c = Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)), th = Math.acos(c);
      var x = R[2][1] - R[1][2], y = R[0][2] - R[2][0], z = R[1][0] - R[0][1], n = Math.hypot(x, y, z);
      if (n < 1e-12) {
        if (th < 1e-6) return { axis: [0, 0, 1], angle: 0 };
        var xx = Math.sqrt(Math.max(0, (R[0][0] + 1) / 2)), yy = Math.sqrt(Math.max(0, (R[1][1] + 1) / 2)), zz = Math.sqrt(Math.max(0, (R[2][2] + 1) / 2));
        if (R[0][1] < 0) yy = -yy; if (R[0][2] < 0) zz = -zz;
        return { axis: [xx, yy, zz], angle: th };
      }
      return { axis: [x / n, y / n, z / n], angle: th };
    }
  };
  var vec = {
    add: function (a, b) { return a.map(function (v, i) { return v + b[i]; }); },
    sub: function (a, b) { return a.map(function (v, i) { return v - b[i]; }); },
    scale: function (a, s) { return a.map(function (v) { return v * s; }); },
    dot: function (a, b) { return a.reduce(function (s, v, i) { return s + v * b[i]; }, 0); },
    cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
    norm: function (a) { return Math.sqrt(vec.dot(a, a)); },
    unit: function (a) { var n = vec.norm(a) || 1; return vec.scale(a, 1 / n); }
  };
  /** Complex numbers as [re, im]; complex matrices as arrays of rows of [re, im]. */
  var cx = {
    c: function (re, im) { return [re, im || 0]; },
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1]]; },
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1]]; },
    mul: function (a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; },
    scale: function (a, s) { return [a[0] * s, a[1] * s]; },
    conj: function (a) { return [a[0], -a[1]]; },
    abs: function (a) { return Math.hypot(a[0], a[1]); },
    arg: function (a) { return Math.atan2(a[1], a[0]); },
    exp: function (a) { var r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; },
    mmul: function (A, B) {
      var n = A.length, p = B[0].length, q = B.length, C = [];
      for (var i = 0; i < n; i++) { C.push([]); for (var j = 0; j < p; j++) { var s = [0, 0]; for (var k = 0; k < q; k++) s = cx.add(s, cx.mul(A[i][k], B[k][j])); C[i].push(s); } }
      return C;
    },
    madd: function (A, B) { return A.map(function (r, i) { return r.map(function (z, j) { return cx.add(z, B[i][j]); }); }); },
    msub: function (A, B) { return A.map(function (r, i) { return r.map(function (z, j) { return cx.sub(z, B[i][j]); }); }); },
    mscale: function (A, s) { return A.map(function (r) { return r.map(function (z) { return typeof s === 'number' ? cx.scale(z, s) : cx.mul(z, s); }); }); },
    dagger: function (A) { return A[0].map(function (_, j) { return A.map(function (r) { return cx.conj(r[j]); }); }); },
    trace: function (A) { return A.reduce(function (s, r, i) { return cx.add(s, r[i]); }, [0, 0]); },
    comm: function (A, B) { return cx.msub(cx.mmul(A, B), cx.mmul(B, A)); },
    fromReal: function (R) { return R.map(function (r) { return r.map(function (v) { return [v, 0]; }); }); }
  };

  /* ---------------------------------------------------------- formatting */
  /** Format a number with up to `sig` significant digits, typographic minus, no trailing zeros. */
  function fmt(v, sig, opts) {
    if (v == null || !isFinite(v)) return '—';
    sig = sig || 3;
    if (v === 0) return '0';
    var a = Math.abs(v), s;
    if (a >= 1e5 || a < 1e-3) {
      var e = Math.floor(Math.log10(a)), mant = v / Math.pow(10, e);
      s = (+mant.toPrecision(sig)).toString() + '×10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>';
    } else {
      s = (+v.toPrecision(sig)).toString();
      if (opts && opts.fixed != null) s = v.toFixed(opts.fixed);
    }
    return s.replace(/^-/, '−');
  }
  function fixed(v, d) { if (v == null || !isFinite(v)) return '—'; return v.toFixed(d).replace(/^-/, '−'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function linspace(a, b, n) { var r = []; for (var i = 0; i < n; i++) r.push(a + (b - a) * i / (n - 1)); return r; }
  function logspace(a, b, n) { var la = Math.log10(a), lb = Math.log10(b); return linspace(la, lb, n).map(function (v) { return Math.pow(10, v); }); }

  /* ------------------------------------------------------- module loading */
  function register(id, mountFn) {
    registry[id] = mountFn;
    var waiting = pending[id] || [];
    delete pending[id];
    waiting.forEach(mountFigure);
  }
  function ensureMountEl(fig) {
    var m = fig.querySelector(':scope > .viz-mount');
    if (!m) {
      m = el('div', { class: 'viz-mount' });
      var cap = fig.querySelector(':scope > figcaption');
      fig.insertBefore(m, cap || null);
    }
    return m;
  }
  function mountFigure(fig) {
    if (fig.__vkMounted) return;
    var id = fig.getAttribute('data-viz');
    var fn = registry[id];
    if (!fn) return;
    fig.__vkMounted = true;
    var m = ensureMountEl(fig);
    m.innerHTML = '';
    try {
      var api = fn(m, {
        id: id,
        track: document.body.getAttribute('data-track') || '',
        chapter: document.body.getAttribute('data-chapter') || '',
        figure: fig,
        dataset: Object.assign({}, fig.dataset)
      });
      fig.__vkApi = api || null;
      fig.classList.add('viz-ready');
    } catch (e) {
      console.error('[VizKit] failed to mount "' + id + '":', e);
      m.innerHTML = '<div class="viz-error">This interactive figure failed to load (' + escapeHtml(e.message) + ').</div>';
    }
  }
  function load(id) {
    if (registry[id] || loading[id]) return;
    loading[id] = true;
    var s = document.createElement('script');
    s.src = scriptBase + 'viz/' + id + '.js';
    s.async = true;
    s.onerror = function () {
      console.error('[VizKit] could not load module ' + s.src);
      (pending[id] || []).forEach(function (fig) {
        ensureMountEl(fig).innerHTML = '<div class="viz-error">Interactive figure “' + escapeHtml(id) + '” could not be loaded.</div>';
      });
    };
    document.head.appendChild(s);
  }
  function request(fig) {
    var id = fig.getAttribute('data-viz');
    if (!id) return;
    if (registry[id]) { mountFigure(fig); return; }
    (pending[id] = pending[id] || []).push(fig);
    load(id);
  }
  /** Find figure.viz[data-viz] under scope and lazy-mount each when near the viewport. */
  function autoMount(scope) {
    var figs = Array.prototype.slice.call((scope || document).querySelectorAll('figure.viz[data-viz]'));
    figs.forEach(function (fig) {
      var m = ensureMountEl(fig);
      if (!m.firstChild) m.innerHTML = '<div class="viz-loading">Loading interactive figure…</div>';
    });
    if (!('IntersectionObserver' in window)) { figs.forEach(request); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); request(en.target); } });
    }, { rootMargin: '900px 0px' });
    figs.forEach(function (f) { io.observe(f); });
  }

  window.VizKit = {
    register: register, autoMount: autoMount, mountFigure: mountFigure, load: load,
    el: el, svg: svg, attrs: attrs, tex: tex, rich: rich, setTex: setTex, escapeHtml: escapeHtml,
    colors: colors, onTheme: onTheme, alpha: alpha, mix: mix,
    frame: frame, slider: slider, segmented: segmented, checkbox: checkbox, select: select, button: button,
    readout: readout, group: group, note: note, legend: legend, tooltip: tooltip,
    canvas: canvas, chart: chart, ticks: ticks, path: path,
    loop: loop, drag3d: drag3d, project: project,
    m3: m3, vec: vec, cx: cx,
    fmt: fmt, fixed: fixed, clamp: clamp, lerp: lerp, linspace: linspace, logspace: logspace,
    get reducedMotion() { return reducedMotion; },
    get registry() { return registry; }
  };
})();
