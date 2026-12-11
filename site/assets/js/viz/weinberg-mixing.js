/* weinberg-mixing — The Weinberg rotation (Electroweak §9).
 *
 * The plane of couplings to (W^3, B): every field sits at (g T^3, g' Y). The orthonormal axes
 *   A-hat = (sin θ_W, cos θ_W),  Z-hat = (cos θ_W, −sin θ_W),  tan θ_W = g'/g,
 * are the photon and Z directions. Projection onto A-hat gives
 *   g T^3 sinθ + g' Y cosθ = (g g'/√(g²+g'²)) (T^3 + Y) = e Q,
 * projection onto Z-hat gives (g²T^3 − g'²Y)/√(g²+g'²) = (g/cosθ_W)(T^3 − sin²θ_W Q).
 * The plot uses an isotropic scale so that the rotation is a genuine rotation on screen.
 * All numbers are tree level with v = 246.22 GeV (docs/CONSTANTS.md).
 */
VizKit.register('weinberg-mixing', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var dataset = opts.dataset || {};
  injectStyle();

  var VEV = 246.22;                                   // GeV, (√2 G_F)^(-1/2)
  var MW = 80.3625, MZ = 91.1879;                     // GeV, PDG26 (docs/CONSTANTS.md)
  // On-shell tree-level couplings from m_W, m_Z and v: g = 2m_W/v = 0.6528, g' = 0.3500.
  // Kept unrounded so that the "Measured" preset reproduces m_W and m_Z exactly.
  var ONSHELL = (function () { var g = 2 * MW / VEV, G = 2 * MZ / VEV; return { g: g, gp: Math.sqrt(G * G - g * g) }; })();
  // MS-bar at m_Z from 1/α̂ = 127.930 and ŝ² = 0.23122: ĝ = ê/ŝ = 0.6518, ĝ' = ê/ĉ = 0.3575 (unrounded).
  var MSBAR = (function () { var e = Math.sqrt(4 * Math.PI / 127.930), s2 = 0.23122; return { g: e / Math.sqrt(s2), gp: e / Math.sqrt(1 - s2) }; })();
  var GMIN = 0.2, GMAX = 1.0, PMIN = 0.05, PMAX = 0.8;

  var st = { g: ONSHELL.g, gp: ONSHELL.gp, showZ: false, showH: false, hover: null };

  var FIELDS = [
    { id: 'nuL', tex: '\\nu_L', T3: 0.5, Y: -0.5, sp: 0, hand: 'L', kind: 'lepton', rep: '(\\rep1,\\rep2)_{-1/2}' },
    { id: 'eL', tex: 'e_L', T3: -0.5, Y: -0.5, sp: 1, hand: 'L', kind: 'lepton', rep: '(\\rep1,\\rep2)_{-1/2}' },
    { id: 'uL', tex: 'u_L', T3: 0.5, Y: 1 / 6, sp: 2, hand: 'L', kind: 'quark', rep: '(\\rep3,\\rep2)_{1/6}' },
    { id: 'dL', tex: 'd_L', T3: -0.5, Y: 1 / 6, sp: 3, hand: 'L', kind: 'quark', rep: '(\\rep3,\\rep2)_{1/6}' },
    { id: 'eR', tex: 'e_R', T3: 0, Y: -1, sp: 1, hand: 'R', kind: 'lepton', rep: '(\\rep1,\\rep1)_{-1}' },
    { id: 'uR', tex: 'u_R', T3: 0, Y: 2 / 3, sp: 2, hand: 'R', kind: 'quark', rep: '(\\rep3,\\rep1)_{2/3}' },
    { id: 'dR', tex: 'd_R', T3: 0, Y: -1 / 3, sp: 3, hand: 'R', kind: 'quark', rep: '(\\rep3,\\rep1)_{-1/3}' },
    { id: 'phip', tex: '\\phi^+', T3: 0.5, Y: 0.5, sp: 4, hand: 'S', kind: 'higgs', higgs: true, rep: '(\\rep1,\\rep2)_{1/2}' },
    { id: 'phi0', tex: '\\phi^0', T3: -0.5, Y: 0.5, sp: 4, hand: 'S', kind: 'higgs', higgs: true, rep: '(\\rep1,\\rep2)_{1/2}' }
  ];
  FIELDS.forEach(function (p) { p.Q = Math.round((p.T3 + p.Y) * 3) / 3; });
  var FRAC = { '-1': '-1', '-0.6667': '-\\tfrac23', '-0.3333': '-\\tfrac13', '0': '0', '0.3333': '\\tfrac13', '0.6667': '\\tfrac23', '1': '1' };
  function qkey(q) { return String(Math.round(q * 1e4) / 1e4); }
  function fracTex(q) { return FRAC[qkey(q)] || K.fmt(q, 3); }
  function eqTex(q) { var k = qkey(q); return k === '0' ? '0' : k === '1' ? 'e' : k === '-1' ? '-e' : fracTex(q) + 'e'; }
  function frac6(v) { var n = Math.round(v * 6); var map = { 0: '0', 1: '\\tfrac16', '-1': '-\\tfrac16', 2: '\\tfrac13', '-2': '-\\tfrac13', 3: '\\tfrac12', '-3': '-\\tfrac12', 4: '\\tfrac23', '-4': '-\\tfrac23', 6: '1', '-6': '-1' }; return map[n] || K.fmt(v, 3); }

  var texCache = {};
  var texCount = 0;
  function T(src) { if (!(src in texCache)) { if (++texCount > 400) { texCache = {}; texCount = 1; } texCache[src] = K.tex(src); } return texCache[src]; }

  /* ------------------------------------------------------------------ frame */
  var f = K.frame(el, {
    title: 'The Weinberg rotation',
    subtitle: 'fields in the plane of couplings to <span style="white-space:nowrap">$(W^3,B)$</span>; rotated axes $A$, $Z$',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var legendBox = K.el('div', { class: 'vz-wm-legend' });
  f.stage.appendChild(legendBox);
  var chartBox = K.el('div', { class: 'vz-wm-chart' });
  f.stage.appendChild(chartBox);

  var inSet = false;
  var C = K.chart(chartBox, {
    aspect: 1.22, minHeight: 380, maxHeight: 640,
    margin: { t: 14, r: 16, b: 46, l: 58 },
    x: { min: -0.6, max: 0.6, label: 'coupling to $W^3$: $\\;gT^3$' },
    y: { min: -0.5, max: 0.5, label: 'coupling to $B$: $\\;g\'Y$' },
    ariaLabel: 'Fields plotted at (g T3, g\' Y) with the rotated photon and Z axes',
    onResize: function () { if (!inSet) render(); }
  });
  C.svg.style.touchAction = 'pan-y';
  var tip = K.tooltip(chartBox);

  // persistent SVG layers
  var L = {
    axes0: K.svg('g', null, C.plot),
    rot: K.svg('g', null, C.plot),
    arcs: K.svg('g', null, C.plot),
    projZ: K.svg('g', null, C.plot),
    projA: K.svg('g', null, C.plot),
    ruler: K.svg('g', null, C.plot),
    feet: K.svg('g', null, C.plot),
    pts: K.svg('g', null, C.overlay)
  };
  // label nodes (HTML, in the chart label layer; created once, repositioned on every render)
  function mkLabel(html, cls) {
    var n = K.el('div', { class: 'vz-wm-lab ' + (cls || ''), html: html });
    C.labels.appendChild(n);
    return n;
  }
  var labW3 = mkLabel(T('W^3'), 'axisname');
  var labB = mkLabel(T('B'), 'axisname');
  var labA = mkLabel(T('A') + '<span class="vz-wm-sm"> photon</span>', 'axisname rot');
  var labZ = mkLabel(T('Z'), 'axisname rot');
  var labThA = mkLabel(T('\\theta_W'), 'theta');
  var labThZ = mkLabel(T('\\theta_W'), 'theta');
  FIELDS.forEach(function (p) {
    p.lab = mkLabel(T(p.tex), 'pt');
    p.zlab = mkLabel('', 'zfoot');
  });
  var footLabs = {};
  ['-1', '-0.6667', '-0.3333', '0', '0.3333', '0.6667', '1'].forEach(function (k) { footLabs[k] = mkLabel(T(eqTex(+k)), 'afoot'); });

  /* table under the chart */
  var tableWrap = K.el('div', { class: 'vz-wm-tablewrap' });
  f.stage.appendChild(tableWrap);
  var table = K.el('table', { class: 'vk-table vz-wm-table' });
  tableWrap.appendChild(table);

  /* ------------------------------------------------------------------ panel */
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Each dot is a particle placed by how strongly it couples to $W^3$ (across) and to $B$ (up). Tilting the axes by $\\theta_W$ gives the photon direction $A$; the dashed drop-lines onto $A$ land exactly at the electric charge times $e$.') }));
  }
  var gC = K.group(f.panel, 'Couplings');
  var slG = K.slider({ parent: gC, label: '$\\SU(2)_L$ coupling $g$', min: GMIN, max: GMAX, step: 0.0001, value: st.g,
    format: function (v) { return v.toFixed(4); }, onInput: function (v) { stopAnim(); st.g = v; render(); } });
  var slP = K.slider({ parent: gC, label: '$\\U(1)_Y$ coupling $g\'$', min: PMIN, max: PMAX, step: 0.0001, value: st.gp,
    format: function (v) { return v.toFixed(4); }, onInput: function (v) { stopAnim(); st.gp = v; render(); } });
  var bx = K.el('div', { class: 'vk-btns' });
  gC.appendChild(bx);
  K.button({ parent: bx, label: 'Measured (tree level)', primary: true, title: 'On-shell: g = 2 m_W / v = 0.6528, g\' = 0.3500', onClick: function () { tweenTo(ONSHELL.g, ONSHELL.gp); } });
  K.button({ parent: bx, label: '$\\overline{\\rm MS}$ at $m_Z$', title: 'MS-bar couplings at the Z mass: g = 0.6518, g\' = 0.3575', onClick: function () { tweenTo(MSBAR.g, MSBAR.gp); } });
  K.button({ parent: bx, label: '$g\'\\to0$', title: 'Switch hypercharge off (down to the slider minimum 0.05)', onClick: function () { tweenTo(st.g, PMIN); } });

  var gS = K.group(f.panel, 'Show');
  var cbZ = K.checkbox({ parent: gS, label: 'projections onto $Z$', value: st.showZ, onChange: function (v) { st.showZ = v; legend(); render(); } });
  var cbH = K.checkbox({ parent: gS, label: 'Higgs doublet $(\\phi^+,\\phi^0)$', value: st.showH, onChange: function (v) { st.showH = v; higgsHint(); legend(); render(); } });
  var hHint = K.el('div', { class: 'vk-hint', html: K.rich('$\\phi^0$, the component that gets the vacuum value, lies on the $Z$ axis: its projection onto $A$ is $eQ=0$, so the vacuum does not break $\\U(1)_{\\rm em}$ and the photon stays massless.') });
  gS.appendChild(hHint);
  function higgsHint() { hHint.style.display = st.showH ? '' : 'none'; }

  var ro = K.readout({ parent: f.panel, rows: [
    { key: '$\\theta_W=\\arctan(g\'/g)$', id: 'th' },
    { key: '$\\sin^2\\theta_W$', id: 's2' },
    { key: '$e=g\\sin\\theta_W$', id: 'e' },
    { key: '$1/\\alpha=4\\pi/e^2$', id: 'ainv' },
    { key: '$m_W=gv/2$', id: 'mw' },
    { key: '$m_Z=\\sqrt{g^2+g\'^2}\\,v/2$', id: 'mz' },
    { key: '$m_W/m_Z=\\cos\\theta_W$', id: 'ratio' },
    { key: '$m_\\gamma$', id: 'mg' }
  ] });
  var matBox = K.el('div', { class: 'vz-wm-mat' });
  f.panel.appendChild(matBox);
  K.note(f.panel, 'Tree level, $v=246.22\\GeV$ fixed. The on-shell couplings (“Measured”, from $m_W$, $m_Z$ and $v$) give $1/\\alpha\\approx132$ here, neither $\\alpha(0)^{-1}=137.036$ nor $\\hat\\alpha(m_Z)^{-1}=127.93$: the differences are radiative corrections (running and renormalisation scheme). The $\\overline{\\rm MS}$ couplings reproduce $1/\\hat\\alpha=127.93$ and $\\hat s^2=0.2312$, but inserted into the tree-level formulas they give $m_W\\approx80.24\\GeV$ and $m_Z\\approx91.52\\GeV$.');

  /* ---------------------------------------------------------------- physics */
  function derived() {
    var g = st.g, gp = st.gp, G = Math.sqrt(g * g + gp * gp);
    var s = gp / G, c = g / G, e = g * gp / G;
    return { g: g, gp: gp, G: G, s: s, c: c, s2: s * s, e: e, th: Math.atan2(gp, g),
      ainv: 4 * Math.PI / (e * e), mw: g * VEV / 2, mz: G * VEV / 2 };
  }
  function visible() { return FIELDS.filter(function (p) { return !p.higgs || st.showH; }); }

  /* --------------------------------------------------------------- the view */
  function niceStep(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), q = raw / p; return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * p; }
  function applyView(D) {
    var asp = C.iw / C.ih;
    // half-extents that fit all fields (with room for labels); never smaller than the default view
    var mx = 0.44, my = 0.47;
    FIELDS.forEach(function (p) {
      if (p.higgs && !st.showH) return;
      mx = Math.max(mx, Math.abs(D.g * p.T3) * 1.25 + 0.04);
      my = Math.max(my, Math.abs(D.gp * p.Y) * 1.2 + 0.06);
    });
    var R = Math.max(my, mx / asp);
    var x0 = -R * asp, x1 = R * asp, y0 = -R, y1 = R;
    if (Math.abs(C.xAxis.min - x0) < 1e-9 && Math.abs(C.xAxis.max - x1) < 1e-9 && Math.abs(C.yAxis.min - y0) < 1e-9 && Math.abs(C.yAxis.max - y1) < 1e-9) return;
    var step = niceStep(2 * R / 5.5), tx = [], ty = [], v;
    for (v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) tx.push(Math.abs(v) < 1e-9 ? 0 : +v.toFixed(6));
    for (v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) ty.push(Math.abs(v) < 1e-9 ? 0 : +v.toFixed(6));
    inSet = true;
    C.xAxis.min = x0; C.xAxis.max = x1; C.yAxis.min = y0; C.yAxis.max = y1;
    C.xAxis.ticks = tx; C.yAxis.ticks = ty;
    C.redraw();
    inSet = false;
  }

  /* --------------------------------------------------------------- drawing */
  function line(parent, x1, y1, x2, y2, a) {
    var n = K.svg('line', Object.assign({ x1: x1, y1: y1, x2: x2, y2: y2 }, a || {}), parent);
    return n;
  }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function place(n, x, y, show) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.display = show === false ? 'none' : ''; }
  function px(v) { return [C.x(v[0]), C.y(v[1])]; }

  /** Point where the ray from the origin along unit data-direction u leaves the plot (pixels). */
  function rayExit(u, insetPx) {
    var X0 = C.margin.l + insetPx, X1 = C.w - C.margin.r - insetPx, Y0 = C.margin.t + insetPx, Y1 = C.h - C.margin.b - insetPx;
    var ox = C.x(0), oy = C.y(0), dx = u[0], dy = -u[1], t = Infinity;
    if (dx > 1e-12) t = Math.min(t, (X1 - ox) / dx); else if (dx < -1e-12) t = Math.min(t, (X0 - ox) / dx);
    if (dy > 1e-12) t = Math.min(t, (Y1 - oy) / dy); else if (dy < -1e-12) t = Math.min(t, (Y0 - oy) / dy);
    return [ox + dx * t, oy + dy * t, t];
  }

  function markerPath(p, x, y, r) {
    if (p.kind === 'quark') return 'M' + (x - r) + ',' + (y - r) + 'h' + 2 * r + 'v' + 2 * r + 'h' + (-2 * r) + 'Z';
    if (p.kind === 'higgs') return 'M' + x + ',' + (y - r * 1.3) + 'L' + (x + r * 1.3) + ',' + y + 'L' + x + ',' + (y + r * 1.3) + 'L' + (x - r * 1.3) + ',' + y + 'Z';
    return 'M' + (x - r) + ',' + y + 'a' + r + ',' + r + ' 0 1,0 ' + 2 * r + ',0a' + r + ',' + r + ' 0 1,0 ' + (-2 * r) + ',0Z';
  }

  var lastNarrow = null;
  function resetSizes() {
    FIELDS.forEach(function (p) { p.lab._sz = null; p.zlab._sz = null; });
    Object.keys(footLabs).forEach(function (k) { footLabs[k]._sz = null; });
    [labA, labZ, labW3, labB, labThA, labThZ].forEach(function (n) { n._sz = null; });
  }
  function render() {
    var nar = f.stage.clientWidth < 560;
    f.root.classList.toggle('vz-wm-narrow', nar);
    if (nar !== lastNarrow) { lastNarrow = nar; resetSizes(); }      // label fonts change at the breakpoint
    var D = derived();
    applyView(D);
    var c = K.colors(el);
    var Ahat = [D.s, D.c], Zhat = [D.c, -D.s];
    var O = px([0, 0]);
    var vis = visible();
    vis.forEach(function (p) {
      p.x = D.g * p.T3; p.y = D.gp * p.Y;
      p.a = p.x * Ahat[0] + p.y * Ahat[1];                   // = e Q
      p.z = p.x * Zhat[0] + p.y * Zhat[1];                   // = (g/c)(T3 - s^2 Q)
      p.P = px([p.x, p.y]);
      p.FA = px([p.a * Ahat[0], p.a * Ahat[1]]);
      p.FZ = px([p.z * Zhat[0], p.z * Zhat[1]]);
    });
    FIELDS.forEach(function (p) { if (p.higgs && !st.showH) { place(p.lab, 0, 0, false); place(p.zlab, 0, 0, false); } });
    var hov = st.hover && vis.indexOf(st.hover) >= 0 ? st.hover : null;

    // original axes through the origin
    clear(L.axes0);
    line(L.axes0, C.margin.l, O[1], C.w - C.margin.r, O[1], { stroke: c.ink2, 'stroke-width': 1.2, opacity: 0.75 });
    line(L.axes0, O[0], C.margin.t, O[0], C.h - C.margin.b, { stroke: c.ink2, 'stroke-width': 1.2, opacity: 0.75 });

    // rotated axes
    clear(L.rot);
    var aE = rayExit(Ahat, 0), aE2 = rayExit([-Ahat[0], -Ahat[1]], 0);
    var zE = rayExit(Zhat, 0), zE2 = rayExit([-Zhat[0], -Zhat[1]], 0);
    line(L.rot, aE2[0], aE2[1], aE[0], aE[1], { stroke: c.accent, 'stroke-width': 2.2, 'stroke-linecap': 'round' });
    line(L.rot, zE2[0], zE2[1], zE[0], zE[1], { stroke: c.series[6], 'stroke-width': 2.2, 'stroke-linecap': 'round' });
    // arrowheads at the positive ends
    [[Ahat, c.accent], [Zhat, c.series[6]]].forEach(function (q) {
      var e2 = rayExit(q[0], 3), ux = q[0][0], uy = -q[0][1], nx = -uy, ny = ux, s0 = 11, w0 = 4.5;
      K.svg('path', { d: 'M' + e2[0] + ',' + e2[1] + 'L' + (e2[0] - ux * s0 + nx * w0) + ',' + (e2[1] - uy * s0 + ny * w0) + 'L' + (e2[0] - ux * s0 - nx * w0) + ',' + (e2[1] - uy * s0 - ny * w0) + 'Z', fill: q[1] }, L.rot);
    });
    // angle arcs (θ_W between W3 and Z, and between B and A); labels are placed with the others below
    clear(L.arcs);
    var r1 = Math.max(40, Math.min(58, 0.1 * C.ih)), r2 = r1 + 8, th = D.th;
    var pW = [O[0] + r1, O[1]], pZ = [O[0] + r1 * Math.cos(th), O[1] + r1 * Math.sin(th)];
    K.svg('path', { d: 'M' + pW[0] + ',' + pW[1] + 'A' + r1 + ',' + r1 + ' 0 0,1 ' + pZ[0] + ',' + pZ[1], fill: 'none', stroke: c.ink2, 'stroke-width': 1.3 }, L.arcs);
    var pB = [O[0], O[1] - r2], pA = [O[0] + r2 * Math.sin(th), O[1] - r2 * Math.cos(th)];
    K.svg('path', { d: 'M' + pB[0] + ',' + pB[1] + 'A' + r2 + ',' + r2 + ' 0 0,1 ' + pA[0] + ',' + pA[1], fill: 'none', stroke: c.ink2, 'stroke-width': 1.3 }, L.arcs);

    // charge ruler along A: ticks at eQ, Q = k/3
    clear(L.ruler);
    var nA = [-Ahat[1], -Ahat[0]];       // pixel-space unit normal to A-hat (pointing to the −Z side)
    for (var k = -3; k <= 3; k++) {
      var t = D.e * k / 3, P = px([t * Ahat[0], t * Ahat[1]]);
      line(L.ruler, P[0] - nA[0] * 4, P[1] - nA[1] * 4, P[0] + nA[0] * 4, P[1] + nA[1] * 4, { stroke: c.accent, 'stroke-width': 1.5 });
    }

    // projections
    clear(L.projA); clear(L.projZ); clear(L.feet);
    vis.forEach(function (p) {
      var col = c.series[p.sp], dim = hov && hov !== p;
      line(L.projA, p.P[0], p.P[1], p.FA[0], p.FA[1], { stroke: col, 'stroke-width': hov === p ? 2.2 : 1.5, 'stroke-dasharray': '5 4', opacity: dim ? 0.18 : 0.85 });
      if (st.showZ) {
        line(L.projZ, p.P[0], p.P[1], p.FZ[0], p.FZ[1], { stroke: col, 'stroke-width': hov === p ? 2.4 : 1.8, 'stroke-dasharray': '0.1 4', 'stroke-linecap': 'round', opacity: dim ? 0.18 : 0.9 });
        var nZ = [Zhat[1], Zhat[0]];      // pixel-space unit normal to Z-hat
        line(L.feet, p.FZ[0] - nZ[0] * 5, p.FZ[1] - nZ[1] * 5, p.FZ[0] + nZ[0] * 5, p.FZ[1] + nZ[1] * 5, { stroke: col, 'stroke-width': 2, opacity: dim ? 0.25 : 1 });
      }
    });
    // occupied feet on A (one per distinct charge)
    var occ = {};
    vis.forEach(function (p) { var kq = qkey(p.Q); (occ[kq] = occ[kq] || []).push(p); });
    Object.keys(footLabs).forEach(function (kq) { if (!occ[kq]) place(footLabs[kq], 0, 0, false); });
    Object.keys(occ).forEach(function (kq) {
      var t = D.e * (+kq), P = px([t * Ahat[0], t * Ahat[1]]);
      occ[kq].F = P;
      K.svg('circle', { cx: P[0], cy: P[1], r: 4.5, fill: c.surface, stroke: c.accent, 'stroke-width': 2.2 }, L.feet);
    });

    /* ---- label placement: every candidate is scored against marker/label boxes and line segments */
    var boxes = [], segs = [], axSegs = [];
    vis.forEach(function (p) { boxes.push(box(p.P[0], p.P[1], 16, 16)); });
    Object.keys(occ).forEach(function (kq) { boxes.push(box(occ[kq].F[0], occ[kq].F[1], 11, 11)); });
    vis.forEach(function (p) {
      segs.push([p.P[0], p.P[1], p.FA[0], p.FA[1]]);
      if (st.showZ) segs.push([p.P[0], p.P[1], p.FZ[0], p.FZ[1]]);
    });
    axSegs.push([aE2[0], aE2[1], aE[0], aE[1]], [zE2[0], zE2[1], zE[0], zE[1]],
      [C.margin.l, O[1], C.w - C.margin.r, O[1]], [O[0], C.margin.t, O[0], C.h - C.margin.b]);
    function cost(b, i) {
      if (!inside(b)) return 1e6 + i;
      var k = 0;
      boxes.forEach(function (o) { if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) k += 100; });
      segs.forEach(function (q) { if (segBox(q, b)) k += 8; });
      axSegs.forEach(function (q) { if (segBox(q, b)) k += 5; });
      return k + i * 0.25;
    }
    function choose(cands, w, h) {
      var bb = null, bc = Infinity;
      cands.forEach(function (cd, i) { var b = box(cd[0], cd[1], w, h), cc = cost(b, i); if (cc < bc) { bc = cc; bb = { x: cd[0], y: cd[1], b: b, cost: cc }; } });
      return bb;
    }
    /** candidates around an anchor on a line with pixel tangent tt and normal nn */
    function lineCands(F, tt, nn, w, h, sides) {
      var out = [], sup = Math.abs(nn[0]) * w / 2 + Math.abs(nn[1]) * h / 2, along = Math.abs(tt[0]) * w / 2 + Math.abs(tt[1]) * h / 2;
      [9, 22].forEach(function (gap) {
        sides.forEach(function (sd) {
          [0, 1, -1].forEach(function (al) {
            var d = sup + gap, a = al * (along + 4);
            out.push([F[0] + nn[0] * sd * d + tt[0] * a, F[1] + nn[1] * sd * d + tt[1] * a]);
          });
        });
      });
      return out;
    }
    var tA = [Ahat[0], -Ahat[1]], tZ = [Zhat[0], -Zhat[1]], nZ = [Zhat[1], Zhat[0]];
    // 0a) names of the original axes: near the positive ends, above/below (W3) or left/right (B)
    var zW = size(labW3), zB = size(labB), xr = C.w - C.margin.r, yt = C.margin.t;
    var bW = choose([[xr - zW[0] / 2 - 6, O[1] - zW[1] / 2 - 5], [xr - zW[0] / 2 - 6, O[1] + zW[1] / 2 + 5],
      [xr - zW[0] / 2 - 40, O[1] - zW[1] / 2 - 5], [xr - zW[0] / 2 - 40, O[1] + zW[1] / 2 + 5]], zW[0], zW[1]);
    place(labW3, bW.x, bW.y); boxes.push(bW.b);
    var bB = choose([[O[0] - zB[0] / 2 - 7, yt + zB[1] / 2 + 3], [O[0] + zB[0] / 2 + 7, yt + zB[1] / 2 + 3],
      [O[0] - zB[0] / 2 - 7, yt + zB[1] / 2 + 34], [O[0] + zB[0] / 2 + 7, yt + zB[1] / 2 + 34]], zB[0], zB[1]);
    place(labB, bB.x, bB.y); boxes.push(bB.b);
    // 0b) names of the rotated axes near their positive ends (arrowheads), on whichever side is free;
    //     candidates closest to the arrowhead come first, either side
    [[labA, Ahat, tA], [labZ, Zhat, tZ]].forEach(function (q) {
      var n = q[0], z = size(n), tt = q[2], cands = [], sides = [[tt[1], -tt[0]], [-tt[1], tt[0]]];
      [12, 34, 64, 100].forEach(function (inset) {
        var e2 = rayExit(q[1], inset);
        sides.forEach(function (nn) {
          var sup = Math.abs(nn[0]) * z[0] / 2 + Math.abs(nn[1]) * z[1] / 2 + 7;
          cands.push([e2[0] + nn[0] * sup, e2[1] + nn[1] * sup]);
        });
      });
      var bb = choose(cands, z[0], z[1]);
      place(n, bb.x, bb.y); boxes.push(bb.b);
    });
    // 0c) θ_W labels: on the bisector of each arc, or just outside the wedge when it is narrow
    var showTh = th > 1.5 * Math.PI / 180;
    [[labThZ, r1, 0], [labThA, r2, -Math.PI / 2]].forEach(function (q) {
      if (!showTh) { place(q[0], 0, 0, false); return; }
      q[0].style.display = '';
      var z = size(q[0]), rad = q[1], a0 = q[2], a1 = a0 + th, cands = [];
      function at(r, phi) { return [O[0] + r * Math.cos(phi), O[1] + r * Math.sin(phi)]; }
      [12, 24, 38].forEach(function (d) { cands.push(at(rad + d + z[0] / 4, (a0 + a1) / 2)); });
      [4, 16].forEach(function (d) {
        var r = rad + d, del = (z[0] / 2 + 6) / r;
        cands.push(at(r, a1 + del), at(r, a0 - del));
      });
      var bb = choose(cands, z[0], z[1]);
      place(q[0], bb.x, bb.y); boxes.push(bb.b);
    });
    // 1) eQ labels on the photon axis
    Object.keys(occ).forEach(function (kq) {
      var n = footLabs[kq]; n.style.display = '';
      var z = size(n), F = occ[kq].F;
      var bb = choose(lineCands(F, tA, nA, z[0], z[1], [1, -1]), z[0], z[1]);
      boxes.push(bb.b);
      place(n, bb.x, bb.y);
      // leader from the foot to the label when the label had to move away from it
      var qx = Math.max(bb.b.x0, Math.min(F[0], bb.b.x1)), qy = Math.max(bb.b.y0, Math.min(F[1], bb.b.y1));
      var dl = Math.hypot(qx - F[0], qy - F[1]);
      if (dl > 14) K.svg('line', { x1: F[0] + (qx - F[0]) * 6 / dl, y1: F[1] + (qy - F[1]) * 6 / dl, x2: qx, y2: qy, stroke: c.ink2, 'stroke-width': 1, opacity: 0.8 }, L.feet);
      n.classList.toggle('dim', !!(hov && Math.abs(hov.Q - (+kq)) > 1e-6));
    });
    // 2) point labels
    vis.forEach(function (p) {
      p.lab.style.display = '';
      var z = size(p.lab), w = z[0], h = z[1], P = p.P, g = 9;
      var R = [P[0] + g + w / 2, P[1]], Lf = [P[0] - g - w / 2, P[1]], U = [P[0], P[1] - g - h / 2], B = [P[0], P[1] + g + h / 2];
      var UR = [P[0] + 5 + w / 2, P[1] - 5 - h / 2], DR = [P[0] + 5 + w / 2, P[1] + 5 + h / 2], UL = [P[0] - 5 - w / 2, P[1] - 5 - h / 2], DL = [P[0] - 5 - w / 2, P[1] + 5 + h / 2];
      var cands = p.x > 1e-9 ? [R, UR, DR, U, B, Lf, UL, DL] : p.x < -1e-9 ? [Lf, UL, DL, U, B, R, UR, DR] : [R, Lf, UR, DR, UL, DL, U, B];
      var bb = choose(cands, w, h);
      boxes.push(bb.b);
      place(p.lab, bb.x, bb.y);
      p.lab.classList.toggle('dim', !!(hov && hov !== p));
    });
    // 3) Z-projection values (wide layouts only: on phones they stay in the table and the tooltip)
    vis.forEach(function (p) {
      if (!st.showZ || nar) { place(p.zlab, 0, 0, false); return; }
      var txt = fixed3(p.z);
      if (p.zlab._txt !== txt) { p.zlab.textContent = txt; p.zlab._txt = txt; p.zlab._sz = null; }
      p.zlab.style.display = '';
      var z = size(p.zlab);
      var bb = choose(lineCands(p.FZ, tZ, nZ, z[0], z[1], [1, -1]), z[0], z[1]);
      if (bb.cost >= 100) { place(p.zlab, 0, 0, false); return; }    // no free spot: value stays in the table/tooltip
      boxes.push(bb.b);
      place(p.zlab, bb.x, bb.y);
      // leader from the foot on the Z axis to the value when the value sits away from it
      var F = p.FZ, qx = Math.max(bb.b.x0, Math.min(F[0], bb.b.x1)), qy = Math.max(bb.b.y0, Math.min(F[1], bb.b.y1));
      var dl = Math.hypot(qx - F[0], qy - F[1]);
      if (dl > 12) K.svg('line', { x1: F[0] + (qx - F[0]) * 6 / dl, y1: F[1] + (qy - F[1]) * 6 / dl, x2: qx, y2: qy, stroke: c.series[p.sp], 'stroke-width': 1, opacity: hov && hov !== p ? 0.25 : 0.8 }, L.feet);
      p.zlab.classList.toggle('dim', !!(hov && hov !== p));
    });

    // markers
    clear(L.pts);
    vis.forEach(function (p) {
      var col = c.series[p.sp], filled = p.hand !== 'R', r = hov === p ? 6.5 : 5.5;
      var d = markerPath(p, p.P[0], p.P[1], r);
      K.svg('path', { d: d, fill: 'none', stroke: c.surface, 'stroke-width': 5, 'stroke-linejoin': 'round' }, L.pts);   // surface ring
      K.svg('path', { d: d, fill: filled ? col : c.surface, stroke: col, 'stroke-width': 2.2, 'stroke-linejoin': 'round', opacity: hov && hov !== p ? 0.35 : 1 }, L.pts);
    });

    readouts(D);
    tableFill(D);
  }
  function box(cx, cy, w, h) { return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }; }
  /** Rendered size of a label node (cached; labels never change except the Z values). */
  function size(n) {
    if (!n._sz || !n._sz[0]) n._sz = [n.offsetWidth + 2, n.offsetHeight];
    return n._sz;
  }
  /** Does segment [x1,y1,x2,y2] intersect box b? (Liang–Barsky) */
  function segBox(sg, b) {
    var x1 = sg[0], y1 = sg[1], dx = sg[2] - x1, dy = sg[3] - y1, u1 = 0, u2 = 1;
    var P = [-dx, dx, -dy, dy], Qv = [x1 - b.x0, b.x1 - x1, y1 - b.y0, b.y1 - y1];
    for (var i = 0; i < 4; i++) {
      if (P[i] === 0) { if (Qv[i] < 0) return false; }
      else { var t = Qv[i] / P[i]; if (P[i] < 0) { if (t > u2) return false; if (t > u1) u1 = t; } else { if (t < u1) return false; if (t < u2) u2 = t; } }
    }
    return true;
  }
  function fixed3(v) { return (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3).replace(/^-/, '−'); }
  function inside(b) { return b.x0 >= C.margin.l + 2 && b.x1 <= C.w - C.margin.r - 2 && b.y0 >= C.margin.t + 2 && b.y1 <= C.h - C.margin.b - 2; }

  function readouts(D) {
    ro.set('th', (D.th * 180 / Math.PI).toFixed(2) + '°');
    ro.set('s2', D.s2.toFixed(4));
    ro.set('e', D.e.toFixed(4));
    ro.set('ainv', D.ainv.toFixed(1));
    ro.set('mw', D.mw.toFixed(2) + ' GeV');
    ro.set('mz', D.mz.toFixed(2) + ' GeV');
    ro.set('ratio', (D.mw / D.mz).toFixed(4));
    ro.set('mg', '0 <span class="vz-wm-sm">(exact)</span>');
    var cs = D.c.toFixed(4), sn = D.s.toFixed(4);
    matBox.innerHTML = K.tex('\\begin{pmatrix}Z\\\\A\\end{pmatrix}=\\begin{pmatrix}' + cs + '&-' + sn + '\\\\' + sn + '&' + cs + '\\end{pmatrix}\\begin{pmatrix}W^3\\\\B\\end{pmatrix}', true);
  }

  function tableFill(D) {
    var vis = visible(), cols = K.colors(el);
    var head = '<thead><tr><th>field</th><th class="c-rep">$(\\SU(3),\\SU(2))_Y$</th><th>$T^3$</th><th>$Y$</th><th>$Q$</th><th class="c-xy">$gT^3$</th><th class="c-xy">$g\'Y$</th><th>onto $A$: $eQ$</th><th>onto $Z$</th></tr></thead>';
    var body = vis.map(function (p) {
      return '<tr data-id="' + p.id + '"' + (st.hover === p ? ' class="hl"' : '') + '><td><i class="vz-wm-key" style="background:' + cols.series[p.sp] + '"></i>$' + p.tex + '$</td><td class="c-rep">$' + p.rep + '$</td><td>$' + frac6(p.T3) + '$</td><td>$' + frac6(p.Y) + '$</td><td>$' + fracTex(p.Q) + '$</td><td class="c-xy">' + fixed3(p.x) + '</td><td class="c-xy">' + fixed3(p.y) + '</td><td>' + fixed3(p.a) + '</td><td>' + fixed3(p.z) + '</td></tr>';
    }).join('');
    table.innerHTML = K.rich(head + '<tbody>' + body + '</tbody>');
  }
  table.addEventListener('pointerover', function (e) {
    var tr = e.target.closest && e.target.closest('tr[data-id]');
    var p = tr ? FIELDS.filter(function (q) { return q.id === tr.getAttribute('data-id'); })[0] : null;
    if (p !== st.hover) { st.hover = p; render(); }
  });
  table.addEventListener('pointerleave', function () { if (st.hover) { st.hover = null; render(); } });

  function legend() {
    var c = K.colors(el);
    function sw(svgInner) { return '<svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true">' + svgInner + '</svg>'; }
    var ink = c.ink2;
    // each item is [swatch, one text span]: the item is a flex box, so loose text runs would get gaps
    function item(swatch, label) { return '<span>' + sw(swatch) + '<span>' + K.rich(label) + '</span></span>'; }
    legendBox.innerHTML = [
      item('<circle cx="11" cy="7" r="4.5" fill="' + ink + '"/>', 'left-handed'),
      item('<circle cx="11" cy="7" r="4.2" fill="none" stroke="' + ink + '" stroke-width="2"/>', 'right-handed'),
      item('<circle cx="5" cy="7" r="3.6" fill="' + ink + '"/><rect x="13" y="3.4" width="7.2" height="7.2" fill="' + ink + '"/>', 'lepton / quark'),
      st.showH ? item('<path d="M11,1.8L16.2,7L11,12.2L5.8,7Z" fill="' + c.series[4] + '"/>', 'Higgs doublet') : '',
      item('<line x1="1" y1="7" x2="21" y2="7" stroke="' + c.accent + '" stroke-width="2.4"/>', 'photon axis $A$'),
      item('<line x1="1" y1="7" x2="21" y2="7" stroke="' + c.series[6] + '" stroke-width="2.4"/>', '$Z$ axis'),
      item('<line x1="1" y1="7" x2="21" y2="7" stroke="' + ink + '" stroke-width="1.6" stroke-dasharray="5 4"/>', 'projection onto $A$ (lands at $eQ$)'),
      st.showZ ? item('<line x1="2" y1="7" x2="21" y2="7" stroke="' + ink + '" stroke-width="1.9" stroke-dasharray="0.1 4" stroke-linecap="round"/>', 'onto $Z$') : ''
    ].join('');
  }

  /* -------------------------------------------------------------- hover */
  function hoverAt(e) {
    var b = C.svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    var best = null, bd = 24;
    visible().forEach(function (p) { if (!p.P) return; var d = Math.hypot(p.P[0] - x, p.P[1] - y); if (d < bd) { bd = d; best = p; } });
    if (best !== st.hover) { st.hover = best; render(); }
    if (!best) { tip.hide(); return; }
    var html = '<b>' + T(best.tex) + '</b> &nbsp;' + T(best.rep) +
      '<br>' + T('T^3=' + frac6(best.T3) + ',\\ Y=' + frac6(best.Y) + ',\\ Q=' + fracTex(best.Q)) +
      '<br>' + T('(gT^3,\\,g\'Y)=(' + best.x.toFixed(3) + ',\\,' + best.y.toFixed(3) + ')') +
      '<br>onto ' + T('A') + ': ' + T('eQ=' + (best.Q === 0 ? '0' : best.a.toFixed(4))) +
      '<br>onto ' + T('Z') + ': ' + T('\\tfrac{g}{\\cos\\theta_W}(T^3-\\sin^2\\theta_W Q)=' + best.z.toFixed(4));
    tip.show(html, best.P[0], best.P[1]);
  }
  function unhover() { tip.hide(); if (st.hover) { st.hover = null; render(); } }
  C.svg.addEventListener('pointermove', hoverAt);
  // touch: a tap shows the tooltip and it stays (pointerleave follows every tap); a scroll or a tap elsewhere hides it
  C.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') hoverAt(e); });
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  C.svg.addEventListener('pointercancel', unhover);
  function docDown(e) { if (e.pointerType === 'touch' && !C.svg.contains(e.target) && (st.hover || tip.el.classList.contains('on'))) unhover(); }
  document.addEventListener('pointerdown', docDown, true);

  /* --------------------------------------------------------- animation */
  var anim = null;
  var lp = K.loop(f.root, function (dt) {
    if (!anim) { lp.stop(); return; }
    anim.t = Math.min(1, anim.t + dt / anim.dur);
    var u = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
    st.g = anim.g0 + (anim.g1 - anim.g0) * u;
    st.gp = anim.p0 + (anim.p1 - anim.p0) * u;
    slG.set(st.g, true); slP.set(st.gp, true);
    render();
    if (anim.t >= 1) { anim = null; lp.stop(); }
  });
  function stopAnim() { if (anim) { anim = null; lp.stop(); } }
  function tweenTo(g1, p1) {
    if (K.reducedMotion || (Math.abs(g1 - st.g) < 1e-6 && Math.abs(p1 - st.gp) < 1e-6)) {
      stopAnim(); st.g = g1; st.gp = p1; slG.set(g1, true); slP.set(p1, true); render(); return;
    }
    anim = { t: 0, dur: 0.9, g0: st.g, g1: g1, p0: st.gp, p1: p1 };
    lp.start();
  }

  /* --------------------------------------------------------- presets */
  var preset = (dataset.preset || '').toLowerCase();
  if (preset === 'msbar') { st.g = MSBAR.g; st.gp = MSBAR.gp; }
  if (preset === 'z' || preset === 'projections') st.showZ = true;
  if (preset === 'higgs') st.showH = true;
  slG.set(st.g, true); slP.set(st.gp, true); cbZ.set(st.showZ, true); cbH.set(st.showH, true); higgsHint();

  var offTheme = K.onTheme(function () { legend(); render(); });
  legend();
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resetSizes(); render(); });

  return { destroy: function () { offTheme(); stopAnim(); lp.destroy(); document.removeEventListener('pointerdown', docDown, true); } };

  function injectStyle() {
    if (document.getElementById('vz-wm-style')) return;
    var css = [
      '.vz-wm-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.76rem;color:var(--chart-ink-2);padding:2px 6px 6px}',
      '.vz-wm-legend>span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}',
      '.vz-wm-legend .katex{font-size:1.02em;color:var(--chart-ink)}',
      '.vz-wm-lab{font-size:.82rem;line-height:1}',
      '.vz-wm-lab .katex{font-size:1.05em}',
      '.vz-wm-lab.pt .katex{font-size:1.08em}',
      '.vz-wm-lab.axisname{font-size:.86rem;color:var(--chart-ink)}',
      '.vz-wm-lab.axisname .katex{font-size:1.12em}',
      '.vz-wm-lab.theta{color:var(--chart-ink-2)}',
      '.vz-wm-lab.afoot{background:color-mix(in srgb,var(--chart-surface) 88%,transparent);padding:2px 3px;border-radius:4px}',
      '.vz-wm-lab.zfoot{font-size:.7rem;color:var(--chart-ink-2);font-variant-numeric:tabular-nums;background:color-mix(in srgb,var(--chart-surface) 85%,transparent);padding:1px 2px;border-radius:3px}',
      '.vz-wm-lab.dim{opacity:.3}',
      '.vz-wm-sm{font-size:.78em;color:var(--chart-ink-2);font-weight:400}',
      '.vz-wm-tablewrap{overflow-x:auto;margin:6px 4px 2px}',
      '.vz-wm-table td,.vz-wm-table th{white-space:nowrap}',
      '.vz-wm-table th{font-size:.72rem}',
      '.vz-wm-table .katex{font-size:1em}',
      '.vz-wm-table td{font-variant-numeric:tabular-nums}',
      '.vz-wm-table tr.hl td{background:color-mix(in srgb,var(--accent) 9%,transparent)}',
      '.vz-wm-key{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:0}',
      '.vz-wm-mat{font-size:.8rem;overflow-x:auto}',
      '.vz-wm-mat .katex-display{margin:.2em 0}',
      '.vz-wm-narrow .vz-wm-lab{font-size:.7rem}',
      '.vz-wm-narrow .vz-wm-lab.axisname{font-size:.8rem}',
      '.vz-wm-narrow .vz-wm-table .c-rep,.vz-wm-narrow .vz-wm-table .c-xy{display:none}',
      '.vz-wm-narrow .vz-wm-legend{font-size:.72rem;gap:3px 10px}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'vz-wm-style';
    s.textContent = css;
    document.head.appendChild(s);
  }
});
