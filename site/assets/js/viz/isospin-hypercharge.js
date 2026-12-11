/* isospin-hypercharge — Electroweak quantum numbers in the (T³, Y) plane (Electroweak §6).
 *
 * Convention Q = T³ + Y (toggle: Q = T³ + Y/2 doubles every Y and relabels the axis).
 * Quantum numbers are stored exactly as integers t2 = 2T³ and y6 = 6Y, so 6Q = 3·t2 + y6.
 * One generation:  Q_L (3,2)_{1/6} = (u_L, d_L),  u_R (3,1)_{2/3},  d_R (3,1)_{−1/3},
 *                  L_L (1,2)_{−1/2} = (ν_L, e_L),  e_R (1,1)_{−1};   optional ν_R (1,1)_0.
 * Conjugate fields flip every charge and the chirality: (u_R)^c ≡ u^c is left-handed in (3̄,1)_{−2/3}.
 * Higgs Φ = (φ⁺, φ⁰) in (1,2)_{1/2} (conjugate Φ̃ = iσ²Φ* in (1,2)_{−1/2}); W^a in (1,3)_0, B in (1,1)_0.
 */
VizKit.register('isospin-hypercharge', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var dataset = opts.dataset || {};

  /* ------------------------------------------------------------ exact fractions */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  /** TeX for n/d: 0, ±1, ±\tfrac{a}{b}. */
  function fracTeX(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    var sg = n < 0 ? '-' : '';
    n = Math.abs(n);
    return d === 1 ? sg + n : sg + '\\tfrac{' + n + '}{' + d + '}';
  }
  /** n/d as an inline subscript ("1/6", "-1/3", "0"). */
  function fracSub(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    return (n < 0 ? '-' : '') + Math.abs(n) + (d === 1 ? '' : '/' + d);
  }
  function signed(tex) { return tex[0] === '-' || tex === '0' ? tex : '+' + tex; }

  /* ------------------------------------------------------------ field content */
  var GEN = [
    { u: 'u', d: 'd', l: 'e', nuL: '\\nu_{eL}', nuR: '\\nu_{eR}', nuc: '\\nu_e^{c}', nm: ['up', 'down', 'electron neutrino', 'electron'] },
    { u: 'c', d: 's', l: '\\mu', nuL: '\\nu_{\\mu L}', nuR: '\\nu_{\\mu R}', nuc: '\\nu_\\mu^{c}', nm: ['charm', 'strange', 'muon neutrino', 'muon'] },
    { u: 't', d: 'b', l: '\\tau', nuL: '\\nu_{\\tau L}', nuR: '\\nu_{\\tau R}', nuc: '\\nu_\\tau^{c}', nm: ['top', 'bottom', 'tau neutrino', 'tau'] }
  ];
  // kind: q (quark) | l (lepton) | h (Higgs) | v (gauge boson);  ch: L | R | S (scalar) | V (vector)
  // rep: [SU(3) TeX, SU(2) TeX];  dbl: doublet id (members are joined by a segment)
  function fields(s) {
    var G = GEN[s.gen], out = [];
    function add(o) { out.push(o); }
    add({ id: 'uL', tex: G.u + '_L', kind: 'q', ch: 'L', t2: 1, y6: 1, rep: ['\\rep3', '\\rep2'], dbl: 'Q', desc: G.nm[0] + ' quark, left-handed' });
    add({ id: 'dL', tex: G.d + '_L', kind: 'q', ch: 'L', t2: -1, y6: 1, rep: ['\\rep3', '\\rep2'], dbl: 'Q', desc: G.nm[1] + ' quark, left-handed' });
    add({ id: 'uR', tex: G.u + '_R', kind: 'q', ch: 'R', t2: 0, y6: 4, rep: ['\\rep3', '\\rep1'], desc: G.nm[0] + ' quark, right-handed' });
    add({ id: 'dR', tex: G.d + '_R', kind: 'q', ch: 'R', t2: 0, y6: -2, rep: ['\\rep3', '\\rep1'], desc: G.nm[1] + ' quark, right-handed' });
    add({ id: 'nL', tex: G.nuL, kind: 'l', ch: 'L', t2: 1, y6: -3, rep: ['\\rep1', '\\rep2'], dbl: 'L', desc: G.nm[2] + ', left-handed' });
    add({ id: 'eL', tex: G.l + '_L', kind: 'l', ch: 'L', t2: -1, y6: -3, rep: ['\\rep1', '\\rep2'], dbl: 'L', desc: G.nm[3] + ', left-handed' });
    add({ id: 'eR', tex: G.l + '_R', kind: 'l', ch: 'R', t2: 0, y6: -6, rep: ['\\rep1', '\\rep1'], desc: G.nm[3] + ', right-handed' });
    if (s.nuR) add({ id: 'nR', tex: G.nuR, kind: 'l', ch: 'R', t2: 0, y6: 0, rep: ['\\rep1', '\\rep1'], sterile: true, desc: G.nm[2] + ', right-handed (not in the minimal SM: carries no gauge charge)' });
    if (s.anti) {
      add({ id: 'uLc', tex: '(' + G.u + '_L)^c', kind: 'q', ch: 'R', t2: -1, y6: -1, rep: ['\\crep3', '\\rep2'], dbl: 'Qc', desc: 'anti-' + G.nm[0] + ' quark, right-handed: conjugate of $' + G.u + '_L$' });
      add({ id: 'dLc', tex: '(' + G.d + '_L)^c', kind: 'q', ch: 'R', t2: 1, y6: -1, rep: ['\\crep3', '\\rep2'], dbl: 'Qc', desc: 'anti-' + G.nm[1] + ' quark, right-handed: conjugate of $' + G.d + '_L$' });
      add({ id: 'uc', tex: G.u + '^c', kind: 'q', ch: 'L', t2: 0, y6: -4, rep: ['\\crep3', '\\rep1'], desc: 'anti-' + G.nm[0] + ' quark, left-handed: $' + G.u + '^c\\equiv(' + G.u + '_R)^c$' });
      add({ id: 'dc', tex: G.d + '^c', kind: 'q', ch: 'L', t2: 0, y6: 2, rep: ['\\crep3', '\\rep1'], desc: 'anti-' + G.nm[1] + ' quark, left-handed: $' + G.d + '^c\\equiv(' + G.d + '_R)^c$' });
      add({ id: 'nLc', tex: '(' + G.nuL + ')^c', kind: 'l', ch: 'R', t2: -1, y6: 3, rep: ['\\rep1', '\\rep2'], dbl: 'Lc', desc: 'anti-' + G.nm[2] + ', right-handed: conjugate of $' + G.nuL + '$' });
      add({ id: 'eLc', tex: '(' + G.l + '_L)^c', kind: 'l', ch: 'R', t2: 1, y6: 3, rep: ['\\rep1', '\\rep2'], dbl: 'Lc', desc: 'anti-' + G.nm[3] + ' (charge $+1$), right-handed: conjugate of $' + G.l + '_L$' });
      add({ id: 'ec', tex: G.l + '^c', kind: 'l', ch: 'L', t2: 0, y6: 6, rep: ['\\rep1', '\\rep1'], desc: 'anti-' + G.nm[3] + ' (charge $+1$), left-handed: $' + G.l + '^c\\equiv(' + G.l + '_R)^c$' });
      if (s.nuR) add({ id: 'nc', tex: G.nuc, kind: 'l', ch: 'L', t2: 0, y6: 0, rep: ['\\rep1', '\\rep1'], sterile: true, desc: 'conjugate of $' + G.nuR + '$, left-handed (not in the minimal SM)' });
    }
    if (s.higgs) {
      add({ id: 'hp', tex: '\\phi^+', kind: 'h', ch: 'S', t2: 1, y6: 3, rep: ['\\rep1', '\\rep2'], dbl: 'H', desc: 'Higgs doublet $\\Phi$, charged component' });
      add({ id: 'h0', tex: '\\phi^0', kind: 'h', ch: 'S', t2: -1, y6: 3, rep: ['\\rep1', '\\rep2'], dbl: 'H', desc: 'Higgs doublet $\\Phi$, neutral component: its vacuum value $\\langle\\phi^0\\rangle=v/\\sqrt2$ has $Q=0$, so $\\U(1)_{\\rm em}$ survives' });
      if (s.anti) {
        add({ id: 'h0c', tex: '\\phi^{0*}', kind: 'h', ch: 'S', t2: 1, y6: -3, rep: ['\\rep1', '\\rep2'], dbl: 'Hc', desc: 'conjugate doublet $\\tilde\\Phi=\\ii\\sigma^2\\Phi^*=(\\phi^{0*},-\\phi^-)$, upper component' });
        add({ id: 'hm', tex: '\\phi^-', kind: 'h', ch: 'S', t2: -1, y6: -3, rep: ['\\rep1', '\\rep2'], dbl: 'Hc', desc: 'conjugate doublet $\\tilde\\Phi=\\ii\\sigma^2\\Phi^*=(\\phi^{0*},-\\phi^-)$, lower component' });
      }
    }
    if (s.bosons) {
      add({ id: 'Wp', tex: 'W^+', kind: 'v', ch: 'V', t2: 2, y6: 0, rep: ['\\rep1', '\\rep3'], desc: '$W^\\pm=(W^1\\mp\\ii W^2)/\\sqrt2$: raises $T^3$ by one unit' });
      add({ id: 'Wm', tex: 'W^-', kind: 'v', ch: 'V', t2: -2, y6: 0, rep: ['\\rep1', '\\rep3'], desc: '$W^\\pm=(W^1\\mp\\ii W^2)/\\sqrt2$: lowers $T^3$ by one unit' });
      add({ id: 'W3', tex: 'W^3', kind: 'v', ch: 'V', t2: 0, y6: 0, rep: ['\\rep1', '\\rep3'], desc: 'neutral member of the $\\SU(2)$ triplet' });
      add({ id: 'B', tex: 'B', kind: 'v', ch: 'V', t2: 0, y6: 0, rep: ['\\rep1', '\\rep1'], desc: 'hypercharge gauge boson; $\\gamma$ and $Z$ are rotations of $(W^3,B)$' });
    }
    return out;
  }

  var st = { gen: 0, anti: false, higgs: false, bosons: false, nuR: false, half: false };
  var pre = String(dataset.preset || '').toLowerCase();
  if (pre === 'all') { st.anti = st.higgs = st.bosons = true; }
  if (pre === 'higgs') st.higgs = true;
  if (pre === 'bosons') st.bosons = true;
  if (pre === 'anti') st.anti = true;
  if (pre === 'half') st.half = true;

  /* ------------------------------------------------------------ frame */
  function convTeX() { return st.half ? 'Q=T^3+Y/2' : 'Q=T^3+Y'; }
  function subtitleHTML() { return K.rich('weak isospin $T^3$ and hypercharge $Y$ of one generation; diagonals: constant $' + convTeX() + '$'); }
  var f = K.frame(el, {
    title: 'Electroweak quantum numbers',
    subtitle: 'weak isospin $T^3$ and hypercharge $Y$ of one generation; diagonals: constant $' + convTeX() + '$',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }
  var subEl = f.head ? f.head.querySelector('.vk-subtitle') : null;

  var box = K.el('div', { style: { position: 'relative', maxWidth: '660px', margin: '0 auto' } });
  f.stage.appendChild(box);
  var XT = [-1, -0.5, 0, 0.5, 1];
  var YT6 = [-6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6];        // 6Y values of the ticks (the values that occur)
  function yTicks() { return YT6.map(function (k) { return k / 6; }); }
  function fracTxt(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    return (n < 0 ? '−' : '') + Math.abs(n) + (d === 1 ? '' : '/' + d);
  }
  function fmtX(v) { return fracTxt(Math.round(v * 2), 2); }
  function fmtY(v) { var k = Math.round(v * 6); return st.half ? fracTxt(2 * k, 6) : fracTxt(k, 6); }
  function yLabel() { return st.half ? '$Y$ (convention $Q=T^3+Y/2$)' : '$Y$ (convention $Q=T^3+Y$)'; }
  function wantAspect(w) { return w < 480 ? 0.8 : 1; }      // taller plot on phones: the Y levels are only 1/6 apart
  var CO = {
    aspect: wantAspect(box.clientWidth || 600), minHeight: 300,
    margin: { t: 16, r: 16, b: 56, l: 56 },
    x: { min: -1.2, max: 1.2, ticks: XT, format: fmtX, label: '$T^3$ (weak isospin)' },
    y: { min: -1.2, max: 1.2, ticks: yTicks(), format: fmtY, label: yLabel() },
    ariaLabel: 'Fermions of one generation in the plane of weak isospin and hypercharge',
    onResize: function () {
      if (!(C.w > 0)) return;
      var a = wantAspect(C.w);
      if (a !== CO.aspect) { CO.aspect = a; C.redraw(); return; }
      render();
    }
  };
  var C = K.chart(box, CO);
  C.svg.style.touchAction = 'manipulation';     // taps select a point; swipes in any direction scroll the page

  var gQ = K.svg('g', null, C.plot);
  var gAxes = K.svg('g', null, C.plot);
  var gSeg = K.svg('g', null, C.overlay);
  var gHi = K.svg('g', null, C.overlay);
  var gMk = K.svg('g', null, C.overlay);
  var labNodes = [];
  var tip = K.tooltip(box);

  /* ------------------------------------------------------------ colours */
  var COL;
  function readColors() {
    var c = K.colors(el);
    COL = c;
    COL.kind = { q: c.series[0], l: c.series[2], h: c.series[1], v: c.series[6] };
  }
  readColors();

  /* ------------------------------------------------------------ geometry helpers */
  function X(t2) { return C.x(t2 / 2); }
  function Y(y6) { return C.y(y6 / 6); }
  var Q6 = [-6, -4, -2, 0, 2, 4, 6];             // 6Q of the drawn diagonals
  function qLine(q6) {                          // Y = Q − T³ clipped to the plot box
    var q = q6 / 6, ta = Math.max(-1.2, q - 1.2), tb = Math.min(1.2, q + 1.2);
    return [[ta, q - ta], [tb, q - tb]];
  }
  /** size (outer radius in px) of an item's marker */
  function size(it) {
    if (it.sterile) return it.ch === 'L' ? 17 : 12.5;
    return { q: 6.5, l: 7, h: 10.5, v: 10 }[it.kind];
  }
  function starPts(x, y, ro, ri) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; p.push((x + r * Math.cos(a)).toFixed(2) + ',' + (y + r * Math.sin(a)).toFixed(2)); }
    return p.join(' ');
  }
  function drawMarker(g, it, x, y) {
    var c = COL.kind[it.kind], s = size(it), A;
    if (it.sterile) {
      A = { cx: x, cy: y, r: s, fill: it.ch === 'L' ? K.alpha(c, COL.dark ? 0.22 : 0.16) : 'none', stroke: c, 'stroke-width': 1.8, 'stroke-dasharray': '4 3' };
      return K.svg('circle', A, g);
    }
    var filled = it.ch === 'L';
    var paint = it.ch === 'S' ? { fill: K.alpha(c, COL.dark ? 0.3 : 0.22), stroke: c, 'stroke-width': 2 }
      : it.ch === 'V' ? { fill: c, stroke: COL.surface, 'stroke-width': 1.5 }
      : filled ? { fill: c, stroke: COL.surface, 'stroke-width': 2 } : { fill: COL.surface, stroke: c, 'stroke-width': 2.5 };
    if (it.kind === 'l') return K.svg('circle', Object.assign({ cx: x, cy: y, r: s }, paint), g);
    if (it.kind === 'q') return K.svg('rect', Object.assign({ x: x - s, y: y - s, width: 2 * s, height: 2 * s, rx: 1.5 }, paint), g);
    if (it.kind === 'h') return K.svg('polygon', Object.assign({ points: [x, y - s, x + s, y, x, y + s, x - s, y].join(' ') }, paint), g);
    return K.svg('polygon', Object.assign({ points: starPts(x, y, s, s * 0.45) }, paint), g);
  }
  function arrowHead(g, x0, y0, x1, y1, sz, col) {
    var a = Math.atan2(y1 - y0, x1 - x0);
    var p = [x1, y1, x1 - sz * Math.cos(a - 0.45), y1 - sz * Math.sin(a - 0.45), x1 - sz * Math.cos(a + 0.45), y1 - sz * Math.sin(a + 0.45)];
    return K.svg('polygon', { points: p.map(function (v) { return v.toFixed(2); }).join(' '), fill: col }, g);
  }
  function addLabel(html, x, y, tr, style) {
    var n = K.el('div', { html: K.rich(html) });
    Object.assign(n.style, { left: x + 'px', top: y + 'px', transform: tr || 'translate(-50%,-50%)' }, style || {});
    C.labels.appendChild(n);
    labNodes.push(n);
    return n;
  }

  /* ------------------------------------------------------------ rendering */
  var groups = [];          // [{key, t2, y6, items, x, y, r}]
  var hoverKey = null, selKey = null;

  function build() {
    var items = fields(st), map = {};
    groups = [];
    items.forEach(function (it) {
      var k = it.t2 + ',' + it.y6;
      if (!map[k]) { map[k] = { key: k, t2: it.t2, y6: it.y6, items: [] }; groups.push(map[k]); }
      map[k].items.push(it);
    });
    groups.forEach(function (g) {
      g.items.sort(function (a, b) { return size(b) - size(a); });
      g.r = size(g.items[0]);
    });
    return items;
  }

  function render() {
    var items = build(), c = COL, narrow = C.iw < 380;
    gQ.innerHTML = ''; gAxes.innerHTML = ''; gSeg.innerHTML = ''; gMk.innerHTML = ''; gHi.innerHTML = '';
    labNodes.forEach(function (n) { n.remove(); });
    labNodes = [];
    qLabels = {};

    // diagonals of constant Q (their labels are placed last, clear of the points and names)
    Q6.forEach(function (q6) {
      var L = qLine(q6);
      K.svg('line', { x1: C.x(L[0][0]), y1: C.y(L[0][1]), x2: C.x(L[1][0]), y2: C.y(L[1][1]), stroke: K.alpha(c.ink2, c.dark ? 0.55 : 0.5), 'stroke-width': 1, 'stroke-dasharray': '5 4', 'data-q': q6 }, gQ);
    });
    // T³ = 0 and Y = 0 axes
    K.svg('line', { x1: C.x(-1.2), x2: C.x(1.2), y1: C.y(0), y2: C.y(0), stroke: c.axis, 'stroke-width': 1 }, gAxes);
    K.svg('line', { x1: C.x(0), x2: C.x(0), y1: C.y(-1.2), y2: C.y(1.2), stroke: c.axis, 'stroke-width': 1 }, gAxes);

    // SU(2) doublets: members joined by a double-headed arrow (the W± ladder)
    var dbl = {};
    segRects = [];
    items.forEach(function (it) { if (it.dbl) (dbl[it.dbl] = dbl[it.dbl] || []).push(it); });
    Object.keys(dbl).forEach(function (id) {
      var m = dbl[id];
      if (m.length !== 2) return;
      var a = m[0].t2 < m[1].t2 ? m[0] : m[1], b = a === m[0] ? m[1] : m[0];
      var ga = groups.filter(function (g) { return g.key === a.t2 + ',' + a.y6; })[0];
      var gb = groups.filter(function (g) { return g.key === b.t2 + ',' + b.y6; })[0];
      var y = Y(a.y6), x0 = X(a.t2) + ga.r + 5, x1 = X(b.t2) - gb.r - 5;
      K.svg('line', { x1: x0 + 4, x2: x1 - 4, y1: y, y2: y, stroke: c.ink2, 'stroke-width': 1.4 }, gSeg);
      arrowHead(gSeg, x0 + 10, y, x0, y, 6, c.ink2);
      arrowHead(gSeg, x1 - 10, y, x1, y, 6, c.ink2);
      segRects.push({ l: x0, t: y - 4, r: x1, b: y + 4 });
    });
    if (dbl.Q && dbl.Q.length === 2 && !narrow) {
      addLabel('$W^\\pm$ shifts $T^3$ by $\\pm1$', C.x(0), Y(1) - 13, 'translate(-50%,-50%)',
        { fontSize: '.7rem', color: 'var(--chart-ink-2)', background: K.alpha(c.surface, 0.88), padding: '0 3px', borderRadius: '4px' });
    }

    // markers and one label per position
    groups.forEach(function (g) {
      g.x = X(g.t2); g.y = Y(g.y6);
      g.items.forEach(function (it) { drawMarker(gMk, it, g.x, g.y); });
      var names = g.items.slice().sort(order).map(function (it) { return it.tex; }), txt;
      if (names.length > 2) txt = '$' + names.slice(-2).join(',\\ ') + '$<br>$' + names.slice(0, -2).join(',\\ ') + '$';   // bosons first line
      else txt = '$' + names.join(',\\ ') + '$';
      var p = labelPos(g);
      addLabel(txt, g.x + p.dx, g.y + p.dy, p.tr, { fontSize: narrow ? '.72rem' : '.8rem', lineHeight: '1.2', color: 'var(--chart-ink)', background: K.alpha(c.surface, 0.8), padding: '0 2px', borderRadius: '4px' });
    });
    placeQLabels(narrow);
    drawHighlight();
    updateInfo();
  }

  /* Q labels sit ON their diagonal (rotated with it, on a small pill that interrupts the dashes), as close to the
     lower-right end as possible without touching a marker, a name or another label. */
  var qLabels = {}, segRects = [];
  function placeQLabels(narrow) {
    // obstacles: marker discs, name boxes and doublet arrows (rects), and the Q labels already placed (capsules)
    var base = C.labels.getBoundingClientRect(), discs = [], rects = segRects.slice(), caps = [];
    groups.forEach(function (g) { discs.push([g.x, g.y, g.r]); });
    labNodes.forEach(function (n) { var r = n.getBoundingClientRect(); rects.push({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top }); });
    function segDist(px, py, ax, ay, bx, by) {
      var vx = bx - ax, vy = by - ay, t = K.clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
      return Math.hypot(px - ax - t * vx, py - ay - t * vy);
    }
    // A rotated label ≈ a capsule: the segment A–B along the diagonal, thickened by its half-height rho (+3 px for the
    // corners of the real box). cost() counts what it would cover: markers weigh most, then other Q labels, then names.
    function cost(ax, ay, bx, by, rho) {
      var i, k, c = 0;
      for (i = 0; i < discs.length; i++) if (segDist(discs[i][0], discs[i][1], ax, ay, bx, by) < discs[i][2] + rho + 3) c += 4;
      for (i = 0; i < caps.length; i++) for (k = 0; k <= 8; k++) {
        var cx = caps[i][0] + (caps[i][2] - caps[i][0]) * k / 8, cy = caps[i][1] + (caps[i][3] - caps[i][1]) * k / 8;
        if (segDist(cx, cy, ax, ay, bx, by) < caps[i][4] + rho + 2) { c += 2; break; }
      }
      for (i = 0; i < rects.length; i++) for (k = 0; k <= 10; k++) {
        var px = ax + (bx - ax) * k / 10, py = ay + (by - ay) * k / 10;
        var R = rects[i], dx = Math.max(R.l - px, 0, px - R.r), dy = Math.max(R.t - py, 0, py - R.b);
        if (Math.hypot(dx, dy) < rho + 3) { c += 1; break; }
      }
      return c;
    }
    var m = C.margin;
    function insidePlot(cx, cy, w, h) { var e = (w + h) / (2 * Math.SQRT2); return cx - e >= m.l && cx + e <= C.w - m.r && cy - e >= m.t && cy + e <= C.h - m.b; }
    Q6.forEach(function (q6) {
      var L = qLine(q6), sx = C.x(L[0][0]), sy = C.y(L[0][1]), ex = C.x(L[1][0]), ey = C.y(L[1][1]);
      var len = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / len, uy = (ey - sy) / len, nx = -uy, ny = ux;
      var n = K.el('div', { html: K.tex('Q=' + fracSub(q6, 6)) });
      Object.assign(n.style, { left: '0px', top: '0px', fontSize: narrow ? '.66rem' : '.72rem', color: 'var(--chart-ink-2)', background: K.alpha(COL.surface, 0.92), padding: '0 3px', borderRadius: '4px', lineHeight: '1.25' });
      C.labels.appendChild(n);
      labNodes.push(n);
      var w = n.offsetWidth, h = n.offsetHeight, rho = h / 2, half = Math.max(0, w / 2 - rho), best = null, bestCost = 1e9;
      // walk up the diagonal from its lower-right end: first on the line, then just beside it; else the least-covering spot
      [0, rho + 5, -(rho + 5)].some(function (o, oi) {
        for (var d = w / 2 + 5; d <= len - w / 2 - 5; d += 4) {
          var cx = ex - d * ux + o * nx, cy = ey - d * uy + o * ny;
          if (oi && !insidePlot(cx, cy, w, h)) continue;
          var k = cost(cx - half * ux, cy - half * uy, cx + half * ux, cy + half * uy, rho);
          if (k < bestCost) { bestCost = k; best = [cx, cy]; }
          if (k === 0) return true;
        }
        return false;
      });
      if (!best) best = [ex - (w / 2 + 5) * ux, ey - (w / 2 + 5) * uy];
      n.style.left = best[0] + 'px'; n.style.top = best[1] + 'px';
      n.style.transform = 'translate(-50%,-50%) rotate(' + (Math.atan2(uy, ux) * 180 / Math.PI).toFixed(1) + 'deg)';
      qLabels[q6] = n;
      caps.push([best[0] - half * ux, best[1] - half * uy, best[0] + half * ux, best[1] + half * uy, rho]);
    });
  }
  // label order inside a group: fermions before bosons, particles before conjugates
  var ORDER = { uL: 1, dL: 2, uR: 3, dR: 4, nL: 5, eL: 6, eR: 7, nR: 8, uLc: 9, dLc: 10, uc: 11, dc: 12, nLc: 13, eLc: 14, ec: 15, nc: 16, hp: 17, h0: 18, h0c: 19, hm: 20, Wp: 21, Wm: 22, W3: 23, B: 24 };
  function order(a, b) { return ORDER[a.id] - ORDER[b.id]; }
  function labelPos(g) {
    var gap = g.r + 7;
    if (g.t2 === 1) return { dx: gap, dy: 0, tr: 'translate(0,-50%)' };
    if (g.t2 === -1) return { dx: -gap, dy: 0, tr: 'translate(-100%,-50%)' };
    if (g.t2 === 2 || g.t2 === -2) return { dx: 0, dy: -(gap - 1), tr: 'translate(-50%,-100%)' };   // W±: above the star (below it collides with the conjugate quarks' names on phones)
    return { dx: gap, dy: 0, tr: 'translate(0,-50%)' };
  }

  /* ------------------------------------------------------------ hover / selection */
  function groupBy(key) { for (var i = 0; i < groups.length; i++) if (groups[i].key === key) return groups[i]; return null; }
  function drawHighlight() {
    gHi.innerHTML = '';
    Array.prototype.forEach.call(gQ.querySelectorAll('line'), function (n) { n.setAttribute('stroke-width', 1); n.setAttribute('stroke', K.alpha(COL.ink2, COL.dark ? 0.55 : 0.5)); });
    Object.keys(qLabels).forEach(function (k) { qLabels[k].style.color = 'var(--chart-ink-2)'; qLabels[k].style.fontWeight = ''; });
    var g = groupBy(hoverKey) || groupBy(selKey);
    if (!g) return;
    var q6 = 3 * g.t2 + g.y6;
    var ln = gQ.querySelector('line[data-q="' + q6 + '"]');
    if (ln) { ln.setAttribute('stroke-width', 2); ln.setAttribute('stroke', COL.accent); }
    if (qLabels[q6]) { qLabels[q6].style.color = 'var(--chart-ink)'; qLabels[q6].style.fontWeight = '700'; }
    K.svg('circle', { cx: g.x, cy: g.y, r: g.r + 6, fill: 'none', stroke: COL.accent, 'stroke-width': 2 }, gHi);
  }
  function itemHTML(it) {
    var half = st.half, y = half ? fracTeX(2 * it.y6, 6) : fracTeX(it.y6, 6);
    var rep = '(' + it.rep[0] + ',' + it.rep[1] + ')_{' + fracSub(half ? 2 * it.y6 : it.y6, 6) + '}';
    var chir = { L: 'left-handed', R: 'right-handed', S: 'scalar, spin 0', V: 'vector boson, spin 1' }[it.ch];
    return '<div style="margin:2px 0 4px"><b>' + K.tex(it.tex) + '</b>&ensp;' + K.tex(rep) + '</div>' +
      '<div>' + K.tex('T^3=' + signed(fracTeX(it.t2, 2)) + ',\\quad Y=' + signed(y) + ',\\quad Q=' + signed(fracTeX(3 * it.t2 + it.y6, 6))) + '</div>' +
      '<div style="color:var(--chart-ink-2)">' + chir + (it.sterile ? ' · sterile' : '') + '</div>' +
      '<div style="color:var(--chart-ink-2);margin-top:2px">' + K.rich(it.desc) + '</div>';
  }
  var htmlCache = {};
  function groupHTML(g) {
    var key = g.key + '|' + st.gen + st.anti + st.higgs + st.bosons + st.nuR + st.half;
    if (!htmlCache[key]) htmlCache[key] = g.items.slice().sort(order).map(itemHTML).join('<hr style="border:0;border-top:1px solid var(--rule);margin:6px 0">');
    return htmlCache[key];
  }
  function nearest(e) {
    var r = C.svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, best = null, bd = 1e9;
    groups.forEach(function (g) { var d = Math.hypot(g.x - px, g.y - py) - g.r; if (d < bd) { bd = d; best = g; } });
    return bd < 12 ? best : null;
  }
  // Mouse: hover shows the tooltip, a click pins the selection (mirrored in the info box).
  // Touch: there is no hover; a tap selects a point and shows its tooltip until the next tap (pointerleave follows
  // every tap on touch screens, so it must not hide anything there).
  var lastPointer = 'mouse';
  function clearHover() { if (hoverKey !== null) { hoverKey = null; drawHighlight(); updateInfo(); } }
  C.svg.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || 'mouse'; });
  C.svg.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var g = nearest(e), k = g ? g.key : null;
    if (k !== hoverKey) { hoverKey = k; drawHighlight(); updateInfo(); }
    if (g) tip.show(groupHTML(g), g.x, g.y - g.r); else tip.hide();
    C.svg.style.cursor = g ? 'pointer' : '';
  });
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; tip.hide(); clearHover(); });
  C.svg.addEventListener('pointercancel', function () { tip.hide(); clearHover(); });
  C.svg.addEventListener('click', function (e) {
    var g = nearest(e);
    selKey = g ? (selKey === g.key ? null : g.key) : null;
    drawHighlight(); updateInfo();
    if (lastPointer === 'touch') { var s = groupBy(selKey); if (s) tip.show(groupHTML(s), s.x, s.y - s.r); else tip.hide(); }
  });
  function tapOutside(e) { if (e.pointerType === 'touch' && !C.svg.contains(e.target)) tip.hide(); }
  document.addEventListener('pointerdown', tapOutside, true);

  /* ------------------------------------------------------------ controls */
  var hint = null;
  function hintHTML() { return K.rich('Hover or tap a point for its quantum numbers. Every point sits on the diagonal of its electric charge $' + convTeX() + '$.'); }
  if (opts.track === 'explorer') {
    hint = K.el('div', { class: 'vk-hint', html: hintHTML() });
    f.panel.appendChild(hint);
  }
  var segGen = K.segmented({
    parent: f.panel, label: 'Generation', value: st.gen,
    options: [{ value: 0, label: '1st' }, { value: 1, label: '2nd' }, { value: 2, label: '3rd' }],
    onChange: function (v) { st.gen = v; render(); }
  });
  var gShow = K.group(f.panel, 'Show');
  var cb = {
    anti: K.checkbox({ parent: gShow, label: 'antiparticles (conjugate fields)', value: st.anti, onChange: function (v) { st.anti = v; render(); } }),
    higgs: K.checkbox({ parent: gShow, label: 'Higgs doublet $\\Phi=(\\phi^+,\\phi^0)$', value: st.higgs, onChange: function (v) { st.higgs = v; render(); } }),
    bosons: K.checkbox({ parent: gShow, label: 'gauge bosons $W^\\pm,W^3,B$', value: st.bosons, onChange: function (v) { st.bosons = v; render(); } }),
    nuR: K.checkbox({ parent: gShow, label: 'right-handed $\\nu_R$ (not in the SM)', value: st.nuR, onChange: function (v) { st.nuR = v; render(); } })
  };
  var segConv = K.segmented({
    parent: f.panel, label: 'Hypercharge convention', value: st.half ? 'half' : 'full',
    options: [{ value: 'full', label: '$Q=T^3+Y$' }, { value: 'half', label: '$Q=T^3+Y/2$' }],
    onChange: function (v) { setHalf(v === 'half'); }
  });
  var btns = K.el('div', { class: 'vk-btns' });
  f.panel.appendChild(btns);
  K.button({ parent: btns, label: 'All SM fields', title: 'antiparticles, Higgs doublet and gauge bosons (ν_R stays off: it is not in the SM)', onClick: function () { setAll(true); } });
  K.button({ parent: btns, label: 'Reset', onClick: reset });

  // legend of marker shapes (local, TeX-safe)
  var legendHost = K.el('div');
  f.panel.appendChild(legendHost);
  function swatch(kind, ch, sterile) {
    var W = 18;
    var sv = K.svg('svg', { width: W, height: W, viewBox: '0 0 ' + W + ' ' + W, 'aria-hidden': 'true', style: 'display:inline-block;flex:none;width:' + W + 'px;height:' + W + 'px;overflow:visible' });
    var n = drawMarker(sv, { kind: kind, ch: ch, sterile: sterile }, W / 2, W / 2);
    if (sterile) n.setAttribute('r', 7);
    return sv;
  }
  function buildLegend() {
    legendHost.innerHTML = '';
    var grid = K.el('div', { style: { display: 'grid', gridTemplateColumns: '40px 1fr', alignItems: 'center', gap: '5px 8px', fontSize: '.76rem', color: 'var(--chart-ink-2)', lineHeight: '1.25' } });
    function cell(nodes, text) {
      var sw = K.el('div', { style: { display: 'flex', gap: '3px', alignItems: 'center', justifyContent: 'flex-end' } });
      nodes.forEach(function (n) { sw.appendChild(n); });
      grid.appendChild(sw);
      grid.appendChild(K.el('div', { html: K.rich(text) }));
    }
    cell([swatch('l', 'L'), swatch('l', 'R')], 'lepton: left-handed, right-handed');
    cell([swatch('q', 'L'), swatch('q', 'R')], 'quark: left-handed, right-handed');
    cell([swatch('h', 'S')], 'Higgs (scalar)');
    cell([swatch('v', 'V')], 'gauge boson');
    cell([swatch('l', 'R', true)], '$\\nu_R$ (not in SM)');
    var arrow = K.el('div', { html: '<svg width="22" height="10" style="display:inline-block;flex:none;width:22px;height:10px" aria-hidden="true"><line x1="5" y1="5" x2="17" y2="5" stroke="' + COL.ink2 + '" stroke-width="1.4"/><polygon points="1,5 7,2 7,8" fill="' + COL.ink2 + '"/><polygon points="21,5 15,2 15,8" fill="' + COL.ink2 + '"/></svg>' });
    cell([arrow], '$\\SU(2)$ doublet');
    legendHost.appendChild(grid);
  }
  buildLegend();

  var info = K.el('div', { 'aria-live': 'polite', style: { fontSize: '.8rem', lineHeight: '1.45', padding: '8px 10px', borderRadius: '9px', border: '1px solid var(--rule)', background: 'var(--bg-sunk)', minHeight: '5.2em', color: 'var(--chart-ink)' } });
  f.panel.appendChild(info);
  var infoEmpty = '<span style="color:var(--chart-ink-2)">' + K.rich('Hover or tap a point: name, $(\\SU(3),\\SU(2))_Y$, $T^3$, $Y$, $Q$ and chirality.') + '</span>';
  var infoKey;            // undefined → first updateInfo() always writes
  function updateInfo() {
    var g = groupBy(hoverKey) || groupBy(selKey);
    var k = g ? groupHTMLKey(g) : null;
    if (k === infoKey) return;
    infoKey = k;
    info.innerHTML = g ? groupHTML(g) : infoEmpty;
  }
  function groupHTMLKey(g) { return g.key + '|' + st.gen + st.anti + st.higgs + st.bosons + st.nuR + st.half; }

  function noteHTML() {
    return 'Left-handed fields are $\\SU(2)$ doublets (joined by arrows) with a common $Y$; right-handed fields are singlets, $T^3=0$. ' +
      'Conjugating a field flips $T^3$, $Y$, $Q$ <i>and</i> its chirality: $u^c\\equiv(u_R)^c$ is left-handed in $(\\crep3,\\rep1)_{' + (st.half ? '-4/3' : '-2/3') + '}$. ' +
      'All three generations carry identical quantum numbers.' + (st.half ? ' With $Q=T^3+Y/2$ every $Y$ is doubled; the points and the lines of constant $Q$ stay put.' : '');
  }
  var note = K.note(f.panel, noteHTML());

  /* ------------------------------------------------------------ state changes */
  function setHalf(v) {
    st.half = v;
    C.yAxis.label = yLabel();
    if (subEl) subEl.innerHTML = subtitleHTML();
    if (hint) hint.innerHTML = hintHTML();
    note.innerHTML = K.rich(noteHTML());
    C.redraw();               // re-labels the ticks (fmtY reads st.half); onResize → render
    render();
  }
  function setAll(v) {
    st.anti = st.higgs = st.bosons = v;
    cb.anti.set(v, true); cb.higgs.set(v, true); cb.bosons.set(v, true);
    render();
  }
  function reset() {
    st.gen = 0; st.anti = st.higgs = st.bosons = st.nuR = false; selKey = null;
    segGen.set(0, true);
    Object.keys(cb).forEach(function (k) { cb[k].set(false, true); });
    if (st.half) { segConv.set('full', true); setHalf(false); } else render();
  }

  var offTheme = K.onTheme(function () { readColors(); buildLegend(); htmlCache = {}; infoKey = null; render(); });
  if (st.half) setHalf(true); else render();     // the 'half' preset also needs the convention-dependent texts
  return { destroy: function () { offTheme(); document.removeEventListener('pointerdown', tapOutside, true); } };
});
