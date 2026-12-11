/* z-lineshape — The Z resonance and the number of light neutrinos (Electroweak §11).
 *
 * Born-level hadronic cross-section with an s-dependent width,
 *   σ(s) = σ⁰ s Γ_Z² / [(s − m_Z²)² + s² Γ_Z²/m_Z²],   σ⁰ = (12π/m_Z²) Γ_ee Γ_had / Γ_Z²,
 * with tree-level partial widths (ŝ² = 0.23122, α_s = 0.1180, five quark flavours)
 *   Γ_f = N_c Γ_0 (g_V² + g_A²)(1 + δ_QCD),  Γ_0 = G_F m_Z³/(6√2 π),  Γ_Z = Γ_had + 3Γ_ℓℓ + N_ν Γ_νν̄.
 * No QED initial-state radiation. 1 GeV⁻² = 0.3893794 mb = 389 379.4 nb. Constants: docs/CONSTANTS.md.
 */
VizKit.register('z-lineshape', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var dataset = opts.dataset || {};
  injectStyle();

  var GF = 1.1663785e-5, MZ = 91.1879, S2 = 0.23122, ALS = 0.1180, HBARC2_NB = 3.893794e5;
  var MEAS = { mz: 91.1879, dmz: 0.0020, sig: 41.480, dsig: 0.033, gz: 2.4955, dgz: 0.0023 };
  var G0 = GF * MZ * MZ * MZ / (6 * Math.SQRT2 * Math.PI);
  function width(T3, Q, Nc) { var gV = T3 - 2 * Q * S2, gA = T3; return Nc * G0 * (gV * gV + gA * gA) * (Nc === 3 ? 1 + ALS / Math.PI : 1); }
  var GNU = width(0.5, 0, 1), GLL = width(-0.5, -1, 1), GU = width(0.5, 2 / 3, 3), GD = width(-0.5, -1 / 3, 3);
  var GHAD = 2 * GU + 3 * GD;
  function GZ(N) { return GHAD + 3 * GLL + N * GNU; }
  function sigma0(N) { var g = GZ(N); return 12 * Math.PI / (MZ * MZ) * GLL * GHAD / (g * g) * HBARC2_NB; }
  function sigma(rs, N) { var s = rs * rs, g = GZ(N), M2 = MZ * MZ; return sigma0(N) * s * g * g / ((s - M2) * (s - M2) + s * s * g * g / M2); }
  /** √s on the upper flank where σ(√s) = y (bisection; σ is monotonic there). */
  function flankX(N, y) {
    var lo = MZ, hi = 96;
    if (sigma(hi, N) >= y) return hi;
    for (var i = 0; i < 50; i++) { var mid = (lo + hi) / 2; if (sigma(mid, N) > y) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  // N_ν for which the Born-level peak equals the measured σ⁰_had (closed form)
  function nFit(sig) { return (Math.sqrt(12 * Math.PI / (MZ * MZ) * GLL * GHAD * HBARC2_NB / sig) - GHAD - 3 * GLL) / GNU; }

  var CURVES = [
    { id: 'n2', N: 2, slot: 1, on: true },
    { id: 'n3', N: 3, slot: 0, on: true, main: true },
    { id: 'n4', N: 4, slot: 2, on: true },
    { id: 'nc', N: 3, slot: 6, on: false, cont: true }
  ];
  var BY = {}; CURVES.forEach(function (c) { BY[c.id] = c; });
  var st = { hover: null };

  var texCache = {}, texCount = 0;
  function T(src) { if (!(src in texCache)) { if (++texCount > 300) { texCache = {}; texCount = 1; } texCache[src] = K.tex(src); } return texCache[src]; }
  function nTex(c) { return c.cont ? 'N_\\nu=' + c.N.toFixed(2) : 'N_\\nu=' + c.N; }

  /* ------------------------------------------------------------------ frame */
  var f = K.frame(el, {
    title: 'The $Z$ resonance in $e^+e^-\\to$ hadrons',
    subtitle: 'Born-level line shape for different numbers of light neutrinos',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var legendBox = K.el('div', { class: 'vz-zl-legend' });
  f.stage.appendChild(legendBox);
  var chartBox = K.el('div', { class: 'vz-zl-chart' });
  f.stage.appendChild(chartBox);
  var C = K.chart(chartBox, {
    aspect: 1.65, minHeight: 270, maxHeight: 430,
    margin: { t: 16, r: 18, b: 46, l: 58 },
    x: { min: 86, max: 96, label: '$\\sqrt{s}$ [GeV]', ticks: [86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96] },
    y: { min: 0, max: 60, label: '$\\sigma(e^+e^-\\to\\text{hadrons})$ [nb]', ticks: [0, 10, 20, 30, 40, 50, 60] },
    ariaLabel: 'Hadronic cross-section near the Z pole for two, three and four neutrino species, with the measured peak',
    onResize: function () { draw(); }
  });
  C.svg.style.touchAction = 'pan-y';
  var tip = K.tooltip(chartBox);
  var GL = { fill: K.svg('g', null, C.plot), meas: K.svg('g', null, C.plot), curves: K.svg('g', null, C.plot), hover: K.svg('g', null, C.plot), pts: K.svg('g', null, C.overlay) };
  function lab(html, cls) { var n = K.el('div', { class: 'vz-zl-lab ' + (cls || ''), html: html }); C.labels.appendChild(n); return n; }
  CURVES.forEach(function (c) { c.lab = lab('', 'curve'); });
  var gzLab = lab(T('\\Gamma_Z') + ' = 2.4955 GeV <span class="dim">PDG</span>', 'gz');
  var mzLab = lab(T('m_Z') + ' = 91.1879 GeV', 'mz');
  var ptLab = lab('PDG ' + T('\\sigma^0_{\\rm had}') + ' = 41.480 ± 0.033 nb', 'pt');

  // inset: the fit idea (peak height versus N_ν)
  var insetBox = K.el('div', { class: 'vz-zl-inset' });
  f.stage.appendChild(insetBox);
  insetBox.appendChild(K.el('div', { class: 'vz-zl-sub', html: K.rich('The fit idea: peak height $\\sigma^0_{\\rm had}$ versus $N_\\nu$') }));
  var I = K.chart(insetBox, {
    aspect: 3.6, minHeight: 150, maxHeight: 200,
    margin: { t: 10, r: 18, b: 40, l: 58 },
    x: { min: 1, max: 5, label: '$N_\\nu$', ticks: [1, 2, 3, 4, 5] },
    y: { min: 30, max: 60, label: '$\\sigma^0_{\\rm had}$ [nb]', ticks: [30, 40, 50, 60] },
    ariaLabel: 'Born-level peak cross-section as a function of the number of neutrino species, with the measured value',
    onResize: function () { drawInset(); }
  });
  var IG = { band: K.svg('g', null, I.plot), curve: K.svg('g', null, I.plot), pts: K.svg('g', null, I.overlay) };
  var iLabMeas = K.el('div', { class: 'vz-zl-lab small', html: 'measured ' + T('\\sigma^0_{\\rm had}') });
  I.labels.appendChild(iLabMeas);
  var iLabFit = K.el('div', { class: 'vz-zl-lab small' });
  I.labels.appendChild(iLabFit);

  /* ------------------------------------------------------------------ panel */
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Each extra kind of light neutrino opens one more invisible decay channel, makes the $Z$ live shorter (wider peak) and lowers the peak. Hover over the chart (or tap it) to read the cross-sections.') }));
  }
  var gC = K.group(f.panel, 'Curves');
  var cbs = {};
  CURVES.filter(function (c) { return !c.cont; }).forEach(function (c) {
    cbs[c.id] = K.checkbox({ parent: gC, label: '<i class="vz-zl-sw" data-slot="' + c.slot + '"></i>$N_\\nu=' + c.N + '$' + (c.main ? ' <span class="vz-zl-dim">(Standard Model)</span>' : ''), value: c.on,
      onChange: function (v) { c.on = v; draw(); } });
  });
  cbs.nc = K.checkbox({ parent: gC, label: '<i class="vz-zl-sw dash" data-slot="6"></i>$N_\\nu$ continuous', value: false, onChange: function (v) { BY.nc.on = v; draw(); } });
  K.slider({ parent: gC, label: '$N_\\nu$ (continuous)', min: 1, max: 5, step: 0.01, value: 3,
    format: function (v) { return v.toFixed(2); }, onInput: function (v) { BY.nc.N = v; if (!BY.nc.on) { BY.nc.on = true; cbs.nc.set(true, true); } draw(); } });
  var tblWrap = K.el('div', { class: 'vz-zl-tablewrap' });
  f.panel.appendChild(tblWrap);
  var tbl = K.el('table', { class: 'vk-table vz-zl-table' });
  tblWrap.appendChild(tbl);
  var ro = K.readout({ parent: f.panel, rows: [
    { key: 'per $\\nu$: $\\Gamma_{\\nu\\bar\\nu}$', id: 'gnu' },
    { key: 'per lepton: $\\Gamma_{\\ell\\ell}$', id: 'gll' },
    { key: '$\\Gamma_{\\rm had}$ (5 quarks)', id: 'ghad' },
    { key: 'Born $N_\\nu$ from $\\sigma^0_{\\rm had}$', id: 'nfit' }
  ] });
  K.note(f.panel, 'Born level, no QED initial-state radiation (ISR lowers the observed peak to ≈ 30 nb and shifts it by ~0.1 GeV). Tree-level widths with $\\hat s^2=0.23122$, $\\alpha_s=0.1180$. Measured pole values (PDG): $m_Z=91.1879\\GeV$, $\\Gamma_Z=2.4955\\GeV$, $\\sigma^0_{\\rm had}=41.480\\pm0.033\\nb$ — the error bar is smaller than the marker. The inset only illustrates the idea of the fit; the LEP analysis (radiative corrections, $\\Gamma_{\\rm inv}/\\Gamma_{\\ell\\ell}$) gave $N_\\nu=2.9840\\pm0.0082$, revised to $2.9963\\pm0.0074$ after the 2019–2020 luminosity corrections.');

  /* --------------------------------------------------------------- drawing */
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  var XS = K.linspace(86, 96, 401);

  function legend() {
    var c = K.colors(el);
    var html = CURVES.filter(function (q) { return q.on; }).map(function (q) {
      var col = c.series[q.slot];
      return '<span class="vz-zl-li"><i class="ln" style="' + (q.cont ? 'background:repeating-linear-gradient(90deg,' + col + ' 0 4px,transparent 4px 7px)' : 'background:' + col) + '"></i><span>' + T(nTex(q)) + (q.main ? ' <span class="vz-zl-dim">(SM)</span>' : '') + '</span></span>';
    }).join('');
    html += '<span class="vz-zl-li"><i class="dot" style="background:' + c.ink + '"></i><span>measured pole (PDG)</span></span>';
    legendBox.innerHTML = html;
    // swatches in the panel checkboxes
    Array.prototype.forEach.call(f.panel.querySelectorAll('.vz-zl-sw'), function (s) { var col = c.series[+s.getAttribute('data-slot')]; s.style.background = s.classList.contains('dash') ? 'repeating-linear-gradient(90deg,' + col + ' 0 4px,transparent 4px 7px)' : col; });
  }

  function draw() {
    var c = K.colors(el);
    clear(GL.fill); clear(GL.curves); clear(GL.meas); clear(GL.pts);
    var vis = CURVES.filter(function (q) { return q.on; });
    // N_ν = 3 area wash
    if (BY.n3.on) {
      var pts3 = XS.map(function (x) { return [x, sigma(x, 3)]; });
      var d = K.path(pts3, C.x, C.y) + 'L' + C.x(96) + ',' + C.y(0) + 'L' + C.x(86) + ',' + C.y(0) + 'Z';
      K.svg('path', { d: d, fill: c.series[0], opacity: 0.1 }, GL.fill);
    }
    // measured: m_Z line, Γ_Z bracket at half maximum, point with error bar
    // the PDG label sits above the tallest curve the slider can draw (N_ν = 1 peaks at 55.2 nb)
    var X = C.x(MEAS.mz), Yp = C.y(MEAS.sig), Yh = C.y(MEAS.sig / 2), LABY = 56.6;
    K.svg('line', { x1: X, x2: X, y1: C.y(0), y2: C.y(LABY), stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, GL.meas);
    var xa = C.x(MEAS.mz - MEAS.gz / 2), xb = C.x(MEAS.mz + MEAS.gz / 2);
    K.svg('path', { d: 'M' + xa + ',' + (Yh - 5) + 'V' + (Yh + 5) + 'M' + xa + ',' + Yh + 'H' + xb + 'M' + xb + ',' + (Yh - 5) + 'V' + (Yh + 5), stroke: c.ink, 'stroke-width': 1.4, fill: 'none' }, GL.meas);
    var narrow = C.w < 560;
    f.root.classList.toggle('vz-zl-narrow', narrow);
    gzLab.innerHTML = T('\\Gamma_Z') + (narrow ? '' : ' = 2.4955 GeV') + ' <span class="dim">PDG</span>';
    gzLab.style.left = (xa - 10) + 'px'; gzLab.style.top = Yh + 'px';
    mzLab.innerHTML = T('m_Z') + (narrow ? '' : ' = 91.1879 GeV');
    mzLab.style.left = (X + 6) + 'px'; mzLab.style.top = (C.y(0) - 11) + 'px';
    // curves (N_ν = 3 last so it is on top)
    var order = vis.slice().sort(function (a, b) { return (a.main ? 1 : 0) - (b.main ? 1 : 0); });
    order.forEach(function (q) {
      var pts = XS.map(function (x) { return [x, sigma(x, q.N)]; });
      var a = { d: K.path(pts, C.x, C.y), fill: 'none', stroke: c.series[q.slot], 'stroke-width': q.main ? 2.6 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
      if (q.cont) a['stroke-dasharray'] = '7 5';
      if (!q.main && !q.cont) a.opacity = 0.9;
      K.svg('path', a, GL.curves);
    });
    // error bar and point (unclipped overlay)
    var e0 = C.y(MEAS.sig + MEAS.dsig), e1 = C.y(MEAS.sig - MEAS.dsig);
    K.svg('path', { d: 'M' + X + ',' + e0 + 'V' + e1 + 'M' + (X - 4) + ',' + e0 + 'H' + (X + 4) + 'M' + (X - 4) + ',' + e1 + 'H' + (X + 4), stroke: c.ink, 'stroke-width': 1.5 }, GL.pts);
    K.svg('circle', { cx: X, cy: Yp, r: 5, fill: c.ink, stroke: c.surface, 'stroke-width': 2 }, GL.pts);
    ptLab.style.left = X + 'px'; ptLab.style.top = C.y(LABY) + 'px';
    // direct labels on the right flank: each curve is labelled at its own height, just right of the
    // outermost curve at that height, with a short leader back to its own curve
    CURVES.forEach(function (q) { q.lab.style.display = 'none'; });
    var heights = { n2: 36, n3: 27, n4: 18, nc: 9 };
    vis.forEach(function (q) {
      var y = Math.min(heights[q.id], 0.85 * sigma0(q.N));
      var xo = flankX(q.N, y), xmax = xo;
      vis.forEach(function (o) { if (sigma0(o.N) > y) xmax = Math.max(xmax, flankX(o.N, y)); });
      var px0 = C.x(xo), px1 = C.x(xmax) + 14, py = C.y(y);
      K.svg('line', { x1: px0 + 3, y1: py, x2: px1 - 3, y2: py, stroke: c.series[q.slot], 'stroke-width': 1.2, opacity: 0.9 }, GL.pts);
      q.lab.innerHTML = T(nTex(q));
      q.lab.style.display = ''; q.lab.style.left = px1 + 'px'; q.lab.style.top = py + 'px';
      q.lab.classList.toggle('main', !!q.main);
    });
    legend();
    table();
    drawInset();
    hoverLayer();
  }

  function drawInset() {
    var c = K.colors(el);
    clear(IG.band); clear(IG.curve); clear(IG.pts);
    // measured band (±1σ)
    K.svg('rect', { x: I.x(1), width: I.x(5) - I.x(1), y: I.y(MEAS.sig + MEAS.dsig), height: Math.max(1.5, I.y(MEAS.sig - MEAS.dsig) - I.y(MEAS.sig + MEAS.dsig)), fill: c.ink, opacity: 0.35 }, IG.band);
    K.svg('line', { x1: I.x(1), x2: I.x(5), y1: I.y(MEAS.sig), y2: I.y(MEAS.sig), stroke: c.ink, 'stroke-width': 1, 'stroke-dasharray': '4 3' }, IG.band);
    var pts = K.linspace(1, 5, 161).map(function (n) { return [n, sigma0(n)]; });
    K.svg('path', { d: K.path(pts, I.x, I.y), fill: 'none', stroke: c.ink2, 'stroke-width': 2, 'stroke-linejoin': 'round' }, IG.curve);
    var nf = nFit(MEAS.sig);
    K.svg('line', { x1: I.x(nf), x2: I.x(nf), y1: I.y(30), y2: I.y(MEAS.sig), stroke: c.ink, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, IG.curve);
    iLabFit.innerHTML = T('N_\\nu\\approx' + nf.toFixed(2));
    iLabFit.style.left = (I.x(nf) + 6) + 'px'; iLabFit.style.top = (I.y(30) - 12) + 'px'; iLabFit.style.transform = 'translate(0,-50%)';
    iLabMeas.style.left = (I.x(5) - 4) + 'px'; iLabMeas.style.top = (I.y(MEAS.sig) - 11) + 'px'; iLabMeas.style.transform = 'translate(-100%,-50%)';
    CURVES.forEach(function (q) {
      if (!q.on) return;
      K.svg('circle', { cx: I.x(q.N), cy: I.y(sigma0(q.N)), r: q.cont ? 4 : 4.5, fill: q.cont ? c.surface : c.series[q.slot], stroke: q.cont ? c.series[q.slot] : c.surface, 'stroke-width': 2 }, IG.pts);
    });
    K.svg('line', { x1: I.x(nf), x2: I.x(nf), y1: I.y(MEAS.sig) - 7, y2: I.y(MEAS.sig) + 7, stroke: c.ink, 'stroke-width': 2 }, IG.band);
  }

  function table() {
    var c = K.colors(el);
    var rows = CURVES.filter(function (q) { return q.on; }).map(function (q) {
      return '<tr><td><i class="vz-zl-sw2" style="' + (q.cont ? 'background:repeating-linear-gradient(90deg,' + c.series[q.slot] + ' 0 4px,transparent 4px 7px)' : 'background:' + c.series[q.slot]) + '"></i>' + (q.cont ? q.N.toFixed(2) : q.N) + '</td><td>' + GZ(q.N).toFixed(4) + '</td><td>' + (q.N * GNU * 1000).toFixed(1) + '</td><td>' + sigma0(q.N).toFixed(2) + '</td></tr>';
    }).join('');
    rows += '<tr class="meas"><td>PDG</td><td>2.4955</td><td>' + '500.5' + '</td><td>41.48</td></tr>';
    tbl.innerHTML = K.rich('<thead><tr><th>$N_\\nu$</th><th>$\\Gamma_Z$ [GeV]</th><th>$\\Gamma_{\\rm inv}$ [MeV]</th><th>$\\sigma^0$ [nb]</th></tr></thead><tbody>' + rows + '</tbody>');
    ro.set('gnu', (GNU * 1000).toFixed(1) + ' MeV');
    ro.set('gll', (GLL * 1000).toFixed(1) + ' MeV');
    ro.set('ghad', (GHAD * 1000).toFixed(1) + ' MeV');
    ro.set('nfit', nFit(MEAS.sig).toFixed(2));
  }

  /* ------------------------------------------------------------- hover */
  function hoverLayer() {
    clear(GL.hover);
    if (st.hover == null) return;
    var c = K.colors(el), X = C.x(st.hover);
    K.svg('line', { x1: X, x2: X, y1: C.margin.t, y2: C.h - C.margin.b, stroke: c.ink2, 'stroke-width': 1 }, GL.hover);
    CURVES.forEach(function (q) { if (q.on) K.svg('circle', { cx: X, cy: C.y(sigma(st.hover, q.N)), r: 4, fill: c.series[q.slot], stroke: c.surface, 'stroke-width': 2 }, GL.hover); });
  }
  function unhover() { st.hover = null; hoverLayer(); tip.hide(); }
  function hoverAt(e) {
    var b = C.svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px < C.margin.l || px > C.w - C.margin.r || py < C.margin.t - 4 || py > C.h - C.margin.b) { unhover(); return; }
    var x = K.clamp(C.xInv(px), 86, 96), c = K.colors(el);
    st.hover = x; hoverLayer();
    var near = Math.abs(C.x(MEAS.mz) - px) < 10 && Math.abs(C.y(MEAS.sig) - py) < 14;
    var html = '<div class="vz-zl-tiphead">' + T('\\sqrt{s}') + ' = ' + x.toFixed(3) + ' GeV</div>';
    CURVES.forEach(function (q) {
      if (!q.on) return;
      html += '<div class="vz-zl-tiprow"><i style="border-top:2px ' + (q.cont ? 'dashed ' : 'solid ') + c.series[q.slot] + '"></i><b>' + sigma(x, q.N).toFixed(2) + ' nb</b>&nbsp;' + T(nTex(q)) + '</div>';
    });
    if (near) html += '<div class="vz-zl-tipnote">PDG pole value ' + T('\\sigma^0_{\\rm had}') + ' = 41.480 ± 0.033 nb at ' + T('m_Z') + ' = 91.1879 GeV (error bar smaller than the marker)</div>';
    tip.show(html, C.x(x), py);
  }
  C.svg.addEventListener('pointermove', hoverAt);
  // touch: a tap shows the crosshair and tooltip and they stay (pointerleave follows every tap);
  // a scroll gesture or a tap elsewhere hides them
  C.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') hoverAt(e); });
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  C.svg.addEventListener('pointercancel', unhover);
  function docDown(e) { if (e.pointerType === 'touch' && st.hover != null && !C.svg.contains(e.target)) unhover(); }
  document.addEventListener('pointerdown', docDown, true);

  /* -------------------------------------------------------------- init */
  var preset = (dataset.preset || '').toLowerCase();
  if (preset === 'fit' || preset === 'continuous') { BY.nc.on = true; cbs.nc.set(true, true); }
  var offTheme = K.onTheme(function () { draw(); });
  draw();
  return { destroy: function () { offTheme(); document.removeEventListener('pointerdown', docDown, true); } };

  function injectStyle() {
    if (document.getElementById('vz-zl-style')) return;
    var css = [
      '.vz-zl-legend{display:flex;flex-wrap:wrap;gap:4px 16px;padding:2px 6px 4px;font-size:.78rem;color:var(--chart-ink-2)}',
      '.vz-zl-li{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.vz-zl-li .katex{font-size:1.04em;color:var(--chart-ink)}',
      '.vz-zl-li i.ln{display:inline-block;width:16px;height:3px;border-radius:2px}',
      '.vz-zl-li i.dot{display:inline-block;width:9px;height:9px;border-radius:50%}',
      '.vz-zl-lab{font-size:.78rem;line-height:1.15}',
      '.vz-zl-lab .katex{font-size:1.04em}',
      '.vz-zl-lab.curve{transform:translate(0,-50%) !important;color:var(--chart-ink-2)}',
      '.vz-zl-lab.curve.main{color:var(--chart-ink);font-weight:600}',
      '.vz-zl-lab.gz{font-size:.74rem;color:var(--chart-ink);background:color-mix(in srgb,var(--chart-surface) 86%,transparent);padding:1px 5px;border-radius:4px;transform:translate(-100%,-50%) !important}',
      '.vz-zl-narrow .vz-zl-lab{font-size:.7rem}',
      '.vz-zl-narrow .vz-zl-lab.pt{font-size:.68rem}',
      '.vz-zl-lab.mz{font-size:.72rem;color:var(--chart-ink-2);transform:translate(0,-50%) !important}',
      '.vz-zl-lab.pt{font-size:.74rem;color:var(--chart-ink);transform:translate(-50%,-100%) !important;padding:1px 5px 2px;margin-top:-2px;border-radius:4px;background:color-mix(in srgb,var(--chart-surface) 86%,transparent);white-space:nowrap}',
      '.vz-zl-lab.small{font-size:.72rem;color:var(--chart-ink-2)}',
      '.vz-zl-lab .dim,.vz-zl-dim{color:var(--chart-ink-2);font-weight:400}',
      '.vz-zl-inset{margin-top:8px;padding-top:8px;border-top:1px solid var(--rule)}',
      '.vz-zl-sub{font-size:.7rem;letter-spacing:.1em;text-transform:uppercase;color:var(--chart-ink-2);font-weight:700;margin:2px 6px 4px}',
      '.vz-zl-sub .katex{text-transform:none;letter-spacing:0;font-size:1.15em}',
      '.vz-zl-sw{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:7px;vertical-align:middle}',
      '.vz-zl-sw2{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}',
      '.vz-zl-table{font-size:.76rem}',
      '.vz-zl-table td,.vz-zl-table th{padding:3px 4px;white-space:nowrap}',
      '.vz-zl-table th{font-size:.7rem}',
      '.vz-zl-table .katex{font-size:1em}',
      '.vz-zl-table td{font-variant-numeric:tabular-nums}',
      '.vz-zl-table tr.meas td{color:var(--chart-ink-2);font-style:italic}',
      '.vz-zl-tiphead{color:var(--chart-ink-2);margin-bottom:3px}',
      '.vz-zl-tiprow{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;line-height:1.5}',
      '.vz-zl-tiprow i{display:inline-block;width:14px;height:0}',
      '.vz-zl-tipnote{margin-top:4px;color:var(--chart-ink-2);max-width:240px;white-space:normal}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'vz-zl-style';
    s.textContent = css;
    document.head.appendChild(s);
  }
});
