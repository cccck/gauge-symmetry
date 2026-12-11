/* eightfold-way — Flavour SU(3) multiplets (Chapter II, §2).
 *
 * Left: weight diagram of the baryon octet (J^P = 1/2+), the baryon decuplet (3/2+) or the
 * pseudoscalar mesons (0-) in the (I3, Y_h) plane, Y_h = B + S, with faint lines of constant
 * Q = I3 + Y_h/2. The vertical axis is drawn with the factor sqrt(3)/2 (T8 = (sqrt3/2) Y_h), so the
 * multiplets show the hexagonal symmetry of the A2 root system.
 * Right: masses grouped by strangeness (one level per isospin multiplet, each charge state at its
 * own mass), with the Gell-Mann–Okubo check (octet), the equal-spacing rule (decuplet, with the
 * Omega-minus prediction game) and the quadratic GMO relation for the mesons.
 * All masses: docs/CONSTANTS.md (PDG 2026), in MeV.
 */
VizKit.register('eightfold-way', function (el, opts) {
  'use strict';
  var K = VizKit;
  var R32 = Math.sqrt(3) / 2;
  opts = opts || {};
  var preset = String((opts.dataset && opts.dataset.preset) || '').toLowerCase();

  /* ------------------------------------------------------------------ data */
  function S(id, tex, fam, quarks, m, I, I3, Y, extra) {
    var o = { id: id, tex: tex, fam: fam, quarks: quarks, m: m, I: I, I3: I3, Y: Y };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  // families: isospin multiplets. col = index of the strangeness column in the mass view.
  var MODES = {
    octet: {
      label: 'Baryon octet', jp: '\\tfrac12^+', B: 1,
      range: { i3: [-1.78, 1.78], y: [-1.62, 1.5] },
      poly: [[0.5, 1], [1, 0], [0.5, -1], [-0.5, -1], [-1, 0], [-0.5, 1]],
      qlines: [1, 0, -1],
      cols: [0, -1, -2], extraCol: 'GMO',
      mrange: [880, 1390],
      fams: [
        { id: 'N', tex: 'N', c: 0, I: 0.5 },
        { id: 'L', tex: '\\Lambda', c: 2, I: 0 },
        { id: 'Sig', tex: '\\Sigma', c: 1, I: 1 },
        { id: 'Xi', tex: '\\Xi', c: 3, I: 0.5 }
      ],
      states: [
        S('p', 'p', 'N', 'uud', 938.272, 0.5, 0.5, 1, { name: 'proton' }),
        S('n', 'n', 'N', 'udd', 939.565, 0.5, -0.5, 1, { name: 'neutron' }),
        S('Sp', '\\Sigma^+', 'Sig', 'uus', 1189.37, 1, 1, 0),
        S('S0', '\\Sigma^0', 'Sig', 'uds', 1192.642, 1, 0, 0, { info: '$ud$ pair in isospin 1' }),
        S('Sm', '\\Sigma^-', 'Sig', 'dds', 1197.449, 1, -1, 0),
        S('L', '\\Lambda', 'L', 'uds', 1115.683, 0, 0, 0, { info: '$ud$ pair in isospin 0' }),
        S('X0', '\\Xi^0', 'Xi', 'uss', 1314.86, 0.5, 0.5, -1),
        S('Xm', '\\Xi^-', 'Xi', 'dss', 1321.71, 0.5, -0.5, -1)
      ]
    },
    decuplet: {
      label: 'Baryon decuplet', jp: '\\tfrac32^+', B: 1,
      range: { i3: [-2.0, 2.0], y: [-2.62, 1.5] },
      poly: [[-1.5, 1], [1.5, 1], [0, -2]],
      qlines: [2, 1, 0, -1],
      cols: [0, -1, -2, -3],
      mrange: [1180, 1740],
      fams: [
        { id: 'D', tex: '\\Delta', c: 0, I: 1.5 },
        { id: 'Ss', tex: '\\Sigma^*', c: 1, I: 1 },
        { id: 'Xs', tex: '\\Xi^*', c: 3, I: 0.5 },
        { id: 'O', tex: '\\Omega^-', c: 6, I: 0 }
      ],
      states: [
        S('Dpp', '\\Delta^{++}', 'D', 'uuu', 1232, 1.5, 1.5, 1, { pdg: '\\Delta(1232)^{++}', approx: true, info: 'three identical $u$ quarks with aligned spins: the colour puzzle' }),
        S('Dp', '\\Delta^+', 'D', 'uud', 1232, 1.5, 0.5, 1, { pdg: '\\Delta(1232)^{+}', approx: true }),
        S('D0', '\\Delta^0', 'D', 'udd', 1232, 1.5, -0.5, 1, { pdg: '\\Delta(1232)^{0}', approx: true }),
        S('Dm', '\\Delta^-', 'D', 'ddd', 1232, 1.5, -1.5, 1, { pdg: '\\Delta(1232)^{-}', approx: true }),
        S('Ssp', '\\Sigma^{*+}', 'Ss', 'uus', 1382.83, 1, 1, 0, { pdg: '\\Sigma(1385)^+' }),
        S('Ss0', '\\Sigma^{*0}', 'Ss', 'uds', 1383.8, 1, 0, 0, { pdg: '\\Sigma(1385)^0' }),
        S('Ssm', '\\Sigma^{*-}', 'Ss', 'dds', 1387.2, 1, -1, 0, { pdg: '\\Sigma(1385)^-' }),
        S('Xs0', '\\Xi^{*0}', 'Xs', 'uss', 1531.80, 0.5, 0.5, -1, { pdg: '\\Xi(1530)^0' }),
        S('Xsm', '\\Xi^{*-}', 'Xs', 'dss', 1535.0, 0.5, -0.5, -1, { pdg: '\\Xi(1530)^-' }),
        S('Om', '\\Omega^-', 'O', 'sss', 1672.45, 0, 0, -2, { info: 'predicted 1962 (Gell-Mann); discovered 1964 at Brookhaven (AGS 80-inch bubble chamber)' })
      ]
    },
    mesons: {
      label: 'Pseudoscalar mesons', jp: '0^-', B: 0,
      range: { i3: [-1.78, 1.78], y: [-1.62, 1.5] },
      poly: [[0.5, 1], [1, 0], [0.5, -1], [-0.5, -1], [-1, 0], [-0.5, 1]],
      qlines: [1, 0, -1],
      cols: [1, 0, -1],
      mrange: [0, 1060],
      fams: [
        { id: 'K', tex: 'K', c: 0, I: 0.5 },
        { id: 'pi', tex: '\\pi', c: 1, I: 1 },
        { id: 'eta', tex: '\\eta', c: 2, I: 0 },
        { id: 'etap', tex: "\\eta'", c: 4, I: 0, singlet: true },
        { id: 'Kb', tex: '\\bar K', c: 3, I: 0.5 }
      ],
      states: [
        S('Kp', 'K^+', 'K', 'u\\bar s', 493.677, 0.5, 0.5, 1),
        S('K0', 'K^0', 'K', 'd\\bar s', 497.611, 0.5, -0.5, 1),
        S('pip', '\\pi^+', 'pi', 'u\\bar d', 139.570, 1, 1, 0),
        S('pi0', '\\pi^0', 'pi', '\\tfrac{1}{\\sqrt2}(u\\bar u-d\\bar d)', 134.977, 1, 0, 0),
        S('pim', '\\pi^-', 'pi', 'd\\bar u', 139.570, 1, -1, 0),
        S('eta', '\\eta', 'eta', '\\approx\\tfrac{1}{\\sqrt6}(u\\bar u+d\\bar d-2s\\bar s)', 547.862, 0, 0, 0, { info: 'mostly the octet state $\\eta_8$ (mixes with $\\eta_1$)' }),
        S('etap', "\\eta'", 'etap', '\\approx\\tfrac{1}{\\sqrt3}(u\\bar u+d\\bar d+s\\bar s)', 957.78, 0, 0, 0, { singlet: true, info: 'mostly the flavour singlet $\\eta_1$; heavy because of the $\\U(1)_A$ anomaly' }),
        S('Kb0', '\\bar K^0', 'Kb', 's\\bar d', 497.611, 0.5, 0.5, -1),
        S('Km', 'K^-', 'Kb', 's\\bar u', 493.677, 0.5, -0.5, -1)
      ]
    }
  };
  var QUARKS = [
    { tex: 'u', I3: 0.5, Y: 1 / 3 }, { tex: 'd', I3: -0.5, Y: 1 / 3 }, { tex: 's', I3: 0, Y: -2 / 3 }
  ];
  var ANTIQUARKS = [
    { tex: '\\bar u', I3: -0.5, Y: -1 / 3 }, { tex: '\\bar d', I3: 0.5, Y: -1 / 3 }, { tex: '\\bar s', I3: 0, Y: 2 / 3 }
  ];
  Object.keys(MODES).forEach(function (k) {
    var M = MODES[k];
    M.states.forEach(function (s) { s.S = s.Y - M.B; s.Q = s.I3 + s.Y / 2; s.jp = M.jp; });
    M.famById = {};
    M.fams.forEach(function (f) {
      M.famById[f.id] = f;
      f.members = M.states.filter(function (s) { return s.fam === f.id; });
      f.S = f.members[0].S;
      f.avg = f.members.reduce(function (a, s) { return a + s.m; }, 0) / f.members.length;
    });
  });

  // mass relations (isospin-averaged masses)
  function avg(mode, fam) { return MODES[mode].famById[fam].avg; }
  var GMO = { lhs: (avg('octet', 'N') + avg('octet', 'Xi')) / 2, rhs: (3 * avg('octet', 'L') + avg('octet', 'Sig')) / 4 };
  var DEC = {
    D: avg('decuplet', 'D'), Ss: avg('decuplet', 'Ss'), Xs: avg('decuplet', 'Xs'), O: avg('decuplet', 'O')
  };
  DEC.pred = DEC.Xs + (DEC.Xs - DEC.Ss);
  var mPi = avg('mesons', 'pi'), mK = avg('mesons', 'K');
  var ETA8 = Math.sqrt((4 * mK * mK - mPi * mPi) / 3);

  /* -------------------------------------------------------------- helpers */
  function fracTeX(v, plus) {
    var sg = v < -1e-12 ? '-' : (plus && v > 1e-12 ? '+' : '');
    var a = Math.abs(v), n2 = Math.round(a * 2), n3 = Math.round(a * 3);
    if (Math.abs(a * 2 - n2) < 1e-9) return n2 % 2 === 0 ? sg + (n2 / 2) : sg + '\\tfrac{' + n2 + '}{2}';
    if (Math.abs(a * 3 - n3) < 1e-9) return sg + '\\tfrac{' + n3 + '}{3}';
    return sg + a;
  }
  function mev(v, d) {   // half-up rounding that is robust to binary floating point (1672.45 - 1533.4 = 139.05 -> 139.1)
    d = d == null ? 1 : d;
    var f = Math.pow(10, d), r = Math.sign(v) * Math.round(Math.abs(v) * f + 1e-7) / f;
    return K.fixed(r, d);
  }
  function num(txt) { return '<span style="font-family:var(--font-sans);font-variant-numeric:tabular-nums">' + String(txt).replace(/-/g, '\u2212') + '</span>'; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function clamp01(t) { return Math.max(0, Math.min(1, t)); }
  function css(node, o) { for (var k in o) node.style[k] = o[k]; return node; }

  /* ---------------------------------------------------------------- state */
  var DEFAULTS = { mode: 'octet', qlines: true, quarks: false, singlet: true, mass: true, revealed: false };
  var state = Object.assign({}, DEFAULTS);
  if (preset === 'decuplet' || preset === 'mesons' || preset === 'octet') state.mode = preset;
  if (preset === 'omega' || preset === 'revealed') { state.mode = 'decuplet'; state.revealed = true; }
  var reveal = { p: state.revealed ? 1 : 0, target: state.revealed ? 1 : 0 };
  var hover = null;            // id of highlighted state
  var col;                     // colours (refreshed on theme change)

  /* ---------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'The Eightfold Way: flavour $\\SU(3)$ multiplets',
    subtitle: 'Weight diagrams in the $(I_3,\\,Y_h)$ plane and the mass spectrum',
    layout: 'below', panelCols: true
  });
  var bar = K.el('div');
  css(bar, { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px', margin: '2px 4px 10px' });
  f.stage.appendChild(bar);
  var row = K.el('div', { class: 'ew8-row' });
  css(row, { display: 'flex', flexWrap: 'wrap', gap: '6px 22px', alignItems: 'flex-start' });
  f.stage.appendChild(row);

  // left: weight diagram
  var wdCol = K.el('div');
  css(wdCol, { flex: '1.3 1 330px', minWidth: '0' });
  var wdCap = K.el('div', { class: 'vk-group-title' });
  css(wdCap, { margin: '2px 0 4px 4px' });
  wdCol.appendChild(wdCap);
  var wdBox = K.el('div');
  css(wdBox, { position: 'relative' });
  wdCol.appendChild(wdBox);
  var wsvg = K.svg('svg', { class: 'ew8-wd', role: 'img', 'aria-label': 'SU(3) weight diagram' }, wdBox);
  css(wsvg, { display: 'block', width: '100%', touchAction: 'manipulation', overflow: 'visible' });
  var wLayer = K.el('div', { class: 'vk-label-layer' });
  wdBox.appendChild(wLayer);
  var wTip = K.tooltip(wdBox);
  row.appendChild(wdCol);

  // right: mass spectrum
  var msCol = K.el('div');
  css(msCol, { flex: '1 1 280px', minWidth: '0' });
  var msCap = K.el('div', { class: 'vk-group-title' });
  css(msCap, { margin: '2px 0 4px 4px' });
  msCol.appendChild(msCap);
  row.appendChild(msCol);
  var chartOpts = {
    height: 360, margin: { t: 22, r: 12, b: 46, l: 58 },
    x: { min: -0.5, max: 3.5, ticks: [], label: 'Strangeness $S$' },
    y: { min: 880, max: 1390, label: 'mass [MeV]' },
    onResize: function () { renderMass(); }
  };
  chartOpts.ariaLabel = 'Hadron masses grouped by strangeness';
  var C = K.chart(msCol, chartOpts);
  css(C.svg, { touchAction: 'manipulation' });
  var mTip = K.tooltip(C.holder);
  var gMass = K.svg('g', null, C.overlay);
  var massLabels = [];

  /* ---------------------------------------------------------------- panel */
  var segMode = K.segmented({
    parent: bar, value: state.mode, ariaLabel: 'Multiplet',
    options: [
      { value: 'octet', label: 'Octet $\\tfrac12^+$', title: 'Baryon octet, J^P = 1/2+' },
      { value: 'decuplet', label: 'Decuplet $\\tfrac32^+$', title: 'Baryon decuplet, J^P = 3/2+' },
      { value: 'mesons', label: 'Mesons $0^-$', title: 'Pseudoscalar mesons, J^P = 0-' }
    ],
    onChange: function (v) { state.mode = v; hover = null; rebuild(); }
  });
  var modeHint = K.el('div', { class: 'vk-hint' });
  css(modeHint, { flex: '1 1 260px', minWidth: '0' });
  bar.appendChild(modeHint);

  var gShow = K.group(f.panel, 'Show');
  var cbQ = K.checkbox({ parent: gShow, label: 'Lines of constant $Q=I_3+\\tfrac12Y_h$', value: state.qlines, onChange: function (v) { state.qlines = v; renderWD(); } });
  var cbQuark = K.checkbox({ parent: gShow, label: 'Quark triangle $\\rep3$ ($u,d,s$)', value: state.quarks, onChange: function (v) { state.quarks = v; renderWD(); } });
  var cbSinglet = K.checkbox({ parent: gShow, label: "Singlet $\\eta'$ (nonet $\\rep8\\oplus\\rep1$)", value: state.singlet, onChange: function (v) { state.singlet = v; hover = null; rebuild(); } });
  var cbMass = K.checkbox({ parent: gShow, label: 'Mass spectrum', value: state.mass, onChange: function (v) { state.mass = v; hideTips(); msCol.style.display = v ? '' : 'none'; layout(true); } });

  var gRel = K.group(f.panel, 'Mass relation');
  var relTitle = K.el('div', { class: 'vk-hint' });
  gRel.appendChild(relTitle);
  var roOct = K.readout({ parent: gRel, rows: [
    { key: '$\\tfrac12(m_N+m_\\Xi)$', id: 'l' }, { key: '$\\tfrac14(3m_\\Lambda+m_\\Sigma)$', id: 'r' }, { key: 'difference', id: 'd' }
  ] });
  roOct.set('l', mev(GMO.lhs, 2) + ' MeV');
  roOct.set('r', mev(GMO.rhs, 2) + ' MeV');
  roOct.set('d', mev(GMO.rhs - GMO.lhs, 2) + ' MeV (' + K.fixed(100 * (GMO.rhs - GMO.lhs) / GMO.lhs, 2) + ' %)');
  var roDec = K.readout({ parent: gRel, rows: [
    { key: '$m_{\\Sigma^*}-m_\\Delta$', id: 's1' }, { key: '$m_{\\Xi^*}-m_{\\Sigma^*}$', id: 's2' }, { key: '$m_{\\Omega}-m_{\\Xi^*}$', id: 's3' },
    { key: 'predicted $m_{\\Omega^-}$', id: 'pred' }, { key: 'measured $m_{\\Omega^-}$', id: 'meas' }
  ] });
  roDec.set('s1', mev(DEC.Ss - DEC.D) + ' MeV');
  roDec.set('s2', mev(DEC.Xs - DEC.Ss) + ' MeV');
  roDec.set('pred', mev(DEC.pred) + ' MeV');
  var roMes = K.readout({ parent: gRel, rows: [
    { key: '$m_{\\eta_8}=\\sqrt{(4m_K^2-m_\\pi^2)/3}$', id: 'e8' }, { key: '$m_\\eta$ (measured)', id: 'eta' }, { key: 'difference', id: 'd' }
  ] });
  roMes.set('e8', mev(ETA8) + ' MeV');
  roMes.set('eta', mev(547.862, 1) + ' MeV');
  roMes.set('d', K.fixed(100 * (ETA8 - 547.862) / 547.862, 1) + ' %');
  var relNote = K.el('div', { class: 'vk-note' });
  gRel.appendChild(relNote);
  var btnRow = K.el('div', { class: 'vk-btns' });
  gRel.appendChild(btnRow);
  var btnReveal = K.button({ parent: btnRow, label: 'Reveal $\\Omega^-$', primary: true, onClick: function () { setRevealed(!state.revealed); } });

  var gMisc = K.group(f.panel, 'About');
  K.note(gMisc, 'Masses: PDG 2026 (MeV); $\\Delta(1232)$ is a broad resonance (Breit–Wigner mass). Mass relations use isospin-averaged masses. Vertical distances are drawn shrunk by $\\tfrac{\\sqrt3}{2}$, because $T_8=\\tfrac{\\sqrt3}{2}Y_h$; that way the diagrams show their hexagonal Weyl symmetry. $Y_h=B+S$ is hadronic hypercharge, not weak hypercharge.');
  if (opts.track === 'explorer') {
    gMisc.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Hover over (or tap) a particle, or a level in the mass chart, to see its quark content and quantum numbers.') }));
  }
  var resetRow = K.el('div', { class: 'vk-btns' });
  gMisc.appendChild(resetRow);
  K.button({ parent: resetRow, label: 'Reset', onClick: function () { resetAll(); } });

  /* ------------------------------------------------------- weight diagram */
  var W = { w: 0, h: 0, s: 1, ox: 0, oy: 0 };
  var wdEls = {};             // id -> {halo, mark, x, y}
  var omegaEls = null;        // elements animated by the reveal
  var wLabelNodes = [];

  function M() { return MODES[state.mode]; }
  function visibleStates() {
    return M().states.filter(function (s) { return !(s.singlet && !state.singlet); });
  }
  function px(i3, y) { return [W.ox + W.s * i3, W.oy - W.s * R32 * y]; }

  function wlabel(html, x, y, style) {
    var n = K.el('div', { html: html });
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (style) css(n, style);
    wLayer.appendChild(n);
    wLabelNodes.push(n);
    return n;
  }

  function renderWD() {
    var mode = M(), c = col;
    while (wsvg.firstChild) wsvg.removeChild(wsvg.firstChild);
    wLabelNodes.forEach(function (n) { n.remove(); });
    wLabelNodes = [];
    wdEls = {};
    omegaEls = null;
    var w = W.w, h = W.h;
    K.attrs(wsvg, { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h });
    // plot rectangle and uniform scale
    var mL = 50, mR = 48, mT = 22, mB = 40;
    var r = mode.range, spanX = r.i3[1] - r.i3[0], spanY = (r.y[1] - r.y[0]) * R32;
    W.s = Math.min((w - mL - mR) / spanX, (h - mT - mB) / spanY);
    var cw = W.s * spanX, ch = W.s * spanY;
    var x0 = mL + ((w - mL - mR) - cw) / 2, y0 = mT + ((h - mT - mB) - ch) / 2;
    W.ox = x0 - W.s * r.i3[0];
    W.oy = y0 + W.s * R32 * r.y[1];
    var X0 = x0, X1 = x0 + cw, Y0 = y0, Y1 = y0 + ch;
    var g = K.svg('g', null, wsvg);

    // grid: I3 = k/2, Y = integer
    var k, p;
    for (k = Math.ceil(r.i3[0] * 2); k <= Math.floor(r.i3[1] * 2); k++) {
      p = px(k / 2, 0);
      K.svg('line', { x1: p[0], x2: p[0], y1: Y0, y2: Y1, stroke: c.grid, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, g);
      wlabel(K.tex(fracTeX(k / 2)), p[0], Y1 + 14, { color: c.ink2, fontSize: '.72rem' });
    }
    for (k = Math.ceil(r.y[0]); k <= Math.floor(r.y[1]); k++) {
      p = px(0, k);
      K.svg('line', { x1: X0, x2: X1, y1: p[1], y2: p[1], stroke: c.grid, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, g);
      wlabel(K.tex(fracTeX(k)), X0 - 10, p[1], { color: c.ink2, fontSize: '.72rem', transform: 'translate(-100%,-50%)' });
      wlabel(K.tex('S=' + fracTeX(k - mode.B, true)), X1 + 6, p[1], { color: c.ink2, fontSize: '.72rem', transform: 'translate(0,-50%)' });
    }
    // axes through the origin (slightly stronger than the grid)
    var o = px(0, 0);
    K.svg('line', { x1: X0, x2: X1, y1: o[1], y2: o[1], stroke: c.axis, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, g);
    K.svg('line', { x1: o[0], x2: o[0], y1: Y0, y2: Y1, stroke: c.axis, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, g);
    wlabel(K.tex('I_3'), X1 - 2, Y1 + 30, { color: c.ink2, fontSize: '.8rem', transform: 'translate(-100%,-50%)' });
    wlabel(K.tex('Y_h=B+S'), X0 - 36, (Y0 + Y1) / 2, { color: c.ink2, fontSize: '.8rem', transform: 'translate(-50%,-50%) rotate(-90deg)' });

    // lines of constant charge Q = I3 + Y/2  <=>  Y = 2(Q - I3)
    if (state.qlines) {
      mode.qlines.forEach(function (Q) {
        // clip the line to the data rectangle
        var pts = [];
        function add(i3, y) { if (i3 >= r.i3[0] - 1e-9 && i3 <= r.i3[1] + 1e-9 && y >= r.y[0] - 1e-9 && y <= r.y[1] + 1e-9) pts.push([i3, y]); }
        add(Q - r.y[1] / 2, r.y[1]); add(Q - r.y[0] / 2, r.y[0]);
        add(r.i3[0], 2 * (Q - r.i3[0])); add(r.i3[1], 2 * (Q - r.i3[1]));
        if (pts.length < 2) return;
        pts.sort(function (a, b) { return b[1] - a[1]; });
        var a = px(pts[0][0], pts[0][1]), b = px(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        K.svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: c.axis, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, g);
        // label just outside the plot, above the upper end of the line
        wlabel(K.tex('Q=' + fracTeX(Q, true)), a[0], Y0 - 10, { color: c.ink2, fontSize: '.68rem' });
      });
    }

    // multiplet polygon
    var poly = mode.poly.map(function (q) { return px(q[0], q[1]).join(','); }).join(' ');
    K.svg('polygon', { points: poly, fill: K.alpha(c.accent, 0.07), stroke: K.alpha(c.accent, 0.55), 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);

    // quark triangle(s)
    if (state.quarks) {
      var tri = function (list, dash, opac) {
        var pts = list.map(function (q) { return px(q.I3, q.Y); });
        K.svg('polygon', { points: pts.map(function (q) { return q.join(','); }).join(' '), fill: K.alpha(c.ink, 0.04), stroke: K.alpha(c.ink, opac), 'stroke-width': 1.5, 'stroke-dasharray': dash, 'stroke-linejoin': 'round' }, g);
        list.forEach(function (q, i) {
          var P = pts[i];
          K.svg('rect', { x: P[0] - 4.5, y: P[1] - 4.5, width: 9, height: 9, transform: 'rotate(45 ' + P[0] + ' ' + P[1] + ')', fill: c.ink, stroke: c.surface, 'stroke-width': 1.5 }, g);
          var d = Math.hypot(P[0] - o[0], P[1] - o[1]) || 1;
          var ux = (P[0] - o[0]) / d, uy = (P[1] - o[1]) / d;
          // put the quark label on the side away from the hadron at the same place
          wlabel(K.tex(q.tex), P[0] + ux * 15 + (Math.abs(ux) < 0.2 ? 11 : 0), P[1] + uy * 13, { color: c.ink, fontSize: '.8rem', fontWeight: '600', background: K.alpha(c.surface, 0.8), padding: '0 2px', borderRadius: '3px' });
        });
      };
      tri(QUARKS, null, 0.7);
      if (state.mode === 'mesons') tri(ANTIQUARKS, '4 3', 0.55);
    }

    // states, grouped by position
    var groups = {};
    visibleStates().forEach(function (s) {
      var key = s.I3 + ',' + s.Y;
      (groups[key] = groups[key] || []).push(s);
    });
    var gStates = K.svg('g', null, wsvg);
    Object.keys(groups).forEach(function (key) {
      var list = groups[key], P = px(list[0].I3, list[0].Y);
      var centre = list[0].I3 === 0 && list[0].Y === 0;
      list.forEach(function (s, i) {
        var fam = mode.famById[s.fam], fc = c.series[fam.c];
        var isOmega = s.id === 'Om';
        var grp = K.svg('g', null, gStates);
        var halo = K.svg('circle', { cx: P[0], cy: P[1], r: i === 0 ? 13 : 8 + 5.5 * i, fill: 'none', stroke: K.alpha(c.accent, 0.4), 'stroke-width': i === 0 ? 5 : 7, visibility: 'hidden' }, grp);
        var mark;
        if (i === 0) {
          mark = K.svg('circle', { cx: P[0], cy: P[1], r: 8.5, fill: fc, stroke: c.surface, 'stroke-width': 2 }, grp);
        } else {
          mark = K.svg('circle', { cx: P[0], cy: P[1], r: 8 + 5.5 * i, fill: 'none', stroke: fc, 'stroke-width': 2.5, 'stroke-dasharray': s.singlet ? '4 3' : null }, grp);
        }
        wdEls[s.id] = { halo: halo, mark: mark, x: P[0], y: P[1], ring: i };
        // label
        var lx, ly, lab;
        if (centre) {
          // with the quark triangles shown, the six quark weights sit at -90°, -30°, 30°, 90°, 150°, -150°
          // around the centre: put the centre labels into the gaps between them (0°, 180°, -60°)
          var dirs = state.quarks ? [[1, 0], [-1, 0], [0.5, -0.866]] : [[0.8, -0.6], [-0.8, 0.6], [-0.8, -0.6]];
          var outer = 8 + 5.5 * (list.length - 1);
          var d = dirs[i % 3], ringR = i === 0 ? 8.5 : 8 + 5.5 * i;
          var L = outer + 16;
          lx = P[0] + d[0] * L; ly = P[1] + d[1] * L;
          // leader from the ring edge to the label
          K.svg('line', { x1: P[0] + d[0] * (ringR + 1.5), y1: P[1] + d[1] * (ringR + 1.5), x2: P[0] + d[0] * (L - 8), y2: P[1] + d[1] * (L - 8), stroke: c.ink2, 'stroke-width': 1 }, gStates);
          lab = wlabel(K.tex(s.tex), lx + d[0] * 4, ly, { fontSize: '.86rem', color: c.ink, background: K.alpha(c.surface, 0.85), padding: '0 2px', borderRadius: '3px' });
        } else {
          var dd = Math.hypot(P[0] - o[0], P[1] - o[1]) || 1;
          var ux = (P[0] - o[0]) / dd, uy = (P[1] - o[1]) / dd;
          // radial anchoring: the label's near edge sits a fixed gap outside the marker, whatever its width;
          // a soft surface patch keeps the dashed lines of constant Q from running through the glyphs
          lx = P[0] + ux * 15; ly = P[1] + uy * 15;
          lab = wlabel(K.tex(s.tex), lx, ly, {
            fontSize: '.86rem', color: c.ink, background: K.alpha(c.surface, 0.8), padding: '0 1px', borderRadius: '3px', lineHeight: '1.15',
            transform: 'translate(' + (-50 + 50 * ux).toFixed(1) + '%,' + (-50 + 50 * uy).toFixed(1) + '%)'
          });
        }
        if (isOmega) {
          // the Ω⁻ slot: '?' until revealed (prediction game)
          var q = K.svg('g', { class: 'ew8-q' }, gStates);
          css(q, { cursor: 'pointer' });
          K.svg('circle', { cx: P[0], cy: P[1], r: 11, fill: c.surface, stroke: c.ink2, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, q);
          var qt = K.svg('text', { x: P[0], y: P[1] + 4.5, 'text-anchor': 'middle', fill: c.ink, 'font-size': 13, 'font-weight': 700, 'font-family': 'var(--font-sans)', text: '?' }, q);
          qt.style.fill = c.ink;
          q.addEventListener('click', function () { if (!state.revealed) setRevealed(true); });
          var ripple = K.svg('circle', { cx: P[0], cy: P[1], r: 10, fill: 'none', stroke: fc, 'stroke-width': 2, opacity: 0 }, gStates);
          var predLab = wlabel('predicted<br>' + num('≈ ' + Math.round(DEC.pred) + ' MeV'), P[0] + 20, P[1] + 1, { color: c.ink2, fontSize: '.74rem', transform: 'translate(0,-50%)', lineHeight: '1.25', whiteSpace: 'nowrap' });
          var measLab = wlabel(num('1672.45 MeV') + '<br>' + K.tex('sss,\\ S=-3'), P[0] + 20, P[1] + 1, { color: c.ink2, fontSize: '.74rem', transform: 'translate(0,-50%)', lineHeight: '1.25', whiteSpace: 'nowrap' });
          omegaEls = { group: grp, q: q, ripple: ripple, label: lab, pred: predLab, meas: measLab, x: P[0], y: P[1] };
        }
      });
    });
    applyReveal(reveal.p);
    applyHighlight();
  }

  /* --------------------------------------------------------- mass chart */
  var msEls = {};          // id -> {line, x, y}
  var omegaMass = null;

  function mlabel(html, x, y, style) {
    var n = K.el('div', { html: html });
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (style) css(n, style);
    C.labels.appendChild(n);
    massLabels.push(n);
    return n;
  }

  function renderMass() {
    if (!state.mass) return;
    var mode = M(), c = col;
    while (gMass.firstChild) gMass.removeChild(gMass.firstChild);
    massLabels.forEach(function (n) { n.remove(); });
    massLabels = [];
    msEls = {};
    omegaMass = null;
    var ncol = mode.cols.length + (mode.extraCol ? 1 : 0);
    var cw = C.x(1) - C.x(0);
    var bw = Math.max(9, Math.min(17, cw * 0.17)), gap = 3;
    var base = C.h - C.margin.b;
    // column labels (strangeness)
    mode.cols.forEach(function (S, i) {
      mlabel(num(S > 0 ? '+' + S : S), C.x(i), base + 15, { color: c.ink2, fontSize: '.72rem' });
      K.svg('line', { x1: C.x(i), x2: C.x(i), y1: base, y2: base + 5, stroke: c.axis }, gMass);
    });
    if (mode.extraCol) {
      mlabel('GMO', C.x(mode.cols.length), base + 15, { color: c.ink2, fontSize: '.7rem', fontWeight: '650', letterSpacing: '.04em' });
    }
    // levels
    var famEnds = {};
    mode.fams.forEach(function (fam) {
      if (fam.singlet && !state.singlet) return;
      var ci = mode.cols.indexOf(fam.S), cx = C.x(ci), fc = c.series[fam.c];
      var members = fam.members.slice().sort(function (a, b) { return a.I3 - b.I3; });
      var n = members.length, step = bw + gap;
      var xs = members.map(function (s) { return cx + s.I3 * step; });
      if (fam.id === 'eta' || fam.id === 'etap') { xs = [cx]; }
      var isO = fam.id === 'O';
      members.forEach(function (s, i) {
        var y = C.y(s.m);
        var ln = K.svg('line', { x1: xs[i] - bw / 2, x2: xs[i] + bw / 2, y1: y, y2: y, stroke: fc, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gMass);
        msEls[s.id] = { line: ln, x: xs[i], y: y };
        if (isO) omegaMass = { line: ln, x: xs[i], yTrue: y, yPred: C.y(DEC.pred) };
      });
      var left = xs[0] - bw / 2, right = xs[n - 1] + bw / 2;
      famEnds[fam.id] = { left: left, right: right, y: C.y(fam.avg), cx: cx };
      var yTop = Math.min.apply(null, members.map(function (s) { return C.y(s.m); }));
      var yBot = Math.max.apply(null, members.map(function (s) { return C.y(s.m); }));
      var avgTxt = fam.id === 'D' ? '≈ 1232' : mev(fam.avg);
      if (fam.id === 'L') {
        mlabel(K.tex(fam.tex), left - 6, (yTop + yBot) / 2, { fontSize: '.82rem', transform: 'translate(-100%,-50%)' });
        mlabel(num(avgTxt), (left + right) / 2, yBot + 12, { color: c.ink2, fontSize: '.68rem' });
      } else if (fam.id === 'eta') {
        // η: labels to the left (the GMO ghost sits to the right)
        mlabel(K.tex(fam.tex), left - 6, yTop - 1, { fontSize: '.82rem', transform: 'translate(-100%,-100%)' });
        mlabel(num(avgTxt), left - 6, yBot + 1, { color: c.ink2, fontSize: '.68rem', transform: 'translate(-100%,0)' });
      } else if (isO) {
        var nm = mlabel(K.tex(fam.tex), right + 5, yTop, { fontSize: '.82rem', transform: 'translate(0,-50%)' });
        var mv = mlabel(num(mev(fam.avg, 2)), cx, yBot + 12, { color: c.ink2, fontSize: '.68rem' });
        omegaMass.name = nm; omegaMass.val = mv;
      } else {
        mlabel(K.tex(fam.tex), (left + right) / 2, yTop - 13, { fontSize: '.82rem' });
        mlabel(num(avgTxt), (left + right) / 2, yBot + 12, { color: c.ink2, fontSize: '.68rem' });
      }
    });

    if (state.mode === 'octet') {
      // Gell-Mann–Okubo: ½(m_N + m_Ξ) vs ¼(3m_Λ + m_Σ)
      var gx = C.x(mode.cols.length), gw = Math.max(26, Math.min(44, cw * 0.5));
      var yl = C.y(GMO.lhs), yr = C.y(GMO.rhs);
      K.svg('line', { x1: gx - gw / 2, x2: gx + gw / 2, y1: yr, y2: yr, stroke: c.ink, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, gMass);
      K.svg('line', { x1: gx - gw / 2, x2: gx + gw / 2, y1: yl, y2: yl, stroke: c.ink2, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, gMass);
      mlabel(K.tex('\\tfrac14(3\\Lambda+\\Sigma)'), gx, yr - 16, { fontSize: '.72rem' });
      mlabel(num(mev(GMO.rhs, 2)), gx, yr - 32, { color: c.ink2, fontSize: '.66rem' });
      mlabel(K.tex('\\tfrac12(N+\\Xi)'), gx, yl + 15, { fontSize: '.72rem', color: c.ink2 });
      mlabel(num(mev(GMO.lhs, 2)), gx, yl + 31, { color: c.ink2, fontSize: '.66rem' });
    }
    if (state.mode === 'decuplet') {
      // equal-spacing staircase Δ → Σ* → Ξ* → Ω
      var chain = ['D', 'Ss', 'Xs', 'O'];
      var risers = [];
      for (var i = 0; i < 3; i++) {
        var A = famEnds[chain[i]], B = famEnds[chain[i + 1]];
        var xr = (A.cx + B.cx) / 2;
        var yB = i < 2 ? B.y : null;
        var pth = K.svg('path', { fill: 'none', stroke: c.ink2, 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }, gMass);
        var head = K.svg('path', { fill: c.ink2, stroke: 'none' }, gMass);
        var lab = mlabel('', xr + 5, 0, { color: c.ink2, fontSize: '.68rem', transform: 'translate(0,-50%)' });
        risers.push({ A: A, B: B, xr: xr, path: pth, head: head, lab: lab, yB: yB });
      }
      var setRiser = function (R, yTarget, text) {
        K.attrs(R.path, { d: 'M' + R.A.right + ',' + R.A.y + 'H' + R.xr + 'V' + (yTarget + 5) + 'M' + R.xr + ',' + yTarget + 'H' + (R.B.left - 2) });
        K.attrs(R.head, { d: 'M' + (R.xr - 3.5) + ',' + (yTarget + 7) + 'L' + R.xr + ',' + (yTarget + 1) + 'L' + (R.xr + 3.5) + ',' + (yTarget + 7) + 'Z' });
        R.lab.innerHTML = num(text);
        R.lab.style.top = ((R.A.y + yTarget) / 2) + 'px';
      };
      setRiser(risers[0], risers[0].B.y, '+' + mev(DEC.Ss - DEC.D));
      setRiser(risers[1], risers[1].B.y, '+' + mev(DEC.Xs - DEC.Ss));
      // predicted Ω level (dashed) + the last riser, animated by the reveal
      var O = famEnds.O;
      var predLine = K.svg('line', { x1: O.cx - bw / 2 - 4, x2: O.cx + bw / 2 + 4, y1: C.y(DEC.pred), y2: C.y(DEC.pred), stroke: c.ink2, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, gMass);
      var predQ = mlabel(K.tex('?'), O.cx, C.y(DEC.pred) - 13, { fontSize: '.86rem', fontWeight: '700' });
      var predTxt = mlabel(num('pred. ' + mev(DEC.pred)), O.cx, C.y(DEC.pred) - 12, { color: c.ink2, fontSize: '.66rem' });
      omegaMass.riser = risers[2];
      omegaMass.setRiser = setRiser;
      omegaMass.predLine = predLine; omegaMass.predQ = predQ; omegaMass.predTxt = predTxt;
    }
    if (state.mode === 'mesons') {
      // quadratic GMO for the octet η8, shown as a ghost level next to η
      var E = famEnds.eta, ye = C.y(ETA8);
      var gx2 = E.right + 6 + bw / 2;
      K.svg('line', { x1: gx2 - bw / 2, x2: gx2 + bw / 2, y1: ye, y2: ye, stroke: c.ink2, 'stroke-width': 2, 'stroke-dasharray': '3 2.5' }, gMass);
      mlabel(K.tex('\\eta_8') + num(' (GMO) ' + Math.round(ETA8)), gx2 + bw / 2 + 4, ye - 1, { color: c.ink2, fontSize: '.66rem', transform: 'translate(0,-100%)' });
    }
    applyReveal(reveal.p);
    applyHighlight();
  }

  /* ------------------------------------------------- highlight & reveal */
  function applyHighlight() {
    Object.keys(wdEls).forEach(function (id) { wdEls[id].halo.setAttribute('visibility', id === hover ? 'visible' : 'hidden'); });
    Object.keys(msEls).forEach(function (id) { msEls[id].line.setAttribute('stroke-width', id === hover ? 7 : 3.5); });
  }
  function applyReveal(p) {
    var visible = state.mode === 'decuplet';
    if (!visible) return;
    var e = omegaEls;
    if (e) {
      var k = easeOutBack(clamp01(p));
      var shown = p > 0.001;
      e.group.setAttribute('transform', 'translate(' + e.x + ',' + e.y + ') scale(' + Math.max(0.001, k) + ') translate(' + (-e.x) + ',' + (-e.y) + ')');
      e.group.setAttribute('visibility', shown ? 'visible' : 'hidden');
      e.q.setAttribute('opacity', String(1 - clamp01(p * 2.2)));
      e.q.setAttribute('visibility', p < 0.999 ? 'visible' : 'hidden');
      var rp = clamp01(p) < 1 && p > 0 ? p : 0;
      K.attrs(e.ripple, { r: 10 + 34 * rp, opacity: rp > 0 ? 0.55 * (1 - rp) : 0 });
      e.label.style.opacity = String(clamp01(p * 1.5 - 0.3));
      e.pred.style.opacity = String(1 - clamp01(p * 2));
      e.meas.style.opacity = String(clamp01(p * 2 - 1));
    }
    var m = omegaMass;
    if (m && m.riser) {
      var t = ease(clamp01(p));
      var y = m.yPred + (m.yTrue - m.yPred) * t;
      K.attrs(m.line, { y1: y, y2: y, opacity: clamp01(p * 1.6) });
      if (m.name) { m.name.style.top = y + 'px'; m.name.style.opacity = String(clamp01(p * 1.6)); }
      if (m.val) { m.val.style.top = (y + 12) + 'px'; m.val.style.opacity = String(clamp01(p * 2 - 0.6)); }
      m.predQ.style.opacity = String(1 - clamp01(p * 2));
      m.predTxt.style.opacity = String(clamp01(p * 2 - 0.8));
      m.predLine.setAttribute('opacity', String(1 - 0.45 * clamp01(p)));
      var sp = p < 0.5 ? '+' + mev(DEC.Xs - DEC.Ss) + ' ?' : '+' + mev(DEC.O - DEC.Xs);
      m.setRiser(m.riser, p < 0.5 ? m.yPred : y, sp);
    }
  }

  var loop = K.loop(f.root, function (dt) {
    var step = dt / 0.95;
    if (reveal.p < reveal.target) reveal.p = Math.min(reveal.target, reveal.p + step);
    else reveal.p = Math.max(reveal.target, reveal.p - step);
    applyReveal(reveal.p);
    if (reveal.p === reveal.target) loop.stop();
  });

  function setRevealed(v) {
    state.revealed = v;
    reveal.target = v ? 1 : 0;
    hideTips();            // a visible tooltip would still describe the '?' state
    updatePanel();
    if (K.reducedMotion) { reveal.p = reveal.target; applyReveal(reveal.p); }
    else loop.start();
  }

  /* --------------------------------------------------------------- tooltips */
  function stateHTML(s) {
    if (s.id === 'Om' && !state.revealed) {
      return '<b>' + K.tex('?') + '</b> <span style="color:var(--chart-ink-2)">empty corner of the decuplet</span><br>' +
        K.tex('I=0,\\ I_3=0,\\ S=-3,\\ Q=-1') + ' (from its position)<br>' +
        'equal-spacing prediction ' + K.tex('m\\approx' + mev(DEC.pred) + '\\MeV') + '<br><span style="color:var(--chart-ink-2)">click to reveal</span>';
    }
    var head = '<b>' + K.tex(s.tex) + '</b>' + (s.pdg ? ' <span style="color:var(--chart-ink-2)">' + K.tex(s.pdg) + '</span>' : (s.name ? ' <span style="color:var(--chart-ink-2)">' + s.name + '</span>' : '')) +
      ' <span style="color:var(--chart-ink-2)">' + K.tex('J^P=' + s.jp) + '</span>';
    var lines = [head];
    lines.push(K.tex(s.quarks) + ' &nbsp;·&nbsp; ' + num((s.approx ? '≈ ' : '') + s.m + ' MeV') + (s.approx ? ' (Breit–Wigner)' : ''));
    lines.push(K.tex('I=' + fracTeX(s.I) + ',\\ I_3=' + fracTeX(s.I3, true) + ',\\ S=' + fracTeX(s.S, true) + ',\\ Q=' + fracTeX(s.Q, true)));
    if (s.info) lines.push('<span style="color:var(--chart-ink-2);font-size:.95em">' + K.rich(s.info) + '</span>');
    return lines.join('<br>');
  }
  function nearestWD(x, y) {
    var best = null, bd = 22;
    Object.keys(wdEls).forEach(function (id) {
      var e = wdEls[id], d = Math.hypot(e.x - x, e.y - y);
      if (d < bd - 0.01 || (best && Math.abs(d - bd) < 0.01)) { bd = d; best = id; }
    });
    return best;
  }
  function statesAt(id) {
    var s0 = findState(id);
    return visibleStates().filter(function (s) { return s.I3 === s0.I3 && s.Y === s0.Y; });
  }
  function findState(id) { return M().states.filter(function (s) { return s.id === id; })[0]; }
  function onWDMove(e) {
    var r = wsvg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var id = nearestWD(x, y);
    if (!id) { wTip.hide(); if (hover) { hover = null; applyHighlight(); } return; }
    var list = statesAt(id);
    var html = list.map(stateHTML).join('<hr style="border:0;border-top:1px solid var(--rule);margin:6px 0">');
    hover = list[0].id;
    if (list.length > 1) {
      // inside the rings: pick by radius so the matching mass level lights up
      var dd = Math.hypot(wdEls[id].x - x, wdEls[id].y - y), ri = Math.min(list.length - 1, Math.max(0, Math.round((dd - 8) / 5.5)));
      hover = list[ri].id;
    }
    applyHighlight();
    wTip.show(html, wdEls[id].x, wdEls[id].y);
  }
  wsvg.addEventListener('pointermove', onWDMove);
  wsvg.addEventListener('pointerdown', onWDMove);
  // on touch screens pointerleave follows every tap: keep the tooltip until the next tap elsewhere
  wsvg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; wTip.hide(); hover = null; applyHighlight(); });
  // a touch that turns into a page scroll is cancelled by the browser: drop its tooltip
  wsvg.addEventListener('pointercancel', function () { wTip.hide(); hover = null; applyHighlight(); });

  function onMassMove(e) {
    var r = C.svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var best = null, bd = 16;
    Object.keys(msEls).forEach(function (id) {
      var m = msEls[id];
      var yy = id === 'Om' && omegaMass ? +m.line.getAttribute('y1') : m.y;
      if (id === 'Om' && reveal.p < 0.5) return;
      var dx = Math.max(0, Math.abs(x - m.x) - 9), d = Math.hypot(dx, y - yy);
      if (d < bd) { bd = d; best = id; }
    });
    if (!best) { mTip.hide(); if (hover) { hover = null; applyHighlight(); } return; }
    hover = best; applyHighlight();
    mTip.show(stateHTML(findState(best)), msEls[best].x, msEls[best].y);
  }
  C.svg.addEventListener('pointermove', onMassMove);
  C.svg.addEventListener('pointerdown', onMassMove);
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; mTip.hide(); hover = null; applyHighlight(); });
  C.svg.addEventListener('pointercancel', function () { mTip.hide(); hover = null; applyHighlight(); });
  function hideTips() { wTip.hide(); mTip.hide(); if (hover) { hover = null; applyHighlight(); } }
  // touch: tooltips stay up after a tap (pointerleave is ignored), so any press outside the two plots closes them
  function onDocDown(e) { if (!wsvg.contains(e.target) && !C.svg.contains(e.target)) hideTips(); }
  document.addEventListener('pointerdown', onDocDown, true);

  /* -------------------------------------------------------- panel state */
  function updatePanel() {
    var mode = state.mode, Mo = M();
    wdCap.innerHTML = K.rich(Mo.label + ' $J^P=' + Mo.jp + '$ — weight diagram');
    msCap.innerHTML = K.rich('Masses by strangeness');
    modeHint.innerHTML = K.rich({
      octet: 'Eight states $=\\rep8$ (adjoint) of flavour $\\SU(3)$; the centre holds two: $\\Sigma^0$ and $\\Lambda$.',
      decuplet: 'Ten states $=\\rep{10}$: a triangle with one state per weight; the bottom corner was empty in 1962.',
      mesons: state.singlet
        ? "$q\\bar q$ states: $\\rep3\\otimes\\crep3=\\rep8\\oplus\\rep1$; the centre holds $\\pi^0$, $\\eta$ and the singlet $\\eta'$."
        : "$q\\bar q$ states: $\\rep3\\otimes\\crep3=\\rep8\\oplus\\rep1$; the octet centre holds $\\pi^0$ and $\\eta$ (singlet $\\eta'$ hidden)."
    }[mode]);
    cbSinglet.el.style.display = mode === 'mesons' ? '' : 'none';
    roOct.el.style.display = mode === 'octet' ? '' : 'none';
    roDec.el.style.display = mode === 'decuplet' ? '' : 'none';
    roMes.el.style.display = mode === 'mesons' ? '' : 'none';
    btnRow.style.display = mode === 'decuplet' ? '' : 'none';
    if (mode === 'octet') {
      relTitle.innerHTML = K.rich('Gell-Mann–Okubo: $2(m_N+m_\\Xi)=3m_\\Lambda+m_\\Sigma$');
      relNote.innerHTML = K.rich('First-order $\\SU(3)$ breaking by $m_s$ (a $T_8$-like perturbation) predicts this relation; it holds to about 0.6 %.');
    } else if (mode === 'decuplet') {
      relTitle.innerHTML = K.rich('Equal spacing: in the $\\rep{10}$, $I=1+\\tfrac12Y_h$, so first-order breaking is linear in $Y_h$. Prediction: $m_{\\Omega}=2m_{\\Xi^*}-m_{\\Sigma^*}$.');
      roDec.set('s3', state.revealed ? mev(DEC.O - DEC.Xs) + ' MeV' : '?');
      roDec.set('meas', state.revealed ? '1672.45 MeV' : '?');
      relNote.innerHTML = state.revealed
        ? K.rich('$\\Omega^-=sss$, $S=-3$, $Q=-1$: predicted from the empty corner and found in 1964 at Brookhaven (AGS 80-inch bubble chamber). Prediction off by ' + mev(DEC.pred - DEC.O) + ' MeV (' + K.fixed(100 * (DEC.pred - DEC.O) / DEC.O, 1) + ' %).')
        : K.rich('The bottom corner ($S=-3$) was unoccupied. Predict its mass from equal spacing, then press Reveal.');
      btnReveal.innerHTML = K.rich(state.revealed ? 'Hide $\\Omega^-$ again' : 'Reveal $\\Omega^-$');
    } else {
      relTitle.innerHTML = K.rich('Quadratic GMO for mesons: $4m_K^2=m_\\pi^2+3m_{\\eta_8}^2$');
      relNote.innerHTML = K.rich("The physical $\\eta$ is not pure $\\eta_8$: $\\eta$–$\\eta'$ mixing accounts for most of the 3 % gap.");
    }
  }

  /* --------------------------------------------------------------- layout */
  var lastW = -1, lastMs = -1;
  function layout(force) {
    var ww = wdBox.clientWidth;
    if (ww < 10) return;
    // natural height of the diagram at this width (uniform scale, see renderWD margins)
    var rg = M().range, sc = (ww - 98) / (rg.i3[1] - rg.i3[0]);
    var h = Math.round(Math.max(260, Math.min(480, sc * (rg.y[1] - rg.y[0]) * R32 + 62)));
    var side = state.mass && msCol.offsetTop === wdCol.offsetTop;
    var mh = side ? h : Math.round(Math.max(300, Math.min(380, msCol.clientWidth * 0.95)));
    if (!force && ww === lastW && msCol.clientWidth === lastMs && W.h === h && chartOpts.height === mh) return;
    lastW = ww; lastMs = msCol.clientWidth;
    W.w = ww; W.h = h;
    css(wdBox, { height: h + 'px' });
    renderWD();
    if (state.mass) {
      chartOpts.height = mh;
      C.redraw();     // fires onResize -> renderMass
      renderMass();
    }
  }

  function setMassAxes() {
    var Mo = M();
    var n = Mo.cols.length + (Mo.extraCol ? 1 : 0);
    C.xAxis.min = -0.5; C.xAxis.max = n - 0.5;
    C.yAxis.min = Mo.mrange[0]; C.yAxis.max = Mo.mrange[1];
  }

  function rebuild() {
    hideTips();
    setMassAxes();
    updatePanel();
    layout(true);
  }

  function resetAll() {
    hover = null;
    state = Object.assign({}, DEFAULTS);
    reveal.p = 0; reveal.target = 0;
    segMode.set(state.mode, true);
    cbQ.set(state.qlines, true); cbQuark.set(state.quarks, true); cbSinglet.set(state.singlet, true); cbMass.set(state.mass, true);
    msCol.style.display = '';
    rebuild();
  }

  col = K.colors(el);
  var offTheme = K.onTheme(function () { col = K.colors(el); renderWD(); renderMass(); });
  var ro = null, raf = 0;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { layout(false); }); });
    ro.observe(row);
  } else window.addEventListener('resize', function () { layout(false); });

  rebuild();

  return {
    destroy: function () { loop.destroy(); if (ro) ro.disconnect(); offTheme(); document.removeEventListener('pointerdown', onDocDown, true); }
  };
});
