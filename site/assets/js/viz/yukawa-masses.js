/* yukawa-masses — Fermion masses and Yukawa couplings (Higgs §7).
 *
 * Masses (docs/CONSTANTS.md): leptons are pole masses; quarks are MS-bar masses (u, d, s at 2 GeV;
 * c, b at their own mass); the top is the direct-measurement average. Neutrinos: KATRIN m_ν < 0.45 eV.
 * Tree level: m_f = y_f v/√2 (Yukawa y_f held fixed while v varies), m_W = g v/2, m_Z = √(g²+g′²) v/2,
 * m_H = √(2λ) v with g, g′, λ fixed at the values that reproduce the measured masses at v₀ = 246.22 GeV.
 *
 * View "By generation": log axis, x = generation with a lane per family (up-type, down-type, charged
 * lepton, neutrino bound), toggle mass | Yukawa (the Yukawa window is the mass window × √2/v₀, so at
 * v = v₀ the toggle only relabels the axis), reference lines for m_W, m_Z, m_H.
 * View "Coupling ∝ mass": log–log, x = mass, y = reduced coupling to h (m_f/v for fermions, m_V/v for
 * W, Z) — every SM particle lies on y = x/v.
 */
VizKit.register('yukawa-masses', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  injectStyle();

  /* -------------------------------------------------------------------- data */
  var V0 = 246.22, SQ2 = Math.SQRT2;
  var MNU = 0.45e-9;                         // GeV  (KATRIN, 90 % CL)
  var FAM = {
    up:   { name: 'up-type quarks', slot: 0, lane: -0.27, shape: 'circle' },
    down: { name: 'down-type quarks', slot: 1, lane: -0.09, shape: 'square' },
    lep:  { name: 'charged leptons', slot: 2, lane: 0.09, shape: 'diamond' },
    nu:   { name: 'neutrinos (upper bound)', slot: 6, lane: 0.27, shape: 'arrow' }
  };
  var F = [
    { tex: 'u', name: 'up quark', fam: 'up', gen: 1, m: 2.16e-3, scheme: '$\\overline{\\rm MS}$ mass at 2 GeV' },
    { tex: 'd', name: 'down quark', fam: 'down', gen: 1, m: 4.70e-3, scheme: '$\\overline{\\rm MS}$ mass at 2 GeV' },
    { tex: 'e', name: 'electron', fam: 'lep', gen: 1, m: 0.51099895e-3, scheme: 'pole mass' },
    { tex: 'c', name: 'charm quark', fam: 'up', gen: 2, m: 1.2729, scheme: '$\\overline{\\rm MS}$ mass $m_c(m_c)$' },
    { tex: 's', name: 'strange quark', fam: 'down', gen: 2, m: 92.9e-3, scheme: '$\\overline{\\rm MS}$ mass at 2 GeV' },
    { tex: '\\mu', name: 'muon', fam: 'lep', gen: 2, m: 0.1056583755, scheme: 'pole mass' },
    { tex: 't', name: 'top quark', fam: 'up', gen: 3, m: 172.60, scheme: 'direct-measurement average, ≈ pole mass' },
    { tex: 'b', name: 'bottom quark', fam: 'down', gen: 3, m: 4.186, scheme: '$\\overline{\\rm MS}$ mass $m_b(m_b)$' },
    { tex: '\\tau', name: 'tau lepton', fam: 'lep', gen: 3, m: 1.77693, scheme: 'pole mass' }
  ];
  var BOS = [
    { tex: 'W', name: 'W boson', m: 80.3625, rel: 'm_W=\\tfrac12gv' },
    { tex: 'Z', name: 'Z boson', m: 91.1879, rel: 'm_Z=\\tfrac12\\sqrt{g^2+g\'^2}\\,v' },
    { tex: 'H', name: 'Higgs boson', m: 125.1, rel: 'm_H=\\sqrt{2\\lambda}\\,v' }
  ];
  F.forEach(function (p) { p.y = SQ2 * p.m / V0; });
  var G_W = 2 * BOS[0].m / V0, G_Z = 2 * BOS[1].m / V0, LAM = BOS[2].m * BOS[2].m / (2 * V0 * V0);

  // axis windows (the Yukawa window is the mass window rescaled by √2/v₀)
  var MWIN = [1e-11, 1e3], YWIN = [MWIN[0] * SQ2 / V0, MWIN[1] * SQ2 / V0];
  var CWIN_X = [1e-4, 1e3], CWIN_Y = [1e-6, 10];

  /* ------------------------------------------------------------------- state */
  var st = { view: 'gen', axis: 'mass', v: V0, hover: null };
  var tw = { a: 0, from: 0, to: 0, t: 1 };   // tween of the mass→Yukawa blend (0 = mass, 1 = Yukawa)

  /* ------------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'Fermion masses and Yukawa couplings',
    subtitle: '$m_f=y_f\\,v/\\sqrt2$ at tree level',
    layout: 'side'
  });

  /* ---------------------------------------------------------------- controls */
  if (opts.track === 'explorer') K.note(f.panel, 'Hover over (or tap) a point for its mass and Yukawa coupling. Drag $v$: with the Yukawa couplings fixed, every mass moves up or down by the same factor.');
  var segView = K.segmented({
    parent: f.panel, label: 'View', value: 'gen',
    options: [{ value: 'gen', label: 'By generation' }, { value: 'coup', label: 'Coupling $\\propto$ mass' }],
    onChange: function (v) { st.view = v; tw.t = 1; tw.a = st.axis === 'yuk' ? 1 : 0; configure(); }
  });
  var segAxis = K.segmented({
    parent: f.panel, label: 'Vertical axis', value: 'mass',
    options: [{ value: 'mass', label: 'Mass $m_f$' }, { value: 'yuk', label: 'Yukawa $y_f=\\sqrt2\\,m_f/v$' }],
    onChange: function (v) { st.axis = v; startTween(v === 'yuk' ? 1 : 0); configure(); }
  });
  var gV = K.group(f.panel, 'Higgs vev');
  var slV = K.slider({
    parent: gV, label: '$v$', min: 50, max: 500, step: 0.01, value: V0,
    format: function (x) { return x.toFixed(2) + ' GeV'; },
    onInput: function (x) { st.v = x; draw(); }
  });
  var btns = K.el('div', { class: 'vk-btns' });
  gV.appendChild(btns);
  K.button({ parent: btns, label: 'Reset', title: 'v = 246.22 GeV', onClick: function () { slV.set(V0); } });
  K.button({ parent: btns, label: '$v_0/2$', onClick: function () { slV.set(V0 / 2); } });
  K.button({ parent: btns, label: '$2v_0$', onClick: function () { slV.set(2 * V0); } });

  var gR = K.group(f.panel, 'Masses at this vev');
  var ro = K.readout({
    parent: gR, rows: [
      { key: '$v/v_0$', id: 'ratio' },
      { key: '$m_t=y_tv/\\sqrt2$', id: 'mt' },
      { key: '$m_e=y_ev/\\sqrt2$', id: 'me' },
      { key: '$m_W=\\tfrac12gv$', id: 'mw' },
      { key: '$m_Z=\\tfrac12\\sqrt{g^2+g\'^2}\\,v$', id: 'mz' },
      { key: '$m_H=\\sqrt{2\\lambda}\\,v$', id: 'mh' }
    ]
  });
  var gY = K.group(f.panel, 'Yukawa couplings (fixed)');
  var roY = K.readout({
    parent: gY, rows: [
      { key: '$y_t$', id: 'yt' },
      { key: '$y_e$', id: 'ye' },
      { key: '$y_t/y_e=m_t/m_e$', id: 'yr' }
    ]
  });

  /* ------------------------------------------------------------------- chart */
  var box = K.el('div', { class: 'ym-box', style: { position: 'relative' } });
  f.stage.appendChild(box);
  var built = false, C = null;
  var M0 = { t: 14, r: 96, b: 46, l: 82 };
  /** Side margins for the current view and box width (room for the m_W, m_Z, m_H labels in the generation
   *  view), shrunk proportionally while the box is narrower than they need — e.g. a zero-width layout pass
   *  during lazy mounting — so that the plot width never goes negative. Returns true if they changed. */
  function fitMargins() {
    var bw = box.clientWidth, w = Math.max(120, bw);
    var want = st.view === 'gen' ? (bw < 460 ? { l: 70, r: 54 } : { l: 82, r: 96 }) : { l: 70, r: 22 };
    var full = want.l + want.r, room = w - 60, sc = room >= full ? 1 : Math.max(0, room) / full;
    var mm = C ? C.margin : M0, l = Math.floor(want.l * sc), r = Math.floor(want.r * sc);
    if (mm.l === l && mm.r === r) return false;
    mm.l = l; mm.r = r;
    return true;
  }
  fitMargins();
  // created before the chart's own ResizeObserver, so it runs first and the chart redraws with fitted margins
  var marginRO = window.ResizeObserver ? new ResizeObserver(function () { if (fitMargins() && C) C.redraw(); }) : null;
  if (marginRO) marginRO.observe(box);
  C = K.chart(box, {
    aspect: 1.18, minHeight: 380, maxHeight: 660,
    margin: M0,
    x: { min: 0.45, max: 3.55, ticks: [1, 2, 3], format: genFmt, label: 'generation' },
    y: { min: MWIN[0], max: MWIN[1], log: true, label: 'mass $m_f$', format: massTick, ticks: decades(MWIN) },
    ariaLabel: 'Fermion masses by generation on a logarithmic scale',
    onResize: function () { if (built) draw(); }
  });
  var X = C.xAxis, Y = C.yAxis, MG = C.margin;
  var gRef = K.svg('g', null, C.plot);
  var gFam = K.svg('g', null, C.plot);
  var gNu = K.svg('g', null, C.plot);
  var gLine = K.svg('g', null, C.plot);
  var gPts = K.svg('g', null, C.overlay);
  var gLead = K.svg('g', null, C.overlay);
  var hoverRing = K.svg('circle', { r: 10, fill: 'none', 'stroke-width': 2, visibility: 'hidden' }, C.overlay);
  var tip = K.tooltip(box);

  // persistent marks
  var famLines = {};
  ['up', 'down', 'lep'].forEach(function (k) { famLines[k] = K.svg('path', { fill: 'none', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gFam); });
  var ptMarks = F.map(function (p) { return marker(FAM[p.fam].shape); });
  var bosMarks = BOS.slice(0, 2).map(function () { return marker('triangle'); });
  var refLines = BOS.map(function () { return K.svg('line', { 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, gRef); });
  var smLine = K.svg('line', { 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, gLine);
  var nuParts = { line: K.svg('line', { 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }, gNu), arrows: [1, 2, 3].map(function () { return K.svg('path', { fill: 'none', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gNu); }) };

  function lab(cls, html) { var n = K.el('div', { class: 'ym-lab ' + (cls || ''), html: html || '' }); C.labels.appendChild(n); return n; }
  var ptLabs = F.map(function (p) { return lab('ym-pt', K.tex(p.tex)); });
  var bosLabs = BOS.slice(0, 2).map(function (b) { return lab('ym-pt', K.tex(b.tex)); });
  var refLabs = BOS.map(function () { return lab('ym-ref'); });
  var nuLab = lab('ym-small');
  var smLab = lab('ym-small ym-rot');

  var legend = K.el('div', { class: 'ym-legend' });
  f.stage.appendChild(legend);
  // the long note sits under the legend (full stage width) rather than at the end of the panel
  var noteEl = K.note(f.stage, 'Quark masses are $\\overline{\\rm MS}$ values ($u,d,s$ at 2 GeV; $c,b$ at their own mass); the top mass is the direct-measurement average; lepton masses are pole masses. $g,g\',\\lambda$ are fixed by $m_W,m_Z,m_H$ at $v_0=246.22\\GeV$. The neutrino bound is KATRIN’s (90 % CL); scaling it with $v$ assumes Dirac Yukawa couplings, which the minimal SM does not contain.');
  noteEl.classList.add('ym-note');

  function marker(shape) {
    if (shape === 'circle') return K.svg('circle', { r: 5.5, 'stroke-width': 2 }, gPts);
    return K.svg('path', { 'stroke-width': 2, 'stroke-linejoin': 'round' }, gPts);
  }
  function setMarker(n, shape, x, y, col, surf) {
    if (shape === 'circle') { K.attrs(n, { cx: x, cy: y, fill: col, stroke: surf }); return; }
    var d;
    if (shape === 'square') d = 'M' + (x - 5) + ',' + (y - 5) + 'h10v10h-10z';
    else if (shape === 'diamond') d = 'M' + x + ',' + (y - 7) + 'L' + (x + 7) + ',' + y + 'L' + x + ',' + (y + 7) + 'L' + (x - 7) + ',' + y + 'Z';
    else d = 'M' + x + ',' + (y - 7) + 'L' + (x + 6.5) + ',' + (y + 4.5) + 'L' + (x - 6.5) + ',' + (y + 4.5) + 'Z';
    K.attrs(n, { d: d, fill: col, stroke: surf });
  }

  /* -------------------------------------------------------------------- axes */
  function decades(w) { var out = []; for (var e = Math.ceil(Math.log10(w[0]) - 1e-9); e <= Math.floor(Math.log10(w[1]) + 1e-9); e++) out.push({ v: Math.pow(10, e) }); return out; }
  function genFmt(v) { return ['', '1st', '2nd', '3rd'][v] || ''; }
  function massTick(v) {
    var e = Math.round(Math.log10(v)), units = [[-9, 'eV'], [-6, 'keV'], [-3, 'MeV'], [0, 'GeV'], [3, 'TeV']];
    var narrow = C && C.ih < 380, best = null;
    for (var i = units.length - 1; i >= 0; i--) if (e >= units[i][0]) { best = units[i]; break; }
    if (!best) best = units[0];
    var k = e - best[0], num = k === 0 ? '1' : k === 1 ? '10' : k === 2 ? '100' : String(Math.pow(10, k));
    if (e < -9) num = e === -10 ? '0.1' : '0.01';
    if (narrow && k !== 0) return '';
    return (k === 0 ? '<b>' : '') + num + ' ' + best[1] + (k === 0 ? '</b>' : '');
  }
  function powTick(v) {
    var e = Math.round(Math.log10(v));
    if (e === 0) return '1';
    if (e === 1) return '10';
    var narrow = C && C.ih < 380;
    if (narrow && e % 2) return '';
    return '10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>';
  }
  function massTickX(v) {
    var narrow = C && C.iw < 430, e = Math.round(Math.log10(v));
    if (narrow && ((e + 30) % 3) !== 0) return '';
    return massTick(v);
  }
  function configure() {
    var gen = st.view === 'gen';
    segAxis.el.style.display = gen ? '' : 'none';
    legendItems();
    fitMargins();
    if (gen) {
      X.log = false; X.min = 0.45; X.max = 3.55; X.ticks = [1, 2, 3]; X.format = genFmt; X.label = 'generation';
      Y.log = true;
      if (st.axis === 'mass') { Y.min = MWIN[0]; Y.max = MWIN[1]; Y.ticks = decades(MWIN); Y.format = massTick; Y.label = 'mass $m_f$'; }
      else { Y.min = YWIN[0]; Y.max = YWIN[1]; Y.ticks = decades(YWIN); Y.format = powTick; Y.label = 'Yukawa coupling $y_f=\\sqrt2\\,m_f/v$'; }
    } else {
      X.log = true; X.min = CWIN_X[0]; X.max = CWIN_X[1]; X.ticks = decades(CWIN_X); X.format = massTickX; X.label = 'mass $m$';
      Y.log = true; Y.min = CWIN_Y[0]; Y.max = CWIN_Y[1]; Y.ticks = decades(CWIN_Y); Y.format = powTick; Y.label = 'coupling to $h$ (reduced): $m_f/v$, $m_V/v$';
    }
    C.redraw();          // fires onResize → draw()
  }

  /* -------------------------------------------------------------- tweening */
  var anim = K.loop(box, function (dt) {
    tw.t = Math.min(1, tw.t + dt / 0.45);
    var e = tw.t < 0.5 ? 4 * tw.t * tw.t * tw.t : 1 - Math.pow(-2 * tw.t + 2, 3) / 2;
    tw.a = tw.from + (tw.to - tw.from) * e;
    draw();
    if (tw.t >= 1) anim.stop();
  });
  function startTween(to) {
    tw.from = tw.a; tw.to = to; tw.t = 0;
    if (K.reducedMotion) { tw.t = 1; tw.a = to; return; }
    anim.start();
  }

  /* ----------------------------------------------------------------- draw */
  var hit = [];   // hover targets {x, y, html}
  function place(n, x, y, tf) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = tf || 'translate(-50%,-50%)'; }
  function show(n, on) { n.style.display = on ? '' : 'none'; }
  function draw() {
    var c = K.colors(el), r = st.v / V0;
    readouts(r);
    if (!(C.iw > 0) || !(C.ih > 0)) return;          // not laid out yet
    hit = [];
    gLead.innerHTML = '';
    if (st.view === 'gen') drawGen(c, r); else drawCoup(c, r);
    if (st.hover) showTip(st.hover);
  }
  function readouts(r) {
    ro.set('ratio', r.toFixed(3));
    ro.set('mt', K.fmt(172.60 * r, 4) + ' GeV');
    ro.set('me', K.fmt(0.51099895 * r, 4) + ' MeV');
    ro.set('mw', K.fmt(G_W * st.v / 2, 4) + ' GeV');
    ro.set('mz', K.fmt(G_Z * st.v / 2, 4) + ' GeV');
    ro.set('mh', K.fmt(Math.sqrt(2 * LAM) * st.v, 4) + ' GeV');
    roY.set('yt', K.fmt(F[6].y, 3));
    roY.set('ye', K.fmt(F[2].y, 3));
    roY.set('yr', K.fmt(F[6].m / F[2].m, 3));
  }
  /** pixel y of a quantity in the generation view, blending the mass and Yukawa placements. */
  function genY(massAtV0, r) {
    var lm = Math.log10(massAtV0 * r), ly = Math.log10(massAtV0 * SQ2 / V0);
    var pm = MG.t + (Math.log10(MWIN[1]) - lm) / (Math.log10(MWIN[1]) - Math.log10(MWIN[0])) * C.ih;
    var py = MG.t + (Math.log10(YWIN[1]) - ly) / (Math.log10(YWIN[1]) - Math.log10(YWIN[0])) * C.ih;
    return pm + (py - pm) * tw.a;
  }
  function drawGen(c, r) {
    var surf = c.surface, T = MG.t, B = MG.t + C.ih, L = MG.l, R = MG.l + C.iw;
    smLine.setAttribute('visibility', 'hidden'); show(smLab, false);
    bosMarks.forEach(function (n) { n.setAttribute('visibility', 'hidden'); });
    bosLabs.forEach(function (n) { show(n, false); });
    // reference lines (W, Z, H)
    var refs = BOS.map(function (b, i) {
      var y = genY(b.m, r);
      K.attrs(refLines[i], { x1: L, x2: R, y1: y, y2: y, stroke: c.ink2, visibility: (y > T && y < B) ? 'visible' : 'hidden', 'stroke-dasharray': ['5 4', '2 3', '9 3 2 3'][i] });
      return { i: i, y: y, want: y };
    });
    var narrowR = MG.r < 80;
    refs.forEach(function (o) {
      var b = BOS[o.i], val = st.axis === 'mass' || tw.a < 0.5 ? (b.m * r) : null;
      var html = narrowR ? K.tex('m_' + b.tex) : (st.axis === 'yuk' ? K.tex('m_f=m_' + b.tex) : K.tex('m_' + b.tex) + ' <span class="ym-num">' + fmtMass(b.m * r) + '</span>');
      if (refLabs[o.i]._h !== html) { refLabs[o.i].innerHTML = html; refLabs[o.i]._h = html; }
    });
    // stack the three labels (they are only a few px apart) and draw leader lines
    var sorted = refs.slice().sort(function (a, b) { return a.y - b.y; });
    var mid = (sorted[0].y + sorted[2].y) / 2, gap = 16;
    sorted.forEach(function (o, k) { o.ly = mid + (k - 1) * gap; });
    sorted.forEach(function (o) {
      var inside = o.y > T && o.y < B;
      show(refLabs[o.i], inside);
      if (!inside) return;
      place(refLabs[o.i], R + 16, o.ly, 'translate(0,-50%)');
      K.svg('path', { d: 'M' + R + ',' + o.y + 'C' + (R + 7) + ',' + o.y + ' ' + (R + 7) + ',' + o.ly + ' ' + (R + 14) + ',' + o.ly, fill: 'none', stroke: c.ink2, 'stroke-width': 1 }, gLead);
    });
    // family lines + markers + labels
    ['up', 'down', 'lep'].forEach(function (k) {
      var pts = F.filter(function (p) { return p.fam === k; }).map(function (p) { return [C.x(p.gen + FAM[k].lane), genY(p.m, r)]; });
      K.attrs(famLines[k], { d: 'M' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'), stroke: K.alpha(c.series[FAM[k].slot], 0.5), visibility: 'visible' });
    });
    F.forEach(function (p, i) {
      var x = C.x(p.gen + FAM[p.fam].lane), y = genY(p.m, r), col = c.series[FAM[p.fam].slot];
      ptMarks[i].setAttribute('visibility', y > T - 2 && y < B + 2 ? 'visible' : 'hidden');
      setMarker(ptMarks[i], FAM[p.fam].shape, x, y, col, surf);
      place(ptLabs[i], x, y - 15);
      show(ptLabs[i], y > T + 6 && y < B);
      hit.push({ x: x, y: y, id: { kind: 'f', i: i } });
    });
    // neutrino bound: dashed line through the three ν lanes, arrows pointing down
    var yn = genY(MNU, r), cn = c.series[FAM.nu.slot];
    var xs = [1, 2, 3].map(function (g) { return C.x(g + FAM.nu.lane); });
    K.attrs(nuParts.line, { x1: xs[0] - 8, x2: xs[2] + 8, y1: yn, y2: yn, stroke: cn, visibility: 'visible' });
    nuParts.arrows.forEach(function (a, k) {
      var x = xs[k], len = 26;
      K.attrs(a, { d: 'M' + (x - 7) + ',' + yn + 'H' + (x + 7) + 'M' + x + ',' + yn + 'V' + (yn + len) + 'M' + (x - 4.5) + ',' + (yn + len - 6) + 'L' + x + ',' + (yn + len) + 'L' + (x + 4.5) + ',' + (yn + len - 6), stroke: cn, visibility: 'visible' });
      hit.push({ x: x, y: yn + 8, id: { kind: 'nu' } });
    });
    nuLab.innerHTML = K.tex(st.axis === 'yuk' && tw.a > 0.5 ? 'y_\\nu<' + texSci(SQ2 * MNU / V0) : 'm_\\nu<' + fmtMassTex(MNU * r));
    place(nuLab, xs[0] - 8, yn - 13, 'translate(0,-50%)');
    show(nuLab, true);
  }
  var SM_TEXTS = ['SM: $y=m/v$ (all particles)', 'SM: $y=m/v$', '$y=m/v$'], smW = null;
  function smTextIndex(gap) {
    if (!smW) {                     // measure the three variants once (needs the label to be laid out)
      var ws = SM_TEXTS.map(function (t) { smLab.innerHTML = K.rich(t); return smLab.offsetWidth; });
      smLab._k = null;
      if (ws[0] > 0) smW = ws; else return 0;
    }
    for (var i = 0; i < smW.length; i++) if (smW[i] <= gap - 44) return i;
    return smW.length - 1;
  }
  function drawCoup(c, r) {
    var surf = c.surface, T = MG.t, B = MG.t + C.ih, L = MG.l, R = MG.l + C.iw, v = st.v;
    refLines.forEach(function (n) { n.setAttribute('visibility', 'hidden'); });
    refLabs.forEach(function (n) { show(n, false); });
    Object.keys(famLines).forEach(function (k) { famLines[k].setAttribute('visibility', 'hidden'); });
    nuParts.line.setAttribute('visibility', 'hidden');
    nuParts.arrows.forEach(function (a) { a.setAttribute('visibility', 'hidden'); });
    show(nuLab, false);
    // SM line y = m/v across the window
    var x0 = Math.max(CWIN_X[0], CWIN_Y[0] * v), x1 = Math.min(CWIN_X[1], CWIN_Y[1] * v);
    K.attrs(smLine, { x1: C.x(x0), y1: C.y(x0 / v), x2: C.x(x1), y2: C.y(x1 / v), stroke: c.ink2, visibility: 'visible' });
    var ang = Math.atan2(C.y(x1 / v) - C.y(x0 / v), C.x(x1) - C.x(x0)) * 180 / Math.PI;
    // label the line in the widest gap between particles (b … W, centred on their geometric mean), with the
    // longest text that fits the gap so that it never covers the b, W, τ or t labels
    var xm = Math.sqrt(F[7].m * BOS[0].m) * r, pxm = C.x(xm), pym = C.y(xm / v);
    var nrm = (ang - 90) * Math.PI / 180;
    var gap = Math.hypot(C.x(BOS[0].m * r) - C.x(F[7].m * r), C.y(BOS[0].m / V0) - C.y(F[7].m / V0));
    show(smLab, true);
    var smKey = smTextIndex(gap);
    if (smLab._k !== smKey) { smLab.innerHTML = K.rich(SM_TEXTS[smKey]); smLab._k = smKey; }
    place(smLab, pxm + 20 * Math.cos(nrm), pym + 20 * Math.sin(nrm), 'translate(-50%,-50%) rotate(' + ang.toFixed(1) + 'deg)');
    show(smLab, true);
    // all particles sorted by mass, labels alternating sides of the line
    var all = F.map(function (p, i) { return { m: p.m, kind: 'f', i: i, fam: p.fam }; })
      .concat(BOS.slice(0, 2).map(function (b, i) { return { m: b.m, kind: 'b', i: i }; }))
      .sort(function (a, b) { return a.m - b.m; });
    all.forEach(function (o, k) {
      var m = o.m * r, x = C.x(m), y = C.y(m / v), side = k % 2 ? 1 : -1;
      var off = 14, lx = x + side * off * 0.75, ly = y + side * off;
      if (o.kind === 'f') {
        var p = F[o.i], col = c.series[FAM[p.fam].slot];
        setMarker(ptMarks[o.i], FAM[p.fam].shape, x, y, col, surf);
        ptMarks[o.i].setAttribute('visibility', 'visible');
        place(ptLabs[o.i], lx, ly);
        show(ptLabs[o.i], true);
      } else {
        setMarker(bosMarks[o.i], 'triangle', x, y, c.series[4], surf);
        bosMarks[o.i].setAttribute('visibility', 'visible');
        place(bosLabs[o.i], lx, ly);
        show(bosLabs[o.i], true);
      }
      hit.push({ x: x, y: y, id: o.kind === 'f' ? { kind: 'f', i: o.i } : { kind: 'b', i: o.i } });
    });
  }

  /* ---------------------------------------------------------------- legend */
  function legendItems() {
    var c = K.colors(el);
    legend.innerHTML = '';
    function item(svgInner, text) {
      var sw = K.svg('svg', { width: 18, height: 16, viewBox: '0 0 18 16', 'aria-hidden': 'true' });
      sw.innerHTML = svgInner;
      legend.appendChild(K.el('div', { class: 'ym-li' }, [sw, K.el('div', { html: K.rich(text) })]));
    }
    var s = c.surface;
    item('<circle cx="9" cy="8" r="5" fill="' + c.series[0] + '" stroke="' + s + '" stroke-width="2"/>', 'up-type quarks $u,c,t$');
    item('<path d="M4.5 3.5h9v9h-9z" fill="' + c.series[1] + '" stroke="' + s + '" stroke-width="2"/>', 'down-type quarks $d,s,b$');
    item('<path d="M9 1.5L15.5 8L9 14.5L2.5 8Z" fill="' + c.series[2] + '" stroke="' + s + '" stroke-width="2"/>', 'charged leptons $e,\\mu,\\tau$');
    if (st.view === 'gen') {
      item('<path d="M3 4H15M9 4V14M6 10.5L9 14L12 10.5" fill="none" stroke="' + c.series[6] + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', 'neutrinos: upper bound');
      item('<line x1="1" y1="8" x2="17" y2="8" stroke="' + c.ink2 + '" stroke-width="1.4" stroke-dasharray="5 3"/>', '$m_W$, $m_Z$, $m_H$ (fixed $g,g\',\\lambda$)');
    } else {
      item('<path d="M9 2L15 13H3Z" fill="' + c.series[4] + '" stroke="' + s + '" stroke-width="2"/>', '$W$, $Z$ (reduced $hVV$ coupling)');
      item('<line x1="1" y1="8" x2="17" y2="8" stroke="' + c.ink2 + '" stroke-width="1.5" stroke-dasharray="6 4"/>', 'SM prediction $y=m/v$');
    }
  }

  /* -------------------------------------------------------------- hover */
  function fmtMass(gev) {
    if (gev >= 1) return K.fmt(gev, 4) + ' GeV';
    if (gev >= 1e-3) return K.fmt(gev * 1e3, 4) + ' MeV';
    if (gev >= 1e-6) return K.fmt(gev * 1e6, 4) + ' keV';
    return K.fmt(gev * 1e9, 3) + ' eV';
  }
  function fmtMassTex(gev) { return fmtMass(gev).replace(/<sup>(.*?)<\/sup>/g, '^{$1}').replace('×', '\\times').replace(/−/g, '-').replace(/ (\w*eV)$/, '\\,\\mathrm{$1}'); }
  function texSci(x) { var e = Math.floor(Math.log10(x)), mt = x / Math.pow(10, e); return mt.toFixed(1) + '\\times10^{' + e + '}'; }
  function showTip(id) {
    var r = st.v / V0, html, hx, hy;
    var h = hit.filter(function (q) { return q.id.kind === id.kind && q.id.i === id.i; })[0];
    if (!h) { tip.hide(); return; }
    hx = h.x; hy = h.y;
    var atV = Math.abs(r - 1) > 1e-6;
    if (id.kind === 'f') {
      var p = F[id.i];
      html = '<div class="ym-tt-h">' + K.tex(p.tex) + ' &nbsp;' + p.name + ' <span class="ym-tt-dim">· generation ' + p.gen + '</span></div>' +
        '<div>' + K.tex('m_' + p.tex) + ' = <b>' + fmtMass(p.m) + '</b> <span class="ym-tt-dim">(' + K.rich(p.scheme) + ')</span></div>' +
        (atV ? '<div>at this ' + K.tex('v') + ': ' + K.tex('m_' + p.tex) + ' = ' + fmtMass(p.m * r) + '</div>' : '') +
        '<div>' + K.tex('y_' + p.tex + '=\\sqrt2\\,m_' + p.tex + '/v') + ' = <b>' + K.fmt(p.y, 4) + '</b></div>' +
        '<div class="ym-tt-dim">' + K.tex('h' + p.tex + '\\bar ' + p.tex) + ' coupling ' + K.tex('m_' + p.tex + '/v=y_' + p.tex + '/\\sqrt2') + ' = ' + K.fmt(p.m / V0, 4) + '</div>';
    } else if (id.kind === 'b') {
      var b = BOS[id.i];
      html = '<div class="ym-tt-h">' + K.tex(b.tex) + ' &nbsp;' + b.name + '</div>' +
        '<div>' + K.tex(b.rel) + ' = <b>' + fmtMass(b.m * r) + '</b></div>' +
        '<div>' + K.tex('h' + b.tex + b.tex) + ' vertex ' + K.tex('g_{h' + b.tex + b.tex + '}=2m_' + b.tex + '^2/v') + '</div>' +
        '<div class="ym-tt-dim">reduced coupling ' + K.tex('\\sqrt{g_{hVV}/2v}=m_' + b.tex + '/v') + ' = ' + K.fmt(b.m / V0, 4) + '</div>';
    } else {
      html = '<div class="ym-tt-h">' + K.tex('\\nu_1,\\nu_2,\\nu_3') + ' &nbsp;neutrinos</div>' +
        '<div>KATRIN (2025): ' + K.tex('m_\\nu<0.45\\eV') + ' (90 % CL)</div>' +
        '<div>cosmology: ' + K.tex('\\textstyle\\sum m_\\nu<0.12\\eV') + ' (model-dependent)</div>' +
        '<div>oscillations: ' + K.tex('\\textstyle\\sum m_\\nu\\gtrsim0.06\\eV') + '</div>' +
        '<div class="ym-tt-dim">Massless in the minimal SM; a Dirac Yukawa would need ' + K.tex('y_\\nu<' + texSci(SQ2 * MNU / V0)) + '.</div>';
    }
    tip.show(html, hx, hy);
  }
  function onMove(e) {
    var rc = C.svg.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top;
    var best = null, bd = 18 * 18;
    hit.forEach(function (q) { var d = (q.x - px) * (q.x - px) + (q.y - py) * (q.y - py); if (d < bd) { bd = d; best = q; } });
    if (!best) { st.hover = null; tip.hide(); hoverRing.setAttribute('visibility', 'hidden'); return; }
    st.hover = best.id;
    var c = K.colors(el);
    K.attrs(hoverRing, { cx: best.x, cy: best.y, stroke: c.ink, visibility: best.id.kind === 'nu' ? 'hidden' : 'visible' });
    showTip(best.id);
  }
  function unhover() { st.hover = null; tip.hide(); hoverRing.setAttribute('visibility', 'hidden'); }
  C.svg.addEventListener('pointermove', onMove);
  C.svg.addEventListener('pointerdown', onMove);
  // on touch screens pointerleave fires right after a tap: keep the tooltip until a scroll or a tap elsewhere
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  C.svg.addEventListener('pointercancel', unhover);
  function onDocDown(e) { if (st.hover && !C.svg.contains(e.target)) unhover(); }
  document.addEventListener('pointerdown', onDocDown);

  /* ------------------------------------------------------------- lifecycle */
  var unTheme = K.onTheme(function () { legendItems(); draw(); });
  built = true;
  configure();
  var preset = opts.dataset && opts.dataset.preset;
  if (preset === 'coupling') segView.set('coup');
  else if (preset === 'yukawa') segAxis.set('yuk');

  return {
    destroy: function () { anim.destroy(); unTheme(); if (marginRO) marginRO.disconnect(); document.removeEventListener('pointerdown', onDocDown); },
    _state: st, _view: segView, _axis: segAxis, _v: slV
  };

  /* ----------------------------------------------------------------- style */
  function injectStyle() {
    if (document.getElementById('ym-style')) return;
    var css = [
      '.ym-box .vk-label-layer > .ym-pt { font-size: .86rem; color: var(--chart-ink); }',
      '.ym-box .vk-label-layer > .ym-ref { font-size: .76rem; color: var(--chart-ink-2); }',
      '.ym-box .ym-num { font-variant-numeric: tabular-nums; }',
      '.ym-box .vk-label-layer > .ym-small { font-size: .74rem; color: var(--chart-ink-2); }',
      '.ym-box .vk-label-layer > .ym-rot { color: var(--chart-ink-2); background: color-mix(in srgb, var(--chart-surface) 80%, transparent); padding: 0 3px; border-radius: 3px; }',
      '.ym-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 4px 6px 2px; font-size: .78rem; color: var(--chart-ink-2); }',
      '.ym-li { display: flex; align-items: center; gap: 6px; }',
      '.ym-legend .ym-li svg { flex: none; display: inline; width: 18px; height: 16px; }',
      '.ym-note { padding: 8px 6px 2px; max-width: 72em; }',
      '.ym-tt-h { font-weight: 700; margin-bottom: 2px; }',
      '.ym-tt-dim { color: var(--chart-ink-2); font-size: .74rem; }'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'ym-style'; s.textContent = css;
    document.head.appendChild(s);
  }
});
