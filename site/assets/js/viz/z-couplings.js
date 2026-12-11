/* z-couplings — Z couplings versus the weak mixing angle (Electroweak §10).
 *
 * Z couplings (g/cosθ_W) f̄γ^μ(g_L P_L + g_R P_R) f with
 *   g_L = T^3 − Q s²,  g_R = −Q s²,  g_V = g_L + g_R = T^3 − 2Q s²,  g_A = g_L − g_R = T^3,
 * s² = sin²θ_W on the horizontal axis. Tree-level partial widths
 *   Γ(Z → f f̄) = N_c Γ_0 (g_V² + g_A²)(1 + δ_QCD),  Γ_0 = G_F m_Z³/(6√2 π),  δ_QCD = α_s/π (quarks),
 * asymmetry parameter A_f = 2 g_V g_A/(g_V² + g_A²). Constants from docs/CONSTANTS.md.
 */
VizKit.register('z-couplings', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var dataset = opts.dataset || {};
  injectStyle();

  var GF = 1.1663785e-5, MZ = 91.1879, ALS = 0.1180;
  var G0 = GF * MZ * MZ * MZ / (6 * Math.SQRT2 * Math.PI);        // GeV (331.8 MeV)
  var S2_MSBAR = 0.23122, S2_EFF = 0.23148, S2_OS = 0.2234;

  var FERMIONS = [
    { id: 'nu', tex: '\\nu', name: 'neutrino', T3: 0.5, Q: 0, Nc: 1, slot: 0, qtex: '0' },
    { id: 'e', tex: 'e', name: 'charged lepton', T3: -0.5, Q: -1, Nc: 1, slot: 1, qtex: '-1' },
    { id: 'u', tex: 'u', name: 'up-type quark', T3: 0.5, Q: 2 / 3, Nc: 3, slot: 2, qtex: '\\tfrac23' },
    { id: 'd', tex: 'd', name: 'down-type quark', T3: -0.5, Q: -1 / 3, Nc: 3, slot: 3, qtex: '-\\tfrac13' }
  ];
  function coup(f, x) {
    var gL = f.T3 - f.Q * x, gR = -f.Q * x, gV = f.T3 - 2 * f.Q * x, gA = f.T3;
    var s = gV * gV + gA * gA;
    return { gL: gL, gR: gR, gV: gV, gA: gA, A: 2 * gV * gA / s, G: f.Nc * G0 * s * (f.Nc === 3 ? 1 + ALS / Math.PI : 1) };
  }

  var st = { x: S2_MSBAR, mode: 'VA', hoverX: null };

  // series per mode: [fermion, key, dashed, legend tex]
  // vertex (g/cosθ_W) γ^μ (g_L P_L + g_R P_R) = (g/2cosθ_W) γ^μ (g_V − g_A γ^5): g_V, g_A come in units of g/(2cosθ_W)
  var MODES = {
    VA: { y: [-0.62, 0.62], ticks: [-0.5, -0.25, 0, 0.25, 0.5], ylab: '$Z$ coupling, units of $g/(2\\cos\\theta_W)$',
      series: [] },
    LR: { y: [-0.62, 0.62], ticks: [-0.5, -0.25, 0, 0.25, 0.5], ylab: '$Z$ coupling, units of $g/\\cos\\theta_W$', series: [] },
    A: { y: [-1.12, 1.12], ticks: [-1, -0.5, 0, 0.5, 1], ylab: 'asymmetry parameter $A_f$', series: [] }
  };
  FERMIONS.forEach(function (f) {
    MODES.VA.series.push({ f: f, key: 'gV', dash: false }, { f: f, key: 'gA', dash: true });
    MODES.LR.series.push({ f: f, key: 'gL', dash: false }, { f: f, key: 'gR', dash: true });
    MODES.A.series.push({ f: f, key: 'A', dash: false });
  });
  var KEYTEX = { gV: 'g_V', gA: 'g_A', gL: 'g_L', gR: 'g_R', A: 'A' };

  var texCache = {};
  var texCount = 0;
  function T(src) { if (!(src in texCache)) { if (++texCount > 400) { texCache = {}; texCount = 1; } texCache[src] = K.tex(src); } return texCache[src]; }
  function m(v, d) { return (Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v).toFixed(d).replace(/^-/, '−'); }

  /* ------------------------------------------------------------------ frame */
  var f = K.frame(el, {
    title: '$Z$ couplings and the weak mixing angle',
    subtitle: 'tree level, as functions of <span style="white-space:nowrap">$\\sin^2\\theta_W$</span>',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var legendBox = K.el('div', { class: 'vz-zc-legend' });
  f.stage.appendChild(legendBox);
  var chartBox = K.el('div', { class: 'vz-zc-chart' });
  f.stage.appendChild(chartBox);
  var C = K.chart(chartBox, {
    aspect: 1.75, minHeight: 280, maxHeight: 470,
    margin: { t: 30, r: 18, b: 46, l: 58 },
    x: { min: 0, max: 0.5, label: '$\\sin^2\\theta_W$', ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5] },
    y: { min: -0.62, max: 0.62, label: MODES.VA.ylab, ticks: MODES.VA.ticks },
    ariaLabel: 'Z couplings of neutrino, electron, up and down quark versus sin squared theta W',
    onResize: function () { draw(); }
  });
  C.svg.style.touchAction = 'pan-y';
  C.svg.style.cursor = 'ew-resize';
  var tip = K.tooltip(chartBox);

  var G = {
    zero: K.svg('g', null, C.plot), lines: K.svg('g', null, C.plot), anno: K.svg('g', null, C.plot),
    hover: K.svg('g', null, C.plot), anno2: K.svg('g', null, C.overlay), marker: K.svg('g', null, C.overlay)
  };
  function lab(html, cls) { var n = K.el('div', { class: 'vz-zc-lab ' + (cls || ''), html: html }); C.labels.appendChild(n); return n; }
  var markerLab = lab('', 'marker');
  var effLab = lab(T('\\sin^2\\theta^{\\rm lept}_{\\rm eff}'), 'eff');
  var annoLab = lab('', 'anno');
  var zeroLab = lab('', 'anno2');
  var seriesLabs = [];

  var tableWrap = K.el('div', { class: 'vz-zc-tablewrap' });
  f.stage.appendChild(tableWrap);
  var table = K.el('table', { class: 'vk-table vz-zc-table' });
  tableWrap.appendChild(table);

  /* ------------------------------------------------------------------ panel */
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Drag across the chart (or use the slider) to move the marker. The table lists every coupling, the partial width and the asymmetry at that value of $\\sin^2\\theta_W$.') }));
  }
  var seg = K.segmented({ parent: f.panel, label: 'Show', value: st.mode,
    options: [{ value: 'VA', label: '$g_V,\\,g_A$' }, { value: 'LR', label: '$g_L,\\,g_R$' }, { value: 'A', label: '$A_f$' }],
    onChange: function (v) { st.mode = v; setMode(); } });
  var gX = K.group(f.panel, 'Marker');
  var sl = K.slider({ parent: gX, label: '$\\sin^2\\theta_W$', min: 0, max: 0.5, step: 0.00001, value: st.x,
    format: function (v) { return v.toFixed(5); }, onInput: function (v) { st.x = v; update(); } });
  var bx = K.el('div', { class: 'vk-btns' });
  gX.appendChild(bx);
  [[S2_MSBAR, '$\\overline{\\rm MS}$ 0.23122', 'MS-bar value at m_Z (PDG)'], [S2_EFF, 'eff. 0.23148', 'effective leptonic angle, measured average'],
    [S2_OS, 'on-shell 0.2234', '1 − m_W²/m_Z²'], [0.25, '$\\tfrac14$', 'g_V of the electron vanishes'], [0.375, '$\\tfrac38$', 'SU(5) GUT value at the unification scale']].forEach(function (b) {
    K.button({ parent: bx, label: b[1], title: b[2], primary: b[0] === S2_MSBAR, onClick: function () { setX(b[0]); } });
  });
  var ro = K.readout({ parent: f.panel, rows: [
    { key: '$\\Gamma_0=G_Fm_Z^3/(6\\sqrt2\\pi)$', id: 'g0' },
    { key: '$\\Gamma_{\\rm had}=2\\Gamma_u+3\\Gamma_d$', id: 'had' },
    { key: '$\\Gamma_{\\rm inv}=3\\Gamma_{\\nu\\bar\\nu}$', id: 'inv' },
    { key: '$\\Gamma_Z$ (3 $\\nu$, 3 $\\ell$, 5 $q$)', id: 'gz' },
    { key: '$R_\\ell=\\Gamma_{\\rm had}/\\Gamma_{\\ell\\ell}$', id: 'rl' }
  ] });
  K.note(f.panel, 'Tree level with $m_Z=91.1879\\GeV$, $G_F$ from the muon lifetime, $\\delta_{\\rm QCD}=\\alpha_s/\\pi$ with $\\alpha_s=0.1180$ for quarks; $\\Gamma_{\\ell\\ell}$ per charged-lepton flavour (massless). Measured: $\\Gamma_Z=2.4955\\GeV$, $R_\\ell=20.767$. The small triangle on the horizontal axis marks the measured effective leptonic angle $\\sin^2\\theta^{\\rm lept}_{\\rm eff}=0.23148$.');

  /* --------------------------------------------------------------- drawing */
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function setMode() {
    var M = MODES[st.mode];
    C.yAxis.min = M.y[0]; C.yAxis.max = M.y[1]; C.yAxis.ticks = M.ticks; C.yAxis.label = M.ylab;
    C.redraw();      // → onResize → draw()
    legend();
  }
  function setX(x) { st.x = x; sl.set(x, true); update(); }

  function legend() {
    var c = K.colors(el);
    legendBox.innerHTML = FERMIONS.map(function (fm) {
      return '<span class="vz-zc-li"><i style="background:' + c.series[fm.slot] + '"></i>' + T(fm.tex) + '<span class="vz-zc-nm">' + fm.name + '</span></span>';
    }).join('');
    var keyTxt = st.mode === 'VA' ? 'solid $g_V$ · dashed $g_A=T^3$' : st.mode === 'LR' ? 'solid $g_L$ · dashed $g_R$' : '$A_f=2g_Vg_A/(g_V^2+g_A^2)$';
    legendBox.appendChild(K.el('span', { class: 'vz-zc-key', html: K.rich(keyTxt) }));
  }

  function seriesY(s, x) { return coup(s.f, x)[s.key]; }

  function draw() {
    var c = K.colors(el), M = MODES[st.mode];
    clear(G.zero); clear(G.lines); clear(G.anno);
    // zero line
    K.svg('line', { x1: C.x(0), x2: C.x(0.5), y1: C.y(0), y2: C.y(0), stroke: c.axis, 'stroke-width': 1 }, G.zero);
    var xs = K.linspace(0, 0.5, 101);
    // overlapping dashed g_A lines are interleaved (ν with u at +1/2, e with d at −1/2)
    var overlapIdx = { nu: 0, u: 1, e: 0, d: 1 };
    // draw solid first, dashed on top
    var ordered = M.series.filter(function (s) { return !s.dash; }).concat(M.series.filter(function (s) { return s.dash; }));
    ordered.forEach(function (s) {
      var pts = xs.map(function (x) { return [x, seriesY(s, x)]; });
      var a = { d: K.path(pts, C.x, C.y), fill: 'none', stroke: c.series[s.f.slot], 'stroke-width': s.dash ? 2 : 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': s.dash ? 'butt' : 'round' };
      if (s.dash) {
        if (s.key === 'gA') { a['stroke-dasharray'] = '7 7'; a['stroke-dashoffset'] = overlapIdx[s.f.id] * 7; }
        else a['stroke-dasharray'] = '6 4';
      }
      K.svg('path', a, G.lines);
    });
    // annotations
    seriesLabs.forEach(function (n) { n.remove(); });
    seriesLabs = [];
    if (st.mode === 'VA') {
      addLab('$g_V^\\nu=g_A^\\nu=g_A^u=+\\tfrac12$', 0.006, 0.5, 'l', -12);
      addLab('$g_A^e=g_A^d=-\\tfrac12$', 0.006, -0.5, 'l', 13);
      addLab('$g_V^u$', 0.16, coup(FERMIONS[2], 0.16).gV, 'c', 13);
      addLab('$g_V^d$', 0.14, coup(FERMIONS[3], 0.14).gV, 'c', -13);
      addLab('$g_V^e$', 0.4, coup(FERMIONS[1], 0.4).gV, 'c', 17, 12);
      // zero of g_V^e at sin²θ_W = 1/4
      K.svg('circle', { cx: C.x(0.25), cy: C.y(0), r: 4.5, fill: c.surface, stroke: c.ink, 'stroke-width': 1.6 }, G.anno);
    } else if (st.mode === 'LR') {
      addLab('$g_L^\\nu$', 0.04, 0.5, 'c', -11);
      addLab('$g_L^u$', 0.12, coup(FERMIONS[2], 0.12).gL, 'c', 13);
      addLab('$g_L^e$', 0.1, coup(FERMIONS[1], 0.1).gL, 'c', -13);
      addLab('$g_L^d$', 0.42, coup(FERMIONS[3], 0.42).gL, 'c', 13);
      addLab('$g_R^e$', 0.36, coup(FERMIONS[1], 0.36).gR, 'c', -13);
      addLab('$g_R^d$', 0.3, coup(FERMIONS[3], 0.3).gR, 'c', -13);
      addLab('$g_R^u$', 0.42, coup(FERMIONS[2], 0.42).gR, 'c', -13);
      addLab('$g_R^\\nu=0$', 0.465, 0, 'c', -12);
    } else {
      addLab('$A_\\nu=1$', 0.006, 1, 'l', -12);
      addLab('$A_d$', 0.44, coup(FERMIONS[3], 0.44).A, 'c', -13);
      addLab('$A_u$', 0.42, coup(FERMIONS[2], 0.42).A, 'c', 18, -6);
      // above the flat tail of A_e, clear of the effective-angle tick label at the bottom
      addLab('$A_e$', 0.43, coup(FERMIONS[1], 0.43).A, 'c', -13);
      K.svg('circle', { cx: C.x(0.25), cy: C.y(0), r: 4.5, fill: c.surface, stroke: c.ink, 'stroke-width': 1.6 }, G.anno);
    }
    update();
  }
  function addLab(html, x, y, align, dy, dx) {
    var n = lab(K.rich(html), 'series');
    var px = C.x(x) + (dx || 0), py = C.y(y) + (dy || 0);
    n.style.left = px + 'px'; n.style.top = py + 'px';
    n.style.transform = align === 'r' ? 'translate(-100%,-50%)' : align === 'l' ? 'translate(0,-50%)' : 'translate(-50%,-50%)';
    seriesLabs.push(n);
    return n;
  }

  var narrow = false;
  function update() {
    var c = K.colors(el), M = MODES[st.mode], x = st.x;
    narrow = C.w < 560;
    f.root.classList.toggle('vz-zc-narrow', narrow);
    clear(G.marker);
    var X = C.x(x), top = C.margin.t, bot = C.h - C.margin.b;
    // effective-angle tick on the bottom axis
    var XE = C.x(S2_EFF);
    K.svg('path', { d: 'M' + XE + ',' + (bot - 1) + 'l-5,7h10z', fill: c.ink2 }, G.marker);
    effLab.style.left = (XE + 9) + 'px'; effLab.style.top = (bot - 11) + 'px';
    // marker line + handle
    K.svg('line', { x1: X, x2: X, y1: top - 4, y2: bot, stroke: c.ink, 'stroke-width': 1.5 }, G.marker);
    K.svg('rect', { x: X - 6, y: top - 16, width: 12, height: 14, rx: 3, fill: c.ink }, G.marker);
    K.svg('line', { x1: X - 2, x2: X - 2, y1: top - 12, y2: top - 6, stroke: c.surface, 'stroke-width': 1 }, G.marker);
    K.svg('line', { x1: X + 2, x2: X + 2, y1: top - 12, y2: top - 6, stroke: c.surface, 'stroke-width': 1 }, G.marker);
    markerLab.innerHTML = T('\\sin^2\\theta_W=') + ' <span class="num">' + x.toFixed(5) + '</span>';
    var right = X < C.x(0.36);
    markerLab.style.left = (X + (right ? 11 : -11)) + 'px';
    markerLab.style.top = (top - 9) + 'px';
    markerLab.style.transform = right ? 'translate(0,-50%)' : 'translate(-100%,-50%)';
    // dots where the marker crosses each series (one per distinct value; coincident dots drawn once, interleaved colours)
    var seen = {};
    M.series.forEach(function (s) {
      var y = seriesY(s, x), key = y.toFixed(6);
      var col = c.series[s.f.slot];
      if (seen[key]) { seen[key].push(col); return; }
      seen[key] = [col];
    });
    Object.keys(seen).forEach(function (key) {
      var y = +key, cols = seen[key], Y = C.y(y);
      if (cols.length === 1) K.svg('circle', { cx: X, cy: Y, r: 4.5, fill: cols[0], stroke: c.surface, 'stroke-width': 2 }, G.marker);
      else {
        // coincident values: split dot
        K.svg('circle', { cx: X, cy: Y, r: 5.5, fill: c.surface }, G.marker);
        cols.forEach(function (col, i) {
          var a0 = -Math.PI / 2 + 2 * Math.PI * i / cols.length, a1 = a0 + 2 * Math.PI / cols.length, r = 4.5;
          K.svg('path', { d: 'M' + X + ',' + Y + 'L' + (X + r * Math.cos(a0)) + ',' + (Y + r * Math.sin(a0)) + 'A' + r + ',' + r + ' 0 0,1 ' + (X + r * Math.cos(a1)) + ',' + (Y + r * Math.sin(a1)) + 'Z', fill: col }, G.marker);
        });
      }
    });
    // electron annotation: a two-line callout parked in an empty region, with a leader to the marker dot
    clear(G.anno2);
    if (st.mode === 'VA' || st.mode === 'A') {
      var ce = coup(FERMIONS[1], x), yv = st.mode === 'VA' ? ce.gV : ce.A;
      var gv = ce.gV, dA = -2 * (0.25 - gv * gv) / Math.pow(gv * gv + 0.25, 2);   // dA_e/ds² = 2 dA_e/dg_V
      annoLab.innerHTML = st.mode === 'VA'
        ? T('g_V^e=-\\tfrac12+2\\sin^2\\theta_W') + '<br><span class="num">= ' + m(ce.gV, 4) + '</span>' + (Math.abs(ce.gV) < 0.06 ? ' <span class="dim">— nearly zero</span>' : '')
        : T('A_e') + '<span class="num"> = ' + m(ce.A, 4) + '</span><br>' + T('\\mathrm{d}A_e/\\mathrm{d}\\sin^2\\theta_W') + '<span class="num"> = ' + m(dA, 2) + '</span>';
      annoLab.style.display = '';
      var leftSide = st.mode === 'VA' ? x > 0.19 : x > 0.2;
      var ax = leftSide ? 0.012 : 0.488, ay = st.mode === 'VA' ? (leftSide ? 0.1 : -0.375) : (leftSide ? -0.55 : 0.55);
      var bxp = C.x(ax), byp = C.y(ay);
      annoLab.style.left = bxp + 'px'; annoLab.style.top = byp + 'px';
      annoLab.style.transform = leftSide ? 'translate(0,-50%)' : 'translate(-100%,-50%)';
      var w = annoLab.offsetWidth;
      var ex = leftSide ? bxp + w : bxp - w, eyp = C.y(yv);
      K.svg('line', { x1: ex, y1: byp, x2: X + (leftSide ? -6 : 6), y2: eyp, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '3 2' }, G.anno2);
      zeroLab.style.display = '';
      // on phones the A_u curve runs close above the zero of A_e: short label, closer to the axis
      var shortA = st.mode === 'A' && narrow;
      zeroLab.innerHTML = (st.mode === 'VA' ? T('g_V^e=0') : T('A_e=0')) + (shortA ? '' : ' at ' + T('\\tfrac14'));
      // the free quadrant next to the zero: below-right for g_V^e (rising line), above-right for A_e (falling curve)
      zeroLab.style.top = (C.y(0) + (st.mode === 'VA' ? 15 : shortA ? -10 : -15)) + 'px';
      zeroLab.style.left = (C.x(0.25) + 8) + 'px'; zeroLab.style.transform = 'translate(0,-50%)';
      if (narrow) { annoLab.style.display = 'none'; clear(G.anno2); }
    } else { annoLab.style.display = 'none'; zeroLab.style.display = 'none'; }
    hoverLayer();
    tableFill();
    readouts();
  }

  function tableFill() {
    var x = st.x, c = K.colors(el);
    var cLR = st.mode !== 'LR' ? ' class="c-opt"' : '', cVA = st.mode === 'LR' ? ' class="c-opt"' : '', cT = ' class="c-opt"';
    var head = '<thead><tr><th>$f$</th><th' + cT + '>$T^3$</th><th>$Q$</th><th' + cLR + '>$g_L$</th><th' + cLR + '>$g_R$</th><th' + cVA + '>$g_V$</th><th' + cVA + '>$g_A$</th><th>' + (narrow ? '$\\Gamma_f$' : '$\\Gamma(Z\\to f\\bar f)$') + ' [MeV]</th><th>$A_f$</th></tr></thead>';
    var dp = narrow ? 3 : 4;
    var body = FERMIONS.map(function (fm) {
      var k = coup(fm, x);
      var gv = m(k.gV, dp);
      if (fm.id === 'e') gv = '<b class="vz-zc-hl">' + gv + '</b>';
      return '<tr><td><i class="vz-zc-sw" style="background:' + c.series[fm.slot] + '"></i>$' + fm.tex + '$</td><td' + cT + '>$' + (fm.T3 > 0 ? '+\\tfrac12' : '-\\tfrac12') + '$</td><td>$' + fm.qtex + '$</td><td' + cLR + '>' + m(k.gL, dp) + '</td><td' + cLR + '>' + m(k.gR, dp) + '</td><td' + cVA + '>' + gv + '</td><td' + cVA + '>' + m(k.gA, dp) + '</td><td>' + (k.G * 1000).toFixed(1) + '</td><td>' + m(k.A, dp) + '</td></tr>';
    }).join('');
    table.innerHTML = K.rich(head + '<tbody>' + body + '</tbody>');
  }
  function readouts() {
    var x = st.x, W = {};
    FERMIONS.forEach(function (fm) { W[fm.id] = coup(fm, x).G; });
    var had = 2 * W.u + 3 * W.d, gz = had + 3 * W.e + 3 * W.nu;
    ro.set('g0', (G0 * 1000).toFixed(1) + ' MeV');
    ro.set('had', (had * 1000).toFixed(1) + ' MeV');
    ro.set('inv', (3 * W.nu * 1000).toFixed(1) + ' MeV');
    ro.set('gz', gz.toFixed(4) + ' GeV');
    ro.set('rl', (had / W.e).toFixed(2));
  }

  /* -------------------------------------------------- hover and dragging */
  function hoverLayer() {
    clear(G.hover);
    if (st.hoverX == null) return;
    var c = K.colors(el), X = C.x(st.hoverX);
    K.svg('line', { x1: X, x2: X, y1: C.margin.t, y2: C.h - C.margin.b, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.8 }, G.hover);
  }
  var dragging = false, pend = null;
  function xFromEvent(e) { var b = C.svg.getBoundingClientRect(); return K.clamp(C.xInv(e.clientX - b.left), 0, 0.5); }
  function startDrag(e) {
    dragging = true;
    try { C.svg.setPointerCapture(e.pointerId); } catch (err) { /* pointer already released */ }
    setX(+xFromEvent(e).toFixed(5));
    tip.hide(); st.hoverX = null; hoverLayer();
  }
  C.svg.addEventListener('pointerdown', function (e) {
    var b = C.svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px < C.margin.l - 8 || px > C.w - C.margin.r + 8 || py < C.margin.t - 22 || py > C.h - C.margin.b + 4) return;
    // Touch: the chart keeps touch-action pan-y so that a vertical swipe scrolls the page. The marker
    // follows a horizontal drag or a tap; which one it is is decided by the first few pixels of motion.
    if (e.pointerType === 'touch') { pend = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    startDrag(e);
  });
  C.svg.addEventListener('pointermove', function (e) {
    if (pend && e.pointerId === pend.id) {
      var ddx = e.clientX - pend.x, ddy = e.clientY - pend.y;
      if (Math.abs(ddx) > 6 && Math.abs(ddx) > Math.abs(ddy)) { pend = null; startDrag(e); }
      else if (Math.abs(ddy) > 10) pend = null;          // a scroll gesture: leave the marker alone
      return;
    }
    if (dragging) { setX(+xFromEvent(e).toFixed(5)); return; }
    if (e.pointerType === 'touch') return;                 // the table already lists the values at the marker
    var b = C.svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px < C.margin.l || px > C.w - C.margin.r || py < C.margin.t || py > C.h - C.margin.b) { tip.hide(); st.hoverX = null; hoverLayer(); return; }
    var x = xFromEvent(e);
    st.hoverX = x; hoverLayer();
    var M = MODES[st.mode], c = K.colors(el);
    var rows = M.series.map(function (s) {
      var v = seriesY(s, x);
      return '<div class="vz-zc-tiprow"><i style="border-top:2px ' + (s.dash ? 'dashed ' : 'solid ') + c.series[s.f.slot] + '"></i><b>' + m(v, 4) + '</b>&nbsp;' + T(s.key === 'A' ? 'A_{' + s.f.tex + '}' : KEYTEX[s.key] + '^{' + s.f.tex + '}') + '</div>';
    }).join('');
    tip.show('<div class="vz-zc-tiphead">' + T('\\sin^2\\theta_W=') + ' ' + x.toFixed(4) + '</div>' + rows, C.x(x), py);
  });
  C.svg.addEventListener('pointerup', function (e) {
    if (pend && e.pointerId === pend.id) { pend = null; setX(+xFromEvent(e).toFixed(5)); return; }   // a tap moves the marker
    dragging = false;
  });
  C.svg.addEventListener('pointercancel', function () { pend = null; dragging = false; });
  C.svg.addEventListener('pointerleave', function () { if (!dragging) { tip.hide(); st.hoverX = null; hoverLayer(); } });

  /* ---------------------------------------------------------- init */
  var preset = (dataset.preset || '').toLowerCase();
  if (preset === 'lr' || preset === 'gl-gr') st.mode = 'LR';
  if (preset === 'asym' || preset === 'a') st.mode = 'A';
  seg.set(st.mode, true);
  var offTheme = K.onTheme(function () { legend(); draw(); });
  setMode();
  draw();
  return { destroy: function () { offTheme(); } };

  function injectStyle() {
    if (document.getElementById('vz-zc-style')) return;
    var css = [
      '.vz-zc-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 18px;padding:2px 6px 4px}',
      '.vz-zc-li{display:inline-flex;align-items:center;gap:6px;font-size:.78rem;color:var(--chart-ink-2);white-space:nowrap}',
      '.vz-zc-li i{display:inline-block;width:16px;height:3px;border-radius:2px}',
      '.vz-zc-li .katex{font-size:1.08em;color:var(--chart-ink)}',
      '.vz-zc-nm{margin-left:1px}',
      '.vz-zc-key{font-size:.76rem;color:var(--chart-ink-2)}',
      '.vz-zc-key .katex{font-size:1.02em}',
      '.vz-zc-lab{font-size:.8rem;line-height:1.1}',
      '.vz-zc-lab .katex{font-size:1.04em}',
      '.vz-zc-lab.series{color:var(--chart-ink);background:color-mix(in srgb,var(--chart-surface) 82%,transparent);padding:1px 3px;border-radius:4px}',
      '.vz-zc-lab.marker{font-size:.78rem;color:var(--chart-ink);white-space:nowrap}',
      '.vz-zc-lab .num{font-variant-numeric:tabular-nums}',
      '.vz-zc-lab.eff{font-size:.72rem;color:var(--chart-ink-2);transform:translate(0,-50%) !important}',
      '.vz-zc-lab.anno{font-size:.76rem;line-height:1.45;color:var(--chart-ink);background:color-mix(in srgb,var(--chart-surface) 92%,transparent);padding:4px 8px;border-radius:6px;border:1px solid var(--rule-strong);white-space:nowrap}',
      '.vz-zc-lab.anno2{font-size:.72rem;color:var(--chart-ink-2)}',
      '.vz-zc-tablewrap{overflow-x:auto;margin:6px 4px 2px}',
      '.vz-zc-table td,.vz-zc-table th{white-space:nowrap}',
      '.vz-zc-table th{font-size:.74rem}',
      '.vz-zc-table .katex{font-size:1em}',
      '.vz-zc-table td{font-variant-numeric:tabular-nums}',
      '.vz-zc-hl{color:var(--chart-ink);background:color-mix(in srgb,var(--chart-ink) 9%,transparent);padding:0 4px;border-radius:3px;font-weight:700}',
      '.vz-zc-lab .dim{color:var(--chart-ink-2)}',
      '.vz-zc-sw{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:0}',
      '.vz-zc-tiphead{color:var(--chart-ink-2);margin-bottom:3px}',
      '.vz-zc-tiprow{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;line-height:1.5}',
      '.vz-zc-tiprow i{display:inline-block;width:14px;height:0}',
      '.vz-zc-narrow .vz-zc-lab{font-size:.7rem}',
      '.vz-zc-narrow .vz-zc-lab.series{padding:0 2px}',
      '.vz-zc-narrow .vz-zc-table .c-opt{display:none}',
      '.vz-zc-narrow .vz-zc-table{font-size:.74rem}',
      '.vz-zc-narrow .vz-zc-table td,.vz-zc-narrow .vz-zc-table th{padding:4px 4px}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'vz-zc-style';
    s.textContent = css;
    document.head.appendChild(s);
  }
});
