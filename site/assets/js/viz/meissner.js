/*
 * meissner — The photon mass inside a superconductor (Higgs §4).
 *
 * Tab 1 "Meissner effect": superconducting half-space x > 0 in an applied field B0 parallel to the
 * surface. London: ∇²B = B/λ_L²  ⇒  B(x) = B0 e^{−x/λ_L} (x > 0); a normal (non-magnetic) metal
 * lets the field through, B = B0. Field lines are drawn with equal flux between neighbours, so their
 * density is ∝ B(x). Interior lines are counted from the deep interior, x_k = λ ln(λ/((k − ½)δ)),
 * so that when λ_eff shrinks (cooling below T_c) they stream out through the surface: flux expulsion.
 * Effective photon mass m_γ = ħc/λ_L with ħc = 197.327 eV nm.
 *
 * Tab 2 "Range of a force": static potential of a massive mediator V(r) ∝ e^{−mr}/r compared with the
 * Coulomb 1/r (log–log), r in fm, ħc = 0.197327 GeV fm; marker at ħc/m_W = 2.46×10⁻³ fm.
 */
VizKit.register('meissner', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var explorer = opts.track === 'explorer';

  /* ---------------------------------------------------------------- constants (docs/CONSTANTS.md) */
  var HBARC = 197.327;            // eV·nm  (= MeV·fm)
  var HBARC_GEV_FM = 0.197327;    // GeV·fm
  var MW = 80.3625, MZ = 91.1879, MH = 125.1, MPI = 0.13957;   // GeV
  var ME_EV = 0.51099895e6;       // eV
  var MATERIALS = [
    { id: 'Al', label: 'Al', lam: 16 }, { id: 'Pb', label: 'Pb', lam: 37 },
    { id: 'Nb', label: 'Nb', lam: 39 }, { id: 'YBCO', label: 'YBCO', lam: 150 }
  ];
  var LMIN = 10, LMAX = 500;      // nm (slider range)
  var XMIN = -80, XMAX = 320;     // nm (schematic and chart share this x scale)
  var DELTA = 8;                  // nm of vacuum between neighbouring field lines (one flux unit); adapted to the width
  var ML = 52, MR = 14;           // horizontal margins shared by the schematic and the chart
  var LBIG = 1e6;                 // nm: λ_eff of the normal state in the morph (effectively ∞)
  var MMIN = 0.02, MMAX = 1000;   // GeV (mediator-mass slider)
  var RMIN = 1e-4, RMAX = 10;     // fm

  var st = { tab: 'meissner', sc: true, lam: 39, s: 1, log: false, m: MW };

  /* ---------------------------------------------------------------- frame */
  var f = K.frame(el, { title: 'Screening and the range of a force', subtitle: 'Meissner effect: the photon acquires a mass inside a superconductor', layout: 'side' });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var top = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px', padding: '2px 4px 10px' } });
  f.stage.appendChild(top);
  var tabs = K.segmented({ parent: top, ariaLabel: 'View', value: st.tab, options: [
    { value: 'meissner', label: 'Meissner effect' }, { value: 'range', label: 'Range of a force' }], onChange: function (v) { st.tab = v; showTab(); } });
  var tabHint = K.el('div', { class: 'vk-hint', style: { flex: '1 1 260px' } });
  top.appendChild(tabHint);

  // --- tab 1 visuals: field-line schematic stacked above the B(x) chart, sharing the x scale
  var t1 = K.el('div', { style: { display: 'block' } });
  f.stage.appendChild(t1);
  var schemBox = K.el('div', { style: { position: 'relative' } });
  var chartBox = K.el('div', { style: { position: 'relative' } });
  t1.appendChild(schemBox); t1.appendChild(chartBox);
  var cv = K.canvas(schemBox, { height: 236 });
  var lab = K.el('div', { class: 'vk-label-layer' });
  schemBox.appendChild(lab);

  // --- tab 2 visuals
  var t2 = K.el('div', { style: { display: 'none', position: 'relative' } });
  f.stage.appendChild(t2);

  /* ---------------------------------------------------------------- panel (tab 1) */
  var p1 = K.el('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
  f.panel.appendChild(p1);
  var g1 = K.group(p1, 'Material');
  var segState = K.segmented({ parent: g1, ariaLabel: 'State of the metal', value: 'sc', options: [
    { value: 'sc', label: 'Superconductor' }, { value: 'normal', label: 'Normal metal' }],
    onChange: function (v) { setState(v === 'sc'); } });
  var presetRow = K.el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' } });
  g1.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Typical values of $\\lambda_L$ [nm]:') }));
  g1.appendChild(presetRow);
  var presetBtns = MATERIALS.map(function (m) {
    return K.button({ parent: presetRow, label: m.label + ' ≈ ' + m.lam, title: m.label + ': λ_L ≈ ' + m.lam + ' nm', onClick: function () { setLam(m.lam); } });
  });
  var g2 = K.group(p1, 'Penetration depth');
  function lamFromS(s) { return LMIN * Math.pow(LMAX / LMIN, s); }
  function sFromLam(l) { return Math.log(l / LMIN) / Math.log(LMAX / LMIN); }
  var sLam = K.slider({ parent: g2, label: 'London depth $\\lambda_L$', min: 0, max: 1, step: 0.001, value: sFromLam(st.lam),
    format: function (s) { var l = lamFromS(s); return K.fmt(Math.abs(l - st.lam) / st.lam < 0.003 ? st.lam : l, 3) + ' nm'; },
    onInput: function (s) { st.lam = +lamFromS(s).toPrecision(4); afterLam(); } });
  K.checkbox({ parent: g2, label: 'Logarithmic $B$ axis', value: false, onChange: function (v) { st.log = v; setLogAxis(); drawChart(); } });
  var rrow = K.el('div', { class: 'vk-btns' }); g2.appendChild(rrow);
  K.button({ parent: rrow, label: 'Reset', onClick: reset });
  var ro1 = K.readout({ parent: p1, rows: [
    { key: 'penetration depth $\\lambda_L$', id: 'lam' },
    { key: 'photon mass $m_\\gamma^{\\rm eff}=\\hbar c/\\lambda_L$', id: 'mg' },
    { key: '$m_\\gamma^{\\rm eff}/m_e$', id: 'me' },
    { key: '$m_\\gamma^{\\rm eff}/m_W$', id: 'mw' },
    { key: '$B(\\lambda_L)/B_0$', id: 'be' }
  ] });
  var n1 = K.el('div', { style: { display: 'grid', gap: '6px', padding: '8px 6px 2px' } });
  t1.appendChild(n1);
  K.note(n1, 'London theory: inside the superconductor $\\nabla^2\\mathbf B=\\mathbf B/\\lambda_L^2$, the static field equation of a photon of mass <span style="white-space:nowrap">$m_\\gamma^{\\rm eff}=\\hbar/(\\lambda_L c)$,</span> so $B(x)=B_0e^{-x/\\lambda_L}$. The field is screened by a supercurrent $J_y\\propto e^{-x/\\lambda_L}$ flowing in the surface layer ($\\mu_0\\mathbf J=\\nabla\\times\\mathbf B$). Field lines are spaced so that their density is $\\propto B$.');
  K.note(n1, '$\\lambda_L$: typical low-temperature values (they depend on temperature, purity and orientation). $m_W=80.36\\GeV$; $\\hbar c=197.327\\eV\\,\\mathrm{nm}$.');

  /* ---------------------------------------------------------------- panel (tab 2) */
  var p2 = K.el('div', { style: { display: 'none', flexDirection: 'column', gap: '12px' } });
  f.panel.appendChild(p2);
  var g3 = K.group(p2, 'Mediator mass');
  function mFromS(s) { return MMIN * Math.pow(MMAX / MMIN, s); }
  function sFromM(m) { return Math.log(m / MMIN) / Math.log(MMAX / MMIN); }
  var sM = K.slider({ parent: g3, label: 'Mass $m$', min: 0, max: 1, step: 0.0005, value: sFromM(st.m),
    format: function (s) { var m = mFromS(s); return fmtMass(Math.abs(m - st.m) / st.m < 0.003 ? st.m : m); },
    onInput: function (s) { st.m = mFromS(s); drawRange(); } });
  var mRow = K.el('div', { class: 'vk-btns' });
  g3.appendChild(mRow);
  [['$\\pi^\\pm$', MPI], ['$W$', MW], ['$Z$', MZ], ['$h$', MH]].forEach(function (p) {
    K.button({ parent: mRow, label: p[0], title: fmtMass(p[1]).replace(/<[^>]+>/g, ''), onClick: function () { st.m = p[1]; sM.set(sFromM(p[1]), true); drawRange(); } });
  });
  var ro2 = K.readout({ parent: p2, rows: [
    { key: 'mass $m$', id: 'm' },
    { key: 'range $\\hbar c/m$', id: 'r' },
    { key: 'range in metres', id: 'rm' },
    { key: '$e^{-mr}$ at $r=1\\fm$', id: 'sup1' },
    { key: '$e^{-mr}$ at $r=10^{-3}\\fm$', id: 'sup3' }
  ] });
  var n2 = K.el('div', { style: { display: 'grid', gap: '6px', padding: '8px 6px 2px' } });
  t2.appendChild(n2);
  K.note(n2, 'Exchange of a boson of mass $m$ gives the static (Yukawa) potential $V(r)\\propto e^{-mr}/r$. It follows Coulomb’s $1/r$ for $r\\ll1/m$ and is cut off beyond the range $1/m$, which in ordinary units is $\\hbar/(mc)=\\hbar c/(mc^2)$. A massless photon gives $1/r$ at all distances.');
  K.note(n2, 'Marker: $\\hbar c/m_W=2.46\\times10^{-3}\\fm$, the range of the weak force. $\\hbar c=0.197327\\GeV\\,\\mathrm{fm}$; masses from PDG.');

  function fmtMass(m) {
    if (m >= 1) return K.fmt(m, 4) + ' GeV';
    return K.fmt(m * 1000, 4) + ' MeV';
  }

  /* ---------------------------------------------------------------- colours */
  var C = null;
  function readColors() { C = K.colors(el); }

  /* ---------------------------------------------------------------- physics */
  function lamEff() { return st.s >= 1 ? st.lam : st.lam * Math.pow(LBIG / st.lam, 1 - st.s); }
  function Bratio(x, lam) { if (x <= 0) return 1; return Math.exp(-x / lam); }

  /* ---------------------------------------------------------------- schematic */
  var labels = {};
  function mkLab(key, html, style) {
    var n = K.el('div', { html: K.rich(html) });
    n.style.lineHeight = '1.25';
    if (style) Object.assign(n.style, style);
    lab.appendChild(n);
    labels[key] = n;
    return n;
  }
  mkLab('vac', 'vacuum', { fontSize: '.78rem', fontWeight: '650' });
  mkLab('mat', 'superconductor', { fontSize: '.78rem', fontWeight: '650' });
  mkLab('B0', '$\\mathbf B_0$', { fontSize: '.9rem' });
  mkLab('lam', '$\\lambda_L$', { fontSize: '.82rem', padding: '0 3px', borderRadius: '4px' });
  mkLab('J', 'screening current $J_y$ (into page)', { fontSize: '.72rem', padding: '1px 5px', borderRadius: '5px' });
  mkLab('xl', '$x$ [nm]', { fontSize: '.76rem' });
  mkLab('off', '', { fontSize: '.74rem', padding: '0 4px', borderRadius: '4px' });
  var tickLabs = [];
  function place(n, x, y, ax, ay) {
    n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px';
    n.style.transform = 'translate(' + (-100 * (ax == null ? 0.5 : ax)) + '%,' + (-100 * (ay == null ? 0.5 : ay)) + '%)';
  }
  var SM = { l: ML, r: MR, t: 30, b: 14 };
  var XTICKS = [-50, 0, 50, 100, 150, 200, 250, 300];
  function sx(x) { return SM.l + (x - XMIN) / (XMAX - XMIN) * (cv.width - SM.l - SM.r); }
  function drawSchematic() {
    var ctx = cv.ctx, w = cv.width, h = cv.height, c = C, i;
    cv.clear();
    var y0 = SM.t, y1 = h - SM.b, x0p = sx(0), lam = lamEff(), xr = sx(XMAX), xl = sx(XMIN);
    var hazeA = c.dark ? 0.24 : 0.14;
    // flux unit: keep neighbouring vacuum lines ≥ 6.5 px apart on narrow screens
    var ppn = (xr - xl) / (XMAX - XMIN), cand = [8, 10, 12, 15, 20];
    DELTA = cand[cand.length - 1];
    for (i = 0; i < cand.length; i++) if (cand[i] * ppn >= 6.5) { DELTA = cand[i]; break; }
    // material slab
    ctx.fillStyle = K.alpha(c.ink, c.dark ? 0.08 : 0.05);
    ctx.fillRect(x0p, y0 - 10, xr - x0p, y1 - y0 + 10);
    // field haze ∝ B(x) (extra gradient stops resolve thin layers)
    var gx = ctx.createLinearGradient(xl, 0, xr, 0), xs = [];
    for (i = 0; i <= 8; i++) xs.push(XMIN * (1 - i / 8));
    for (i = 1; i <= 48; i++) xs.push(Math.min(XMAX, 6 * lam * Math.pow(i / 48, 1.5)));
    for (i = 1; i <= 12; i++) xs.push(XMAX * i / 12);
    xs.sort(function (a, b) { return a - b; }).forEach(function (xv) { gx.addColorStop((xv - XMIN) / (XMAX - XMIN), K.alpha(c.series[0], hazeA * Bratio(xv, lam))); });
    ctx.fillStyle = gx;
    ctx.fillRect(xl, y0 - 10, xr - xl, y1 - y0 + 10);
    // surface x = 0
    ctx.strokeStyle = K.alpha(c.ink, 0.6); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0p, y0 - 10); ctx.lineTo(x0p, y1); ctx.stroke();
    // field lines (equal flux δ·B0 between neighbours): vacuum side uniform …
    var lines = [];
    for (var xv = -DELTA / 2; xv > XMIN; xv -= DELTA) lines.push(xv);
    // … interior counted from deep inside: x_k = λ ln(λ / ((k − ½)δ)), k = 1, 2, … while (k − ½)δ < λ
    var kLo = Math.max(1, Math.ceil(lam * Math.exp(-XMAX / lam) / DELTA + 0.5));
    var kHi = Math.floor(lam / DELTA + 0.5 - 1e-9);
    for (var k = kLo; k <= kHi; k++) { var xk = lam * Math.log(lam / ((k - 0.5) * DELTA)); if (xk > 0 && xk < XMAX) lines.push(xk); }
    ctx.lineCap = 'round';
    lines.forEach(function (xq, idx) {
      var px = sx(xq);
      ctx.strokeStyle = c.series[0]; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(px, y1); ctx.lineTo(px, y0 - 6); ctx.stroke();
      var ya = y0 + (y1 - y0) * (0.42 + 0.16 * ((idx % 3) - 1));     // staggered arrow heads (B points up)
      ctx.fillStyle = c.series[0];
      ctx.beginPath(); ctx.moveTo(px, ya - 5); ctx.lineTo(px - 3.3, ya + 2.5); ctx.lineTo(px + 3.3, ya + 2.5); ctx.closePath(); ctx.fill();
    });
    // screening supercurrent ⊗ (into the page), strength ∝ e^{−x/λ}
    var done = st.s > 0.98 && st.sc;
    var pxPerNm = (xr - xl) / (XMAX - XMIN), cols = [];
    if (done) {
      // equal current between columns (like the field lines): x_k = −λ ln(1 − (k − ½)/4), so column density ∝ J
      [0.5, 1.5, 2.5, 3.5].forEach(function (q) {
        var px = x0p + Math.max(6, -lam * Math.log(1 - q / 4) * pxPerNm);
        if (px < xr - 6 && (!cols.length || px - cols[cols.length - 1] >= 11)) cols.push(px);
      });
      var rr = 3.6;
      cols.forEach(function (px) {
        for (var py = y0 + 40; py < y1 - 40; py += 30) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = c.surface; ctx.strokeStyle = c.series[1]; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(px, py, rr + 0.6, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(px - rr * 0.6, py - rr * 0.6); ctx.lineTo(px + rr * 0.6, py + rr * 0.6);
          ctx.moveTo(px - rr * 0.6, py + rr * 0.6); ctx.lineTo(px + rr * 0.6, py - rr * 0.6); ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
    // λ_L dimension marker
    var showLam = done && st.lam < XMAX;
    if (showLam) {
      var pl = sx(st.lam), yd = y1 - 12;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = K.alpha(c.ink, 0.65); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pl, y0 - 6); ctx.lineTo(pl, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = c.ink; ctx.fillStyle = c.ink; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x0p + 1, yd); ctx.lineTo(pl - 1, yd); ctx.stroke();
      if (pl - x0p >= 12) [[x0p + 1, 1], [pl - 1, -1]].forEach(function (e) {
        ctx.beginPath(); ctx.moveTo(e[0], yd); ctx.lineTo(e[0] + 5 * e[1], yd - 3); ctx.lineTo(e[0] + 5 * e[1], yd + 3); ctx.closePath(); ctx.fill();
      });
    }
    // baseline with tick marks aligned to the chart below
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xl, y1 + 0.5); ctx.lineTo(xr, y1 + 0.5); ctx.stroke();
    XTICKS.forEach(function (t) { var px = sx(t); ctx.beginPath(); ctx.moveTo(px, y1); ctx.lineTo(px, y1 + 4); ctx.stroke(); });
    // labels
    labels.vac.style.color = c.ink2; labels.mat.style.color = c.ink2;
    place(labels.vac, (xl + x0p) / 2, y0 - 19, 0.5, 0.5);
    labels.mat.innerHTML = st.sc ? 'superconductor' : 'normal metal';
    place(labels.mat, (x0p + xr) / 2, y0 - 19, 0.5, 0.5);
    labels.B0.style.background = K.alpha(c.surface, 0.9); labels.B0.style.padding = '0 4px'; labels.B0.style.borderRadius = '4px';
    place(labels.B0, xl + 4, y0 + (y1 - y0) * 0.8, 0, 0.5);
    labels.lam.style.display = showLam ? '' : 'none';
    if (showLam) {
      var plx = sx(st.lam), wide = plx - x0p > 30;
      labels.lam.style.background = K.alpha(c.surface, 0.9);
      place(labels.lam, wide ? (x0p + plx) / 2 : plx + 5, y1 - 25, wide ? 0.5 : 0, 0.5);
    }
    labels.J.style.display = done ? '' : 'none';
    if (done) {
      labels.J.style.color = c.ink; labels.J.style.background = K.alpha(c.surface, 0.9);
      labels.J.style.boxShadow = 'inset 3px 0 0 ' + c.series[1];
      var jx = (cols.length ? cols[0] : x0p + 6) - 6;
      if (!labels.J._w) labels.J._w = labels.J.getBoundingClientRect().width;
      if (jx + labels.J._w > xr - 4) place(labels.J, xr - 4, y0 + 13, 1, 0.5); else place(labels.J, jx, y0 + 13, 0, 0.5);
    }
    labels.xl.style.display = 'none';
    var off = done && st.lam >= XMAX;
    labels.off.style.display = off ? '' : 'none';
    if (off) {
      labels.off.innerHTML = K.rich('$\\lambda_L=' + K.fmt(st.lam, 3) + '\\,\\mathrm{nm}$ (beyond the window) →');
      labels.off.style.color = c.ink; labels.off.style.background = K.alpha(c.surface, 0.9);
      place(labels.off, xr - 4, y1 - 14, 1, 0.5);
    }
  }

  /* ---------------------------------------------------------------- chart (tab 1) */
  var CH = K.chart(chartBox, {
    height: 250, margin: { t: 10, r: MR, b: 44, l: ML },
    x: { min: XMIN, max: XMAX, label: 'depth $x$ into the metal [nm]', ticks: XTICKS },
    y: { min: 0, max: 1.1, label: '$B(x)/B_0$', ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] },
    onResize: function () { drawChart(); }
  });
  var chG = K.svg('g', null, CH.plot), chO = K.svg('g', null, CH.overlay);
  var chLegend = mkLegend(chartBox);
  chLegend.style.margin = '0 0 2px ' + ML + 'px';
  var chTip = K.tooltip(chartBox);
  var chHair = K.svg('line', { visibility: 'hidden', 'stroke-width': 1 }, CH.overlay);
  var chDot = K.svg('circle', { r: 4.5, visibility: 'hidden', 'stroke-width': 2 }, CH.overlay);
  function chMove(e) {
    var r = CH.svg.getBoundingClientRect(), xv = CH.xInv(e.clientX - r.left);
    if (xv < XMIN || xv > XMAX) { hideTip(); return; }
    var b = Bratio(xv, lamEff());
    K.attrs(chHair, { x1: CH.x(xv), x2: CH.x(xv), y1: CH.margin.t, y2: CH.h - CH.margin.b, stroke: C.axis, visibility: 'visible' });
    var yb = Math.max(st.log ? 1e-3 : 0, b);
    K.attrs(chDot, { cx: CH.x(xv), cy: CH.y(yb), fill: C.series[0], stroke: C.surface, visibility: 'visible' });
    chTip.show(K.tex('x=' + xv.toFixed(1) + '\\,\\mathrm{nm}') + '<br>' + K.tex('B/B_0=' + (b < 1e-3 ? K.fmt(b, 3).replace(/<sup>/g, '^{').replace(/<\/sup>/g, '}').replace('×', '\\times').replace('−', '-') : b.toFixed(4))), CH.x(xv), CH.y(yb));
  }
  CH.svg.addEventListener('pointermove', chMove);
  // touch: a tap (no pointermove) shows the readout; it stays until the next tap elsewhere in the figure
  // (pointerleave fires right after a tap on touch screens, so it must not hide the tooltip there)
  CH.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') chMove(e); });
  CH.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideTip(); });
  function hideTip() { chTip.hide(); chHair.setAttribute('visibility', 'hidden'); chDot.setAttribute('visibility', 'hidden'); }
  function setLogAxis() {
    // one tick style on the log axis (the default formatter would mix 0.01 with 10⁻³)
    if (st.log) { CH.yAxis.log = true; CH.yAxis.min = 1e-3; CH.yAxis.max = 1.5; CH.yAxis.ticks = [1e-3, 1e-2, 0.1, 1]; CH.yAxis.format = function (v) { return v >= 1 ? '1' : '0.' + '000'.slice(0, Math.round(-Math.log10(v)) - 1) + '1'; }; }
    else { CH.yAxis.log = false; CH.yAxis.min = 0; CH.yAxis.max = 1.1; CH.yAxis.ticks = [0, 0.2, 0.4, 0.6, 0.8, 1]; CH.yAxis.format = null; }
    CH.redraw();
  }
  function mkLegend(parent) {
    var L = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: '.76rem', color: 'var(--chart-ink-2)', alignItems: 'center', pointerEvents: 'none' } });
    parent.appendChild(L);
    return L;
  }
  function fillLegend(L, items) {
    L.innerHTML = '';
    items.forEach(function (it) {
      var sw = K.el('i', { style: { display: 'inline-block', flex: '0 0 auto' } });
      if (it.kind === 'dot') Object.assign(sw.style, { width: '9px', height: '9px', borderRadius: '50%', background: it.color });
      else if (it.kind === 'dash') Object.assign(sw.style, { width: '16px', height: '0', borderTop: '2px dashed ' + it.color });
      else Object.assign(sw.style, { width: '16px', height: '3px', borderRadius: '2px', background: it.color });
      L.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, [sw, K.el('div', { html: K.rich(it.label) })]));
    });
  }
  function drawChart() {
    if (!C) return;
    chG.innerHTML = ''; chO.innerHTML = '';
    var c = C, lam = lamEff(), ymin = st.log ? 1e-3 : 0;
    // superconductor region
    K.svg('rect', { x: CH.x(0), y: CH.margin.t, width: CH.x(XMAX) - CH.x(0), height: CH.ih, fill: K.alpha(c.ink, c.dark ? 0.06 : 0.035) }, chG);
    K.svg('line', { x1: CH.x(0), x2: CH.x(0), y1: CH.margin.t, y2: CH.h - CH.margin.b, stroke: K.alpha(c.ink, 0.5), 'stroke-width': 1.2 }, chG);
    // normal-metal reference (B = B0)
    K.svg('line', { x1: CH.x(XMIN), x2: CH.x(XMAX), y1: CH.y(1), y2: CH.y(1), stroke: c.ink2, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, chG);
    // current curve (densely sampled near the surface)
    var pts = [[XMIN, 1], [0, 1]], n = 400;
    for (var i = 1; i <= n; i++) {
      var t = i / n, xv = Math.min(XMAX, XMAX * t * t);
      pts.push([xv, Math.max(ymin * 0.5, Bratio(xv, lam))]);
    }
    if (st.s > 0) {
      var area = 'M' + CH.x(XMIN).toFixed(2) + ',' + CH.y(ymin).toFixed(2) + K.path(pts, CH.x, CH.y).replace(/^M/, 'L') + 'L' + CH.x(XMAX).toFixed(2) + ',' + CH.y(ymin).toFixed(2) + 'Z';
      K.svg('path', { d: area, fill: K.alpha(c.series[0], 0.1), stroke: 'none' }, chG);
      K.svg('path', { d: K.path(pts, CH.x, CH.y), fill: 'none', stroke: c.series[0], 'stroke-width': 2, 'stroke-linejoin': 'round' }, chG);
    }
    var items = [];
    if (st.s > 0) items.push({ label: 'superconductor, $e^{-x/\\lambda_L}$', color: c.series[0] });
    items.push({ label: 'normal metal, $B=B_0$', color: c.ink2, kind: 'dash' });
    // 1/e marker at x = λ_L
    if (st.sc && st.s > 0.98 && st.lam <= XMAX) {
      var ex = CH.x(st.lam), ey = CH.y(Math.exp(-1));
      K.svg('line', { x1: ex, x2: ex, y1: ey, y2: CH.h - CH.margin.b, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, chO);
      K.svg('line', { x1: CH.x(0), x2: ex, y1: ey, y2: ey, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, chO);
      K.svg('circle', { cx: ex, cy: ey, r: 4.5, fill: c.series[0], stroke: c.surface, 'stroke-width': 2 }, chO);
      items.push({ label: '$B=B_0/e$ at $x=\\lambda_L$', color: c.series[0], kind: 'dot' });
    }
    fillLegend(chLegend, items);
  }

  /* ---------------------------------------------------------------- tab 2: range of a force */
  var RC = K.chart(t2, {
    aspect: 1.55, minHeight: 300, maxHeight: 460, margin: { t: 14, r: 18, b: 46, l: 62 },
    x: { min: RMIN, max: RMAX, log: true, label: '$r$ [fm]' },
    y: { min: 1e-3, max: 1e4, log: true, label: '$V(r)$ [arbitrary units]' },
    onResize: function () { drawRange(); }
  });
  var rG = K.svg('g', null, RC.plot), rO = K.svg('g', null, RC.overlay);
  var rLegend = mkLegend(t2);
  rLegend.style.margin = '0 0 2px 62px';
  t2.appendChild(n2);   // notes below the chart and its legend
  var rTip = K.tooltip(t2);
  var rHair = K.svg('line', { visibility: 'hidden', 'stroke-width': 1 }, RC.overlay);
  var rMarkLab = K.el('div', { html: K.rich('$\\hbar c/m_W$') });
  var rRangeLab = K.el('div', { html: K.rich('range $1/m$') });
  [rMarkLab, rRangeLab].forEach(function (n) { n.style.fontSize = '.74rem'; n.style.padding = '0 4px'; n.style.borderRadius = '4px'; RC.labels.appendChild(n); });
  function rcMove(e) {
    var r = RC.svg.getBoundingClientRect(), rv = RC.xInv(e.clientX - r.left);
    if (rv < RMIN || rv > RMAX) { rTip.hide(); rHair.setAttribute('visibility', 'hidden'); return; }
    var vc = 1 / rv, sup = st.m * rv / HBARC_GEV_FM;
    K.attrs(rHair, { x1: RC.x(rv), x2: RC.x(rv), y1: RC.margin.t, y2: RC.h - RC.margin.b, stroke: C.axis, visibility: 'visible' });
    rTip.show(K.tex('r=' + texNum(rv, 3) + '\\,\\mathrm{fm}') + '<br>Coulomb ' + K.tex('1/r=' + texNum(vc, 3)) + '<br>Yukawa ' + K.tex('e^{-mr}/r=' + texExp(-sup, vc)) + '<br>' + K.tex('e^{-mr}=' + texExp(-sup, 1)), RC.x(rv), RC.y(Math.min(1e4, vc)));
  }
  RC.svg.addEventListener('pointermove', rcMove);
  RC.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') rcMove(e); });
  RC.svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; rTip.hide(); rHair.setAttribute('visibility', 'hidden'); });
  f.root.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    if (!CH.svg.contains(e.target)) hideTip();
    if (!RC.svg.contains(e.target)) { rTip.hide(); rHair.setAttribute('visibility', 'hidden'); }
  });
  function texNum(v, sig) {
    if (v === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(v)));
    if (e >= -2 && e <= 3) return String(+v.toPrecision(sig));
    var m = v / Math.pow(10, e);
    return (+m.toPrecision(sig)) + '\\times10^{' + e + '}';
  }
  function texExp(lnx, mult) {   // value = mult·e^{lnx}, robust for huge exponents
    var l10 = lnx / Math.LN10 + Math.log10(mult), e = Math.floor(l10), m = Math.pow(10, l10 - e);
    if (e >= -2 && e <= 3) return String(+(m * Math.pow(10, e)).toPrecision(3));
    return (+m.toPrecision(3)) + '\\times10^{' + e + '}';
  }
  function htmlExp(lnx) {
    var l10 = lnx / Math.LN10, e = Math.floor(l10), m = Math.pow(10, l10 - e);
    if (e >= -2) return K.fmt(m * Math.pow(10, e), 3);
    if (e < -300) return '10<sup>−' + Math.round(-l10) + '</sup>';
    return (+m.toPrecision(3)) + '×10<sup>−' + (-e) + '</sup>';
  }
  function drawRange() {
    if (!C) return;
    rG.innerHTML = ''; rO.innerHTML = '';
    var c = C, range = HBARC_GEV_FM / st.m, n = 360, i, coul = [], yuk = [];
    for (i = 0; i <= n; i++) {
      var r = RMIN * Math.pow(RMAX / RMIN, i / n), v = 1 / r, y = Math.exp(-r / range) / r;
      coul.push([r, v]); yuk.push([r, y < 1e-6 ? NaN : y]);
    }
    // keep the Yukawa curve continuous down to the bottom edge
    for (i = 1; i < yuk.length; i++) if (isNaN(yuk[i][1]) && !isNaN(yuk[i - 1][1])) { yuk[i] = [yuk[i][0], 1e-6]; break; }
    K.svg('path', { d: K.path(coul, RC.x, RC.y), fill: 'none', stroke: c.ink2, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }, rG);
    K.svg('path', { d: K.path(yuk, RC.x, RC.y), fill: 'none', stroke: c.series[0], 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, rG);
    // range marker (current mass)
    if (range >= RMIN && range <= RMAX) {
      var xr = RC.x(range);
      K.svg('line', { x1: xr, x2: xr, y1: RC.margin.t, y2: RC.h - RC.margin.b, stroke: c.series[0], 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }, rO);
      K.svg('circle', { cx: xr, cy: RC.y(Math.exp(-1) / range), r: 4.5, fill: c.series[0], stroke: c.surface, 'stroke-width': 2 }, rO);
      rRangeLab.style.display = '';
      rRangeLab.style.left = (xr + 6) + 'px'; rRangeLab.style.top = (RC.margin.t + 14) + 'px';
      rRangeLab.style.transform = 'translate(0,-50%)';
      rRangeLab.style.color = c.series[0]; rRangeLab.style.background = K.alpha(c.surface, 0.85);
    } else rRangeLab.style.display = 'none';
    // fixed marker: ħc/m_W
    var rw = HBARC_GEV_FM / MW, xw = RC.x(rw);
    K.svg('line', { x1: xw, x2: xw, y1: RC.h - RC.margin.b - 30, y2: RC.h - RC.margin.b, stroke: c.ink, 'stroke-width': 1.6 }, rO);
    K.svg('path', { d: 'M' + xw + ',' + (RC.h - RC.margin.b - 1) + 'l-4,-7h8z', fill: c.ink }, rO);
    rMarkLab.style.left = xw + 'px'; rMarkLab.style.top = (RC.h - RC.margin.b - 40) + 'px';
    rMarkLab.style.transform = 'translate(-50%,-50%)'; rMarkLab.style.color = c.ink; rMarkLab.style.background = K.alpha(c.surface, 0.85);
    fillLegend(rLegend, [
      { label: 'Coulomb $1/r$ (massless mediator)', color: c.ink2, kind: 'dash' },
      { label: 'Yukawa $e^{-mr}/r$, $m=' + (st.m >= 1 ? (+st.m.toPrecision(4)) + '\\,\\mathrm{GeV}' : (+(st.m * 1000).toPrecision(4)) + '\\,\\mathrm{MeV}') + '$', color: c.series[0] },
      { label: 'range $1/m$', color: c.series[0], kind: 'dot' }
    ]);
    ro2.set('m', fmtMass(st.m));
    ro2.set('r', K.fmt(range, 3) + ' fm');
    ro2.set('rm', K.fmt(range * 1e-15, 3) + ' m');
    ro2.set('sup1', htmlExp(-1 / range));
    ro2.set('sup3', htmlExp(-1e-3 / range));
  }

  /* ---------------------------------------------------------------- state changes */
  var anim = null;   // {from, to, t}
  var loop = K.loop(f.stage, function (dt) {
    if (!anim) { loop.stop(); return; }
    anim.t = Math.min(1, anim.t + dt / 1.3);
    var e = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
    st.s = anim.from + (anim.to - anim.from) * e;
    drawSchematic(); drawChart();
    if (anim.t >= 1) { st.s = anim.to; anim = null; drawSchematic(); drawChart(); updateReadouts(); loop.stop(); }
  });
  function setState(sc) {
    st.sc = sc;
    var target = sc ? 1 : 0;
    labels.mat.innerHTML = sc ? 'superconductor' : 'normal metal';
    if (K.reducedMotion) { st.s = target; drawSchematic(); drawChart(); updateReadouts(); return; }
    anim = { from: st.s, to: target, t: 0 };
    updateReadouts();
    loop.start();
  }
  function setLam(l) {
    st.lam = l;
    sLam.set(sFromLam(l), true);
    afterLam();
  }
  function afterLam() {
    presetBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(MATERIALS[i].lam === st.lam)); b.style.borderColor = MATERIALS[i].lam === st.lam ? C.accent : ''; });
    drawSchematic(); drawChart(); updateReadouts();
  }
  function updateReadouts() {
    var mg = HBARC / st.lam;
    ro1.set('lam', K.fmt(st.lam, 3) + ' nm');
    if (st.sc) {
      ro1.set('mg', K.fmt(mg, 3) + ' eV');
      ro1.set('me', K.fmt(mg / ME_EV, 2));
      ro1.set('mw', K.fmt(mg / (MW * 1e9), 2));
      ro1.set('be', K.tex('1/e') + ' = 0.368');
    } else {
      ro1.set('mg', '0 <span style="color:var(--chart-ink-2)">(no screening)</span>');
      ro1.set('me', '0'); ro1.set('mw', '0');
      ro1.set('be', '1');
    }
  }
  function showTab() {
    var one = st.tab === 'meissner';
    t1.style.display = one ? 'block' : 'none';
    t2.style.display = one ? 'none' : '';
    p1.style.display = one ? 'flex' : 'none';
    p2.style.display = one ? 'none' : 'flex';
    tabHint.innerHTML = K.rich(one
      ? (explorer ? 'A superconductor pushes a magnetic field out, except in a thin skin of depth $\\lambda_L$: inside, the photon behaves as if it had a mass.' : 'Field parallel to the surface of a superconducting half-space $x>0$.')
      : (explorer ? 'A massive force carrier gives a short-range force: compare a massive mediator with the massless photon.' : 'Static potential of a massive mediator vs. Coulomb.'));
    f.head.querySelector('.vk-subtitle').innerHTML = K.rich(one ? 'Meissner effect: the photon acquires a mass inside a superconductor' : 'A mediator of mass $m$ gives a force of range $\\hbar c/mc^2$');
    if (one) { cv.layout(); CH.redraw(); drawSchematic(); drawChart(); }
    else { RC.redraw(); drawRange(); }
  }
  function reset() {
    anim = null; loop.stop();
    st.sc = true; st.s = 1; st.log = false;
    segState.set('sc', true);
    var cb = p1.querySelector('input[type=checkbox]'); if (cb) cb.checked = false;
    setLogAxis();
    setLam(39);
  }

  /* ---------------------------------------------------------------- boot */
  readColors();
  cv.onResize(function () { drawSchematic(); });
  afterLam();
  showTab();
  var offTheme = K.onTheme(function () { readColors(); afterLam(); if (st.tab === 'range') drawRange(); });

  el.__ms = { st: st, setLam: setLam, setState: setState, drawRange: drawRange };
  return { destroy: function () { loop.destroy(); offTheme(); } };
});
