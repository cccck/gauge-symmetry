/* running-coupling — Asymptotic freedom (Chapter II, §8).
 *
 * QCD:  alpha_s(Q), Q in [1, 10^4] GeV, from alpha_s(m_Z) by integrating
 *         d alpha_s / d ln Q^2 = -(beta0/4pi) alpha_s^2 - (beta1/16pi^2) alpha_s^3
 *       numerically (classical RK4 in t = ln Q^2), beta0 = 11 - 2n_f/3, beta1 = 102 - 38n_f/3,
 *       n_f = 3,4,5,6 switching at m_c(m_c), m_b(m_b), m_t with continuous matching.
 * QED:  1/alpha(Q) at leading log from alpha(0) with charged-fermion thresholds
 *         1/alpha(Q) = 1/alpha(0) - (2/3pi) sum_f N_c Q_f^2 ln(Q/m_f) theta(Q - m_f).
 * Explorer: SU(N_c) with n_f Dirac flavours in the fundamental; one-loop (default) or two-loop
 *       running from a fixed alpha(mu0); (N_c, n_f) map of asymptotic freedom.
 * Numbers: docs/CONSTANTS.md.
 */
VizKit.register('running-coupling', function (el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI;
  opts = opts || {};
  var preset = String((opts.dataset && opts.dataset.preset) || '').toLowerCase();

  /* ------------------------------------------------------------ constants */
  var MZ = 91.1879, MC = 1.2729, MB = 4.186, MT = 172.60, MTAU = 1.77693;
  var ME = 0.51099895e-3, MMU = 0.1056583755;
  var AINV0 = 137.035999177;                 // CODATA 2022
  var AS_WA = 0.1180, AS_ERR = 0.0009;       // PDG 2026 world average
  var M_LIGHT = 0.3;                         // effective u, d, s mass for the QED leading log (GeV)
  var QED_F = [                              // [label, mass, N_c, Q^2]
    ['e', ME, 1, 1], ['\\mu', MMU, 1, 1], ['\\tau', MTAU, 1, 1],
    ['u', M_LIGHT, 3, 4 / 9], ['d', M_LIGHT, 3, 1 / 9], ['s', M_LIGHT, 3, 1 / 9],
    ['c', MC, 3, 4 / 9], ['b', MB, 3, 1 / 9], ['t', MT, 3, 4 / 9]
  ];
  var MU0 = MZ, A_MU0 = 0.118;               // explorer: fixed alpha(mu0) at mu0 = m_Z

  /* -------------------------------------------------------------- RGE core */
  function b0q(nf) { return 11 - 2 * nf / 3; }
  function b1q(nf) { return 102 - 38 * nf / 3; }
  function nfAt(Q) { return Q < MC ? 3 : Q < MB ? 4 : Q < MT ? 5 : 6; }
  function rhs(a, B0, B1, two) { return -B0 / (4 * PI) * a * a - (two ? B1 / (16 * PI * PI) * a * a * a : 0); }
  /** Classical RK4 in t = ln Q^2 from t0 to t1 (step <= hmax). Returns NaN past a Landau-type pole. */
  function rk4(a, t0, t1, B0, B1, two, hmax) {
    var n = Math.max(1, Math.ceil(Math.abs(t1 - t0) / (hmax || 0.01))), h = (t1 - t0) / n;
    for (var i = 0; i < n; i++) {
      var k1 = rhs(a, B0, B1, two), k2 = rhs(a + 0.5 * h * k1, B0, B1, two),
        k3 = rhs(a + 0.5 * h * k2, B0, B1, two), k4 = rhs(a + h * k3, B0, B1, two);
      a += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
      if (!(a > 0) || a > 40) return NaN;
    }
    return a;
  }
  /** alpha_s(Q) from alpha_s(m_Z) through the flavour thresholds (continuous matching). */
  function alphaS(Q, a0, two) {
    if (Math.abs(Q - MZ) < 1e-12) return a0;
    var lo = Math.min(Q, MZ), hi = Math.max(Q, MZ);
    var pts = [MC, MB, MT].filter(function (m) { return m > lo && m < hi; });
    pts.sort(function (x, y) { return Q > MZ ? x - y : y - x; });
    pts.push(Q);
    var q = MZ, a = a0;
    for (var i = 0; i < pts.length && isFinite(a); i++) {
      var nf = nfAt(Math.sqrt(q * pts[i]));
      a = rk4(a, 2 * Math.log(q), 2 * Math.log(pts[i]), b0q(nf), b1q(nf), two, 0.01);
      q = pts[i];
    }
    return a;
  }
  /** Dense QCD curve on [1, 1e4] GeV, marching outwards from m_Z (thresholds are grid nodes). */
  function qcdCurve(a0, two) {
    var xs = K.logspace(1, 1e4, 361).concat([MC, MB, MT, MZ]);
    xs.sort(function (x, y) { return x - y; });
    xs = xs.filter(function (x, i) { return i === 0 || x / xs[i - 1] > 1 + 1e-9; });
    var iz = xs.indexOf(MZ), ys = new Array(xs.length), i, nf;
    ys[iz] = a0;
    for (i = iz + 1; i < xs.length; i++) {
      nf = nfAt(Math.sqrt(xs[i - 1] * xs[i]));
      ys[i] = isFinite(ys[i - 1]) ? rk4(ys[i - 1], 2 * Math.log(xs[i - 1]), 2 * Math.log(xs[i]), b0q(nf), b1q(nf), two, 0.01) : NaN;
    }
    for (i = iz - 1; i >= 0; i--) {
      nf = nfAt(Math.sqrt(xs[i] * xs[i + 1]));
      ys[i] = isFinite(ys[i + 1]) ? rk4(ys[i + 1], 2 * Math.log(xs[i + 1]), 2 * Math.log(xs[i]), b0q(nf), b1q(nf), two, 0.01) : NaN;
    }
    return xs.map(function (x, k) { return [x, ys[k]]; });
  }
  /** QED leading log. */
  function qedAinv(Q) {
    var s = 0;
    QED_F.forEach(function (f) { if (Q > f[1]) s += f[2] * f[3] * Math.log(Q / f[1]); });
    return AINV0 - 2 / (3 * PI) * s;
  }
  function qedParts(Q) {
    var lep = 0, qua = 0;
    QED_F.forEach(function (f) { if (Q > f[1]) { var v = 2 / (3 * PI) * f[2] * f[3] * Math.log(Q / f[1]); if (f[2] === 1) lep += v; else qua += v; } });
    return { lep: lep, qua: qua };
  }
  /** Explorer: SU(N) with n_f fundamental Dirac fermions. */
  function b0g(N, nf) { return 11 * N / 3 - 2 * nf / 3; }
  function b1g(N, nf) { var CF = (N * N - 1) / (2 * N); return 34 * N * N / 3 - 10 * N * nf / 3 - 2 * CF * nf; }
  function expCurve(N, nf, two) {
    var B0 = b0g(N, nf), B1 = b1g(N, nf);
    var xs = K.logspace(1, 1e4, 361).concat([MU0]);
    xs.sort(function (x, y) { return x - y; });
    var iz = xs.indexOf(MU0), ys = new Array(xs.length), i;
    if (!two) {
      return xs.map(function (q) { var d = 1 + B0 * A_MU0 / (4 * PI) * 2 * Math.log(q / MU0); return [q, d > 0 ? A_MU0 / d : NaN]; });
    }
    ys[iz] = A_MU0;
    for (i = iz + 1; i < xs.length; i++) ys[i] = isFinite(ys[i - 1]) ? rk4(ys[i - 1], 2 * Math.log(xs[i - 1]), 2 * Math.log(xs[i]), B0, B1, true, 0.01) : NaN;
    for (i = iz - 1; i >= 0; i--) ys[i] = isFinite(ys[i + 1]) ? rk4(ys[i + 1], 2 * Math.log(xs[i + 1]), 2 * Math.log(xs[i]), B0, B1, true, 0.01) : NaN;
    return xs.map(function (x, k) { return [x, ys[k]]; });
  }
  function expAlpha(Q, N, nf, two) {
    var B0 = b0g(N, nf);
    if (!two) { var d = 1 + B0 * A_MU0 / (4 * PI) * 2 * Math.log(Q / MU0); return d > 0 ? A_MU0 / d : NaN; }
    return rk4(A_MU0, 2 * Math.log(MU0), 2 * Math.log(Q), B0, b1g(N, nf), true, 0.01);
  }

  /* ------------------------------------------------------------ formatting */
  function num(txt) { return '<span style="font-family:var(--font-sans);font-variant-numeric:tabular-nums">' + String(txt).replace(/-/g, '−') + '</span>'; }
  function qStr(Q) {
    if (Q < 1) return K.fmt(Q * 1000, 3) + ' MeV';
    if (Q >= 1000) return K.fmt(Q / 1000, 3) + ' TeV';
    return K.fmt(Q, 3) + ' GeV';
  }
  function frac3(n) {   // n/3 as TeX (n integer)
    if (n % 3 === 0) return String(n / 3);
    return (n < 0 ? '-' : '') + '\\tfrac{' + Math.abs(n) + '}{3}';
  }
  function pow10TeX(v) {
    var e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
    if (+m.toFixed(1) >= 10) { m /= 10; e += 1; }
    return (Math.abs(m - 1) < 0.05 ? '' : m.toFixed(1) + '\\times') + '10^{' + e + '}';
  }
  function css(n, o) { for (var k in o) n.style[k] = o[k]; return n; }

  /* ---------------------------------------------------------------- state */
  var DEF = { mode: 'qcd', a0: AS_WA, two: true, other: true, band: true, N: 3, nf: 6, twoExp: false };
  var st = Object.assign({}, DEF);
  if (preset === 'qed' || preset === 'explorer' || preset === 'qcd') st.mode = preset;
  var col = K.colors(el);

  /* ---------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'Running couplings: asymptotic freedom versus screening',
    subtitle: 'Renormalisation-group flow of $\\alpha_s$, $\\alpha$ and a general $\\SU(N_c)$ coupling',
    layout: 'side'
  });
  var bar = K.el('div');
  css(bar, { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 14px', margin: '2px 2px 8px' });
  f.stage.appendChild(bar);
  var segMode = K.segmented({
    parent: bar, value: st.mode, ariaLabel: 'Theory',
    options: [{ value: 'qcd', label: 'QCD' }, { value: 'qed', label: 'QED' }, { value: 'explorer', label: 'Gauge theory explorer' }],
    onChange: function (v) { st.mode = v; setMode(); }
  });
  var modeHint = K.el('div', { class: 'vk-hint' });
  css(modeHint, { flex: '1 1 220px', minWidth: '0' });
  bar.appendChild(modeHint);

  var chartBox = K.el('div');
  f.stage.appendChild(chartBox);
  var copts = {
    height: 400, margin: { t: 16, r: 18, b: 44, l: 58 }, ariaLabel: 'Running coupling as a function of the energy scale Q',
    x: { min: 1, max: 1e4, log: true, label: '$Q$ [GeV]', format: logFmt },
    y: { min: 0, max: 0.7, label: '$\\alpha_s(Q)$' },
    onResize: function () { draw(); }
  };
  var C = K.chart(chartBox, copts);
  // a sideways finger drag scrubs the read-out; vertical swipes keep scrolling the page
  C.svg.style.touchAction = 'pan-y';
  var tip = K.tooltip(C.holder);
  var gBand = K.svg('g', null, C.plot), gCurves = K.svg('g', null, C.plot), gDeco = K.svg('g', null, C.plot);
  var gOver = K.svg('g', null, C.overlay), gHover = K.svg('g', null, C.overlay);
  var hLine = K.svg('line', { 'stroke-width': 1, visibility: 'hidden' }, gHover);
  var hDot = K.svg('circle', { r: 4.5, 'stroke-width': 2, visibility: 'hidden' }, gHover);
  var hDot2 = K.svg('circle', { r: 3.5, 'stroke-width': 1.5, visibility: 'hidden' }, gHover);
  var myLabels = [];
  function lab(html, x, y, style) {
    var n = K.el('div', { html: html });
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (style) css(n, style);
    C.labels.appendChild(n); myLabels.push(n);
    return n;
  }
  var legendBox = K.el('div');
  css(legendBox, { margin: '6px 4px 2px 58px' });
  f.stage.appendChild(legendBox);

  // explorer: (N_c, n_f) map
  var mapBox = K.el('div');
  css(mapBox, { marginTop: '10px' });
  f.stage.appendChild(mapBox);
  var mapCap = K.el('div', { class: 'vk-group-title', text: 'Which gauge theories are asymptotically free? Click a point' });
  css(mapCap, { margin: '0 0 2px 6px' });
  mapBox.appendChild(mapCap);
  var mopts = {
    height: 168, margin: { t: 10, r: 18, b: 42, l: 58 }, ariaLabel: 'Map of asymptotically free SU(N_c) gauge theories with n_f flavours',
    x: { min: -0.6, max: 20.6, ticks: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], label: '$n_f$ (Dirac flavours in the fundamental $\\rep{N_c}$)' },
    y: { min: 1.45, max: 6.55, ticks: [2, 3, 4, 5, 6], label: '$N_c$' },
    onResize: function () { drawMap(); }
  };
  var Mp = K.chart(mapBox, mopts);
  var mapLegend = K.el('div');
  css(mapLegend, { margin: '4px 4px 0 58px' });
  mapBox.appendChild(mapLegend);
  css(Mp.svg, { cursor: 'pointer' });
  var mtip = K.tooltip(Mp.holder);
  var gMap = K.svg('g', null, Mp.plot), gMapOver = K.svg('g', null, Mp.overlay);
  var mapLabels = [];
  function mlab(html, x, y, style) {
    var n = K.el('div', { html: html });
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (style) css(n, style);
    Mp.labels.appendChild(n); mapLabels.push(n);
    return n;
  }

  function logFmt(v) {
    var e = Math.round(Math.log10(v));
    if (Math.abs(Math.log10(v) - e) > 1e-6) return K.fmt(v, 3);
    if (e >= -1 && e <= 2) return String(+v.toPrecision(3));
    return '10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>';
  }

  /* ---------------------------------------------------------------- panel */
  var pQCD = K.el('div'), pQED = K.el('div'), pExp = K.el('div');
  [pQCD, pQED, pExp].forEach(function (p) { css(p, { display: 'flex', flexDirection: 'column', gap: '12px' }); f.panel.appendChild(p); });

  // QCD panel
  var gq = K.group(pQCD, 'Input');
  var slA = K.slider({
    parent: gq, label: '$\\alpha_s(m_Z)$', min: 0.110, max: 0.125, step: 0.0005, value: st.a0,
    format: function (v) { return v.toFixed(4); },
    onInput: function (v) { st.a0 = v; draw(); }
  });
  var segOrd = K.segmented({
    parent: gq, label: 'Loop order', value: st.two ? '2' : '1',
    options: [{ value: '1', label: '1-loop' }, { value: '2', label: '2-loop' }],
    onChange: function (v) { if (st.mode === 'explorer') st.twoExp = v === '2'; else st.two = v === '2'; draw(); drawMap(); }
  });
  var cbOther = K.checkbox({ parent: gq, label: 'Compare with the other loop order', value: st.other, onChange: function (v) { st.other = v; draw(); } });
  var cbBand = K.checkbox({ parent: gq, label: 'World average $0.1180\\pm0.0009$', value: st.band, onChange: function (v) { st.band = v; draw(); } });
  var roQ = K.readout({ parent: pQCD, rows: [
    { key: '$\\beta_0,\\ \\beta_1$ ($n_f=5$)', id: 'b' },
    { key: '$\\Lambda^{(5)}$ one-loop', id: 'lam' },
    { key: '$\\alpha_s(m_\\tau)$', id: 'tau' },
    { key: '$\\alpha_s(m_b)$', id: 'mb' },
    { key: '$\\alpha_s(m_Z)$', id: 'mz' },
    { key: '$\\alpha_s(1\\TeV)$', id: 'tev' }
  ] });
  K.note(pQCD, 'Thresholds at $m_c(m_c)=1.27$, $m_b(m_b)=4.19$, $m_t=172.6\\GeV$ with continuous (illustrative) matching. The one-loop $\\Lambda^{(5)}=m_Z\\,e^{-2\\pi/(\\beta_0\\alpha_s(m_Z))}$ is ≈&nbsp;88&nbsp;MeV for $\\alpha_s(m_Z)=0.1180$; the $\\overline{\\rm MS}$ value from higher-order running is $213\\pm8\\MeV$ (FLAG 2024) — $\\Lambda$ depends on scheme and loop order.');

  // QED panel
  var roE = K.readout({ parent: pQED, rows: [
    { key: '$1/\\alpha(0)$', id: 'a0' },
    { key: '$1/\\alpha(m_Z)$, leading log', id: 'amz' },
    { key: '$\\alpha(m_Z)$', id: 'amz2' },
    { key: 'shift from leptons', id: 'lep' },
    { key: 'shift from quarks', id: 'qua' },
    { key: 'formal Landau pole', id: 'lp' }
  ] });
  K.note(pQED, 'Leading log, illustrative: one-loop vacuum polarisation switched on at each charged-fermion mass; quarks carry the colour factor $N_c=3$, and $u,d,s$ get an effective mass of $0.3\\GeV$. Full results at $m_Z$: on-shell $1/\\alpha\\approx128.9$, $\\overline{\\rm MS}$ $1/\\hat\\alpha=127.93$ (PDG). $\\alpha$ grows with $Q$ (so $1/\\alpha$ falls): charge is <em>screened</em>.');

  // Explorer panel
  var ge = K.group(pExp, 'Gauge group and matter');
  var slN = K.slider({ parent: ge, label: 'Colours $N_c$', min: 2, max: 6, step: 1, value: st.N, format: function (v) { return String(v); }, onInput: function (v) { st.N = Math.round(v); draw(); drawMap(); } });
  var slF = K.slider({ parent: ge, label: 'Flavours $n_f$', min: 0, max: 20, step: 1, value: st.nf, format: function (v) { return String(v); }, onInput: function (v) { st.nf = Math.round(v); draw(); drawMap(); } });
  var ordHolder = K.el('div');
  ge.appendChild(ordHolder);
  var badge = K.el('div');
  css(badge, { fontSize: '.84rem', lineHeight: '1.4' });
  pExp.appendChild(badge);
  var roX = K.readout({ parent: pExp, rows: [
    { key: '$\\beta_0=\\tfrac{11}{3}N_c-\\tfrac23n_f$', id: 'b0' },
    { key: 'bound $\\tfrac{11}{2}N_c$', id: 'af' },
    { key: '1-loop pole', id: 'pole' },
    { key: '$\\beta_1$', id: 'b1' },
    { key: 'IR fixed point $\\alpha_*$', id: 'bz' }
  ] });
  var expNote = K.note(pExp, '');

  var gReset = K.el('div', { class: 'vk-btns' });
  f.panel.appendChild(gReset);
  K.button({ parent: gReset, label: 'Reset', onClick: resetAll });
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Move the pointer over the chart (or tap it) to read off the coupling at any energy.') }));
  }

  /* ----------------------------------------------------------------- draw */
  function path(pts) {
    return K.path(pts, C.x, function (v) { return v == null || !isFinite(v) ? NaN : C.y(v); });
  }
  function clearDeco() {
    while (gBand.firstChild) gBand.removeChild(gBand.firstChild);
    while (gCurves.firstChild) gCurves.removeChild(gCurves.firstChild);
    while (gDeco.firstChild) gDeco.removeChild(gDeco.firstChild);
    while (gOver.firstChild) gOver.removeChild(gOver.firstChild);
    myLabels.forEach(function (n) { n.remove(); }); myLabels = [];
  }
  function vline(x, dash, opacity) {
    K.svg('line', { x1: C.x(x), x2: C.x(x), y1: C.margin.t, y2: C.h - C.margin.b, stroke: col.axis, 'stroke-width': 1, 'stroke-dasharray': dash || null, opacity: opacity == null ? 1 : opacity }, gDeco);
  }
  function curve(pts, color, w, dash, opacity) {
    return K.svg('path', { d: path(pts), fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash || null, opacity: opacity == null ? 1 : opacity }, gCurves);
  }
  function marker(x, y, color, parent) {
    return K.svg('circle', { cx: C.x(x), cy: C.y(y), r: 4.5, fill: color, stroke: col.surface, 'stroke-width': 2 }, parent || gOver);
  }
  /* Legend built locally: the toolkit's `.vk-legend span` rule also matches KaTeX's inner spans. */
  function makeLegend(box, items) {
    box.innerHTML = '';
    var L = K.el('div');
    css(L, { display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', lineHeight: '1.3' });
    items.forEach(function (it) {
      var sw = K.svg('svg', { width: 18, height: 10, viewBox: '0 0 18 10' });
      css(sw, { flex: 'none', display: 'block', width: '18px', height: '10px' });
      if (it.kind === 'band') K.svg('rect', { x: 0, y: 1, width: 18, height: 8, rx: 2, fill: K.alpha(it.color, 0.25) }, sw);
      else if (it.kind === 'dot') K.svg('circle', { cx: 9, cy: 5, r: 4, fill: it.fill || it.color, stroke: it.stroke || 'none', 'stroke-width': 1.3 }, sw);
      else if (it.kind === 'diamond') K.svg('rect', { x: 5.5, y: 1.5, width: 7, height: 7, transform: 'rotate(45 9 5)', fill: 'none', stroke: it.color, 'stroke-width': 1.4 }, sw);
      else K.svg('line', { x1: 1, x2: 17, y1: 5, y2: 5, stroke: it.color, 'stroke-width': it.kind === 'thin' ? 1.4 : 2.2, 'stroke-dasharray': it.kind === 'dash' ? '4 3' : it.kind === 'dot2' ? '2 2.5' : null, 'stroke-linecap': 'round' }, sw);
      var item = K.el('div');
      css(item, { display: 'inline-flex', alignItems: 'center', gap: '6px' });
      item.appendChild(sw);
      item.appendChild(K.el('div', { html: K.rich(it.label) }));
      L.appendChild(item);
    });
    box.appendChild(L);
  }
  function legend(items) { makeLegend(legendBox, items); }

  function drawQCD() {
    var c = col, two = st.two, s1 = c.series[0];
    var main = qcdCurve(st.a0, two);
    if (st.band) {
      var hi = qcdCurve(AS_WA + AS_ERR, two), lo = qcdCurve(AS_WA - AS_ERR, two);
      var d = K.path(hi, C.x, C.y) + K.path(lo.slice().reverse(), C.x, C.y).replace(/^M/, 'L') + 'Z';
      K.svg('path', { d: d, fill: K.alpha(s1, 0.14), stroke: 'none' }, gBand);
    }
    // thresholds and n_f regions
    [[MC, 'm_c'], [MB, 'm_b'], [MT, 'm_t']].forEach(function (t) {
      vline(t[0], '4 4');
      lab(K.tex(t[1]), C.x(t[0]) + 4, C.margin.t + 9, { color: c.ink2, fontSize: '.74rem', transform: 'translate(0,-50%)' });
    });
    var narrow = C.iw < 470;
    [[1, MC, 3], [MC, MB, 4], [MB, MT, 5], [MT, 1e4, 6]].forEach(function (r) {
      var xm = Math.sqrt(r[0] * r[1]), wpx = C.x(r[1]) - C.x(r[0]);
      var t = wpx > (narrow ? 64 : 54) ? 'n_f=' + r[2] : String(r[2]);
      lab(K.tex(t), C.x(xm), C.h - C.margin.b - 11, { color: c.ink2, fontSize: '.72rem' });
    });
    if (st.other) {
      var oth = qcdCurve(st.a0, !two);
      curve(oth, s1, 1.6, '5 4', 0.75);
    }
    curve(main, s1, 2.4);
    // reference points
    var refs = [[MTAU, 'm_\\tau'], [MB, 'm_b'], [MZ, 'm_Z'], [1000, '1\\TeV']];
    refs.forEach(function (r) {
      var a = alphaS(r[0], st.a0, two);
      marker(r[0], a, s1);
      if (!narrow || r[0] === MZ || r[0] === MTAU) {
        lab(K.tex(r[1]) + ' ' + num(a.toFixed(3)), C.x(r[0]) + 7, C.y(a) - 13, { fontSize: '.74rem', transform: 'translate(0,-50%)', color: c.ink, background: K.alpha(c.surface, 0.8), padding: '0 3px', borderRadius: '3px' });
      }
    });
    legend([
      { label: '$\\alpha_s(Q)$, ' + (two ? '2-loop' : '1-loop'), color: s1, kind: 'line' },
      st.other ? { label: (two ? '1-loop' : '2-loop') + ' (same $\\alpha_s(m_Z)$)', color: s1, kind: 'dash' } : null,
      st.band ? { label: 'world average $\\pm1\\sigma$, same order', color: s1, kind: 'band' } : null,
      { label: 'flavour thresholds', color: c.ink2, kind: 'dash' }
    ].filter(Boolean));
    // readouts
    roQ.set('b', num(K.fmt(b0q(5), 4) + ', ' + K.fmt(b1q(5), 4)));
    roQ.set('lam', num(K.fmt(1000 * MZ * Math.exp(-2 * PI / (b0q(5) * st.a0)), 3) + ' MeV'));
    roQ.set('tau', num(alphaS(MTAU, st.a0, two).toFixed(4)));
    roQ.set('mb', num(alphaS(MB, st.a0, two).toFixed(4)));
    roQ.set('mz', num(st.a0.toFixed(4)));
    roQ.set('tev', num(alphaS(1000, st.a0, two).toFixed(4)));
  }

  function drawQED() {
    var c = col, s = c.series[1];
    var xs = K.logspace(1e-3, 1e4, 500).concat(QED_F.map(function (f) { return f[1]; }).filter(function (m) { return m > 1e-3; }));
    xs.sort(function (a, b) { return a - b; });
    var pts = xs.map(function (q) { return [q, qedAinv(q)]; });
    // reference line 1/alpha(0)
    var y0 = C.y(AINV0);
    K.svg('line', { x1: C.margin.l, x2: C.w - C.margin.r, y1: y0, y2: y0, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gDeco);
    lab(K.tex('1/\\alpha(0)=137.036'), C.w - C.margin.r - 4, y0 - 10, { color: c.ink2, fontSize: '.72rem', transform: 'translate(-100%,-50%)' });
    // thresholds: the region below the falling curve is empty, so the labels sit along the bottom of the
    // plot (two staggered rows when close) and the 1/alpha(0) reference line keeps the top to itself
    var lastX = -1e9, row = 0, bot = C.h - C.margin.b;
    var th = [['\\mu', MMU], ['u,d,s', M_LIGHT], ['c', MC], ['\\tau', MTAU], ['b', MB], ['t', MT]];
    th.forEach(function (t) {
      var x = C.x(t[1]), yv = C.y(qedAinv(t[1]));
      row = x - lastX < 34 ? 1 - row : 0;
      lastX = x;
      var yl = bot - 10 - row * 15;
      K.svg('line', { x1: x, x2: x, y1: yv + 5, y2: yl - 9, stroke: c.axis, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gDeco);
      lab(K.tex(t[0]), x, yl, { color: c.ink2, fontSize: '.74rem' });
    });
    curve(pts, s, 2.4);
    // on-shell reference at m_Z (full calculation, PDG)
    var xr = C.x(MZ), yr = C.y(128.9);
    K.svg('rect', { x: xr - 4.5, y: yr - 4.5, width: 9, height: 9, transform: 'rotate(45 ' + xr + ' ' + yr + ')', fill: c.surface, stroke: c.ink, 'stroke-width': 1.6 }, gOver);
    var osl = lab('on-shell ' + num('≈ 128.9'), xr + 10, yr - 12, { color: c.ink2, fontSize: '.72rem', transform: 'translate(0,-50%)', lineHeight: '1.2' });
    if (xr + 10 + osl.offsetWidth > C.w - 4) { osl.innerHTML = 'on-shell<br>' + num('≈ 128.9'); osl.style.top = (yr - 18) + 'px'; }
    var az = qedAinv(MZ);
    marker(MZ, az, s);
    lab(K.tex('m_Z') + ' ' + num(az.toFixed(2)), xr - 8, C.y(az) + 15, { fontSize: '.74rem', transform: 'translate(-100%,-50%)', background: K.alpha(c.surface, 0.8), padding: '0 3px', borderRadius: '3px' });
    legend([
      { label: '$1/\\alpha(Q)$, leading log (illustrative)', color: s, kind: 'line' },
      { label: 'charged-fermion thresholds', color: c.ink2, kind: 'dot2' },
      { label: 'on-shell value at $m_Z$ (full calculation)', color: c.ink, kind: 'diamond' }
    ]);
    var parts = qedParts(MZ);
    roE.set('a0', num(AINV0.toFixed(3)));
    roE.set('amz', num(az.toFixed(2)));
    roE.set('amz2', num((1 / az).toFixed(5)));
    roE.set('lep', num('−' + parts.lep.toFixed(2)));
    roE.set('qua', num('−' + parts.qua.toFixed(2)));
    var sumAll = QED_F.reduce(function (a, f) { return a + f[2] * f[3]; }, 0);
    var lnL = qedAinv(1e4) / (2 / (3 * PI) * sumAll);
    var log10L = 4 + lnL / Math.LN10;
    roE.set('lp', K.tex('\\sim10^{' + Math.round(log10L) + '}\\GeV'));
  }

  function drawExplorer() {
    var c = col, s = c.series[2], N = st.N, nf = st.nf, two = st.twoExp;
    var B0 = b0g(N, nf), B1 = b1g(N, nf);
    // reference: QCD-like N_c = 3, n_f = 5 at the same order
    var ref = expCurve(3, 5, two);
    var main = expCurve(N, nf, two);
    // poles / fixed points
    var poleQ = B0 !== 0 ? MU0 * Math.exp(-2 * PI / (B0 * A_MU0)) : Infinity;
    if (!two && poleQ >= 1 && poleQ <= 1e4) {
      vline(poleQ, '5 3');
      lab(K.tex(B0 > 0 ? '\\Lambda' : '\\text{Landau pole}'), C.x(poleQ) + 5, C.margin.t + 10, { color: c.ink2, fontSize: '.74rem', transform: 'translate(0,-50%)' });
    }
    var astar = (B0 > 0 && B1 < 0) ? -4 * PI * B0 / B1 : null;
    if (two && astar && astar < 0.7) {
      var ya = C.y(astar);
      K.svg('line', { x1: C.margin.l, x2: C.w - C.margin.r, y1: ya, y2: ya, stroke: s, 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }, gDeco);
      // the trajectory never crosses alpha_*: label on the side of the line away from the curve
      lab(K.tex('\\alpha_*') + ' ' + num(astar.toFixed(3)), C.margin.l + 6, A_MU0 > astar ? ya + 11 : ya - 10, { color: c.ink2, fontSize: '.72rem', transform: 'translate(0,-50%)', background: K.alpha(c.surface, 0.8), padding: '0 3px', borderRadius: '3px' });
    }
    if (!(N === 3 && nf === 5)) curve(ref, c.ink2, 1.5, '5 4', 0.8);
    curve(main, s, 2.4);
    marker(MU0, A_MU0, s);
    lab(K.tex('\\alpha(\\mu_0)=0.118'), C.x(MU0) + 8, C.y(A_MU0) - 14, { fontSize: '.72rem', transform: 'translate(0,-50%)', color: c.ink2, background: K.alpha(c.surface, 0.8), padding: '0 3px', borderRadius: '3px' });
    legend([
      { label: '$\\SU(' + N + ')$, $n_f=' + nf + '$, ' + (two ? '2-loop' : '1-loop'), color: s, kind: 'line' },
      !(N === 3 && nf === 5) ? { label: 'QCD-like reference $N_c=3$, $n_f=5$', color: c.ink2, kind: 'dash' } : null,
      { label: 'fixed input $\\alpha(\\mu_0)$ at $\\mu_0=m_Z$', color: s, kind: 'dot' }
    ].filter(Boolean));
    // readouts
    var n3 = 11 * N - 2 * nf;
    roX.set('b0', K.tex(frac3(n3)));
    roX.set('af', num(K.fmt(5.5 * N, 3)));
    // formal one-loop poles can be absurdly far away: plain units in a readable range, powers of ten otherwise
    if (B0 > 0) roX.set('pole', poleQ >= 1e-3 ? K.tex('\\Lambda\\approx') + ' ' + num(qStr(poleQ)) : K.tex('\\Lambda\\approx' + pow10TeX(poleQ) + '\\GeV'));
    else if (B0 < 0) roX.set('pole', 'Landau ' + K.tex('\\approx' + pow10TeX(poleQ) + '\\GeV'));
    else roX.set('pole', 'none (coupling frozen)');
    roX.set('b1', num(K.fmt(B1, 4)));
    roX.set('bz', astar ? num(astar.toFixed(3)) : '—');
    var above = two && astar && A_MU0 > astar;
    var bzNote = two && astar && !above
      ? ' Towards low ' + K.tex('Q') + ' it flows to the two-loop infrared fixed point ' + K.tex('\\alpha_*\\approx' + astar.toFixed(3)) +
        (astar > 0.3 ? ', too strong a coupling for two-loop perturbation theory to be trusted.' : ' (Banks–Zaks).')
      : '';
    badge.innerHTML = (B0 > 0
      ? (above
        ? '<span class="vk-ok">✓ ' + K.tex('\\beta_0>0') + ': asymptotically free</span> near ' + K.tex('\\alpha=0') + ' — but the input ' + K.tex('\\alpha(\\mu_0)=0.118') + ' lies above the two-loop fixed point ' + K.tex('\\alpha_*') + ', so on this trajectory ' + K.tex('\\alpha') + ' grows with ' + K.tex('Q') + ' and approaches ' + K.tex('\\alpha_*') + ' in the infrared.'
        : '<span class="vk-ok">✓ ' + K.tex('\\beta_0>0') + ': asymptotically free</span> — the coupling decreases logarithmically at high ' + K.tex('Q') + ' (antiscreening wins).' + bzNote)
      : B0 < 0
        ? '<span class="vk-bad">✗ ' + K.tex('\\beta_0<0') + ': not asymptotically free</span> — screening by the fermions wins; the coupling grows with ' + K.tex('Q') + '.'
        : '<span style="font-weight:700">' + K.tex('\\beta_0=0') + '</span>: the one-loop β function vanishes' + (two ? '; at two loops ' + K.tex('\\beta_1<0') + ' makes the coupling grow slowly with ' + K.tex('Q') + '.' : ', so the coupling does not run at this order.')) +
      '<br><span style="color:var(--chart-ink-2)">Asymptotically free iff ' + K.tex('n_f<\\tfrac{11}{2}N_c') + ', i.e. ' + K.tex('n_f<' + K.fmt(5.5 * N, 3)) + ' for ' + K.tex('N_c=' + N) + '.</span>';
    expNote.innerHTML = K.rich(two
      ? 'Two loops: $\\beta_1=\\tfrac{34}{3}N_c^2-\\tfrac{10}{3}N_cn_f-2C_Fn_f$. If $\\beta_0>0>\\beta_1$ the coupling flows to an infrared fixed point $\\alpha_*=-4\\pi\\beta_0/\\beta_1$ (Banks–Zaks; trustworthy only when $\\alpha_*\\ll1$).'
      : 'One loop: $\\alpha(Q)=\\alpha(\\mu_0)/[1+\\tfrac{\\beta_0\\alpha(\\mu_0)}{4\\pi}\\ln(Q^2/\\mu_0^2)]$ with $\\alpha(\\mu_0)=0.118$ fixed at $\\mu_0=m_Z$. Gluon self-interaction contributes $+\\tfrac{11}{3}N_c$ (antiscreening), each Dirac flavour $-\\tfrac23$ (screening).');
  }

  function drawMap() {
    if (st.mode !== 'explorer') return;
    var c = col, s = c.series[2], two = st.twoExp;
    while (gMap.firstChild) gMap.removeChild(gMap.firstChild);
    while (gMapOver.firstChild) gMapOver.removeChild(gMapOver.firstChild);
    mapLabels.forEach(function (n) { n.remove(); }); mapLabels = [];
    var X = Mp.x, Y = Mp.y;
    // AF region n_f < 11 N_c / 2
    var yTop = 6.55, yBot = 1.45, xR = 20.6, xL = -0.6;
    var poly = [[xL, yBot], [5.5 * yBot, yBot], [xR, xR / 5.5], [xR, yTop], [xL, yTop]];
    K.svg('polygon', { points: poly.map(function (p) { return X(p[0]) + ',' + Y(p[1]); }).join(' '), fill: K.alpha(s, 0.1), stroke: 'none' }, gMap);
    K.svg('line', { x1: X(5.5 * yBot), y1: Y(yBot), x2: X(xR), y2: Y(xR / 5.5), stroke: s, 'stroke-width': 1.6 }, gMap);

    if (two) {
      // lower edge of the two-loop conformal window: beta1 = 0  <=>  n_f = 34N^3/(13N^2 - 3)
      var cpts = K.linspace(yBot, yTop, 60).map(function (N) { return [34 * N * N * N / (13 * N * N - 3), N]; });
      K.svg('path', { d: K.path(cpts, X, Y), fill: 'none', stroke: c.ink2, 'stroke-width': 1.4, 'stroke-dasharray': '5 3' }, gMap);

    }
    for (var N = 2; N <= 6; N++) for (var n = 0; n <= 20; n++) {
      var af = b0g(N, n) > 1e-12, zero = Math.abs(b0g(N, n)) < 1e-12;
      K.svg('circle', { cx: X(n), cy: Y(N), r: 3.2, fill: af ? s : c.surface, stroke: af ? 'none' : (zero ? c.ink : c.ink2), 'stroke-width': 1.2 }, gMapOver);
    }
    // QCD and the current selection
    K.svg('circle', { cx: X(6), cy: Y(3), r: 6.5, fill: 'none', stroke: c.ink, 'stroke-width': 1.2, 'stroke-dasharray': '2 2' }, gMapOver);
    mlab('QCD', X(6), (Y(3) + Y(4)) / 2, { color: c.ink2, fontSize: '.64rem', fontWeight: '650', background: K.alpha(c.surface, 0.85), padding: '0 2px', borderRadius: '3px', lineHeight: '1.1' });
    K.svg('circle', { cx: X(st.nf), cy: Y(st.N), r: 7, fill: b0g(st.N, st.nf) > 1e-12 ? s : c.surface, stroke: c.ink, 'stroke-width': 2 }, gMapOver);
    makeLegend(mapLegend, [
      { label: 'asymptotically free ($\\beta_0>0$)', color: s, kind: 'dot' },
      { label: 'not asymptotically free', color: c.ink2, kind: 'dot', fill: c.surface, stroke: c.ink2 },
      { label: '$\\beta_0=0$: $n_f=\\tfrac{11}{2}N_c$', color: s, kind: 'line' },
      two ? { label: '$\\beta_1=0$ (the two-loop conformal window lies between the lines)', color: c.ink2, kind: 'dash' } : null
    ].filter(Boolean));
  }

  function draw() {
    col = K.colors(el);
    clearDeco();
    hideHover();
    if (st.mode === 'qcd') drawQCD();
    else if (st.mode === 'qed') drawQED();
    else drawExplorer();
    K.attrs(hLine, { stroke: col.axis });
  }

  /* ---------------------------------------------------------------- hover */
  function hideHover() { tip.hide(); [hLine, hDot, hDot2].forEach(function (n) { n.setAttribute('visibility', 'hidden'); }); }
  function onMove(e) {
    var r = C.svg.getBoundingClientRect(), px = e.clientX - r.left;
    if (px < C.margin.l || px > C.w - C.margin.r) { hideHover(); return; }
    var Q = C.xInv(px), html, y1, y2 = null, color;
    if (st.mode === 'qcd') {
      var a = alphaS(Q, st.a0, st.two), ao = st.other ? alphaS(Q, st.a0, !st.two) : null;
      color = col.series[0]; y1 = a; y2 = ao;
      html = K.tex('Q=') + ' ' + num(qStr(Q)) + '<br>' + K.tex('\\alpha_s=') + ' ' + num(a.toFixed(4)) + ' (' + (st.two ? '2' : '1') + '-loop)' +
        (ao != null ? '<br><span style="color:var(--chart-ink-2)">' + num(ao.toFixed(4)) + ' (' + (st.two ? '1' : '2') + '-loop)</span>' : '') +
        '<br>' + K.tex('n_f=' + nfAt(Q)) + ', ' + K.tex('\\beta_0=' + frac3(33 - 2 * nfAt(Q)));
    } else if (st.mode === 'qed') {
      var ai = qedAinv(Q);
      color = col.series[1]; y1 = ai;
      var act = QED_F.filter(function (f) { return Q > f[1]; }).map(function (f) { return f[0]; });
      html = K.tex('Q=') + ' ' + num(qStr(Q)) + '<br>' + K.tex('1/\\alpha=') + ' ' + num(ai.toFixed(2)) + ', ' + K.tex('\\alpha=') + ' ' + num((1 / ai).toFixed(6)) +
        '<br><span style="color:var(--chart-ink-2)">active: ' + K.tex(act.join(',\\,')) + '</span>';
    } else {
      var ax = expAlpha(Q, st.N, st.nf, st.twoExp);
      color = col.series[2]; y1 = ax;
      html = K.tex('Q=') + ' ' + num(qStr(Q)) + '<br>' + K.tex('\\alpha=') + ' ' + (isFinite(ax) ? num(ax.toFixed(4)) : 'beyond the pole');
    }
    var X = C.x(Q);
    K.attrs(hLine, { x1: X, x2: X, y1: C.margin.t, y2: C.h - C.margin.b, visibility: 'visible' });
    if (isFinite(y1) && y1 >= C.yAxis.min && y1 <= C.yAxis.max) K.attrs(hDot, { cx: X, cy: C.y(y1), fill: color, stroke: col.surface, visibility: 'visible' });
    else hDot.setAttribute('visibility', 'hidden');
    if (y2 != null && isFinite(y2) && y2 >= C.yAxis.min && y2 <= C.yAxis.max) K.attrs(hDot2, { cx: X, cy: C.y(y2), fill: col.surface, stroke: color, visibility: 'visible' });
    else hDot2.setAttribute('visibility', 'hidden');
    var ty = isFinite(y1) ? C.y(Math.max(C.yAxis.min, Math.min(C.yAxis.max, y1))) : C.margin.t + 20;
    tip.show(html, X, ty);
  }
  C.svg.addEventListener('pointermove', onMove);
  C.svg.addEventListener('pointerdown', onMove);
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideHover(); });
  // the browser took the touch over (vertical swipe = page scroll): drop the read-out instead of leaving it behind
  C.svg.addEventListener('pointercancel', hideHover);

  function mapPick(e, select) {
    var r = Mp.svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var n = Math.round(Mp.xInv(x)), N = Math.round(Mp.yInv(y));
    if (n < 0 || n > 20 || N < 2 || N > 6) { mtip.hide(); return; }
    var B0 = b0g(N, n);
    mtip.show(K.tex('\\SU(' + N + '),\\ n_f=' + n) + '<br>' + K.tex('\\beta_0=' + frac3(11 * N - 2 * n)) + ' — ' + (B0 > 1e-12 ? 'asymptotically free' : B0 < -1e-12 ? 'not AF' : 'marginal at one loop'), Mp.x(n), Mp.y(N));
    if (select) { st.N = N; st.nf = n; slN.set(N, true); slF.set(n, true); draw(); drawMap(); }
  }
  Mp.svg.addEventListener('pointermove', function (e) { mapPick(e, false); });
  Mp.svg.addEventListener('pointerdown', function (e) { mapPick(e, false); });
  // select on click, not on pointerdown: a finger that lands on the map to scroll the page must not change the theory
  Mp.svg.addEventListener('click', function (e) { mapPick(e, true); });
  Mp.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') mtip.hide(); });
  // touch: tooltips stay up after a tap (pointerleave is ignored), so any press outside the two charts closes them
  function onDocDown(e) { if (!C.svg.contains(e.target) && !Mp.svg.contains(e.target)) { hideHover(); mtip.hide(); } }
  document.addEventListener('pointerdown', onDocDown, true);

  /* ---------------------------------------------------------------- modes */
  function setMode() {
    var m = st.mode;
    hideHover(); mtip.hide();
    pQCD.style.display = m === 'qcd' ? '' : 'none';
    pQED.style.display = m === 'qed' ? '' : 'none';
    pExp.style.display = m === 'explorer' ? '' : 'none';
    mapBox.style.display = m === 'explorer' ? '' : 'none';
    // the loop-order control lives in the QCD group and moves to the explorer group
    var segEl = segOrd.el;
    if (m === 'explorer') { ordHolder.appendChild(segEl); segOrd.set(st.twoExp ? '2' : '1', true); }
    else { gq.insertBefore(segEl, cbOther.el); segOrd.set(st.two ? '2' : '1', true); }
    modeHint.innerHTML = K.rich({
      qcd: 'Non-abelian $\\SU(3)$: $\\beta_0=11-\\tfrac23n_f>0$, so $\\alpha_s$ <b>decreases</b> at high energy.',
      qed: 'Abelian $\\U(1)$: only screening, so $\\alpha$ <b>increases</b> slowly with energy.',
      explorer: 'Vary the gauge group $\\SU(N_c)$ and the number of quark flavours.'
    }[m]);
    if (m === 'qcd') { C.xAxis.min = 1; C.xAxis.max = 1e4; C.yAxis.min = 0; C.yAxis.max = 0.7; C.yAxis.label = '$\\alpha_s(Q)$'; C.yAxis.ticks = null; }
    else if (m === 'qed') { C.xAxis.min = 1e-3; C.xAxis.max = 1e4; C.yAxis.min = 118; C.yAxis.max = 140; C.yAxis.label = '$1/\\alpha(Q)$'; C.yAxis.ticks = [118, 120, 122, 124, 126, 128, 130, 132, 134, 136, 138, 140]; }
    else { C.xAxis.min = 1; C.xAxis.max = 1e4; C.yAxis.min = 0; C.yAxis.max = 0.7; C.yAxis.label = '$\\alpha(Q)$'; C.yAxis.ticks = null; }
    layout(true);
  }

  var lastW = -1;
  function layout(force) {
    var w = chartBox.clientWidth;
    if (w < 10) return;
    var h = st.mode === 'explorer' ? Math.round(Math.max(250, Math.min(330, w * 0.5))) : Math.round(Math.max(290, Math.min(430, w * 0.6)));
    if (!force && w === lastW && copts.height === h) return;
    lastW = w;
    copts.height = h;
    C.redraw();   // -> draw() via onResize
    if (st.mode === 'explorer') Mp.redraw();
  }

  function resetAll() {
    var mode = st.mode;
    st = Object.assign({}, DEF);
    st.mode = mode;
    slA.set(st.a0, true); cbOther.set(st.other, true); cbBand.set(st.band, true);
    slN.set(st.N, true); slF.set(st.nf, true);
    setMode();
  }

  var offTheme = K.onTheme(function () { col = K.colors(el); draw(); drawMap(); });
  var ro = null, raf = 0;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { layout(false); }); });
    ro.observe(chartBox);
  }
  setMode();
  return { destroy: function () { if (ro) ro.disconnect(); offTheme(); document.removeEventListener('pointerdown', onDocDown, true); } };
});
