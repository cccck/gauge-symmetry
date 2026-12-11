/* ew-mass-matrix — Gauge-boson masses from the Higgs vacuum (Higgs §6).
 *
 * Tree level. |D_μ⟨Φ⟩|² gives the mass² matrix of (W¹, W², W³, B)
 *     M² = diag(m_W², m_W²) ⊕ b [[g², −gg′], [−gg′, g′²]],
 * with m_W² = g² S,  S = Σ_i c_i [T_i(T_i+1) − Y_i²] V_i²,   b = Σ_i 2 Y_i² V_i²,
 * c = 1 for complex and ½ for real multiplets, V_i the vev of the neutral component (SM doublet:
 * T = Y = ½, V = v/√2, so S = b = v²/4). Hence m_Z² = (g² + g′²) b and ρ = m_W²/(m_Z² cos²θ_W) = S/b.
 *
 * The eigen-decomposition is computed numerically with the cyclic Jacobi method for real symmetric
 * matrices (each rotation annihilates one off-diagonal entry). For this matrix a single rotation in
 * the (W³, B) plane suffices, and its angle is exactly θ_W = arctan(g′/g).
 * Extras: a basis-rotation slider φ for the neutral block (the matrix is shown in the rotated basis
 * and becomes diagonal at φ = θ_W), an animated "Diagonalise" button, the quadratic form of the
 * neutral block as a degenerate ellipse (pair of lines) with principal axes Z, A, and the ρ-parameter
 * chart with the measured band ρ₀ = 1.00031 ± 0.00019 (PDG 2024).
 */
VizKit.register('ew-mass-matrix', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  injectStyle();

  /* ------------------------------------------------------------- constants */
  var DEF = { g: 0.6528, gp: 0.3500, v: 246.22 };       // on-shell tree-level couplings (CONSTANTS.md)
  var MZ_REF = Math.sqrt(DEF.g * DEF.g + DEF.gp * DEF.gp) * DEF.v / 2;
  var RHO0 = 1.00031, RHO_SIG = 0.00019;
  var DEG = 180 / Math.PI;
  var MULTS = {
    none:    { label: 'none (Standard Model)', tex: '', T: 0, Y: 0, c: 0 },
    real:    { label: 'real triplet (T = 1, Y = 0)', tex: 'T=1,\\ Y=0,\\ \\text{real}', T: 1, Y: 0, c: 0.5, slot: 1 },
    complex: { label: 'complex triplet (T = 1, Y = 1)', tex: 'T=1,\\ Y=1', T: 1, Y: 1, c: 1, slot: 5 },
    doublet: { label: 'second doublet (T = ½, Y = ½)', tex: 'T=\\tfrac12,\\ Y=\\tfrac12', T: 0.5, Y: 0.5, c: 1, slot: 0 },
    septet:  { label: 'septet (T = 3, Y = 2)', tex: 'T=3,\\ Y=2', T: 3, Y: 2, c: 1, slot: 4 }
  };
  var MULT_ORDER = ['real', 'complex', 'doublet', 'septet'];

  /* ----------------------------------------------------------------- state */
  var st = { g: DEF.g, gp: DEF.gp, v: DEF.v, phi: 0, lock: false, mult: 'none', V: 5, wide: false };

  /* ------------------------------------------------------------------ math */
  function model(s) {
    var S = s.v * s.v / 4, b = s.v * s.v / 4, m = MULTS[s.mult];
    if (s.mult !== 'none') { S += m.c * (m.T * (m.T + 1) - m.Y * m.Y) * s.V * s.V; b += 2 * m.Y * m.Y * s.V * s.V; }
    var g2 = s.g * s.g, gp2 = s.gp * s.gp;
    var M = [[g2 * S, 0, 0, 0], [0, g2 * S, 0, 0], [0, 0, g2 * b, -s.g * s.gp * b], [0, 0, -s.g * s.gp * b, gp2 * b]];
    var thw = Math.atan2(s.gp, s.g);
    return { M: M, S: S, b: b, mw2: g2 * S, mz2: (g2 + gp2) * b, thw: thw, rho: b > 0 ? S / b : (S > 0 ? Infinity : NaN) };
  }
  function rhoOf(mult, V, v) {
    var m = MULTS[mult], S = v * v / 4 + m.c * (m.T * (m.T + 1) - m.Y * m.Y) * V * V, b = v * v / 4 + 2 * m.Y * m.Y * V * V;
    return b > 0 ? S / b : NaN;
  }
  /** Cyclic Jacobi eigenvalue algorithm for a real symmetric matrix. Returns eigenvalues (diagonal of
   *  the rotated matrix), eigenvectors (columns of the accumulated rotation), the list of rotations
   *  (p, q, angle) and the number of sweeps. */
  function jacobi(A0) {
    var n = A0.length, A = A0.map(function (r) { return r.slice(); }), Vm = [], rots = [], i, j, k;
    for (i = 0; i < n; i++) { Vm.push([]); for (j = 0; j < n; j++) Vm[i].push(i === j ? 1 : 0); }
    var scale = 0; for (i = 0; i < n; i++) for (j = 0; j < n; j++) scale += A0[i][j] * A0[i][j];
    scale = Math.sqrt(scale);
    var sweeps = 0;
    if (scale > 0) for (; sweeps < 50; sweeps++) {
      var off = 0;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (Math.sqrt(off) <= 1e-15 * scale) break;
      for (var p = 0; p < n - 1; p++) for (var q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) <= 1e-300) continue;
        var th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        var t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        var c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (k = 0; k < n; k++) { var akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (k = 0; k < n; k++) { var apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (k = 0; k < n; k++) { var vkp = Vm[k][p], vkq = Vm[k][q]; Vm[k][p] = c * vkp - s * vkq; Vm[k][q] = s * vkp + c * vkq; }
        rots.push({ p: p, q: q, angle: Math.atan(t) });
      }
    }
    var vals = [], vecs = [], offN = 0;
    for (i = 0; i < n; i++) { vals.push(A[i][i]); vecs.push(Vm.map(function (r) { return r[i]; })); }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (i !== j) offN += A[i][j] * A[i][j];
    // reconstruction residual ‖A0 − V Λ Vᵀ‖_F
    var res = 0;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var sum = 0; for (k = 0; k < n; k++) sum += Vm[i][k] * vals[k] * Vm[j][k];
      res += (sum - A0[i][j]) * (sum - A0[i][j]);
    }
    return { values: vals, vectors: vecs, rots: rots, sweeps: sweeps, off: Math.sqrt(offN), residual: Math.sqrt(res), scale: scale };
  }
  /** Identify the four eigenpairs as W¹, W², Z, A (fixed display order, fixed sign conventions). */
  function eigenpairs(J) {
    var tol = 1e-12 * (J.scale || 1), charged = [], neutral = [];
    J.values.forEach(function (lam, i) {
      var u = J.vectors[i].slice(), l = Math.abs(lam) < tol ? 0 : lam;
      if (u[0] * u[0] + u[1] * u[1] > 0.5) charged.push({ lam: l, u: u }); else neutral.push({ lam: l, u: u });
    });
    charged.sort(function (a, b) { return Math.abs(b.u[0]) - Math.abs(a.u[0]); });
    charged.forEach(function (e, k) { if (e.u[k] < 0) e.u = e.u.map(function (x) { return -x; }); });
    neutral.sort(function (a, b) { return b.lam - a.lam; });
    var Z = neutral[0], A = neutral[1];
    if (Z.lam === 0 && A.lam === 0) {             // no neutral mass at all: keep W³, B as they are
      if (Math.abs(Z.u[3]) > Math.abs(Z.u[2])) { var tmp = Z; Z = A; A = tmp; }
    }
    if (Z.u[2] < -1e-12 || (Math.abs(Z.u[2]) <= 1e-12 && Z.u[3] > 0)) Z.u = Z.u.map(function (x) { return -x; });
    if (A.u[3] < 0) A.u = A.u.map(function (x) { return -x; });
    return [charged[0], charged[1], Z, A];
  }
  function rotated(M, phi) {     // Pᵀ M P with P rotating the (W³, B) plane by φ (columns e₃(φ), e₄(φ))
    var c = Math.cos(phi), s = Math.sin(phi);
    var a = M[2][2], bb = M[2][3], d = M[3][3];
    var r33 = c * c * a - 2 * c * s * bb + s * s * d;
    var r44 = s * s * a + 2 * c * s * bb + c * c * d;
    var r34 = c * s * a + (c * c - s * s) * bb - c * s * d;
    return [[M[0][0], 0, 0, 0], [0, M[1][1], 0, 0], [0, 0, r33, r34], [0, 0, r34, r44]];
  }

  /* ----------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'Gauge-boson masses from the Higgs vacuum',
    subtitle: 'mass² matrix of $(W^1,W^2,W^3,B)$, tree level',
    layout: 'side'
  });

  /* -------------------------------------------------------------- controls */
  if (opts.track === 'explorer') K.note(f.panel, 'Change $g$, $g\'$ and $v$ and watch the matrix entries, the masses and the mixing angle respond. “Diagonalise” rotates the neutral basis until the matrix is diagonal; the angle needed is $\\theta_W$.');
  var gC = K.group(f.panel, 'Couplings and vev');
  var slG = K.slider({ parent: gC, label: '$g$', min: 0.1, max: 1.2, step: 0.0001, value: DEF.g, format: f4, onInput: function (x) { st.g = x; afterCouplings(); } });
  var slGp = K.slider({ parent: gC, label: '$g\'$', min: 0, max: 1.0, step: 0.0001, value: DEF.gp, format: f4, onInput: function (x) { st.gp = x; afterCouplings(); } });
  var slV = K.slider({ parent: gC, label: '$v$', min: 0, max: 300, step: 0.01, value: DEF.v, format: function (x) { return x.toFixed(2) + ' GeV'; }, onInput: function (x) { st.v = x; update(); } });
  var bC = K.el('div', { class: 'vk-btns' }); gC.appendChild(bC);
  K.button({ parent: bC, label: 'Measured (tree level)', onClick: function () { setCouplings(DEF.g, DEF.gp, DEF.v); } });
  K.button({ parent: bC, label: '$g\'\\to0$', title: 'custodial limit: Z = W³, A = B', onClick: function () { slGp.set(0); } });

  var gB = K.group(f.panel, 'Neutral basis rotation');
  var slPhi = K.slider({
    parent: gB, label: 'angle $\\varphi$', min: 0, max: 90, step: 0.01, value: 0,
    format: function (x) { return x.toFixed(2) + '°'; },
    onInput: function (x) { if (!animating) { st.lock = false; } st.phi = x / DEG; update(); }
  });
  var bB = K.el('div', { class: 'vk-btns' }); gB.appendChild(bB);
  var btnDiag = K.button({ parent: bB, label: 'Diagonalise (Jacobi)', primary: true, onClick: function () { animatePhi(model(st).thw, true); } });
  K.button({ parent: bB, label: 'Back to $(W^3,B)$', onClick: function () { animatePhi(0, false); } });

  var gM = K.group(f.panel, 'Extra scalar multiplet');
  var selM = K.select({
    parent: gM, value: 'none',
    options: ['none'].concat(MULT_ORDER).map(function (k) { return { value: k, label: MULTS[k].label }; }),
    onChange: function (k) { st.mult = k; slVx.input.disabled = k === 'none'; update(); }
  });
  var slVx = K.slider({ parent: gM, label: 'its neutral vev $V$', min: 0, max: 30, step: 0.01, value: st.V, format: function (x) { return x.toFixed(2) + ' GeV'; }, onInput: function (x) { st.V = x; update(); } });
  slVx.input.disabled = true;
  var segR = K.segmented({
    parent: gM, value: 'zoom', ariaLabel: 'rho axis range',
    options: [{ value: 'zoom', label: '$\\rho$ axis ±0.4 %' }, { value: 'wide', label: '±6 %' }],
    onChange: function (v) { st.wide = v === 'wide'; configureRho(); }
  });

  var gR = K.group(f.panel, 'Readouts');
  var ro = K.readout({
    parent: gR, rows: [
      { key: '$\\theta_W=\\arctan(g\'/g)$', id: 'thw' },
      { key: '$\\sin^2\\theta_W$', id: 's2w' },
      { key: '$m_W$', id: 'mw' },
      { key: '$m_Z$', id: 'mz' },
      { key: '$m_\\gamma$', id: 'mg' },
      { key: '$\\rho$ (tree level)', id: 'rho' },
      { key: '$(\\rho-\\rho_0)/\\sigma$', id: 'pull' },
      { key: 'allowed $V$ (2σ)', id: 'vmax' }
    ]
  });
  ro.el.classList.add('em-ro');
  K.note(f.panel, 'Tree level. Extra multiplet: $m_W^2=g^2\\sum_ic_i[T_i(T_i+1)-Y_i^2]V_i^2$, $m_Z^2=\\frac{g^2}{\\cos^2\\theta_W}\\sum_i2Y_i^2V_i^2$ ($c=1$ complex, $\\tfrac12$ real; the SM doublet has $V=v/\\sqrt2$). Doublets and the septet satisfy $T(T+1)=3Y^2$ and keep $\\rho=1$ for any vev. Band: $\\rho_0=1.00031\\pm0.00019$ (PDG 2024 fit).');

  var bR = K.el('div', { class: 'vk-btns' }); f.panel.appendChild(bR);
  K.button({ parent: bR, label: 'Reset everything', onClick: resetAll });
  function resetAll() {
    anim.stop(); animating = false;
    st.lock = false; st.phi = 0; slPhi.set(0, true);
    selM.set('none'); slVx.set(5, true); st.V = 5;
    segR.set('zoom');
    setCouplings(DEF.g, DEF.gp, DEF.v);
  }

  /* ----------------------------------------------------------------- stage */
  var top = K.el('div', { class: 'em-top' });
  f.stage.appendChild(top);

  // --- heat map card
  var cardM = K.el('div', { class: 'em-card' });
  top.appendChild(cardM);
  var hM = K.el('div', { class: 'em-h' });
  cardM.appendChild(hM);
  var matWrap = K.el('div', { class: 'em-matwrap' });
  cardM.appendChild(matWrap);
  var mat = K.el('div', { class: 'em-mat', role: 'table', 'aria-label': 'mass squared matrix' });
  matWrap.appendChild(mat);
  var colLabs = [], rowLabs = [], cells = [];
  mat.appendChild(K.el('div', { class: 'em-corner', html: K.tex('M^2') }));
  for (var j0 = 0; j0 < 4; j0++) { var cl = K.el('div', { class: 'em-lab em-col' }); mat.appendChild(cl); colLabs.push(cl); }
  for (var i0 = 0; i0 < 4; i0++) {
    var rl = K.el('div', { class: 'em-lab em-row' }); mat.appendChild(rl); rowLabs.push(rl);
    cells.push([]);
    for (var j1 = 0; j1 < 4; j1++) {
      var cell = K.el('div', { class: 'em-cell' + ((i0 < 2) !== (j1 < 2) ? ' off' : ''), role: 'cell' });
      cell.dataset.i = i0; cell.dataset.j = j1;
      mat.appendChild(cell); cells[i0].push(cell);
    }
  }
  var matFoot = K.el('div', { class: 'em-sub' });
  cardM.appendChild(matFoot);
  var tipM = K.tooltip(matWrap);

  // --- quadratic form card
  var cardQ = K.el('div', { class: 'em-card' });
  top.appendChild(cardQ);
  cardQ.appendChild(K.el('div', { class: 'em-h', html: K.rich('Neutral block as a quadratic form on the $(W^3,B)$ plane') }));
  var qBox = K.el('div', { class: 'em-qbox' });
  cardQ.appendChild(qBox);
  var qSvg = K.svg('svg', { class: 'em-qsvg', role: 'img', 'aria-label': 'level sets of the neutral mass term' }, qBox);
  var qLabels = K.el('div', { class: 'vk-label-layer em-qlabels' });
  qBox.appendChild(qLabels);
  var qDefs = K.svg('defs', null, qSvg);
  var qUid = 'em' + Math.random().toString(36).slice(2, 8);
  var qClip = K.svg('rect', null, K.svg('clipPath', { id: qUid + '-clip' }, qDefs));
  var qGrad = K.svg('linearGradient', { id: qUid + '-grad', gradientUnits: 'userSpaceOnUse' }, qDefs);
  var qStops = [];
  for (var gs = 0; gs <= 20; gs++) qStops.push(K.svg('stop', { offset: (gs / 20).toFixed(3) }, qGrad));
  var qArrow = K.svg('marker', { id: qUid + '-arr', viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, qDefs);
  var qArrowP = K.svg('path', { d: 'M0,0L10,5L0,10z' }, qArrow);
  var mkArrow = function (id) { var mk = K.svg('marker', { id: qUid + '-' + id, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse' }, qDefs); return K.svg('path', { d: 'M0,0L10,5L0,10z' }, mk); };
  var arrZ = mkArrow('az'), arrA = mkArrow('aa');
  var qG = K.svg('g', { 'clip-path': 'url(#' + qUid + '-clip)' }, qSvg);
  var qFill = K.svg('rect', null, qG);
  var qLevels = [];
  for (var lv = 0; lv < 8; lv++) qLevels.push(K.svg('line', { 'stroke-width': 1.2 }, qG));
  var qAxW = K.svg('line', { 'stroke-width': 1.2, 'marker-end': 'url(#' + qUid + '-arr)' }, qSvg);
  var qAxB = K.svg('line', { 'stroke-width': 1.2, 'marker-end': 'url(#' + qUid + '-arr)' }, qSvg);
  var qRot3 = K.svg('line', { 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, qSvg);
  var qRot4 = K.svg('line', { 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, qSvg);
  var qArc1 = K.svg('path', { fill: 'none', 'stroke-width': 1.4 }, qSvg);
  var qArc2 = K.svg('path', { fill: 'none', 'stroke-width': 1.4 }, qSvg);
  var qZ = K.svg('line', { 'stroke-width': 2.4, 'stroke-linecap': 'round', 'marker-end': 'url(#' + qUid + '-az)' }, qSvg);
  var qA = K.svg('line', { 'stroke-width': 2.4, 'stroke-linecap': 'round', 'marker-end': 'url(#' + qUid + '-aa)' }, qSvg);
  var qO = K.svg('circle', { r: 3 }, qSvg);
  function qlab(cls) { var n = K.el('div', { class: 'em-ql ' + (cls || '') }); qLabels.appendChild(n); return n; }
  var lW3 = qlab(), lB = qlab(), lZ = qlab('em-strong'), lA = qlab('em-strong'), lTh = qlab(), lTh2 = qlab(), lR3 = qlab('em-dim'), lR4 = qlab('em-dim'), lMsg = qlab('em-msg'), lLev = qlab('em-dim em-tiny');
  var qFoot = K.el('div', { class: 'em-sub' });
  cardQ.appendChild(qFoot);
  function setQFoot() {
    var key = st.mult === 'none' ? 'sm' : 'ext';
    if (qFoot._k === key) return;
    qFoot._k = key;
    qFoot.innerHTML = K.rich('Mass term $\\tfrac12x^{\\mathsf T}M^2x=' + (key === 'sm' ? '\\tfrac18v^2' : '\\tfrac12b\\,') + '(gW^3-g\'B)^2=\\tfrac12m_Z^2Z^2$ for $x=(W^3,B)$' +
      (key === 'sm' ? '' : ', with $b=\\tfrac14v^2+2Y^2V^2$') + ': its level sets are pairs of lines parallel to $A$ — an ellipse with one infinite axis.');
  }
  setQFoot();

  // --- eigen-decomposition strip
  var eigHead = K.el('div', { class: 'em-h em-mt', html: K.rich('Eigen-decomposition $M^2=O\\,\\Lambda\\,O^{\\mathsf T}$ (Jacobi method, computed numerically)') });
  f.stage.appendChild(eigHead);
  var eigWrap = K.el('div', { class: 'em-eigs' });
  f.stage.appendChild(eigWrap);
  var COMP = ['W^1', 'W^2', 'W^3', 'B'];
  var eigCards = [0, 1, 2, 3].map(function () {
    var card = K.el('div', { class: 'em-eig' });
    var nm = K.el('div', { class: 'em-nm' }), ms = K.el('div', { class: 'em-ms' });
    var vec = K.el('div', { class: 'em-vec' });
    var bars = COMP.map(function (cname) {
      vec.appendChild(K.el('div', { class: 'em-vl', html: K.tex(cname) }));
      var bar = K.el('div', { class: 'em-bar' }); var fill = K.el('i'); bar.appendChild(fill); vec.appendChild(bar);
      var val = K.el('div', { class: 'em-vv' }); vec.appendChild(val);
      return { fill: fill, val: val };
    });
    card.appendChild(nm); card.appendChild(ms); card.appendChild(vec);
    eigWrap.appendChild(card);
    return { card: card, nm: nm, ms: ms, bars: bars, _nm: '' };
  });
  var eigFoot = K.el('div', { class: 'em-sub' });
  f.stage.appendChild(eigFoot);

  // --- ρ chart
  var rhoHead = K.el('div', { class: 'em-h em-mt', html: K.rich('The $\\rho$ parameter with one extra scalar multiplet') });
  f.stage.appendChild(rhoHead);
  var rhoBox = K.el('div', { class: 'em-rhobox', style: { position: 'relative' } });
  f.stage.appendChild(rhoBox);
  var built = false;
  var CR = K.chart(rhoBox, {
    aspect: 2.5, minHeight: 210, maxHeight: 280,
    margin: { t: 12, r: 16, b: 44, l: 72 },
    x: { min: 0, max: 30, label: 'vev $V$ of the extra multiplet’s neutral component [GeV]', ticks: [0, 5, 10, 15, 20, 25, 30] },
    y: { min: 0.996, max: 1.004, label: '$\\rho$', ticks: [0.996, 0.998, 1, 1.002, 1.004], format: function (x) { return x.toFixed(3); } },
    ariaLabel: 'rho parameter versus the vev of an extra scalar multiplet',
    onResize: function () { if (fitRhoLabel()) return; if (built) drawRho(true); }
  });
  function fitRhoLabel() {
    var want = CR.w < 520 ? 'neutral vev $V$ of the extra multiplet [GeV]' : 'vev $V$ of the extra multiplet’s neutral component [GeV]';
    if (CR.xAxis.label === want) return false;
    CR.xAxis.label = want; CR.redraw();      // re-enters onResize once with the right label
    return true;
  }
  fitRhoLabel();
  var gBand = K.svg('g', null, CR.plot);
  var band2 = K.svg('rect', null, gBand), band1 = K.svg('rect', null, gBand), bandC = K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '2 3' }, gBand);
  var allowRect = K.svg('rect', null, gBand);
  var rhoOne = K.svg('line', { 'stroke-width': 1.5 }, CR.plot);
  var rhoPaths = {};
  MULT_ORDER.forEach(function (k) { if (k === 'real' || k === 'complex') rhoPaths[k] = K.svg('path', { fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, CR.plot); });
  var rhoDot = K.svg('circle', { r: 5.5, 'stroke-width': 2 }, CR.overlay);
  var rhoHoverLine = K.svg('line', { 'stroke-width': 1, visibility: 'hidden' }, CR.overlay);
  function rlab(cls) { var n = K.el('div', { class: 'em-rl ' + (cls || '') }); CR.labels.appendChild(n); return n; }
  var lBand = rlab('em-dim'), lReal = rlab(), lComplex = rlab(), lOne = rlab(), lAllow = rlab('em-dim');
  var tipR = K.tooltip(rhoBox);
  var rhoLegend = K.el('div', { class: 'em-legend' });
  f.stage.appendChild(rhoLegend);
  function drawRhoLegend(c) {
    var items = [
      ['line', c.series[MULTS.real.slot], 'real triplet $(T,Y)=(1,0)$'],
      ['line', c.series[MULTS.complex.slot], 'complex triplet $(1,1)$'],
      ['line', st.mult === 'doublet' || st.mult === 'septet' ? c.series[MULTS[st.mult].slot] : c.ink2, '$\\rho=1$: SM, doublet $(\\tfrac12,\\tfrac12)$, septet $(3,2)$'],
      ['band', c.accent, 'measured $\\rho_0$, 1σ and 2σ']
    ];
    var key = items.map(function (it) { return it[1]; }).join('|');
    if (rhoLegend._k === key) return;
    rhoLegend._k = key;
    rhoLegend.innerHTML = '';
    items.forEach(function (it) {
      var sw = K.svg('svg', { width: 24, height: 12, viewBox: '0 0 24 12', 'aria-hidden': 'true' });
      if (it[0] === 'line') K.svg('line', { x1: 1, x2: 23, y1: 6, y2: 6, stroke: it[1], 'stroke-width': 2.4, 'stroke-linecap': 'round' }, sw);
      else { K.svg('rect', { x: 1, y: 1, width: 22, height: 10, rx: 2, fill: K.alpha(it[1], 0.14) }, sw); K.svg('rect', { x: 1, y: 3.5, width: 22, height: 5, fill: K.alpha(it[1], 0.3) }, sw); }
      rhoLegend.appendChild(K.el('div', { class: 'em-li' }, [sw, K.el('div', { html: K.rich(it[2]) })]));
    });
  }

  /* ------------------------------------------------------------- helpers */
  function f4(x) { return x.toFixed(4); }
  function num(x) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    var a = Math.abs(x), s;
    if (a >= 1000) s = Math.round(a).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
    else if (a >= 1) s = (+a.toPrecision(4)).toString();
    else s = (+a.toPrecision(3)).toString();
    return (x < 0 ? '\u2212' : '') + s;
  }
  function texCache() { var c = {}; return function (src) { return c[src] || (c[src] = K.tex(src)); }; }
  var T = texCache();
  function setHTML(n, html) { if (n._h !== html) { n.innerHTML = html; n._h = html; } }
  function basisNames(phi, thw) {
    var deg = phi * DEG;
    if (deg < 0.005) return ['W^1', 'W^2', 'W^3', 'B'];
    if (Math.abs(phi - thw) < 0.005 / DEG) return ['W^1', 'W^2', 'Z', 'A'];
    return ['W^1', 'W^2', 'W^3_\\varphi', 'B_\\varphi'];
  }

  /* ------------------------------------------------------------- update */
  var lastModel = null;
  function afterCouplings() {
    if (st.lock) { st.phi = model(st).thw; slPhi.set(st.phi * DEG, true); }
    update();
  }
  function setCouplings(g, gp, v) {
    slG.set(g, true); slGp.set(gp, true); slV.set(v, true);
    st.g = g; st.gp = gp; st.v = v;
    afterCouplings();
  }
  function update() {
    var c = K.colors(el), md = model(st);
    lastModel = md;
    var Mr = rotated(md.M, st.phi), names = basisNames(st.phi, md.thw);
    // heading
    setHTML(hM, K.rich('Mass² matrix in the basis $(' + names.join(',') + ')$ &nbsp;<span class="em-unit">[GeV²]</span>'));
    // heat map
    var mx = 0;
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) mx = Math.max(mx, Math.abs(Mr[i][j]));
    for (i = 0; i < 4; i++) {
      setHTML(colLabs[i], T(names[i])); setHTML(rowLabs[i], T(names[i]));
      for (j = 0; j < 4; j++) {
        var x = Mr[i][j], tiny = mx > 0 ? Math.abs(x) <= 1e-9 * mx : x === 0;
        if (tiny) x = 0;
        var cellEl = cells[i][j];
        cellEl.textContent = num(x);
        cellEl.classList.toggle('zero', x === 0);
        var a = mx > 0 ? Math.abs(x) / mx : 0;
        cellEl.style.background = x === 0 ? 'transparent' : K.alpha(x > 0 ? c.series[0] : c.series[7], (c.dark ? 0.16 : 0.1) + 0.5 * a);
      }
    }
    var cust = Math.abs(md.M[0][0] - md.M[2][2]) <= 1e-9 * Math.max(1e-30, md.M[0][0], md.M[2][2]);
    var tr = Mr[0][0] + Mr[1][1] + Mr[2][2] + Mr[3][3];
    setHTML(matFoot, K.rich('$\\Tr M^2=2m_W^2+m_Z^2=' + texNum(tr) + '\\,\\mathrm{GeV^2}$ (basis independent). ') +
      K.rich('In the $(W^1,W^2,W^3,B)$ basis $M^2_{11}=M^2_{33}$ ⇔ $\\rho=1$: ') +
      (md.mw2 === 0 && md.M[2][2] === 0 ? '<span class="em-dim">no masses</span>' : cust ? '<span class="vk-ok em-nw">✓ equal (custodial symmetry)</span>' : '<span class="vk-bad em-nw">✗ unequal (ρ ≠ 1)</span>'));

    setQFoot();
    drawQuad(c, md, names);
    drawEigen(c, md);
    readouts(md);
    drawRho(false);
  }
  function texNum(x) { return num(x).replace(/\u2009/g, '\\,').replace('\u2212', '-'); }

  /* --------------------------------------------------- quadratic form plot */
  var qGeom = { w: 300, h: 300 };
  function qLayout() {
    var w = Math.max(200, qBox.clientWidth), h = Math.round(Math.min(w, 340));
    qGeom.w = w; qGeom.h = h;
    K.attrs(qSvg, { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h });
    qBox.style.height = h + 'px';
  }
  function drawQuad(c, md, names) {
    var w = qGeom.w, h = qGeom.h, cx = w / 2, cy = h / 2, R = 1.15, sc = (Math.min(w, h) / 2 - 16) / R;
    function P(x, y) { return [cx + x * sc, cy - y * sc]; }
    var half = R * sc;
    if (!(half > 0)) return;
    K.attrs(qClip, { x: cx - half, y: cy - half, width: 2 * half, height: 2 * half, rx: 10 });
    var th = md.thw, zx = Math.cos(th), zy = -Math.sin(th), ax = Math.sin(th), ay = Math.cos(th);
    var cZ = c.series[2], cA = c.series[3];
    var mz = Math.sqrt(Math.max(0, md.mz2)), flat = !(mz > 1e-9);
    // smooth "valley" shading ∝ q = m_Z² (ẑ·x)², along ẑ
    var D = R * 1.5;
    var p0 = P(-D * zx, -D * zy), p1 = P(D * zx, D * zy);
    K.attrs(qGrad, { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1] });
    var d1 = flat ? Infinity : 0.25 * MZ_REF / mz;                 // first level line distance
    qStops.forEach(function (sn, k) {
      var t = (k / 20) * 2 - 1, dist = Math.abs(t) * D;            // distance from the A axis
      var q = flat ? 0 : Math.min(1, Math.pow(dist / (4.5 * d1), 2));
      K.attrs(sn, { 'stop-color': cZ, 'stop-opacity': (c.dark ? 0.2 : 0.22) * q });
    });
    K.attrs(qFill, { x: cx - half, y: cy - half, width: 2 * half, height: 2 * half, fill: 'url(#' + qUid + '-grad)' });
    // level lines ẑ·x = ±k d1
    qLevels.forEach(function (ln, k) {
      var kk = Math.floor(k / 2) + 1, sg = k % 2 ? -1 : 1, d = sg * kk * d1;
      if (flat || kk * d1 > R * 1.45) { ln.setAttribute('visibility', 'hidden'); return; }
      var a = P(d * zx - 3 * ax, d * zy - 3 * ay), b = P(d * zx + 3 * ax, d * zy + 3 * ay);
      K.attrs(ln, { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: K.alpha(cZ, kk === 1 ? 0.95 : 0.55), visibility: 'visible', 'stroke-dasharray': kk === 1 ? null : '4 3' });
    });
    // coordinate axes
    var e1 = P(-R * 0.98, 0), e2 = P(R * 0.98, 0), e3 = P(0, -R * 0.98), e4 = P(0, R * 0.98);
    K.attrs(qAxW, { x1: e1[0], y1: e1[1], x2: e2[0], y2: e2[1], stroke: c.ink2 });
    K.attrs(qAxB, { x1: e3[0], y1: e3[1], x2: e4[0], y2: e4[1], stroke: c.ink2 });
    qArrowP.setAttribute('fill', c.ink2);
    setHTML(lW3, T('W^3')); placeQ(lW3, e2[0] - 2, e2[1] - 13, 'translate(-100%,-50%)');
    setHTML(lB, T('B')); placeQ(lB, e4[0] + 9, e4[1] + 6, 'translate(0,-50%)');
    // principal axes Z (massive) and A (massless)
    var L1 = 0.98;
    var zA = P(-L1 * zx, -L1 * zy), zB = P(L1 * zx, L1 * zy), aA = P(-L1 * ax, -L1 * ay), aB = P(L1 * ax, L1 * ay);
    K.attrs(qZ, { x1: zA[0], y1: zA[1], x2: zB[0], y2: zB[1], stroke: cZ });
    K.attrs(qA, { x1: aA[0], y1: aA[1], x2: aB[0], y2: aB[1], stroke: cA });
    arrZ.setAttribute('fill', cZ); arrA.setAttribute('fill', cA);
    K.attrs(qO, { cx: cx, cy: cy, fill: c.ink });
    var neutralZero = md.b === 0 || flat;
    setHTML(lZ, neutralZero ? T('Z') : T('Z') + ' <span class="em-mass">' + T('m_Z=' + mz.toFixed(1) + '\\GeV') + '</span>');
    setHTML(lA, T('A') + ' <span class="em-mass">' + T('m_A=0') + '</span>');
    var zl = P(1.02 * zx, 1.02 * zy), al = P(1.02 * ax, 1.02 * ay);
    if (th < 0.15) {                // Z ≈ W³ and A ≈ B: keep clear of the coordinate-axis labels
      placeQ(lZ, zl[0] - 2, zl[1] + 10, 'translate(-100%,0)');
      placeQ(lA, al[0] - 10, al[1] + 6, 'translate(-100%,-50%)');
    } else {
      placeQ(lZ, zl[0] - 2, zl[1] - 12, 'translate(-100%,-100%)');
      if (th < Math.PI / 4) {        // steep A axis: label to the right of the tip (or left if no room)
        placeQ(lA, al[0] + 8, al[1] + 4, 'translate(0,-50%)');
        if (al[0] + 8 + lA.offsetWidth > w - 2) placeQ(lA, al[0] - 8, al[1] + 2, 'translate(-100%,-50%)');
      } else placeQ(lA, al[0] - 4, al[1] - 16, 'translate(-100%,-50%)');   // shallow A axis: above the tip
    }
    // θ_W arcs: W³ axis → Z and B axis → A
    var r1 = 0.42 * sc, r2 = 0.34 * sc;
    if (th > 0.004) {
      qArc1.setAttribute('d', 'M' + (cx + r1) + ',' + cy + ' A' + r1 + ',' + r1 + ' 0 0,1 ' + (cx + r1 * Math.cos(th)) + ',' + (cy + r1 * Math.sin(th)));
      qArc2.setAttribute('d', 'M' + cx + ',' + (cy - r2) + ' A' + r2 + ',' + r2 + ' 0 0,1 ' + (cx + r2 * Math.sin(th)) + ',' + (cy - r2 * Math.cos(th)));
      K.attrs(qArc1, { stroke: c.ink, visibility: 'visible' }); K.attrs(qArc2, { stroke: c.ink2, visibility: 'visible' });
      setHTML(lTh, T('\\theta_W'));
      var mid = th / 2; placeQ(lTh, cx + (r1 + 8) * Math.cos(mid), cy + (r1 + 8) * Math.sin(mid), 'translate(0,-20%)');
      setHTML(lTh2, T('\\theta_W'));
      var mid2 = Math.PI / 2 - th / 2; placeQ(lTh2, cx + (r2 + 10) * Math.cos(mid2), cy - (r2 + 10) * Math.sin(mid2), 'translate(-10%,-90%)');
      lTh.style.display = ''; lTh2.style.display = th > 0.12 ? '' : 'none';
    } else {
      qArc1.setAttribute('visibility', 'hidden'); qArc2.setAttribute('visibility', 'hidden');
      setHTML(lTh, T('\\theta_W=0')); placeQ(lTh, cx + 10, cy - 14, 'translate(0,-50%)'); lTh.style.display = ''; lTh2.style.display = 'none';
    }
    // rotated basis (dashed) while φ is neither 0 nor θ_W
    var phi = st.phi, showRot = phi * DEG > 0.005 && Math.abs(phi - th) > 0.005 / DEG;
    var r3 = [Math.cos(phi), -Math.sin(phi)], r4 = [Math.sin(phi), Math.cos(phi)];
    var a3 = P(-1.05 * r3[0], -1.05 * r3[1]), b3 = P(1.05 * r3[0], 1.05 * r3[1]), a4 = P(-1.05 * r4[0], -1.05 * r4[1]), b4 = P(1.05 * r4[0], 1.05 * r4[1]);
    K.attrs(qRot3, { x1: a3[0], y1: a3[1], x2: b3[0], y2: b3[1], stroke: c.ink, visibility: showRot ? 'visible' : 'hidden' });
    K.attrs(qRot4, { x1: a4[0], y1: a4[1], x2: b4[0], y2: b4[1], stroke: c.ink, visibility: showRot ? 'visible' : 'hidden' });
    setHTML(lR3, T('W^3_\\varphi')); setHTML(lR4, T('B_\\varphi'));
    placeQ(lR3, b3[0] - 2, b3[1] - 10, 'translate(-100%,-50%)'); placeQ(lR4, b4[0] - 8, b4[1] + 4, 'translate(-100%,-50%)');
    lR3.style.display = lR4.style.display = showRot ? '' : 'none';
    // level-line caption / degenerate message
    lMsg.style.display = flat ? '' : 'none';
    if (flat) { setHTML(lMsg, K.rich(md.b === 0 ? 'no neutral vev: $q\\equiv0$' : '$q\\equiv0$')); placeQ(lMsg, cx, cy - 0.62 * sc); }
    lLev.style.display = flat || d1 > R * 0.95 ? 'none' : '';
    setHTML(lLev, K.rich('level sets $q=k^2q_1$, $k=1,2,3,4$'));
    var ll = P(-R + 0.04, -R + 0.05);
    placeQ(lLev, ll[0] + 4, ll[1] - 4, 'translate(0,-100%)');
  }
  function placeQ(n, x, y, tf) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = tf || 'translate(-50%,-50%)'; }

  /* -------------------------------------------------------- eigen strip */
  function drawEigen(c, md) {
    var J = jacobi(md.M), E = eigenpairs(J), zero = J.scale === 0;
    var neutralZero = md.b === 0 || md.mz2 === 0;
    var names = [
      { t: 'W^1', n: 'charged', col: c.series[6] },
      { t: 'W^2', n: 'charged', col: c.series[6] },
      neutralZero ? { t: 'W^3', n: 'neutral', col: c.series[2] } : { t: 'Z', n: 'neutral', col: c.series[2] },
      neutralZero ? { t: 'B', n: 'neutral', col: c.series[3] } : { t: 'A', n: 'photon', col: c.series[3] }
    ];
    E.forEach(function (e, k) {
      var card = eigCards[k], nmHtml = '<span class="em-sym">' + T(names[k].t) + '</span><span class="em-kind">' + names[k].n + '</span>';
      setHTML(card.nm, nmHtml);
      card.card.style.borderTopColor = names[k].col;
      var m = Math.sqrt(Math.max(0, e.lam));
      setHTML(card.ms, '<b>' + T('m') + ' = ' + (m === 0 ? '0' : m.toFixed(2) + ' GeV') + '</b><span class="em-m2">' + T('m^2') + ' = ' + num(e.lam) + ' GeV²</span>');
      e.u.forEach(function (x, i) {
        var b = card.bars[i], ax = Math.min(1, Math.abs(x));
        if (Math.abs(x) < 5e-13) x = 0;
        b.fill.style.left = (x >= 0 ? 50 : 50 - 50 * ax) + '%';
        b.fill.style.width = (50 * ax) + '%';
        b.fill.style.background = names[k].col;
        b.val.textContent = (x < 0 ? '\u2212' : x > 0 ? '+' : '\u2007') + Math.abs(x).toFixed(3);
      });
    });
    // Jacobi report
    var txt;
    if (zero) txt = K.rich('$v=0$ and no other vev: $M^2=0$. The vacuum is $\\SU(2)\\times\\U(1)$ symmetric, all four gauge bosons are massless and every basis diagonalises $M^2$.');
    else {
      var rs = J.rots.map(function (r) { return '(' + COMP[r.p] + ',' + COMP[r.q] + ')'; });
      var r0 = J.rots[0];
      if (J.rots.length === 0) txt = K.rich('Jacobi: $M^2$ is already diagonal — no rotation needed ($g\'=0$: $Z=W^3$, $A=B$, $\\theta_W=0$).');
      else {
        var ang = r0.angle * DEG, rel = Math.abs(r0.angle - md.thw) < 1e-9 ? '= \\theta_W' : (Math.abs(r0.angle - (md.thw - Math.PI / 2)) < 1e-9 ? '=\\theta_W-90^\\circ' : '');
        txt = K.rich('Jacobi: ' + J.rots.length + ' rotation' + (J.rots.length > 1 ? 's' : '') + ' in the $' + rs[0] + '$ plane, by $' + ang.toFixed(3) + '^\\circ' + rel + '$; ' +
          J.sweeps + ' sweep' + (J.sweeps === 1 ? '' : 's') + '. Residual $\\lVert M^2-O\\Lambda O^{\\mathsf T}\\rVert=' + sci(J.residual) + '\\,\\mathrm{GeV^2}$. ') +
          K.rich('The charged pair combines into $W^\\pm=(W^1\\mp\\ii W^2)/\\sqrt2$ with the same mass.');
      }
    }
    setHTML(eigFoot, txt);
  }
  function sci(x) {
    if (x === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, e);
    return m.toFixed(1) + '\\times10^{' + e + '}';
  }

  /* ------------------------------------------------------------ readouts */
  function readouts(md) {
    ro.set('thw', (md.thw * DEG).toFixed(2) + '°');
    ro.set('s2w', Math.pow(Math.sin(md.thw), 2).toFixed(4));
    ro.set('mw', Math.sqrt(md.mw2).toFixed(2) + ' GeV');
    ro.set('mz', Math.sqrt(md.mz2).toFixed(2) + ' GeV');
    ro.set('mg', '0 (exactly)');
    var rho = md.rho;
    if (!isFinite(rho)) {
      ro.set('rho', isNaN(rho) ? '— (no vev)' : '∞ (m<sub>Z</sub> = 0)');
      ro.set('pull', '—');
    } else {
      ro.set('rho', rho.toFixed(6) + (Math.abs(rho - 1) < 1e-12 ? ' (= 1)' : ''));
      var pull = (rho - RHO0) / RHO_SIG;
      ro.set('pull', '<span class="' + (Math.abs(pull) <= 2 ? 'vk-ok' : 'vk-bad') + '">' + (pull < 0 ? '−' : '+') + Math.abs(pull).toFixed(1) + 'σ ' + (Math.abs(pull) <= 2 ? '✓' : '✗') + '</span>');
    }
    ro.set('vmax', allowedText());
  }
  function vLimit(mult, v) {     // largest V with ρ inside ρ₀ ± 2σ (ρ is monotonic in V)
    if (mult === 'none') return null;
    var lo = RHO0 - 2 * RHO_SIG, hi = RHO0 + 2 * RHO_SIG;
    var r30 = rhoOf(mult, 30, v);
    if (!(v > 0)) return { none: true };
    if (Math.abs(rhoOf(mult, 30, v) - 1) < 1e-12) return { all: true };
    if (r30 >= lo && r30 <= hi) return { all: true };
    var a = 0, b = 30;
    for (var it = 0; it < 60; it++) { var m = (a + b) / 2, r = rhoOf(mult, m, v); if (r >= lo && r <= hi) a = m; else b = m; }
    return { max: a };
  }
  function allowedText() {
    var L = vLimit(st.mult, st.v);
    if (!L) return '<span class="em-dim">no extra multiplet</span>';
    if (L.none) return '—';
    if (L.all) return 'any (ρ = 1)';
    return K.tex('V<' + L.max.toFixed(2) + '\\GeV');
  }

  /* ------------------------------------------------------------ ρ chart */
  var rhoKey = '';
  function configureRho() {
    var Y = CR.yAxis;
    if (st.wide) { Y.min = 0.94; Y.max = 1.06; Y.ticks = [0.94, 0.96, 0.98, 1, 1.02, 1.04, 1.06]; Y.format = function (x) { return x.toFixed(2); }; }
    else { Y.min = 0.996; Y.max = 1.004; Y.ticks = [0.996, 0.998, 1, 1.002, 1.004]; Y.format = function (x) { return x.toFixed(3); }; }
    CR.redraw();
  }
  function drawRho(force) {
    if (!(CR.iw > 0) || !(CR.ih > 0)) return;        // not laid out yet
    var key = [st.v, st.mult, st.V, st.wide, CR.w, CR.h, K.colors(el).dark].join('|');
    if (!force && key === rhoKey) return;
    rhoKey = key;
    var c = K.colors(el), L = CR.margin.l, R = CR.margin.l + CR.iw, Tp = CR.margin.t, B = CR.margin.t + CR.ih;
    var acc = c.accent;
    drawRhoLegend(c);
    // measured band
    function yc(r) { return CR.y(r); }
    K.attrs(band2, { x: L, width: Math.max(0, CR.iw), y: yc(RHO0 + 2 * RHO_SIG), height: Math.max(1, yc(RHO0 - 2 * RHO_SIG) - yc(RHO0 + 2 * RHO_SIG)), fill: K.alpha(acc, c.dark ? 0.16 : 0.12) });
    K.attrs(band1, { x: L, width: Math.max(0, CR.iw), y: yc(RHO0 + RHO_SIG), height: Math.max(1, yc(RHO0 - RHO_SIG) - yc(RHO0 + RHO_SIG)), fill: K.alpha(acc, c.dark ? 0.3 : 0.24) });
    K.attrs(bandC, { x1: L, x2: R, y1: yc(RHO0), y2: yc(RHO0), stroke: acc });
    setHTML(lBand, K.rich(CR.iw < 430 ? 'measured $\\rho_0$ (1σ, 2σ)' : 'measured $\\rho_0=1.00031\\pm0.00019$ (1σ, 2σ)'));
    var yl = yc(RHO0 + 2 * RHO_SIG) - 10;
    placeR(lBand, R - 6, st.wide ? yc(RHO0) - 12 : Math.max(Tp + 10, yl), 'translate(-100%,-50%)');
    // ρ = 1: SM, second doublet, septet (exactly, for any V)
    var selOne = st.mult === 'doublet' || st.mult === 'septet';
    K.attrs(rhoOne, { x1: L, x2: R, y1: yc(1), y2: yc(1), stroke: selOne ? c.series[MULTS[st.mult].slot] : c.ink2, 'stroke-width': selOne ? 2.6 : 1.4 });
    setHTML(lOne, K.rich('SM, 2nd doublet, septet: $\\rho=1$ exactly'));
    placeR(lOne, R - 6, yc(1) + 11, 'translate(-100%,-50%)');
    lOne.style.fontWeight = selOne ? '650' : '';
    // triplets
    var Vs = K.linspace(0, 30, 241);
    ['real', 'complex'].forEach(function (k) {
      var pts = Vs.map(function (V) { return [V, rhoOf(k, V, st.v)]; }), sel = st.mult === k;
      K.attrs(rhoPaths[k], { d: K.path(pts, CR.x, CR.y), stroke: c.series[MULTS[k].slot], 'stroke-width': sel ? 2.6 : 1.6, 'stroke-opacity': sel || st.mult === 'none' ? 1 : 0.55 });
    });
    // direct labels for the triplets, where the curve leaves the window (or at its end)
    placeCurveLabel(lReal, 'real', 'real triplet ($Y=0$): $\\rho>1$', c);
    placeCurveLabel(lComplex, 'complex', 'complex triplet ($Y=1$): $\\rho<1$', c);
    // current point + allowed region
    var showDot = st.mult !== 'none';
    var rr = showDot ? rhoOf(st.mult, st.V, st.v) : NaN, yy = yc(rr);
    var inside = isFinite(yy) && yy >= Tp - 1 && yy <= B + 1;
    if (showDot && isFinite(yy)) K.attrs(rhoDot, { cx: CR.x(st.V), cy: Math.max(Tp, Math.min(B, yy)), fill: c.series[MULTS[st.mult].slot], stroke: c.surface, visibility: 'visible', 'stroke-dasharray': inside ? null : '2 2' });
    else rhoDot.setAttribute('visibility', 'hidden');
    var Lm = vLimit(st.mult, st.v);
    if (Lm && Lm.max != null) {
      var wAllow = Math.max(0, CR.x(Lm.max) - L);
      K.attrs(allowRect, { x: L, y: Tp, width: wAllow, height: Math.max(0, CR.ih), fill: K.alpha(c.ink, c.dark ? 0.06 : 0.045), visibility: 'visible' });
      setHTML(lAllow, wAllow > 64 ? '2σ allowed' : '2σ');
      placeR(lAllow, L + wAllow / 2, B - 11, 'translate(-50%,-50%)');
      lAllow.style.display = '';
    } else { allowRect.setAttribute('visibility', 'hidden'); lAllow.style.display = 'none'; }
  }
  function placeCurveLabel(n, k, text, c) {
    var Y = CR.yAxis, Vexit = 30, txt = K.rich(text);
    for (var V = 0; V <= 30; V += 0.05) { var r = rhoOf(k, V, st.v); if (!(r >= Y.min && r <= Y.max)) { Vexit = V; break; } }
    setHTML(n, txt);
    var r2 = rhoOf(k, Math.max(0, Vexit - 0.05), st.v), x = CR.x(Math.max(0, Vexit - 0.05)), y = CR.y(r2);
    if (!isFinite(y)) { n.style.display = 'none'; return; }
    n.style.display = '';
    var up = k === 'real', T0 = CR.margin.t, B0 = CR.margin.t + CR.ih;
    if (Vexit >= 30) {               // curve ends inside the window: label its end, on the side that has room
      var above = up ? y - 12 >= T0 + 9 : y + 12 > B0 - 9;
      placeR(n, x - 4, y + (above ? -12 : 12), 'translate(-100%,-50%)');
    }
    else placeR(n, x + 8, Math.max(CR.margin.t + 10, Math.min(CR.margin.t + CR.ih - 10, y + (up ? 10 : -10))), 'translate(0,-50%)');
    n.style.opacity = st.mult === 'none' || st.mult === k ? '1' : '0.6';
  }
  function placeR(n, x, y, tf) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = tf || 'translate(-50%,-50%)'; }

  // drag on the ρ chart sets V; hover shows ρ of every multiplet at that V. The drag is horizontal, so the
  // chart keeps vertical panning for the page (touch-action: pan-y). A touch first has to move sideways
  // (more than 6 px, mostly horizontally) before V follows it; a vertical swipe only scrolls, a tap sets V.
  CR.svg.style.touchAction = 'pan-y';
  var drag = null;                 // {x0, y0, mode: 'pending' | 'drag' | 'scroll'}
  function rhoPointer(e, setV) {
    if (!(CR.iw > 0)) return;
    var r = CR.svg.getBoundingClientRect(), px = e.clientX - r.left, V = CR.xInv(px);
    if (!(V >= -0.5 && V <= 30.5)) { tipR.hide(); rhoHoverLine.setAttribute('visibility', 'hidden'); return; }
    V = Math.max(0, Math.min(30, V));
    if (setV && st.mult !== 'none') { slVx.set(Math.round(V * 100) / 100); }
    var c = K.colors(el);
    K.attrs(rhoHoverLine, { x1: CR.x(V), x2: CR.x(V), y1: CR.margin.t, y2: CR.margin.t + CR.ih, stroke: c.axis, visibility: 'visible' });
    var rows = MULT_ORDER.map(function (k) {
      var rr = rhoOf(k, V, st.v);
      return '<div' + (k === st.mult ? ' class="em-tt-sel"' : '') + '>' + MULTS[k].label.replace(/ \(.*/, '') + ': ' + K.tex('\\rho=' + (isFinite(rr) ? rr.toFixed(5) : '-')) + '</div>';
    });
    tipR.show('<div class="em-tt-h">' + K.tex('V=' + V.toFixed(2) + '\\GeV') + '</div>' + rows.join(''), CR.x(V), CR.margin.t + 30);
  }
  function rhoHide() { tipR.hide(); rhoHoverLine.setAttribute('visibility', 'hidden'); }
  CR.svg.addEventListener('pointerdown', function (e) {
    drag = { x0: e.clientX, y0: e.clientY, mode: e.pointerType === 'touch' ? 'pending' : 'drag' };
    try { CR.svg.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    rhoPointer(e, drag.mode === 'drag');
  });
  CR.svg.addEventListener('pointermove', function (e) {
    if (drag && drag.mode === 'pending') {
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.mode = Math.abs(dx) > Math.abs(dy) ? 'drag' : 'scroll';
    }
    if (drag && drag.mode === 'scroll') return;
    rhoPointer(e, !!drag);
  });
  CR.svg.addEventListener('pointerup', function (e) { if (drag && drag.mode === 'pending') rhoPointer(e, true); drag = null; });
  CR.svg.addEventListener('pointercancel', function () { drag = null; rhoHide(); });
  // touch: pointerleave fires right after a tap, keep the readout tooltip until a scroll or a tap elsewhere
  CR.svg.addEventListener('pointerleave', function (e) { if (!drag && e.pointerType !== 'touch') rhoHide(); });

  // heat-map tooltips: symbolic entry
  function symEntry(i, j, md) {
    var phi0 = st.phi * DEG < 0.005, ext = st.mult !== 'none';
    var bS = ext ? 'b' : '\\tfrac14v^2';
    if (i < 2 && j < 2) {
      if (i !== j) return { tex: '0', why: '$W^1$ and $W^2$ do not mix' };
      return { tex: 'm_W^2=' + (ext ? 'g^2S' : '\\tfrac14g^2v^2'), why: 'charged block' };
    }
    if ((i < 2) !== (j < 2)) return { tex: '0', why: 'no charged–neutral mixing: $\\U(1)_{\\rm em}$ is unbroken' };
    if (phi0) {
      if (i === 2 && j === 2) return { tex: 'g^2' + (ext ? 'b' : '\\,\\tfrac14v^2'), why: '$=m_Z^2\\cos^2\\theta_W$' };
      if (i === 3 && j === 3) return { tex: "g'^2" + (ext ? 'b' : '\\,\\tfrac14v^2'), why: '$=m_Z^2\\sin^2\\theta_W$' };
      return { tex: "-gg'" + (ext ? 'b' : '\\,\\tfrac14v^2'), why: '$W^3$–$B$ mixing' };
    }
    if (i === 2 && j === 2) return { tex: 'm_Z^2\\cos^2(\\theta_W-\\varphi)', why: 'rotated basis' };
    if (i === 3 && j === 3) return { tex: 'm_Z^2\\sin^2(\\theta_W-\\varphi)', why: 'rotated basis' };
    return { tex: '-\\tfrac12m_Z^2\\sin2(\\theta_W-\\varphi)', why: 'vanishes at $\\varphi=\\theta_W$' };
  }
  function matTip(e) {
    var t = e.target.closest && e.target.closest('.em-cell');
    if (!t || !lastModel) { tipM.hide(); return; }
    var i = +t.dataset.i, j = +t.dataset.j, se = symEntry(i, j, lastModel), names = basisNames(st.phi, lastModel.thw);
    var ext = st.mult !== 'none';
    var r = matWrap.getBoundingClientRect(), cr = t.getBoundingClientRect();
    tipM.show('<div class="em-tt-h">' + K.tex('M^2_{' + names[i] + '\\,' + names[j] + '}=' + se.tex) + '</div><div>= ' + t.textContent + ' GeV²</div><div class="em-dim">' + K.rich(se.why) + '</div>' +
      (ext ? '<div class="em-dim">' + K.rich('$S=\\tfrac14v^2+c[T(T+1)-Y^2]V^2$, $b=\\tfrac14v^2+2Y^2V^2$') + '</div>' : ''),
      cr.left - r.left + cr.width / 2, cr.top - r.top);
  }
  mat.addEventListener('pointermove', matTip);
  mat.addEventListener('pointerdown', matTip);
  mat.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') tipM.hide(); });
  function onDocDown(e) {
    if (!mat.contains(e.target)) tipM.hide();
    if (!CR.svg.contains(e.target)) rhoHide();
  }
  document.addEventListener('pointerdown', onDocDown);

  /* ------------------------------------------------------ φ animation */
  var animating = false, aFrom = 0, aTo = 0, aT = 1, aLock = false;
  var anim = K.loop(f.root, function (dt) {
    aT = Math.min(1, aT + dt / 1.1);
    var e = aT < 0.5 ? 4 * aT * aT * aT : 1 - Math.pow(-2 * aT + 2, 3) / 2;
    st.phi = aFrom + (aTo - aFrom) * e;
    slPhi.set(st.phi * DEG, true);
    update();
    if (aT >= 1) { anim.stop(); animating = false; st.lock = aLock; st.phi = aTo; slPhi.set(aTo * DEG, true); update(); }
  });
  function animatePhi(to, lock) {
    aFrom = st.phi; aTo = to; aLock = lock;
    if (Math.abs(aTo - aFrom) < 1e-6) { st.lock = lock; update(); return; }
    if (K.reducedMotion) { st.phi = to; st.lock = lock; slPhi.set(to * DEG, true); update(); return; }
    animating = true; aT = 0; anim.start();
  }

  /* ---------------------------------------------------------- lifecycle */
  var ro2 = window.ResizeObserver ? new ResizeObserver(function () { var w0 = qGeom.w; qLayout(); if (Math.abs(qGeom.w - w0) > 1 && lastModel) update(); }) : null;
  if (ro2) ro2.observe(qBox); else window.addEventListener('resize', function () { qLayout(); update(); });
  var unTheme = K.onTheme(function () { rhoKey = ''; update(); });
  qLayout();
  built = true;
  // presets (data-preset): rho | real-triplet | complex-triplet | septet | custodial | diagonal
  var pr = opts.dataset && opts.dataset.preset;
  if (pr === 'rho' || pr === 'real-triplet') { selM.set('real'); }
  else if (pr === 'complex-triplet') selM.set('complex');
  else if (pr === 'septet') selM.set('septet');
  else if (pr === 'custodial') { slGp.set(0); }
  update();
  if (pr === 'diagonal') { st.phi = model(st).thw; st.lock = true; slPhi.set(st.phi * DEG, true); update(); }

  return {
    destroy: function () { anim.destroy(); unTheme(); if (ro2) ro2.disconnect(); document.removeEventListener('pointerdown', onDocDown); },
    _state: st, _model: function () { return model(st); }, _jacobi: function () { return jacobi(model(st).M); },
    _eigen: function () { return eigenpairs(jacobi(model(st).M)); }, _rhoOf: rhoOf, _vLimit: vLimit,
    _controls: { g: slG, gp: slGp, v: slV, phi: slPhi, mult: selM, V: slVx, axis: segR, diag: btnDiag }
  };

  /* ---------------------------------------------------------------- style */
  function injectStyle() {
    if (document.getElementById('em-style')) return;
    var css = [
      '.em-top { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 16px 22px; align-items: start; }',
      '.em-card { min-width: 0; }',
      '.em-h { font-size: .8rem; font-weight: 650; color: var(--chart-ink); margin: 2px 0 8px; line-height: 1.35; }',
      '.em-h .katex { font-size: 1em; }',
      '.em-mt { margin-top: 18px; }',
      '.em-unit { font-weight: 400; color: var(--chart-ink-2); }',
      '.em-sub { font-size: .75rem; color: var(--chart-ink-2); margin-top: 8px; line-height: 1.45; }',
      '.em-sub .katex { font-size: 1em; }',
      '.em-matwrap { position: relative; }',
      '.em-mat { display: grid; grid-template-columns: 34px repeat(4, minmax(0, 1fr)); gap: 4px; }',
      '.em-corner { display: flex; align-items: center; justify-content: center; font-size: .78rem; color: var(--chart-ink-2); }',
      '.em-lab { display: flex; align-items: center; justify-content: center; font-size: .84rem; color: var(--chart-ink-2); min-height: 22px; }',
      '.em-cell { aspect-ratio: 1.3 / 1; min-height: 40px; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums; font-size: .82rem; font-weight: 600; color: var(--chart-ink); border: 1px solid color-mix(in srgb, var(--chart-ink-2) 22%, transparent); transition: background-color .12s; }',
      '.em-cell.zero { color: var(--chart-ink-2); font-weight: 400; }',
      '.em-cell.off { border-style: dashed; opacity: .75; }',
      '.em-qbox { position: relative; }',
      '.em-qsvg { display: block; width: 100%; touch-action: auto !important; }',
      '.em-qlabels > .em-ql { position: absolute; font-size: .8rem; color: var(--chart-ink-2); white-space: nowrap; background: color-mix(in srgb, var(--chart-surface) 78%, transparent); padding: 0 3px; border-radius: 4px; line-height: 1.35; }',
      '.em-qlabels > .em-strong { color: var(--chart-ink); font-weight: 650; }',
      '.em-qlabels .em-mass { font-weight: 400; color: var(--chart-ink-2); font-size: .92em; }',
      '.em-qlabels > .em-dim { color: var(--chart-ink-2); }',
      '.em-qlabels > .em-tiny { font-size: .7rem; }',
      '.em-qlabels > .em-msg { color: var(--chart-ink); background: var(--chart-surface); padding: 2px 6px; border-radius: 6px; border: 1px solid var(--rule); }',
      '.em-eigs { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }',
      '.em-eig { border: 1px solid var(--rule); border-top: 3px solid var(--rule); border-radius: 10px; padding: 7px 10px 9px; background: color-mix(in srgb, var(--chart-surface) 90%, var(--bg-sunk)); min-width: 0; }',
      '.em-nm { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }',
      '.em-sym { font-size: 1rem; font-weight: 700; color: var(--chart-ink); }',
      '.em-kind { font-size: .68rem; color: var(--chart-ink-2); text-transform: uppercase; letter-spacing: .06em; font-weight: 650; text-align: right; }',
      '.em-ms { font-size: .78rem; color: var(--chart-ink); font-variant-numeric: tabular-nums; margin-top: 2px; display: flex; flex-direction: column; }',
      '.em-m2 { color: var(--chart-ink-2); font-size: .72rem; }',
      '.em-ms .katex { font-size: 1em; }',
      '.em-vec { display: grid; grid-template-columns: 26px minmax(0, 1fr) 46px; gap: 3px 6px; align-items: center; margin-top: 7px; font-size: .74rem; }',
      '.em-vl { color: var(--chart-ink-2); }',
      '.em-vv { text-align: right; font-variant-numeric: tabular-nums; color: var(--chart-ink); }',
      '.em-bar { position: relative; height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--chart-ink-2) 12%, transparent); }',
      '.em-bar::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--chart-ink-2); opacity: .6; }',
      '.em-bar i { position: absolute; top: 0; bottom: 0; border-radius: 4px; transition: none; }',
      '.em-rhobox .vk-label-layer > .em-rl { font-size: .74rem; color: var(--chart-ink); background: color-mix(in srgb, var(--chart-surface) 80%, transparent); padding: 0 3px; border-radius: 3px; }',
      '.em-rhobox .vk-label-layer > .em-dim { color: var(--chart-ink-2); }',
      '.em-ro { grid-template-columns: minmax(0, 1fr) auto; }',
      '.em-ro .v { white-space: nowrap; }',
      '.em-tt-h { font-weight: 700; margin-bottom: 2px; }',
      '.em-tt-sel { font-weight: 700; }',
      '.em-dim { color: var(--chart-ink-2); }',
      '.em-nw { white-space: nowrap; }',
      '.em-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 4px 6px 0; font-size: .76rem; color: var(--chart-ink-2); }',
      '.em-li { display: flex; align-items: center; gap: 6px; }',
      '.em-legend .em-li svg { flex: none; display: inline; width: 24px; height: 12px; }'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'em-style'; s.textContent = css;
    document.head.appendChild(s);
  }
});
