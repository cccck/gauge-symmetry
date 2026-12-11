/* confinement — Flux tubes and the Cornell potential (Chapter II, §9).
 *
 * Left: a static quark q (colour r) and antiquark qbar (rbar) at separation r.
 *   "Electric dipole (QED-like)": field lines of two opposite point charges, computed as streamlines
 *   (RK4 on the unit direction field of the 3D Coulomb field in the plane through both charges).
 *   "Colour flux tube (QCD)": streamlines (RK4) of the field of the same pair confined to a strip of
 *   width 2*HT = 0.5 fm with no flux through the walls (exact conformal-map solution, schematic
 *   planar model of the dual Meissner effect): a uniform tube at large r, a compact bag at small r.
 *   Switching modes morphs one family of lines into the other. Beyond the string-breaking distance
 *   r_b the tube pinches, snaps, and a light q'qbar' pair appears: two mesons (schematic, animated).
 * Right: V(r) = -(4/3) alpha_s hbar c / r + sigma r with the Coulomb part dashed, the broken-string
 *   (flat) branch beyond r_b dotted, and the current r marked.
 * Numbers: docs/CONSTANTS.md (hbar c = 0.1973 GeV fm; sqrt(sigma) ~ 0.44 GeV; r_b ~ 1.2-1.3 fm).
 */
VizKit.register('confinement', function (el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI;
  opts = opts || {};
  var preset = String((opts.dataset && opts.dataset.preset) || '').toLowerCase();

  /* ------------------------------------------------------------ constants */
  var HBARC = 0.1973269804;          // GeV fm
  var GEVFM_N = 1.602176634e5;       // 1 GeV/fm in newtons
  var TF = 9806.65;                  // one tonne-force in newtons
  var HT = 0.25;                     // flux-tube half-width in fm (diameter ~0.5 fm, schematic)
  var NL = 11;                       // field lines per half plane (22 in total)
  var RHO0 = 0.004;                  // seed radius around a charge (fm): small, so equal seed angles = equal flux
  var DMES = 0.42;                   // quark–antiquark separation inside each final meson (fm, schematic)
  var DEF = { mode: 'tube', r: 0.9, rb: 1.25, as: 0.3, ss: 0.44 };
  var st = Object.assign({}, DEF);
  if (preset === 'dipole' || preset === 'qed') st.mode = 'dipole';
  if (preset === 'broken') { st.r = 1.6; }

  /* --------------------------------------------------------------- physics */
  function sigmaFm() { return st.ss * st.ss / HBARC; }                 // GeV/fm
  function Vcoul(r) { return -4 / 3 * st.as * HBARC / r; }
  function Vcorn(r) { return Vcoul(r) + sigmaFm() * r; }
  function Fcoul(r) { return 4 / 3 * st.as * HBARC / (r * r); }
  function Fcorn(r) { return Fcoul(r) + sigmaFm(); }
  function broken() { return st.mode === 'tube' && st.r > st.rb; }
  function sommer() { var x = 1.65 - 4 / 3 * st.as; return x > 0 ? HBARC * Math.sqrt(x) / st.ss : NaN; }

  /* ------------------------------------------------------ field-line geometry
     All geometry is for a pair centred at the origin with half-separation a; source (q) at (-a,0),
     sink (qbar) at (+a,0). Each line is stored as its left half (charge -> bisector x = 0),
     resampled at M points with spacing that is dense near the charge; the right half is the mirror. */
  var M = 110;
  function dirField(x, y, a) {
    var dx1 = x + a, dx2 = x - a, r1 = dx1 * dx1 + y * y, r2 = dx2 * dx2 + y * y;
    var i1 = 1 / (r1 * Math.sqrt(r1)), i2 = 1 / (r2 * Math.sqrt(r2));
    var ex = dx1 * i1 - dx2 * i2, ey = y * i1 - y * i2, n = Math.hypot(ex, ey) || 1;
    return [ex / n, ey / n];
  }
  /** Streamline of the dipole field from the source at launch angle al (RK4, adaptive step), up to x = 0. */
  function dipoleHalf(a, al, rho) {
    var x = -a + rho * Math.cos(al), y = rho * Math.sin(al), pts = [[-a, 0], [x, y]];
    for (var it = 0; it < 6000; it++) {
      var d1 = Math.hypot(x + a, y), d2 = Math.hypot(x - a, y), R = Math.hypot(x, y);
      var h = Math.max(0.0005, Math.min(0.12 * Math.min(d1, d2) + 0.02 * a, 0.03 + 0.06 * R));
      var k1 = dirField(x, y, a), k2 = dirField(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], a),
        k3 = dirField(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], a), k4 = dirField(x + h * k3[0], y + h * k3[1], a);
      var nx = x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), ny = y + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (nx >= 0) { var t = -x / (nx - x); pts.push([0, y + t * (ny - y)]); return pts; }
      x = nx; y = ny; pts.push([x, y]);
      if (R > 2000) break;
    }
    pts.push([0, y]);
    return pts;
  }
  /* Flux-tube lines: streamlines of the field of the same pair confined to the strip |y| < HT with
     E.n = 0 on the walls (no flux can leave: a planar, schematic "dual Meissner" tube). Solved exactly
     by w = exp(kz), k = pi/(2 HT), which maps the strip to a half-plane, plus same-sign image charges:
       Phi'(z) = 2k W (W1 - W2) / ((W - W1)(W - W2)),  W = e^{2kz}, W1 = e^{-2ka}, W2 = e^{2ka};
     the field is conj(Phi'). Far from both charges the field is uniform, so lines seeded at equal angles
     (equal flux) are equally spaced across the tube; behind each charge it decays like e^{-pi|x|/(2HT)}. */
  var KS = PI / (2 * HT);
  function stripDir(x, y, a) {
    var e2 = Math.exp(2 * KS * x), Wr = e2 * Math.cos(2 * KS * y), Wi = e2 * Math.sin(2 * KS * y);
    var W1 = Math.exp(-2 * KS * a), W2 = Math.exp(2 * KS * a);
    var ar = Wr - W1, ai = Wi, br = Wr - W2, bi = Wi;                 // (W - W1), (W - W2)
    var dr = ar * br - ai * bi, di = ar * bi + ai * br;               // product
    var nr = Wr * (W1 - W2), ni = Wi * (W1 - W2);                     // W (W1 - W2)
    var dd = dr * dr + di * di || 1e-300;
    var pr = (nr * dr + ni * di) / dd, pi = (ni * dr - nr * di) / dd; // Phi'/(2k)
    var ex = pr, ey = -pi, n = Math.hypot(ex, ey) || 1;               // E = conj(Phi')
    return [ex / n, ey / n];
  }
  function tubeHalf(a, al, rho) {
    var x = -a + rho * Math.cos(al), y = rho * Math.sin(al), pts = [[-a, 0], [x, y]];
    for (var it = 0; it < 8000; it++) {
      var d1 = Math.hypot(x + a, y), d2 = Math.hypot(x - a, y);
      var h = Math.max(0.0005, Math.min(0.12 * Math.min(d1, d2) + 0.02 * a, 0.012));
      var k1 = stripDir(x, y, a), k2 = stripDir(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], a),
        k3 = stripDir(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], a), k4 = stripDir(x + h * k3[0], y + h * k3[1], a);
      var nx = x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), ny = y + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      ny = Math.max(-HT * 0.999, Math.min(HT * 0.999, ny));
      if (nx >= 0) { var t = -x / (nx - x); pts.push([0, y + t * (ny - y)]); return pts; }
      x = nx; y = ny; pts.push([x, y]);
    }
    pts.push([0, y]);
    return pts;
  }
  /** Resample a polyline at M points, dense near its start (exponential + linear arc-length map). */
  function resample(pts) {
    var cum = [0], i;
    for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var L = cum[cum.length - 1] || 1e-9, kap = Math.log(1 + L / 0.03), ek = Math.exp(kap) - 1;
    var out = [], j = 0;
    for (var m = 0; m < M; m++) {
      var u = m / (M - 1), s = L * (0.3 * u + 0.7 * (Math.exp(kap * u) - 1) / ek);
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      var seg = cum[j + 1] - cum[j] || 1e-12, t = Math.max(0, Math.min(1, (s - cum[j]) / seg));
      out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]);
    }
    return out;
  }
  // streamline families, computed lazily and cached per half-separation (only what is drawn)
  var caches = { D: { map: {}, keys: [] }, T: { map: {}, keys: [] } };
  function family(kind, a) {
    var C0 = caches[kind], key = a.toFixed(4);
    if (!C0.map[key]) {
      var out = [], fn = kind === 'D' ? dipoleHalf : tubeHalf;
      for (var k = 0; k < NL; k++) out.push(resample(fn(a, (k + 0.5) * PI / NL, Math.min(RHO0, 0.15 * a))));
      C0.map[key] = out; C0.keys.push(key);
      if (C0.keys.length > 24) delete C0.map[C0.keys.shift()];
    }
    return C0.map[key];
  }
  // interpolation in a compressed radial coordinate so far-away dipole loops sweep in smoothly
  function comp(p) { var r = Math.hypot(p[0], p[1]); if (r < 1e-12) return [0, 0]; var k = Math.asinh(r) / r; return [p[0] * k, p[1] * k]; }
  function decomp(p) { var r = Math.hypot(p[0], p[1]); if (r < 1e-12) return [0, 0]; var k = Math.sinh(r) / r; return [p[0] * k, p[1] * k]; }
  /** Full field lines (world coordinates) for a pair at x1 < x2; tau = tube blend, pinch in [0,1]. */
  function pairLines(x1, x2, tau, pinch) {
    var a = (x2 - x1) / 2, cx = (x1 + x2) / 2, lines = [];
    var HD = tau < 1 ? family('D', a) : null, HT_ = tau > 0 ? family('T', a) : null;
    for (var k = 0; k < NL; k++) {
      var left = [];
      for (var m = 0; m < M; m++) {
        var pd = HD ? HD[k][m] : null, pt = HT_ ? HT_[k][m].slice() : null, p;
        if (pt && pinch > 0) pt[1] *= 1 - 0.97 * pinch * Math.exp(-pt[0] * pt[0] / (2 * 0.16 * 0.16));
        if (tau <= 0) p = pd;
        else if (tau >= 1) p = pt;
        else { var A = comp(pd), B = comp(pt); p = decomp([A[0] + (B[0] - A[0]) * tau, A[1] + (B[1] - A[1]) * tau]); }
        left.push(p);
      }
      // the four symmetric copies: upper/lower, left half + mirrored right half
      [1, -1].forEach(function (sy) {
        var line = [];
        for (var i = 0; i < M; i++) line.push([cx + left[i][0], sy * left[i][1]]);
        for (var j = M - 2; j >= 0; j--) line.push([cx - left[j][0], sy * left[j][1]]);
        lines.push({ pts: line, mid: [cx, sy * left[M - 1][1]] });
      });
    }
    return lines;
  }

  /* ---------------------------------------------------------------- frame */
  var col = K.colors(el);
  var f = K.frame(el, {
    title: 'Confinement: flux tubes and the Cornell potential',
    subtitle: 'Field lines between a static quark and antiquark, and the energy of the pair',
    layout: 'below', panelCols: true
  });
  function css(n, o) { for (var k in o) n.style[k] = o[k]; return n; }
  function rgbOf(c) {
    c = String(c).trim();
    if (c[0] === '#') { var h = c.slice(1); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
    var m = c.match(/rgba?\(([^)]+)\)/); return m ? m[1].split(',').slice(0, 3).map(function (x) { return +x; }) : [128, 128, 128];
  }
  function mixc(c1, c2, t) { var a = rgbOf(c1), b = rgbOf(c2); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function num(txt) { return '<span style="font-family:var(--font-sans);font-variant-numeric:tabular-nums">' + String(txt).replace(/-/g, '−') + '</span>'; }

  var bar = K.el('div');
  css(bar, { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 14px', margin: '2px 4px 10px' });
  f.stage.appendChild(bar);
  var segMode = K.segmented({
    parent: bar, value: st.mode, ariaLabel: 'Field picture',
    options: [{ value: 'dipole', label: 'Electric dipole (QED-like)' }, { value: 'tube', label: 'Colour flux tube (QCD)' }],
    onChange: function (v) { st.mode = v; anim.mTarget = v === 'tube' ? 1 : 0; updateTargets(); kick(); updateReadouts(); drawChart(); }
  });
  // on phones the two long labels wrap onto two rows: let each button fill its row so the control stays tidy
  Array.prototype.forEach.call(segMode.el.querySelectorAll('button'), function (b) { b.style.flex = '1 1 auto'; });
  var btnPull = K.button({ parent: bar, label: 'Pull apart', primary: true, onClick: function () { togglePull(); } });
  var modeHint = K.el('div', { class: 'vk-hint' });
  css(modeHint, { flex: '1 1 240px', minWidth: '0' });
  bar.appendChild(modeHint);

  var row = K.el('div');
  css(row, { display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'flex-start' });
  f.stage.appendChild(row);
  var leftCol = K.el('div'), rightCol = K.el('div');
  css(leftCol, { flex: '1.15 1 320px', minWidth: '0' });
  css(rightCol, { flex: '1 1 300px', minWidth: '0' });
  row.appendChild(leftCol); row.appendChild(rightCol);
  var capL = K.el('div', { class: 'vk-group-title', text: 'Field lines between static colour charges' });
  var capR = K.el('div', { class: 'vk-group-title', text: 'Static potential' });
  css(capL, { margin: '0 0 4px 4px' }); css(capR, { margin: '0 0 4px 4px' });
  leftCol.appendChild(capL); rightCol.appendChild(capR);

  // canvas
  var cbox = K.el('div');
  css(cbox, { position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--rule)' });
  leftCol.appendChild(cbox);
  var copt = { height: 320 };
  var cv = K.canvas(cbox, copt);
  css(cv.canvas, { touchAction: 'pan-y' });
  K.attrs(cv.canvas, { role: 'img', 'aria-label': 'Field lines between a static quark and antiquark' });
  var ov = K.el('div', { class: 'vk-label-layer' });
  cbox.appendChild(ov);
  var HALO = '0 0 2px var(--chart-surface), 0 0 3px var(--chart-surface), 0 0 4px var(--chart-surface), 0 0 6px var(--chart-surface)';
  function ovLabel(html, style) {
    var n = K.el('div', { html: html });
    css(n, { textShadow: HALO, lineHeight: '1.2' });
    if (style) css(n, style);
    ov.appendChild(n); return n;
  }
  var L = {
    q: ovLabel(K.tex('q'), { fontSize: '.95rem', fontWeight: '600' }),
    qb: ovLabel(K.tex('\\bar q'), { fontSize: '.95rem', fontWeight: '600' }),
    qp: ovLabel(K.tex("q'"), { fontSize: '.85rem' }),
    qbp: ovLabel(K.tex("\\bar q'"), { fontSize: '.85rem' }),
    r: ovLabel('', { fontSize: '.76rem', color: 'var(--chart-ink-2)' }),
    w: ovLabel(num('≈ 0.5 fm'), { fontSize: '.7rem', color: 'var(--chart-ink-2)', transform: 'translate(0,-50%)' }),
    m1: ovLabel('meson', { fontSize: '.72rem', color: 'var(--chart-ink-2)', fontWeight: '600' }),
    m2: ovLabel('meson', { fontSize: '.72rem', color: 'var(--chart-ink-2)', fontWeight: '600' }),
    scale: ovLabel(num('0.5 fm'), { fontSize: '.7rem', color: 'var(--chart-ink-2)' }),
    tag: ovLabel('', { fontSize: '.72rem', color: 'var(--chart-ink-2)', transform: 'none', whiteSpace: 'normal', maxWidth: '70%', lineHeight: '1.35' }),
    hint: ovLabel('drag a quark', { fontSize: '.68rem', color: 'var(--chart-ink-2)', transform: 'translate(-100%,0)', opacity: '0.8' })
  };

  // chart
  var copts2 = {
    height: 320, margin: { t: 12, r: 16, b: 44, l: 54 }, ariaLabel: 'Static quark-antiquark potential V(r)',
    x: { min: 0, max: 2.05, ticks: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], label: '$r$ [fm]', format: function (v) { return [0, 0.5, 1, 1.5, 2].indexOf(v) >= 0 ? K.fmt(v, 3) : ''; } },
    y: { min: -1.6, max: 2.6, ticks: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5], label: '$V(r)$ [GeV]' },
    onResize: function () { drawChart(); }
  };
  var C = K.chart(rightCol, copts2);
  css(C.svg, { touchAction: 'pan-y', cursor: 'crosshair' });
  var ctip = K.tooltip(C.holder);
  var gC = K.svg('g', null, C.plot), gO = K.svg('g', null, C.overlay);
  var hv = K.svg('line', { 'stroke-width': 1, visibility: 'hidden' }, C.overlay);
  var chartLabels = [];
  var legendBox = K.el('div');
  css(legendBox, { margin: '4px 0 0 54px' });
  rightCol.appendChild(legendBox);

  /* ---------------------------------------------------------------- panel */
  var g1 = K.group(f.panel, 'Separation');
  var slR = K.slider({ parent: g1, label: 'Separation $r$', min: 0.05, max: 2.0, step: 0.01, value: st.r, format: function (v) { return v.toFixed(2) + ' fm'; }, onInput: function (v) { userSetR(v); } });
  var slRb = K.slider({ parent: g1, label: 'String breaking at $r_b$', min: 0.6, max: 2.0, step: 0.01, value: st.rb, format: function (v) { return v.toFixed(2) + ' fm'; }, onInput: function (v) { st.rb = v; updateTargets(); kick(); updateReadouts(); drawChart(); } });
  K.note(g1, 'Lattice QCD: $r_b\\approx1.22$ fm (light quarks), $1.29$ fm (strange) at $m_\\pi\\approx280$ MeV.');

  var g2 = K.group(f.panel, 'Cornell parameters');
  var slA = K.slider({ parent: g2, label: '$\\alpha_s$', min: 0.1, max: 0.5, step: 0.01, value: st.as, format: function (v) { return v.toFixed(2); }, onInput: function (v) { st.as = v; updateReadouts(); drawChart(); } });
  var slS = K.slider({ parent: g2, label: '$\\sqrt\\sigma$', min: 0.35, max: 0.5, step: 0.005, value: st.ss, format: function (v) { return v.toFixed(3) + ' GeV'; }, onInput: function (v) { st.ss = v; updateReadouts(); drawChart(); } });
  var rowBtn = K.el('div', { class: 'vk-btns' });
  g2.appendChild(rowBtn);
  K.button({ parent: rowBtn, label: 'Reset', onClick: resetAll });

  var g3 = K.group(f.panel, 'At the current separation');
  var ro = K.readout({ parent: g3, rows: [
    { key: 'potential', id: 'kind' },
    { key: '$V(r)$', id: 'V' },
    { key: '$F=\\dd V/\\dd r$', id: 'F' },
    { key: '$F$ in newtons', id: 'FN' },
    { key: '$F$ in tonnes&#8209;force', id: 'FT' },
    { key: 'state', id: 'state' }
  ] });
  var g4 = K.group(f.panel, 'String tension and scale');
  var ro2 = K.readout({ parent: g4, rows: [
    { key: '$\\sigma$', id: 'sig' },
    { key: 'in newtons', id: 'sigN' },
    { key: 'in tonnes&#8209;force', id: 'sigT' },
    { key: '$r_0$ of this Cornell $V$', id: 'r0' },
    { key: '$r_0$, lattice QCD', id: 'r0lat' }
  ] });
  ro2.set('r0lat', num('0.472(5) fm'));
  K.note(g4, 'Cornell potential (phenomenological); flux-tube shape and string breaking schematic. $\\hbar c=0.1973\\,\\mathrm{GeV\\,fm}$; $1\\,\\mathrm{GeV/fm}=1.602\\times10^5\\,\\mathrm{N}$. Sommer scale: $r_0^2F(r_0)=1.65$. The round default parameters give $r_0\\approx0.50\\fm$; lattice QCD gives $0.472(5)\\fm$ (FLAG 2024’s three-flavour summary in its $\\alpha_s$ section; its $N_f=2+1$ scale-setting average is $0.4701(36)\\fm$). The model is illustrative, not a fit to lattice data.');
  if (opts.track === 'explorer') {
    g4.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Drag a quark sideways in the field-line picture, or click (tap) in the chart, to change $r$. Press “Pull apart” to watch the string break.') }));
  }

  /* -------------------------------------------------------- animation state */
  var anim = { m: st.mode === 'tube' ? 1 : 0, mTarget: st.mode === 'tube' ? 1 : 0, brk: broken() ? 1 : 0, brkTarget: broken() ? 1 : 0, pulling: false };
  function updateTargets() { anim.brkTarget = broken() ? 1 : 0; }
  var loop = K.loop(f.root, function (dt) {
    var busy = false;
    if (anim.pulling) {
      var nr = Math.min(2.0, st.r + 0.42 * dt);
      setR(nr, true);
      if (nr >= 2.0) stopPull(); else busy = true;
    }
    var rate = K.reducedMotion ? 1e9 : 1;
    if (anim.m !== anim.mTarget) { anim.m = step(anim.m, anim.mTarget, dt * 1.6 * rate); busy = true; }
    // the snap plays at a watchable pace; re-joining (r moved back below r_b) is quick, so the two
    // mesons never linger at a separation where they no longer belong
    if (anim.brk !== anim.brkTarget) { anim.brk = step(anim.brk, anim.brkTarget, dt * (anim.brkTarget > anim.brk ? 1.05 : 3.2) * rate); busy = true; }
    render();
    if (!busy) loop.stop();
  });
  function step(v, target, d) { return v < target ? Math.min(target, v + d) : Math.max(target, v - d); }
  function kick() {
    if (K.reducedMotion && !anim.pulling) { anim.m = anim.mTarget; anim.brk = anim.brkTarget; render(); return; }
    loop.start();
    render();
  }
  function togglePull() {
    if (anim.pulling) { stopPull(); return; }
    if (st.r >= 1.99) setR(0.3, true);
    anim.pulling = true;
    btnPull.innerHTML = 'Pause';
    loop.start();
  }
  function stopPull() { if (!anim.pulling) return; anim.pulling = false; btnPull.innerHTML = 'Pull apart'; }
  /** A change of r made by the user (slider, drag, click) also pauses "Pull apart". */
  function userSetR(v) { stopPull(); setR(v); }
  function setR(v, fromAnim) {
    st.r = Math.max(0.05, Math.min(2.0, v));
    slR.set(st.r, true);
    updateTargets();
    updateReadouts();
    updateMarker();
    if (!fromAnim) kick();
  }

  /* ---------------------------------------------------------------- canvas */
  var view = { s: 100, cx: 0, cy: 0 };
  function W2S(p) { return [view.cx + p[0] * view.s, view.cy - p[1] * view.s]; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function render() {
    var ctx = cv.ctx, w = cv.width, h = cv.height, c = col;
    if (!w || !h) return;
    cv.clear();
    view.s = Math.min(w / 2.75, h / 1.55);
    view.cx = w / 2; view.cy = h * 0.47;
    var a = st.r / 2, m = anim.m, b = anim.brk;
    var tauMain = m;      // QCD lines are always confined (a compact bag at short distance, a tube at large r)
    var lineCol = function (t) { return [mixc(c.ink2, c.red, t), mixc(c.ink2, c.antired, t)]; };

    // ---- configuration: one string (b < 0.38) or two mesons (b >= 0.38)
    var SNAP = 0.38;
    var pairs, newPair = null;
    if (b < SNAP) {
      pairs = [{ x1: -a, x2: a, tau: tauMain, pinch: easeInOut(b / SNAP) }];
    } else {
      var u = easeInOut((b - SNAP) / (1 - SNAP));
      var d = Math.min(DMES, a * 0.9);
      var xL = -0.03 + (-a + d + 0.03) * u, xR = -xL;
      pairs = [{ x1: -a, x2: xL, tau: m, pinch: 0 }, { x1: xR, x2: a, tau: m, pinch: 0 }];
      newPair = { xL: xL, xR: xR, u: u };
    }

    // ---- glow: energy density of the flux tube (schematic)
    pairs.forEach(function (P) {
      var gA = P.tau;
      if (gA <= 0.01) return;
      var x1 = W2S([P.x1, 0])[0], x2 = W2S([P.x2, 0])[0], rr = HT * view.s * 1.05;
      var pinchK = 1 - 0.85 * P.pinch;
      var OFF = 4000, dpr = cv.dpr || 1;
      ctx.save();
      ctx.shadowColor = K.alpha(c.accent, (c.dark ? 0.42 : 0.3) * gA);
      ctx.shadowBlur = 16 * dpr;
      ctx.shadowOffsetX = OFF * dpr;
      ctx.fillStyle = '#000';
      // capsule from x1 to x2 (pinched in the middle while the string breaks), drawn off-screen; only its shadow shows
      ctx.beginPath();
      var steps = 36, i, xx, half;
      for (i = 0; i <= steps; i++) {
        xx = x1 + (x2 - x1) * i / steps;
        half = rr * (P.pinch > 0 ? 1 - (1 - pinchK) * Math.exp(-Math.pow((xx - (x1 + x2) / 2) / (0.16 * view.s), 2) / 2) : 1);
        if (i) ctx.lineTo(xx - OFF, view.cy - half); else ctx.moveTo(xx - OFF, view.cy - half);
      }
      ctx.arc(x2 - OFF, view.cy, rr, -PI / 2, PI / 2);
      for (i = steps; i >= 0; i--) {
        xx = x1 + (x2 - x1) * i / steps;
        half = rr * (P.pinch > 0 ? 1 - (1 - pinchK) * Math.exp(-Math.pow((xx - (x1 + x2) / 2) / (0.16 * view.s), 2) / 2) : 1);
        ctx.lineTo(xx - OFF, view.cy + half);
      }
      ctx.arc(x1 - OFF, view.cy, rr, PI / 2, 3 * PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // ---- field lines
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    pairs.forEach(function (P) {
      var lines = pairLines(P.x1, P.x2, P.tau, P.pinch);
      var A = W2S([P.x1, 0]), B = W2S([P.x2, 0]);
      var cols = lineCol(m);
      var gr = ctx.createLinearGradient(A[0], 0, B[0] + 0.001, 0);
      gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.35;
      ctx.globalAlpha = c.dark ? 0.9 : 0.85;
      lines.forEach(function (Ln) {
        ctx.beginPath();
        for (var i = 0; i < Ln.pts.length; i++) {
          var S = W2S(Ln.pts[i]);
          if (i) ctx.lineTo(S[0], S[1]); else ctx.moveTo(S[0], S[1]);
        }
        ctx.stroke();
      });
      // arrowheads where each line crosses the pair's bisector (direction: from q to qbar);
      // faded out as the lines are squeezed into the tube, where they would overlap
      ctx.globalAlpha = Math.max(0, 1 - 2.2 * P.tau);
      ctx.fillStyle = c.ink2;
      if (ctx.globalAlpha > 0.02) lines.forEach(function (Ln) {
        var S = W2S(Ln.mid);
        if (S[0] < 4 || S[0] > w - 4 || S[1] < 4 || S[1] > h - 4) return;
        ctx.beginPath(); ctx.moveTo(S[0] + 4.5, S[1]); ctx.lineTo(S[0] - 3, S[1] - 3.2); ctx.lineTo(S[0] - 3, S[1] + 3.2); ctx.closePath(); ctx.fill();
      });
    });
    ctx.globalAlpha = 1;

    // ---- snap flash
    if (b > SNAP * 0.75 && b < SNAP + 0.3) {
      var fl = 1 - Math.abs(b - SNAP) / 0.3;
      var O = W2S([0, 0]), R = 26 + 30 * (b - SNAP * 0.75);
      var fg = ctx.createRadialGradient(O[0], O[1], 0, O[0], O[1], R);
      fg.addColorStop(0, K.alpha(c.accent, 0.5 * fl));
      fg.addColorStop(1, K.alpha(c.accent, 0));
      ctx.fillStyle = fg; ctx.fillRect(O[0] - R, O[1] - R, 2 * R, 2 * R);
    }

    // ---- dimension line for r (hidden while the string is broken)
    var yd = -(HT + 0.3);
    var dimA = W2S([-a, yd]), dimB = W2S([a, yd]);
    var showDim = st.r > 0.12;
    ctx.strokeStyle = c.ink2; ctx.lineWidth = 1;
    if (showDim) {
      ctx.beginPath();
      ctx.moveTo(dimA[0], dimA[1]); ctx.lineTo(dimB[0], dimB[1]);
      ctx.moveTo(dimA[0], dimA[1] - 5); ctx.lineTo(dimA[0], dimA[1] + 5);
      ctx.moveTo(dimB[0], dimB[1] - 5); ctx.lineTo(dimB[0], dimB[1] + 5);
      ctx.stroke();
    }
    // ---- tube-width marker
    var showW = tauMain > 0.85 && b < 0.05 && st.r > 0.75;
    var wx = view.cx;
    if (showW) {
      var t1 = view.cy - HT * view.s, t2 = view.cy + HT * view.s;
      ctx.save();
      ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(wx, t1 - 9); ctx.lineTo(wx, t2 + 9);
      ctx.moveTo(wx - 5, t1); ctx.lineTo(wx + 5, t1); ctx.moveTo(wx - 5, t2); ctx.lineTo(wx + 5, t2);
      ctx.stroke();
      ctx.restore();
    }
    // ---- scale bar
    var sbx = 14, sby = h - 16, sbl = 0.5 * view.s;
    ctx.beginPath(); ctx.moveTo(sbx, sby); ctx.lineTo(sbx + sbl, sby);
    ctx.moveTo(sbx, sby - 4); ctx.lineTo(sbx, sby + 4); ctx.moveTo(sbx + sbl, sby - 4); ctx.lineTo(sbx + sbl, sby + 4);
    ctx.stroke();

    // ---- charges
    function charge(x, color, rad, alpha) {
      var S = W2S([x, 0]);
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.beginPath(); ctx.arc(S[0], S[1], rad + 2, 0, 2 * PI); ctx.fillStyle = c.surface; ctx.fill();
      ctx.beginPath(); ctx.arc(S[0], S[1], rad, 0, 2 * PI); ctx.fillStyle = color; ctx.fill();
      ctx.globalAlpha = 1;
      return S;
    }
    var Sq = charge(-a, c.red, 8.5), Sqb = charge(a, c.antired, 8.5);
    var Sqp = null, Sqbp = null;
    if (newPair) {
      var al = Math.min(1, newPair.u * 3 + 0.2);
      Sqbp = charge(newPair.xL, c.antired, 6.5, al);
      Sqp = charge(newPair.xR, c.red, 6.5, al);
    }

    // ---- overlay labels
    var lift = 22;
    place(L.q, Sq[0], Sq[1] - lift, 1);
    place(L.qb, Sqb[0], Sqb[1] - lift, 1);
    if (st.r < 0.25) { L.q.style.left = (Sq[0] - 12) + 'px'; L.qb.style.left = (Sqb[0] + 12) + 'px'; }
    if (newPair) {
      var al2 = Math.min(1, newPair.u * 2);
      place(L.qbp, Sqbp[0], Sqbp[1] - lift + 2, al2);
      place(L.qp, Sqp[0], Sqp[1] - lift + 2, al2);
      var mesA = Math.max(0, (newPair.u - 0.6) / 0.4);
      var my = W2S([0, -(HT + 0.12)])[1];
      place(L.m1, (Sq[0] + Sqbp[0]) / 2, my, mesA);
      place(L.m2, (Sqp[0] + Sqb[0]) / 2, my, mesA);
    } else { [L.qp, L.qbp, L.m1, L.m2].forEach(function (n) { n.style.opacity = '0'; }); }
    setHTML(L.r, K.tex('r=') + ' ' + num(st.r.toFixed(2) + ' fm'), 'r' + st.r.toFixed(2));
    place(L.r, (dimA[0] + dimB[0]) / 2, dimA[1] + 14, showDim ? 1 : 0);
    place(L.w, wx, view.cy - HT * view.s - 22, showW ? 1 : 0);
    L.w.style.transform = 'translate(-50%,-50%)';
    place(L.scale, sbx + sbl / 2, sby - 11, 1);
    L.tag.style.left = '12px'; L.tag.style.top = '10px';
    var tagKey = m > 0.5 ? (b >= SNAP ? 'brk' : 'tube') : 'dip';
    if (L.tag.__k !== tagKey) {
      L.tag.__k = tagKey;
      L.tag.innerHTML = tagKey === 'brk' ? 'String broken: a light ' + K.tex("q'\\bar q'") + ' pair from the vacuum, two colour-singlet mesons'
        : tagKey === 'tube' ? 'QCD: gluon self-interaction squeezes the colour field into a tube; energy ' + K.tex('\\approx\\sigma r')
          : 'QED-like: the field spreads through all of space; energy ' + K.tex('\\propto -1/r');
    }
    place(L.hint, w - 10, h - 22, 1);
    L.hint.style.transform = 'translate(-100%,0)';
  }
  function place(n, x, y, op) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.opacity = String(op); }
  function setHTML(n, html, key) { if (n.__k !== key) { n.__k = key; n.innerHTML = html; } }

  /* ----------------------------------------------------------------- chart */
  function clab(html, x, y, style) {
    var n = K.el('div', { html: html });
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (style) css(n, style);
    C.labels.appendChild(n); chartLabels.push(n);
    return n;
  }
  function makeLegend(box, items) {
    box.innerHTML = '';
    var Lg = K.el('div');
    css(Lg, { display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', lineHeight: '1.3' });
    items.forEach(function (it) {
      var sw = K.svg('svg', { width: 20, height: 10, viewBox: '0 0 20 10' });
      css(sw, { flex: 'none', display: 'block', width: '20px', height: '10px' });
      K.svg('line', { x1: 1, x2: 19, y1: 5, y2: 5, stroke: it.color, 'stroke-width': 2.2, 'stroke-dasharray': it.dash || null, 'stroke-linecap': it.dash === '0.1 4' ? 'round' : 'butt' }, sw);
      var item = K.el('div');
      css(item, { display: 'inline-flex', alignItems: 'center', gap: '6px' });
      item.appendChild(sw);
      item.appendChild(K.el('div', { html: K.rich(it.label) }));
      Lg.appendChild(item);
    });
    box.appendChild(Lg);
  }
  function drawChart() {
    var c = col;
    while (gC.firstChild) gC.removeChild(gC.firstChild);
    while (gO.firstChild) gO.removeChild(gO.firstChild);
    chartLabels.forEach(function (n) { n.remove(); }); chartLabels = [];
    var X = C.x, Y = C.y, s1 = c.series[0], s2 = c.series[1];
    // zero line
    K.svg('line', { x1: C.margin.l, x2: C.w - C.margin.r, y1: Y(0), y2: Y(0), stroke: c.axis, 'stroke-width': 1 }, gC);
    // r_b
    var xb = X(st.rb);
    K.svg('line', { x1: xb, x2: xb, y1: C.margin.t, y2: C.h - C.margin.b, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gC);
    clab(K.tex('r_b'), xb + 4, C.margin.t + 10, { color: c.ink2, fontSize: '.76rem', transform: 'translate(0,-50%)' });
    var rs = K.linspace(0.02, 2.05, 400);
    var corn = rs.map(function (r) { return [r, Vcorn(r)]; }), coul = rs.map(function (r) { return [r, Vcoul(r)]; });
    var yClamp = function (v) { return Y(Math.max(-8, Math.min(8, v))); };
    K.svg('path', { d: K.path(coul, X, yClamp), fill: 'none', stroke: s2, 'stroke-width': 2, 'stroke-dasharray': '6 4', 'stroke-linejoin': 'round' }, gC);
    K.svg('path', { d: K.path(corn, X, yClamp), fill: 'none', stroke: s1, 'stroke-width': 2.4, 'stroke-linejoin': 'round', opacity: 1 }, gC);
    var Vb = Vcorn(st.rb);
    K.svg('line', { x1: xb, x2: X(2.05), y1: Y(Vb), y2: Y(Vb), stroke: s1, 'stroke-width': 2.6, 'stroke-dasharray': '0.1 5', 'stroke-linecap': 'round' }, gC);
    // current-r marker (persistent elements, updated by updateMarker)
    mk.line = K.svg('line', { y1: C.margin.t, y2: C.h - C.margin.b, stroke: c.ink, 'stroke-width': 1, opacity: 0.35 }, gO);
    mk.dot = K.svg('circle', { r: 5.5, stroke: c.surface, 'stroke-width': 2 }, gO);
    mk.lab = clab(K.tex('V=') + ' <span class="cf-val"></span>', 0, 0, { fontSize: '.74rem', background: K.alpha(c.surface, 0.85), padding: '0 3px', borderRadius: '3px' });
    mk.val = mk.lab.querySelector('.cf-val');
    updateMarker();
    makeLegend(legendBox, [
      { label: 'Cornell $V(r)$', color: s1 },
      { label: 'Coulomb part $-\\tfrac43\\alpha_s\\hbar c/r$', color: s2, dash: '6 4' },
      { label: 'broken string: two mesons (schematic)', color: s1, dash: '0.1 4' }
    ]);
  }
  var mk = {};
  function updateMarker() {
    if (!mk.line) return;
    var c = col, cur = current(), xr = C.x(st.r);
    K.attrs(mk.line, { x1: xr, x2: xr });
    var inside = cur.V >= C.yAxis.min && cur.V <= C.yAxis.max;
    var yr = C.y(Math.max(C.yAxis.min, Math.min(C.yAxis.max, cur.V)));
    K.attrs(mk.dot, { cx: xr, cy: yr, fill: cur.color === 'coul' ? c.series[1] : c.series[0], visibility: inside ? 'visible' : 'hidden' });
    var txt = cur.V.toFixed(2) + ' GeV';
    mk.val.innerHTML = num(txt);
    if (mk.len !== txt.length || !mk.w) { mk.len = txt.length; mk.w = mk.lab.offsetWidth; mk.h = mk.lab.offsetHeight; }   // measure only when the width can change
    // candidate label boxes (left, top) beside the marker, in order of preference for the local shape of the
    // curves; the first one that stays inside the plot and clear of all three curves wins
    var w = mk.w || 84, h = mk.h || 18, g = 9;
    var Lx = xr - g - w, Rx = xr + g, Cx = xr - w / 2, Ay = yr - 7 - h, By = yr + 7, By2 = yr + 24;
    var cands = cur.broken ? [[Rx, By], [Lx, By], [Rx, By2], [Lx, By2], [Rx, Ay], [Lx, Ay], [Cx, By2]]
      : st.mode === 'dipole' ? [[Rx, By], [Lx, Ay], [Rx, Ay], [Lx, By], [Rx, By2], [Cx, Ay - 8]]
        : [[Lx, Ay], [Rx, By], [Rx, Ay], [Lx, By], [Rx, By2], [Cx, Ay - 8], [Cx, By2]];
    var best = cands[0];
    for (var i = 0; i < cands.length; i++) if (labelFits(cands[i][0], cands[i][1], w, h)) { best = cands[i]; break; }
    mk.lab.style.left = best[0] + 'px';
    mk.lab.style.top = best[1] + 'px';
    mk.lab.style.transform = 'none';
  }
  /** Is a label box (px) inside the plot and clear of the Cornell curve, its Coulomb part and the broken-string line? */
  function labelFits(x0, y0, w, h) {
    var x1 = x0 + w, y1 = y0 + h, pad = 3;
    if (x0 < C.margin.l + 2 || x1 > C.w - C.margin.r - 2 || y0 < C.margin.t || y1 > C.h - C.margin.b - 2) return false;
    var Vb = Vcorn(st.rb), prev = [null, null, null];
    for (var k = 0; k <= 20; k++) {
      var r = C.xInv(x0 + (x1 - x0) * k / 20);
      if (!(r > 0.015)) continue;
      var ys = [C.y(Vcorn(r)), C.y(Vcoul(r)), r > st.rb ? C.y(Vb) : null];
      for (var j = 0; j < 3; j++) {
        if (ys[j] == null) { prev[j] = null; continue; }
        var side = ys[j] < y0 - pad ? -1 : ys[j] > y1 + pad ? 1 : 0;
        if (side === 0 || (prev[j] != null && prev[j] !== side)) return false;   // inside, or crossing between samples
        prev[j] = side;
      }
    }
    return true;
  }
  function current() {
    if (st.mode === 'dipole') return { V: Vcoul(st.r), F: Fcoul(st.r), color: 'coul' };
    if (broken()) return { V: Vcorn(st.rb), F: 0, color: 'corn', broken: true };
    return { V: Vcorn(st.r), F: Fcorn(st.r), color: 'corn' };
  }
  /** Three significant figures with trailing zeros kept (1.60×10^5, 16.0, 0.322). */
  function sig3(v) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(v)));
    if (e >= 5) {
      var m = (v / Math.pow(10, e)).toFixed(2);
      if (+m >= 10) { e += 1; m = (v / Math.pow(10, e)).toFixed(2); }
      return m + '×10<sup>' + e + '</sup>';
    }
    if (e >= 2) { var q = Math.pow(10, e - 2); return String(Math.round(v / q) * q); }
    return v.toFixed(2 - e);
  }
  function updateReadouts() {
    var cur = current();
    // short values: the readout column is narrow when the panel shows four groups side by side
    ro.set('kind', st.mode === 'dipole' ? 'Coulomb' : 'Cornell');
    ro.set('V', num(cur.V.toFixed(3) + ' GeV'));
    ro.set('F', num(cur.F.toFixed(3) + ' GeV/fm'));
    var N = cur.F * GEVFM_N;
    ro.set('FN', num(cur.F > 0 ? sig3(N) + ' N' : '0'));
    ro.set('FT', num(cur.F > 0 ? sig3(N / TF) + ' t' : '0'));
    ro.set('state', st.mode === 'dipole' ? 'dipole field' : (cur.broken ? '<b>two mesons</b>' : (st.r < 0.3 ? 'Coulombic core' : 'flux tube')));
    var sg = sigmaFm();
    ro2.set('sig', num(sg.toFixed(3) + ' GeV/fm'));
    ro2.set('sigN', num(sig3(sg * GEVFM_N) + ' N'));
    ro2.set('sigT', num(sig3(sg * GEVFM_N / TF) + ' t'));
    var r0 = sommer();
    ro2.set('r0', isFinite(r0) ? num(r0.toFixed(3) + ' fm') : '—');
    modeHint.innerHTML = K.rich(st.mode === 'dipole'
      ? 'Abelian picture: the force falls off as $1/r^2$ and the pair can be separated with finite energy.'
      : 'Non-abelian picture: beyond $\\sim0.5$ fm the force tends to the constant $\\sigma\\approx1$ GeV/fm.');
  }

  /* ---------------------------------------------------------- interaction */
  // Drag a quark on the canvas. The canvas keeps touch-action: pan-y (set above), so a vertical swipe
  // scrolls the page; the drag only needs horizontal motion. Touch and pen drags start once the gesture
  // is clearly sideways, so the first few moves of a scroll never nudge r; mouse drags start at once.
  // The grabbed charge keeps its offset from the pointer (no jump when it is grabbed off-centre).
  var drag = null;
  function canvasX(e) { var r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  /** -1 near the quark, +1 near the antiquark, 0 elsewhere. */
  function nearCharge(p) {
    var a = st.r / 2, A = W2S([-a, 0]), B = W2S([a, 0]);
    var dA = Math.hypot(p[0] - A[0], p[1] - A[1]), dB = Math.hypot(p[0] - B[0], p[1] - B[1]);
    if (Math.min(dA, dB) >= 26) return 0;
    return dA < dB ? -1 : 1;
  }
  function sideways(d, p) {
    if (d.active) return true;
    var dx = Math.abs(p[0] - d.x0), dy = Math.abs(p[1] - d.y0);
    if (dx >= 6 && dx >= dy) d.active = true;
    return d.active;
  }
  cv.canvas.addEventListener('pointerdown', function (e) {
    var p = canvasX(e), side = nearCharge(p);
    if (!side) return;
    drag = { id: e.pointerId, side: side, off: p[0] - W2S([side * st.r / 2, 0])[0], x0: p[0], y0: p[1], active: e.pointerType === 'mouse' };
    try { cv.canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or stale pointer */ }
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  cv.canvas.addEventListener('pointermove', function (e) {
    var p = canvasX(e);
    if (!drag || e.pointerId !== drag.id) { if (e.pointerType === 'mouse') cv.canvas.style.cursor = nearCharge(p) ? 'ew-resize' : 'default'; return; }
    if (!sideways(drag, p)) return;
    var xw = (p[0] - drag.off - view.cx) / view.s;      // new position of the grabbed charge
    userSetR(Math.round(2 * drag.side * xw * 100) / 100);
  });
  function endDrag() { drag = null; }
  cv.canvas.addEventListener('pointerup', endDrag);
  cv.canvas.addEventListener('pointercancel', endDrag);   // the browser took the gesture over (page scroll)

  // chart: hover crosshair; click (or tap) to set r, drag sideways to scrub it
  var chartDrag = null;
  function chartR(e) {
    var px = e.clientX - C.svg.getBoundingClientRect().left;
    return Math.round(Math.max(0.05, Math.min(2.0, C.xInv(px))) * 100) / 100;
  }
  function chartMove(e) {
    var rct = C.svg.getBoundingClientRect(), px = e.clientX - rct.left;
    if (px < C.margin.l || px > C.w - C.margin.r) { ctip.hide(); hv.setAttribute('visibility', 'hidden'); return; }
    var r = Math.max(0.05, Math.min(2.0, C.xInv(px)));
    if (chartDrag && e.pointerId === chartDrag.id && sideways(chartDrag, [e.clientX, e.clientY])) userSetR(chartR(e));
    K.attrs(hv, { x1: C.x(r), x2: C.x(r), y1: C.margin.t, y2: C.h - C.margin.b, stroke: col.axis, visibility: 'visible' });
    var html = K.tex('r=') + ' ' + num(r.toFixed(2) + ' fm') +
      '<br>Cornell ' + num(Vcorn(r).toFixed(3) + ' GeV') +
      '<br>Coulomb part ' + num(Vcoul(r).toFixed(3) + ' GeV') +
      (r > st.rb ? '<br>broken string ' + num(Vcorn(st.rb).toFixed(3) + ' GeV') : '');
    var vy = Math.max(C.yAxis.min, Math.min(C.yAxis.max, Vcorn(r)));
    ctip.show(html, C.x(r), C.y(vy));
  }
  function hideChartTip() { ctip.hide(); hv.setAttribute('visibility', 'hidden'); }
  C.svg.addEventListener('pointerdown', function (e) {
    var px = e.clientX - C.svg.getBoundingClientRect().left;
    if (px < C.margin.l || px > C.w - C.margin.r) return;
    chartDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, active: e.pointerType === 'mouse' };
    try { C.svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    chartMove(e);
  });
  C.svg.addEventListener('pointermove', chartMove);
  C.svg.addEventListener('pointerup', function (e) {
    // a touch tap (no sideways drag) sets r where the finger was lifted
    if (chartDrag && e.pointerId === chartDrag.id && !chartDrag.active) userSetR(chartR(e));
    chartDrag = null;
  });
  // the browser took the gesture over (vertical swipe = page scroll): change nothing, drop the crosshair
  C.svg.addEventListener('pointercancel', function () { chartDrag = null; hideChartTip(); });
  C.svg.addEventListener('pointerleave', function (e) { if (!chartDrag && e.pointerType !== 'touch') hideChartTip(); });
  // touch: tooltips stay up after a tap (pointerleave is ignored), so any press outside the chart closes it
  function onDocDown(e) { if (!C.svg.contains(e.target)) hideChartTip(); }
  document.addEventListener('pointerdown', onDocDown, true);

  /* --------------------------------------------------------------- layout */
  var last = '';
  function layout(force) {
    var wl = cbox.clientWidth, wr = rightCol.clientWidth;
    if (wl < 10) return;
    var side = leftCol.offsetTop === rightCol.offsetTop;
    var h = side ? Math.round(Math.max(280, Math.min(400, wl * 0.74))) : Math.round(Math.max(220, Math.min(330, wl * 0.62)));
    var h2 = side ? h - 2 : Math.round(Math.max(270, Math.min(340, wr * 0.75)));
    var key = wl + 'x' + wr + 'x' + h + 'x' + h2;
    if (!force && key === last) return;
    last = key;
    copt.height = h; cv.layout();
    copts2.height = h2; C.redraw();
    render();
  }
  function resetAll() {
    stopPull();
    hideChartTip();
    st = Object.assign({}, DEF);
    segMode.set(st.mode, true);
    slR.set(st.r, true); slRb.set(st.rb, true); slA.set(st.as, true); slS.set(st.ss, true);
    anim.mTarget = 1; updateTargets(); kick();
    updateReadouts(); drawChart();
  }

  cv.onResize(function () { render(); });
  var offTheme = K.onTheme(function () { col = K.colors(el); render(); drawChart(); });
  var ro0 = null, raf = 0;
  if (window.ResizeObserver) {
    ro0 = new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { layout(false); }); });
    ro0.observe(row);
  }
  updateReadouts();
  layout(true);
  drawChart();
  render();
  return { destroy: function () { loop.destroy(); if (ro0) ro0.disconnect(); offTheme(); document.removeEventListener('pointerdown', onDocDown, true); } };
});
