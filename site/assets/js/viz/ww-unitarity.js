/* ww-unitarity — Longitudinal WW scattering needs the Higgs (Higgs §9).
 *
 * J = 0 partial wave of W⁺_L W⁻_L → Z_L Z_L at tree level via the Goldstone-boson equivalence theorem
 * (gauge couplings neglected, valid for √s ≫ m_W), a₀ = M/16π, v = 246.22 GeV:
 *   no Higgs   : a₀ = s / (16π v²)                                   (real)
 *   with Higgs : a₀ = −k s / (s − m_H² + i m_H Γ_H),   k = m_H²/(16π v²)
 *                Re a₀ = −k s (s − m_H²)/D,  Im a₀ = k s m_H Γ_H/D,  D = (s − m_H²)² + m_H² Γ_H².
 * Partial-wave unitarity bounds the REAL part, |Re a₀| ≤ ½, so |Re a₀| is the primary (solid) curve; |a₀|
 * (dashed, optional) also contains Im a₀, which dominates near the pole: at s = m_H², a₀ = i k m_H/Γ_H is
 * purely imaginary. For the 125 GeV Higgs that pole value is 157 i: the formula evaluated below the ZZ
 * threshold, with the physical width (4.1 MeV), which cannot contain the closed decays into longitudinal W, Z
 * pairs that the Goldstone couplings would imply — so the narrow peak is annotated as off scale, not tested.
 * Γ_H(m_H) = 4.1 MeV + S(m_H) · 3m_H³/(32π v²): the second term is Γ(H→W⁺W⁻) + Γ(H→ZZ) = m_H³/16πv² + m_H³/32πv²
 * in the same (gaugeless) approximation as the amplitude, switched on by a smoothstep S between 2m_W and 2m_Z.
 * With this consistent width |a₀| = 2/3 at the pole and |Re a₀| ≈ 1/3 around it for every m_H > 2m_Z;
 * |Re a₀| exceeds ½ above 2m_Z only for m_H ≳ 0.92 TeV (broad resonance plus large non-resonant part).
 * No-Higgs crossing at √s = √(8π) v ≈ 1.23 TeV; s → ∞: |a₀| → k ⇒ single-channel bound m_H < √(8π) v;
 * Lee–Quigg–Thacker coupled channels m_H² ≤ 8π√2/(3G_F) ≈ (1.01 TeV)².
 */
VizKit.register('ww-unitarity', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  injectStyle();

  /* ------------------------------------------------------------- physics */
  var V = 246.22, MW = 80.3625, MZ = 91.1879, GF = 1.1663785e-5;   // GeV, GeV⁻² (CONSTANTS.md)
  var G_LIGHT = 4.1e-3;                                            // GeV (SM width at 125 GeV)
  var MH0 = 125.1;
  var K16 = 16 * Math.PI * V * V;
  var SQ8PIV = Math.sqrt(8 * Math.PI) * V;                         // 1234.4 GeV
  var LQT = Math.sqrt(8 * Math.PI * Math.SQRT2 / (3 * GF));        // 1007.9 GeV
  var THR = 2 * MZ;                                                // 182.4 GeV
  var SMIN = 100, SMAX = 3000;                                     // √s range [GeV]

  function widthH(m) {
    var t = Math.max(0, Math.min(1, (m - 2 * MW) / (2 * MZ - 2 * MW))), on = t * t * (3 - 2 * t);
    return G_LIGHT + on * 3 * m * m * m / (32 * Math.PI * V * V);
  }
  function a0noH(rs) { return rs * rs / K16; }
  function a0H(rs, m, G) {
    var s = rs * rs, kk = m * m / K16, dr = s - m * m, di = m * G, den = dr * dr + di * di;
    return { re: -kk * s * dr / den, im: kk * s * di / den, abs: kk * s / Math.sqrt(den) };
  }
  function sampleGrid(m, G) {
    var pts = K.logspace(SMIN, SMAX, 720);
    for (var j = -2.5; j <= 4.5; j += 0.035) {
      var ds = m * G * Math.pow(10, j);
      [m * m - ds, m * m + ds].forEach(function (s) {
        if (s > 0) { var r = Math.sqrt(s); if (r > SMIN && r < SMAX) pts.push(r); }
      });
    }
    if (m > SMIN && m < SMAX) pts.push(m);
    pts.sort(function (a, b) { return a - b; });
    return pts;
  }
  /** Where |Re a₀| exceeds ½ in the physical region 2m_Z < √s ≤ 3 TeV: {lo, hi} or null. */
  function overHalf(m, G) {
    var pts = sampleGrid(m, G).concat(K.logspace(THR * 1.0001, SMAX, 3000)).filter(function (r) { return r > THR; });
    pts.sort(function (a, b) { return a - b; });
    var lo = null, hi = null;
    pts.forEach(function (r) { if (Math.abs(a0H(r, m, G).re) > 0.5) { if (lo === null) lo = r; hi = r; } });
    return lo === null ? null : { lo: lo, hi: hi };
  }

  /* ---------------------------------------------------------------- state */
  var st = { mh: MH0, noH: true, abs: true, axes: 'log' };

  /* ---------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'Longitudinal $WW$ scattering and the Higgs boson',
    subtitle: '$J=0$ partial wave of $W^+_LW^-_L\\to Z_LZ_L$, tree level',
    layout: 'side'
  });

  /* ------------------------------------------------------------- controls */
  if (opts.track === 'explorer') K.note(f.panel, 'Move the Higgs mass: a light Higgs keeps $|\\mathrm{Re}\\,a_0|$ small at all energies above the $ZZ$ threshold; a very heavy one lets it grow until it crosses the unitarity bound.');
  var gM = K.group(f.panel, 'Higgs boson mass');
  var slMH = K.slider({
    parent: gM, label: '$m_H$', min: 0.1, max: 1.5, step: 0.0001, value: MH0 / 1000,
    format: function (t) { return t < 0.9995 ? (t * 1000).toFixed(1) + ' GeV' : t.toFixed(3) + ' TeV'; },
    onInput: function (t) { st.mh = t * 1000; update(); }
  });
  var btns = K.el('div', { class: 'vk-btns' });
  gM.appendChild(btns);
  K.button({ parent: btns, label: '125.1 GeV', title: 'measured Higgs mass', onClick: function () { slMH.set(0.1251); } });
  K.button({ parent: btns, label: '700 GeV', onClick: function () { slMH.set(0.7); } });
  K.button({ parent: btns, label: '1 TeV', onClick: function () { slMH.set(1.0); } });
  K.button({ parent: btns, label: '1.4 TeV', onClick: function () { slMH.set(1.4); } });

  var gS = K.group(f.panel, 'Show');
  var cbNoH = K.checkbox({ parent: gS, label: '“No Higgs” curve', value: true, onChange: function (v) { st.noH = v; update(); } });
  var cbAbs = K.checkbox({ parent: gS, label: 'With Higgs, also $|a_0|$ (dashed)', value: true, onChange: function (v) { st.abs = v; update(); } });
  var segAx = K.segmented({
    parent: gS, value: 'log', ariaLabel: 'axes',
    options: [{ value: 'log', label: 'Log–log axes' }, { value: 'lin', label: 'Linear axes' }],
    onChange: function (v) { st.axes = v; configureAxes(); C.redraw(); }
  });

  var gR = K.group(f.panel, 'Energy scales');
  var ro = K.readout({
    parent: gR, rows: [
      { key: 'no Higgs: $a_0=\\tfrac12$ at $\\sqrt{8\\pi}\\,v$', id: 'cross' },
      { key: 'with Higgs, $s\\to\\infty$: $|a_0|\\to m_H^2/16\\pi v^2$', id: 'lim' },
      { key: '$\\Gamma_H$ used', id: 'gam' }
    ]
  });
  ro.el.classList.add('wu-ro');
  var gB = K.group(f.panel, 'Unitarity at this Higgs mass');
  var roB = K.readout({
    parent: gB, rows: [
      { key: '$|\\mathrm{Re}\\,a_0|>\\tfrac12$ (above $2m_Z$)', id: 'over' },
      { key: 'single channel, $s\\to\\infty$: $m_H<\\sqrt{8\\pi}\\,v=$', id: 'sc' },
      { key: 'coupled channels (LQT): $m_H\\lesssim$', id: 'lqt' },
      { key: '$a_0$ at the pole $\\sqrt s=m_H$', id: 'pole' }
    ]
  });
  roB.el.classList.add('wu-ro');

  /* ---------------------------------------------------------------- chart */
  var box = K.el('div', { class: 'wu-box', style: { position: 'relative' } });
  f.stage.appendChild(box);
  var C = K.chart(box, {
    aspect: 1.38, minHeight: 300, maxHeight: 580,
    margin: { t: 16, r: 22, b: 46, l: 58 },
    x: { min: 0.1, max: 3, log: true, label: '$\\sqrt s$ [TeV]' },
    y: { min: 1e-3, max: 5, log: true, label: '$|\\mathrm{Re}\\,a_0|$ (solid), $|a_0|$ (dashed)' },
    ariaLabel: 'Real part and modulus of the J = 0 partial wave of longitudinal W scattering versus energy',
    onResize: function () { if (built) update(); }
  });
  var X = C.xAxis, Y = C.yAxis, built = false;
  configureAxes();
  C.redraw();

  var gShade = K.svg('g', null, C.plot);
  var shade = K.svg('rect', { x: 0, y: 0, width: 0, height: 0 }, gShade);
  var gLines = K.svg('g', null, C.plot);
  var asym = K.svg('line', { 'stroke-width': 1.4, 'stroke-dasharray': '1.5 4', 'stroke-linecap': 'round' }, gLines);
  var bound = K.svg('line', { 'stroke-width': 1.5, 'stroke-dasharray': '7 5' }, gLines);
  var crossV = K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gLines);
  var mhV = K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gLines);
  // each curve is drawn in two parts: below the ZZ threshold (kinematically closed, dimmed) and above
  function curve(attrs) {
    return { lo: K.svg('path', Object.assign({ fill: 'none', 'stroke-opacity': 0.38 }, attrs), C.plot), hi: K.svg('path', Object.assign({ fill: 'none' }, attrs), C.plot) };
  }
  var pNoH = curve({ 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  var pAbs = curve({ 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'stroke-linejoin': 'round' });
  var pRe = curve({ 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  var crossDot = K.svg('circle', { r: 5, 'stroke-width': 2 }, C.overlay);
  var offMark = K.svg('path', { 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, C.overlay);
  var gHover = K.svg('g', { visibility: 'hidden' }, C.overlay);
  var hLine = K.svg('line', { 'stroke-width': 1 }, gHover);
  var hDots = [0, 1, 2].map(function () { return K.svg('circle', { r: 4.5, 'stroke-width': 2 }, gHover); });

  function lab(cls, html) { var n = K.el('div', { class: 'wu-lab ' + (cls || ''), html: html || '' }); C.labels.appendChild(n); return n; }
  var labBound = lab('wu-small', K.rich('unitarity bound $|\\mathrm{Re}\\,a_0|=\\tfrac12$'));
  var labCross = lab('wu-small wu-strong');
  var labThr = lab('wu-small wu-dim', K.rich('$\\sqrt s<2m_Z$'));
  var labMH = lab('wu-small');
  var labPole = lab('wu-small wu-pole');
  var labAsym = lab('wu-small');
  var labNoH = lab('wu-small', 'no Higgs');
  var labH = lab('wu-small', 'with Higgs');
  var tip = K.tooltip(box);

  var legend = K.el('div', { class: 'wu-legend' });
  f.stage.appendChild(legend);
  var legItems = {};
  [['noH', 'no Higgs: $a_0=s/16\\pi v^2$', 'solid'], ['re', 'with Higgs: $|\\mathrm{Re}\\,a_0|$', 'solid'], ['abs', 'with Higgs: $|a_0|$ (includes $\\mathrm{Im}\\,a_0$)', 'dash'],
    ['bound', 'bound $|\\mathrm{Re}\\,a_0|=\\tfrac12$', 'long'], ['asym', '$s\\to\\infty$ limit $m_H^2/16\\pi v^2$', 'dot']].forEach(function (it) {
    var sw = K.svg('svg', { width: 26, height: 10, viewBox: '0 0 26 10', 'aria-hidden': 'true' });
    var ln = K.svg('line', { x1: 1, x2: 25, y1: 5, y2: 5, 'stroke-width': it[2] === 'solid' ? 2.4 : 1.8, 'stroke-linecap': 'round' }, sw);
    if (it[2] === 'dash') ln.setAttribute('stroke-dasharray', '5 4');
    if (it[2] === 'long') ln.setAttribute('stroke-dasharray', '7 5');
    if (it[2] === 'dot') ln.setAttribute('stroke-dasharray', '1.5 4');
    var item = K.el('div', { class: 'wu-li' }, [sw, K.el('div', { html: K.rich(it[1]) })]);
    legend.appendChild(item);
    legItems[it[0]] = { item: item, line: ln };
  });
  // the long note sits under the legend (full stage width) rather than at the end of the panel
  var noteEl = K.note(f.stage, 'Tree level, from the Goldstone-boson equivalence theorem, valid for $\\sqrt s\\gg m_W$ (gauge couplings neglected); <span class="wu-nw">$a_0=\\mathcal M/16\\pi$,</span> <span class="wu-nw">$v=246.22\\GeV$.</span> The bound constrains $\\mathrm{Re}\\,a_0$ (solid curve). Near $\\sqrt s=m_H$ the dashed $|a_0|$ is dominated by $\\mathrm{Im}\\,a_0$ — at the pole $a_0$ is purely imaginary — so a peak in $|a_0|$ is no violation. Shaded: $\\sqrt s<2m_Z$, where the process is kinematically closed (formula only); the narrow pole of a light Higgs lies there. $\\Gamma_H$: 4.1 MeV plus $\\Gamma(H\\to WW,ZZ)=3m_H^3/32\\pi v^2$ in the same approximation, switched on between $2m_W$ and $2m_Z$ (top-quark decays neglected). Lee–Quigg–Thacker: $m_H^2\\le8\\pi\\sqrt2/3G_F$.');
  noteEl.classList.add('wu-note');

  /* ------------------------------------------------------------------ axes */
  function configureAxes() {
    if (st.axes === 'log') {
      X.log = true; X.min = 0.1; X.max = 3; X.format = tickTeV;
      X.ticks = [0.1, 0.2, 0.5, 1, 2, 3].map(function (v) { return { v: v }; })
        .concat([0.3, 0.4, 0.6, 0.7, 0.8, 0.9].map(function (v) { return { v: v, minor: true }; }));
      Y.log = true; Y.min = 1e-3; Y.max = 5; Y.ticks = null; Y.format = null;
    } else {
      X.log = false; X.min = 0.1; X.max = 3; X.format = tickTeV;
      X.ticks = [0.1, 0.5, 1, 1.5, 2, 2.5, 3];
      Y.log = false; Y.min = 0; Y.max = 1.2; Y.ticks = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2]; Y.format = null;
    }
  }
  function tickTeV(v) { return String(+v.toPrecision(3)); }

  /* ---------------------------------------------------------------- update */
  function place(n, x, y, tf) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = tf || 'translate(-50%,-50%)'; }
  function yc(v) { return C.y(Y.log ? Math.max(v, Y.min * 1e-3) : v); }
  function pathOf(pts) {
    var d = '', pen = false;
    for (var i = 0; i < pts.length; i++) {
      var px = C.x(pts[i][0]), py = yc(pts[i][1]);
      if (!isFinite(px) || !isFinite(py)) { pen = false; continue; }
      py = Math.max(-4000, Math.min(4000 + C.h, py));
      d += (pen ? 'L' : 'M') + px.toFixed(2) + ',' + py.toFixed(2);
      pen = true;
    }
    return d;
  }
  function setCurve(cv, pts, col) {
    var tThr = THR / 1000, lo = [], hi = [];
    for (var i = 0; i < pts.length; i++) {
      if (pts[i][0] <= tThr) lo.push(pts[i]);
      if (pts[i][0] >= tThr) hi.push(pts[i]);
    }
    // stitch the two parts at the threshold so the curve stays continuous
    if (lo.length && hi.length && hi[0][0] > tThr) { var a = lo[lo.length - 1], b = hi[0], f2 = (tThr - a[0]) / (b[0] - a[0]); var mid = [tThr, a[1] + (b[1] - a[1]) * f2]; lo.push(mid); hi.unshift(mid); }
    K.attrs(cv.lo, { d: pathOf(lo), stroke: col });
    K.attrs(cv.hi, { d: pathOf(hi), stroke: col });
  }
  function readouts(m, G, kk) {
    ro.set('cross', (SQ8PIV / 1000).toFixed(2) + ' TeV');
    ro.set('lim', K.fmt(kk, 3));
    ro.set('gam', G < 1 ? K.fmt(G * 1000, 3) + ' MeV' : G < 1000 ? K.fmt(G, 3) + ' GeV' : (G / 1000).toFixed(2) + ' TeV');
    var ov = overHalf(m, G);
    roB.set('over', !ov ? 'nowhere ' + mark(true)
      : (ov.hi >= SMAX * 0.999 ? 'above ' + (ov.lo / 1000).toFixed(2) + ' TeV' : (ov.lo / 1000).toFixed(2) + '–' + (ov.hi / 1000).toFixed(2) + ' TeV') + ' ' + mark(false));
    roB.set('sc', (SQ8PIV / 1000).toFixed(2) + ' TeV ' + mark(m < SQ8PIV));
    roB.set('lqt', (LQT / 1000).toFixed(2) + ' TeV ' + mark(m <= LQT));
    roB.set('pole', K.tex(fmtTex(kk * m / G) + '\\,\\ii'));     // a₀ = i k m_H/Γ_H at s = m_H²: purely imaginary
  }
  function update() {
    var c = K.colors(el), m = st.mh, G = widthH(m), kk = m * m / K16;
    readouts(m, G, kk);
    if (!(C.iw > 0) || !(C.ih > 0)) return;          // not laid out yet (lazy mount): nothing to draw
    var cNo = c.series[1], cH = c.series[0];
    var grid = sampleGrid(m, G);
    var ptsNo = [], ptsAbs = [], ptsRe = [];
    grid.forEach(function (r) {
      var a = a0H(r, m, G), t = r / 1000;
      ptsNo.push([t, a0noH(r)]); ptsAbs.push([t, a.abs]); ptsRe.push([t, Math.abs(a.re)]);
    });
    setCurve(pNoH, st.noH ? ptsNo : [], cNo);
    setCurve(pAbs, st.abs ? ptsAbs : [], cH);
    setCurve(pRe, ptsRe, cH);

    var L = C.margin.l, R = C.margin.l + C.iw, T = C.margin.t, B = C.margin.t + C.ih;
    // threshold shading
    var xThr = C.x(THR / 1000);
    K.attrs(shade, { x: L, y: T, width: Math.max(0, xThr - L), height: Math.max(0, C.ih), fill: K.alpha(c.ink, c.dark ? 0.06 : 0.045) });
    labThr.style.display = (xThr - L) > 58 ? '' : 'none';
    place(labThr, xThr - 3, B - 12, 'translate(-100%,-50%)');
    // bound line + its label (short form on narrow plots)
    var yb = yc(0.5), narrow = C.iw < 440;
    K.attrs(bound, { x1: L, x2: R, y1: yb, y2: yb, stroke: c.ink2 });
    var bKey = narrow ? 'short' : 'long';
    if (labBound._k !== bKey) { labBound.innerHTML = K.rich(narrow ? '$|\\mathrm{Re}\\,a_0|=\\tfrac12$' : 'unitarity bound $|\\mathrm{Re}\\,a_0|=\\tfrac12$'); labBound._k = bKey; }
    var xbl = L + (narrow ? 0.30 : 0.24) * C.iw;
    // asymptote
    var ya = yc(kk), showAsym = kk >= Y.min && kk <= Y.max;
    K.attrs(asym, { x1: L, x2: R, y1: ya, y2: ya, stroke: cH, visibility: showAsym ? 'visible' : 'hidden' });
    labAsym.innerHTML = K.tex('m_H^2/16\\pi v^2=' + texNum(kk));
    labAsym.style.display = showAsym ? '' : 'none';
    // no-Higgs crossing (marker on the bound, value annotated at the axis)
    var xc = C.x(SQ8PIV / 1000);
    K.attrs(crossDot, { cx: xc, cy: yb, fill: cNo, stroke: c.surface, visibility: st.noH ? 'visible' : 'hidden' });
    K.attrs(crossV, { x1: xc, x2: xc, y1: yb, y2: B, stroke: cNo, visibility: st.noH ? 'visible' : 'hidden' });
    var xm = C.x(m / 1000);
    var ybl = yb - 11;              // bound label: first spot along the line (above, then below) clear of the asymptote and the curves
    (function () {
      var w = labBound.offsetWidth || 120, hh = (labBound.offsetHeight || 18) / 2 + 1;
      var ok = function (x, y) { return x + w <= R - 4 && !(showAsym && Math.abs(y - ya) < hh + 2) && !hitsCurves(x, x + w, y - hh, y + hh, true); };
      var fr = narrow ? [0.30, 0.04, 0.55, 0.75, 0.15] : [0.24, 0.04, 0.5, 0.7, 0.12];
      for (var i = 0; i < fr.length; i++) {
        var x = L + fr[i] * C.iw;
        if (ok(x, yb - 11)) { xbl = x; ybl = yb - 11; return; }
        if (ok(x, yb + 12)) { xbl = x; ybl = yb + 12; return; }
      }
    })();
    place(labBound, xbl, ybl, 'translate(0,-50%)');
    /** Does the box [x0,x1]×[yTop,yBot] touch a visible curve (or the m_H line, where |Re a₀| has its notch)? */
    function hitsCurves(x0, x1, yTop, yBot, avoidMH) {
      if (avoidMH && xm >= x0 - 4 && xm <= x1 + 4) return true;
      var prev = null;
      for (var k = 0; k <= 20; k++) {
        var px = x0 + (x1 - x0) * k / 20, t = C.xInv(px);
        if (!(t >= X.min && t <= X.max)) { prev = null; continue; }
        var rs = t * 1000, a = a0H(rs, m, G);
        var ys = [yc(Math.abs(a.re)), st.abs ? yc(a.abs) : NaN, st.noH ? yc(a0noH(rs)) : NaN];
        for (var q = 0; q < 3; q++) {
          if (!isFinite(ys[q])) continue;
          // a sample inside the box, or a steep segment from the previous sample that crosses it
          var lo = prev && isFinite(prev[q]) ? Math.min(prev[q], ys[q]) : ys[q], hi = prev && isFinite(prev[q]) ? Math.max(prev[q], ys[q]) : ys[q];
          if (hi >= yTop - 3 && lo <= yBot + 3) return true;
        }
        prev = ys;
      }
      return false;
    }
    // crossing label at the foot of its marker line, right or left of it, clear of the curves and of the
    // |Re a0| notch at m_H; on crowded narrow plots the short form "1.23 TeV" is tried as well
    labCross.style.display = st.noH ? '' : 'none';
    var crossBox = null;
    if (st.noH) {
      var CT = ['\\sqrt{8\\pi}\\,v=' + (SQ8PIV / 1000).toFixed(2) + '\\TeV', (SQ8PIV / 1000).toFixed(2) + '\\TeV'], pick = null, cw = 110;
      for (var ti = 0; ti < CT.length && !pick; ti++) {
        if (labCross._k !== ti) { labCross.innerHTML = K.tex(CT[ti]); labCross._k = ti; }
        cw = labCross.offsetWidth || 110;
        [[1, B - 12], [-1, B - 12], [1, B - 30], [-1, B - 30]].some(function (cd) {
          var x0 = cd[0] > 0 ? xc + 5 : xc - 5 - cw;
          if (x0 < L + 2 || x0 + cw > R - 2 || hitsCurves(x0, x0 + cw, cd[1] - 8, cd[1] + 8, true)) return false;
          pick = cd; return true;
        });
      }
      if (!pick) {                   // nothing free: long form, on the side with room
        if (labCross._k !== 0) { labCross.innerHTML = K.tex(CT[0]); labCross._k = 0; }
        cw = labCross.offsetWidth || 110;
        pick = [xc + 5 + cw > R - 2 ? -1 : 1, B - 12];
      }
      place(labCross, pick[0] > 0 ? xc + 5 : xc - 5, pick[1], pick[0] > 0 ? 'translate(0,-50%)' : 'translate(-100%,-50%)');
      crossBox = { x0: pick[0] > 0 ? xc + 5 : xc - 5 - cw, x1: pick[0] > 0 ? xc + 5 + cw : xc - 5, y: pick[1], h: 9 };
    }
    // m_H marker; if the pole peak leaves the plot, an off-scale chevron and the (imaginary) pole value
    K.attrs(mhV, { x1: xm, x2: xm, y1: T, y2: B, stroke: cH, 'stroke-opacity': 0.5 });
    if (!labMH.innerHTML) labMH.innerHTML = K.tex('m_H');
    place(labMH, xm + 4, T + 11, 'translate(0,-50%)');
    var peak = st.abs ? kk * m / G : kk * m / (2 * G), off = peak > Y.max, poleBox = null;
    K.attrs(offMark, { d: 'M' + (xm - 4.5).toFixed(1) + ',' + (T + 6) + 'L' + xm.toFixed(1) + ',' + (T + 1.5) + 'L' + (xm + 4.5).toFixed(1) + ',' + (T + 6), stroke: cH, visibility: off ? 'visible' : 'hidden' });
    labPole.style.display = off ? '' : 'none';
    if (off) {
      var shortP = C.iw < 440, pk = (shortP ? 's' : 'l') + (kk * m / G).toPrecision(3);
      if (labPole._k !== pk) {
        labPole.innerHTML = (shortP ? 'off scale: ' : 'pole off scale: ') + K.tex('a_0=' + fmtTex(kk * m / G) + '\\,\\ii') + (shortP ? '' : ' (imaginary)');
        labPole._k = pk;
      }
      var pw = labPole.offsetWidth || 120, right = xm + 4 + pw <= R - 2, px0 = right ? xm + 4 : xm - 4 - pw, py = T + 30;
      for (var tries = 0; tries < 5 && hitsCurves(px0, px0 + pw, py - 8, py + 8, false); tries++) py += 18;
      place(labPole, right ? xm + 4 : xm - 4, py, right ? 'translate(0,-50%)' : 'translate(-100%,-50%)');
      poleBox = { x0: px0, x1: px0 + pw, y: py, h: 9 };
    }

    // Direct labels at the right edge, placed greedily: for each label the first candidate position
    // (alternating above/below its anchor, moving outwards) that is free of the visible curves, of the
    // fixed annotations (bound line and its label, asymptote line, m_H and pole labels) and of the labels
    // already placed. A curve label that finds no free spot is hidden (the legend names every curve).
    var yNoEnd = yc(a0noH(SMAX)), yHEnd = yc(Math.abs(a0H(SMAX, m, G).re));
    var fixed = [];
    function box(n, x0, y, h) { var w = n.offsetWidth || 60; return { n: n, x0: x0, x1: x0 + w, y: y, h: h }; }
    function overlaps(a, b) { return a.x0 < b.x1 + 4 && b.x0 < a.x1 + 4 && Math.abs(a.y - b.y) < a.h + b.h + 2; }
    /** Try candidate offsets at the right edge (side 'r') or the left edge (side 'l'); returns true if a
     *  curve-free, collision-free spot was found. With `required`, falls back to the first collision-free one. */
    function placeSide(n, side, anchor, cands, h, required) {
      var w = n.offsetWidth || 60, x0 = side === 'r' ? R - 4 - w : L + 6, x1 = x0 + w, fallback = null;
      for (var i = 0; i < cands.length; i++) {
        var b = { n: n, x0: x0, x1: x1, y: anchor + cands[i], h: h };
        if (b.y < T + 9 || b.y > B - 14) continue;
        if (fixed.some(function (f) { return overlaps(b, f); })) continue;
        if (!fallback) fallback = b;
        if (hitsCurves(x0, x1, b.y - h, b.y + h, true)) continue;
        fixed.push(b); n.style.display = ''; place(n, x0, b.y, 'translate(0,-50%)');
        return true;
      }
      if (required === true && fallback) { fixed.push(fallback); n.style.display = ''; place(n, fallback.x0, fallback.y, 'translate(0,-50%)'); return true; }
      if (required !== 'soft') n.style.display = 'none';
      return false;
    }
    function placeRight(n, anchor, cands, h, required) { return placeSide(n, 'r', anchor, cands, h, required); }
    /** Label a curve above-left of one of its points (fractions of the plot width), first free spot wins. */
    function placeAlong(n, curveY, fracs, h) {
      var w = n.offsetWidth || 60;
      for (var i = 0; i < fracs.length; i++) {
        var xa = L + fracs[i] * C.iw, ya = curveY(xa);
        if (!isFinite(ya)) continue;
        var b = { n: n, x0: xa - 8 - w, x1: xa - 8, y: ya - 12, h: h };
        if (b.x0 < L + 4 || b.y < T + 9 || b.y > B - 14) continue;
        if (fixed.some(function (f) { return overlaps(b, f); })) continue;
        if (hitsCurves(b.x0, b.x1, b.y - h, b.y + h, true)) continue;
        fixed.push(b); n.style.display = ''; place(n, b.x0, b.y, 'translate(0,-50%)');
        return true;
      }
      n.style.display = 'none';
      return false;
    }
    var STEPS = [-11, 13, -27, 29, -43, 45, -59, 61];
    fixed.push({ x0: L, x1: R, y: yb, h: 2 });
    fixed.push(box(labBound, xbl, ybl, 8));
    fixed.push(box(labMH, xm + 4, T + 11, 8));
    if (poleBox) fixed.push(poleBox);
    if (crossBox) fixed.push(crossBox);
    if (showAsym) fixed.push({ x0: L, x1: R, y: ya, h: 1 });
    if (yNoEnd < T + 6) {            // no-Higgs curve leaves through the top: label where it exits
      var xx = C.x(Math.sqrt(Y.max * K16) / 1000);
      labNoH.style.display = st.noH ? '' : 'none';
      place(labNoH, xx - 8, T + 12, 'translate(-100%,-50%)');
      if (st.noH) {
        var bx = box(labNoH, 0, T + 12, 8), mhb = fixed[2];
        bx.x1 = xx - 8; bx.x0 = bx.x1 - (labNoH.offsetWidth || 60);
        if (bx.x0 < mhb.x1 + 4 && mhb.x0 < bx.x1 + 4) { bx.y = T + 31; labNoH.style.top = bx.y + 'px'; }
        fixed.push(bx);
      }
    } else if (st.noH && yNoEnd < B - 6) {
      // at the right end of the curve, else above-left of a point further down the (rising) curve
      if (!placeRight(labNoH, yNoEnd, STEPS, 8, false)) placeAlong(labNoH, function (px) { return yc(a0noH(C.xInv(px) * 1000)); }, [0.92, 0.85, 0.78, 0.7, 0.6], 8);
    } else labNoH.style.display = 'none';
    if (showAsym) {                  // near its line: right edge, else left edge, else the first free spot on the right
      labAsym.style.display = '';
      var AC = [12, -12, 26, -26];
      if (!placeSide(labAsym, 'r', ya, AC, 9, 'soft') && !placeSide(labAsym, 'l', ya, [-13, 13], 9, 'soft')) placeSide(labAsym, 'r', ya, AC.concat([40, -40]), 9, true);
    }
    if (yHEnd > T + 6 && yHEnd < B - 6) placeRight(labH, yHEnd, STEPS, 8, false);
    else labH.style.display = 'none';

    // legend
    legItems.noH.line.setAttribute('stroke', cNo); legItems.noH.item.classList.toggle('off', !st.noH);
    legItems.re.line.setAttribute('stroke', cH);
    legItems.abs.line.setAttribute('stroke', cH); legItems.abs.item.classList.toggle('off', !st.abs);
    legItems.bound.line.setAttribute('stroke', c.ink2);
    legItems.asym.line.setAttribute('stroke', cH);
    if (lastHover != null) hover(lastHover);
  }
  function mark(ok) { return '<span class="' + (ok ? 'vk-ok' : 'vk-bad') + '">' + (ok ? '✓' : '✗') + '</span>'; }
  function texNum(v) {
    if (v >= 0.01) return v.toFixed(v < 0.1 ? 4 : 3);
    var e = Math.floor(Math.log10(v)), mnt = v / Math.pow(10, e);
    return mnt.toFixed(2) + '\\times10^{' + e + '}';
  }

  /* ----------------------------------------------------------------- hover */
  var lastHover = null;
  function hover(px) {
    lastHover = px;
    if (!(C.iw > 0)) return;
    var t = C.xInv(px);
    if (!(t >= X.min && t <= X.max)) { unhover(); return; }
    var c = K.colors(el), rs = t * 1000, m = st.mh, G = widthH(m), a = a0H(rs, m, G), n0 = a0noH(rs);
    K.attrs(hLine, { x1: px, x2: px, y1: C.margin.t, y2: C.margin.t + C.ih, stroke: c.axis });
    var vals = [[n0, c.series[1], st.noH], [Math.abs(a.re), c.series[0], true], [a.abs, c.series[0], st.abs]];
    vals.forEach(function (vv, i) {
      var y = yc(vv[0]), vis = vv[2] && y >= C.margin.t && y <= C.margin.t + C.ih;
      K.attrs(hDots[i], { cx: px, cy: y, fill: i === 2 ? c.surface : vv[1], stroke: i === 2 ? vv[1] : c.surface, visibility: vis ? 'inherit' : 'hidden' });
    });
    gHover.setAttribute('visibility', 'visible');
    var notes = [];
    if (rs < THR) notes.push('below the ' + K.tex('ZZ') + ' threshold: process closed');
    if (Math.abs(a.im) > Math.abs(a.re)) notes.push('resonance region: ' + K.tex('\\mathrm{Im}\\,a_0') + ' dominates');
    else if (rs >= THR && Math.abs(a.re) > 0.5) notes.push(K.tex('|\\mathrm{Re}\\,a_0|>\\tfrac12') + ': tree level unreliable here');
    var html = '<div class="wu-tt-h">' + K.tex('\\sqrt s=' + (rs < 1000 ? rs.toFixed(rs < 300 ? 1 : 0) + '\\GeV' : t.toFixed(2) + '\\TeV')) + '</div>' +
      (st.noH ? '<div>no Higgs: ' + K.tex('a_0=' + fmtTex(n0)) + '</div>' : '') +
      '<div>with Higgs: ' + K.tex('\\mathrm{Re}\\,a_0=' + fmtTex(a.re)) + '</div>' +
      '<div class="wu-tt-s">' + K.tex('\\mathrm{Im}\\,a_0=' + fmtTex(a.im)) + ', ' + K.tex('|a_0|=' + fmtTex(a.abs)) + '</div>' +
      notes.map(function (s) { return '<div class="wu-tt-s">' + s + '</div>'; }).join('');
    var ty = Math.min(yc(Math.max(n0, Math.abs(a.re))), C.margin.t + C.ih - 10);
    tip.show(html, px, Math.max(C.margin.t + 30, ty));
  }
  function fmtTex(v) {
    var a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 1e-3 && a < 1e4) return (v < 0 ? '-' : '') + (+a.toPrecision(3)).toString();
    var e = Math.floor(Math.log10(a)), mnt = a / Math.pow(10, e);
    return (v < 0 ? '-' : '') + mnt.toFixed(2) + '\\times10^{' + e + '}';
  }
  function unhover() { lastHover = null; gHover.setAttribute('visibility', 'hidden'); tip.hide(); }
  function onPtr(e) { var r = C.svg.getBoundingClientRect(); hover(e.clientX - r.left); }
  C.svg.addEventListener('pointermove', onPtr);
  C.svg.addEventListener('pointerdown', onPtr);
  // touch: pointerleave fires right after a tap, so keep the tooltip; a scroll gesture (pointercancel) or a tap
  // elsewhere hides it
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  C.svg.addEventListener('pointercancel', unhover);
  function onDocDown(e) { if (lastHover != null && !C.svg.contains(e.target)) unhover(); }
  document.addEventListener('pointerdown', onDocDown);

  /* ------------------------------------------------------------- lifecycle */
  var unTheme = K.onTheme(function () { update(); });
  built = true;
  update();
  return {
    destroy: function () { unTheme(); document.removeEventListener('pointerdown', onDocDown); },
    setMH: function (gev) { slMH.set(gev / 1000); },
    _state: st, _overHalf: function () { return overHalf(st.mh, widthH(st.mh)); }, _width: widthH, _a0: a0H,
    _controls: { noH: cbNoH, abs: cbAbs, axes: segAx }
  };

  /* ----------------------------------------------------------------- style */
  function injectStyle() {
    if (document.getElementById('wu-style')) return;
    var css = [
      '.wu-box .vk-label-layer > .wu-lab { font-size: .76rem; color: var(--chart-ink-2); background: color-mix(in srgb, var(--chart-surface) 82%, transparent); padding: 0 3px; border-radius: 3px; line-height: 1.3; }',
      '.wu-box .vk-label-layer > .wu-strong { color: var(--chart-ink); font-weight: 600; }',
      '.wu-box .vk-label-layer > .wu-dim { color: var(--chart-ink-2); opacity: .85; }',
      '.wu-box .vk-label-layer > .wu-pole { color: var(--chart-ink); }',
      '.wu-legend { display: flex; flex-wrap: wrap; gap: 6px 18px; padding: 4px 6px 2px; font-size: .78rem; color: var(--chart-ink-2); }',
      '.wu-li { display: flex; align-items: center; gap: 7px; transition: opacity .15s; }',
      '.wu-li.off { opacity: .4; }',
      '.wu-legend .wu-li svg { flex: none; display: inline; width: 26px; height: 10px; }',
      '.wu-ro { grid-template-columns: minmax(0, 1fr) auto; }',
      '.wu-ro .v .wu-sub { margin-right: 4px; }',
      '.wu-ro .k { line-height: 1.35; }',
      '.wu-ro .v { white-space: nowrap; }',
      '.wu-sub { font-size: .72rem; color: var(--chart-ink-2); white-space: normal; }',
      '.wu-nw { white-space: nowrap; }',
      '.wu-note { padding: 8px 6px 2px; max-width: 72em; }',
      '.wu-tt-h { font-weight: 700; margin-bottom: 2px; }',
      '.wu-tt-s { color: var(--chart-ink-2); font-size: .74rem; }'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'wu-style'; s.textContent = css;
    document.head.appendChild(s);
  }
});
