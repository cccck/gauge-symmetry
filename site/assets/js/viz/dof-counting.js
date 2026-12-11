/*
 * dof-counting — Degrees of freedom are conserved in the Higgs mechanism (Higgs §5).
 *
 * One token per physical degree of freedom (unitary-gauge counting):
 *   ● transverse polarisation of a vector (helicity ±1)   ◆ longitudinal polarisation (helicity 0)
 *   ■ real scalar component (orange = would-be Goldstone, green = Higgs boson h)
 * A scrub parameter t ∈ [0, 1] ("symmetric ↔ broken") drives three stages:
 *   1. t ∈ [0, .25]   the vacuum expectation value appears; the scalar multiplet splits into
 *                     Goldstone directions (broken generators) and the radial mode h; names change
 *   2. t ∈ [.25, .8]  each Goldstone travels into the vector boson that eats it; massive cards grow 2 → 3
 *   3. t ∈ [.8, 1]    the Goldstone square turns into a diamond: the longitudinal polarisation
 * Models: abelian Higgs (U(1) → nothing), Standard Model (SU(2)×U(1)_Y → U(1)_em),
 * Georgi–Glashow (SU(2) with a real triplet → U(1)).
 */
VizKit.register('dof-counting', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var explorer = opts.track === 'explorer';

  /* ---------------------------------------------------------------- models */
  var MODELS = {
    abelian: {
      name: 'Abelian Higgs model', short: 'Abelian Higgs',
      G: '\\U(1)', H: '\\{1\\}', dimG: 1, dimH: 0, vac: 'S^1', broken: '$Q$',
      vev: '\\langle\\phi\\rangle=v/\\sqrt2',
      vectors: [
        { pre: 'A_\\mu', post: 'A_\\mu', massive: true, mass: '$m_A=qv$' }
      ],
      scalar: { pre: '\\phi', preSub: 'complex scalar', post: 'h', comps: [
        { pre: '\\phi_1', post: 'h', role: 'h', tip: 'radial mode: $\\phi=(v+h)\\,e^{\\ii G/v}/\\sqrt2$' },
        { pre: '\\phi_2', post: 'G', role: 'G', to: 0, tip: 'phase (angular) mode $G$, the would-be Goldstone boson of the broken $\\U(1)$' }
      ], hMass: '$m_h=\\sqrt{2\\lambda}\\,v$' },
      before: ['$2$', '$+\\,2$', '$=4$'], after: ['$3$', '$+\\,1$', '$=4$'],
      beforeTex: 'A_\\mu\\ (2)+\\phi\\ (2)=4', afterTex: 'A_\\mu\\ (3)+h\\ (1)=4',
      mix: ''
    },
    sm: {
      name: 'Standard Model', short: 'Standard Model',
      G: '\\SU(2)_L\\times\\U(1)_Y', H: '\\U(1)_{\\rm em}', dimG: 4, dimH: 1, vac: 'S^3', broken: '$T^1,\\ T^2,\\ T^3-Y$',
      vev: '\\langle\\Phi\\rangle=(0,\\,v/\\sqrt2)^{T}',
      vectors: [
        { pre: 'W^1_\\mu', post: 'W^+', massive: true, mass: '$80.4\\GeV$' },
        { pre: 'W^2_\\mu', post: 'W^-', massive: true, mass: '$80.4\\GeV$' },
        { pre: 'W^3_\\mu', post: 'Z', massive: true, mass: '$91.2\\GeV$' },
        { pre: 'B_\\mu', post: '\\gamma', massive: false, mass: '$m_\\gamma=0$' }
      ],
      scalar: { pre: '\\Phi', preSub: 'complex doublet', post: 'h', comps: [
        { pre: '\\phi_1', post: 'G^+', role: 'G', to: 0, tip: '$\\phi^+=(\\phi_1+\\ii\\phi_2)/\\sqrt2$: the pair $\\phi_1,\\phi_2$ forms the charged Goldstones $G^\\pm$, eaten by $W^\\pm$' },
        { pre: '\\phi_2', post: 'G^-', role: 'G', to: 1, tip: '$\\phi^+=(\\phi_1+\\ii\\phi_2)/\\sqrt2$: the pair $\\phi_1,\\phi_2$ forms the charged Goldstones $G^\\pm$, eaten by $W^\\pm$' },
        { pre: '\\phi_3', post: 'h', role: 'h', tip: '$\\phi^0=(v+h+\\ii G^0)/\\sqrt2$: the radial mode $h$ is the Higgs boson' },
        { pre: '\\phi_4', post: 'G^0', role: 'G', to: 2, tip: '$\\phi^0=(v+h+\\ii G^0)/\\sqrt2$: the neutral Goldstone $G^0$ is eaten by the $Z$' }
      ], hMass: '$125.1\\GeV$' },
      beforeTex: 'W^{1,2,3}_\\mu,\\,B_\\mu\\ (4\\times2)+\\Phi\\ (4)=12', afterTex: 'W^\\pm,\\,Z\\ (3\\times3)+\\gamma\\ (2)+h\\ (1)=12',
      mix: 'The cards are relabelled in pairs, not one to one: $W^\\pm=(W^1\\mp\\ii W^2)/\\sqrt2$, and $Z=\\cos\\theta_W\\,W^3-\\sin\\theta_W\\,B$, $A=\\sin\\theta_W\\,W^3+\\cos\\theta_W\\,B$ mix $W^3$ with $B$. Likewise $G^\\pm$ are combinations of $\\phi_1,\\phi_2$.'
    },
    gg: {
      name: 'SU(2) with a real triplet (Georgi–Glashow)', short: '$\\SU(2)$ + triplet',
      G: '\\SU(2)', H: '\\U(1)', dimG: 3, dimH: 1, vac: 'S^2', broken: '$T^1,\\ T^2$',
      vev: '\\langle\\vec\\phi\\rangle=(0,\\,0,\\,v)',
      vectors: [
        { pre: 'W^1_\\mu', post: 'W^+', massive: true, mass: '$m_W=gv$' },
        { pre: 'W^2_\\mu', post: 'W^-', massive: true, mass: '$m_W=gv$' },
        { pre: 'W^3_\\mu', post: '\\gamma', massive: false, mass: '$m_\\gamma=0$' }
      ],
      scalar: { pre: '\\vec\\phi', preSub: 'real triplet', post: 'h', comps: [
        { pre: '\\phi^1', post: 'G^+', role: 'G', to: 0, tip: '$\\phi^1,\\phi^2$ point along the broken generators $T^{1},T^{2}$; their combinations $G^\\pm$ are eaten by $W^\\pm$' },
        { pre: '\\phi^2', post: 'G^-', role: 'G', to: 1, tip: '$\\phi^1,\\phi^2$ point along the broken generators $T^{1},T^{2}$; their combinations $G^\\pm$ are eaten by $W^\\pm$' },
        { pre: '\\phi^3', post: 'h', role: 'h', tip: 'fluctuation of the length of $\\vec\\phi$: the massive scalar $h$' }
      ], hMass: '$m_h\\neq0$' },
      beforeTex: 'W^{1,2,3}_\\mu\\ (3\\times2)+\\vec\\phi\\ (3)=9', afterTex: 'W^\\pm\\ (2\\times3)+\\gamma\\ (2)+h\\ (1)=9',
      mix: 'The first two cards are relabelled as a pair, $W^\\pm=(W^1\\mp\\ii W^2)/\\sqrt2$ (and $G^\\pm$ from $\\phi^1,\\phi^2$); $W^3$ itself is the massless photon of the unbroken $\\U(1)$.'
    }
  };
  var st = { model: 'sm', t: 0 };

  /* ---------------------------------------------------------------- frame */
  var f = K.frame(el, { title: 'Counting degrees of freedom across the Higgs mechanism', subtitle: 'one token per physical degree of freedom (unitary gauge)', layout: 'side' });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }
  var box = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box);
  var svg = K.svg('svg', { class: 'vk-chart', role: 'img', 'aria-label': 'Degree-of-freedom tokens before and after symmetry breaking' }, box);
  svg.style.overflow = 'visible'; svg.style.touchAction = 'auto';
  var gPaths = K.svg('g', null, svg), gCards = K.svg('g', null, svg), gTok = K.svg('g', null, svg);
  var layer = K.el('div', { class: 'vk-label-layer' });
  box.appendChild(layer);
  var tip = K.tooltip(box);
  var tally = K.el('div', { style: { display: 'grid', gap: '4px', padding: '6px 8px 2px', fontSize: '.86rem' } });
  f.stage.appendChild(tally);
  var legendBox = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 16px', padding: '8px 8px 2px', fontSize: '.78rem', color: 'var(--chart-ink-2)', alignItems: 'center' } });
  f.stage.appendChild(legendBox);
  var noteBox = K.el('div', { style: { display: 'grid', gap: '6px', padding: '8px 6px 2px' } });
  f.stage.appendChild(noteBox);

  /* ---------------------------------------------------------------- panel */
  if (explorer) f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Each token is one degree of freedom. Breaking the symmetry neither creates nor destroys any: the would-be Goldstone bosons become the third (longitudinal) polarisation of the massive vector bosons.') }));
  var seg = K.segmented({ parent: f.panel, label: 'Model', value: st.model, options: [
    { value: 'abelian', label: 'Abelian Higgs' }, { value: 'sm', label: 'Standard Model' }, { value: 'gg', label: '$\\SU(2)$ + real triplet', title: 'Georgi–Glashow model' }],
    onChange: function (v) { setModel(v); } });
  var gS = K.group(f.panel, 'Symmetric ↔ broken');
  var sT = K.slider({ parent: gS, label: 'Breaking', min: 0, max: 1, step: 0.001, value: 0,
    format: function (v) { return v <= 0.001 ? 'symmetric' : v >= 0.999 ? 'broken' : (v < 0.25 ? 'vev forms…' : v < 0.8 ? 'Goldstones eaten…' : 'longitudinal…'); },
    onInput: function (v) { stopAnim(); st.t = v; update(); } });
  var brow = K.el('div', { class: 'vk-btns' });
  gS.appendChild(brow);
  var bPlay = K.button({ parent: brow, label: 'Break the symmetry', primary: true, onClick: togglePlay });
  K.button({ parent: brow, label: 'Reset', onClick: function () { stopAnim(); st.t = 0; sT.set(0, true); update(); } });
  var ro = K.readout({ parent: f.panel, rows: [
    { key: 'gauge group $G$', id: 'G' },
    { key: 'unbroken $H$', id: 'H' },
    { key: '$\\dim G$', id: 'dG' },
    { key: '$\\dim H$', id: 'dH' },
    { key: 'broken generators', id: 'gen' },
    { key: '$\\dim G-\\dim H$ = eaten', id: 'eat' },
    { key: 'vacuum manifold $G/H$', id: 'vac' },
    { key: 'degrees of freedom', id: 'dof' }
  ] });
  K.note(noteBox, 'A massless spin-1 particle has the two helicities $\\pm1$; a massive one has $2s+1=3$ polarisations. Each broken generator supplies one Goldstone direction (the tangent space of the vacuum manifold $G/H$), which becomes the missing longitudinal polarisation of one vector boson — no degree of freedom is created or lost.');
  var mixNote = K.note(noteBox, '');   // model-specific: which fields the relabelled cards really are
  K.note(noteBox, 'Unitary-gauge counting. In $R_\\xi$ gauges the would-be Goldstones stay in the Lagrangian as unphysical fields with mass$^2$ $\\xi m_V^2$; physical results do not depend on $\\xi$. SM masses: $m_W=80.36$, $m_Z=91.19$, $m_h=125.1\\GeV$ (tree level: $m_W=gv/2$, $m_Z=\\sqrt{g^2+g\'^2}\\,v/2$).');

  /* ---------------------------------------------------------------- colours / legend */
  var C = null;
  function readColors() { C = K.colors(el); }
  function shapeSVG(kind, color, ring) {
    var s = '<svg width="16" height="16" viewBox="-8 -8 16 16" style="flex:0 0 auto;overflow:visible;width:16px;height:16px;display:inline-block">';
    if (kind === 'T') s += '<circle r="5.2" fill="' + color + '" stroke="' + ring + '" stroke-width="1.6"/>';
    else if (kind === 'L') s += '<rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.2" transform="rotate(45)" fill="' + color + '" stroke="' + ring + '" stroke-width="1.6"/>';
    else s += '<rect x="-4.8" y="-4.8" width="9.6" height="9.6" rx="1.2" fill="' + color + '" stroke="' + ring + '" stroke-width="1.6"/>';
    return s + '</svg>';
  }
  function drawLegend() {
    var items = [
      ['T', C.series[0], 'transverse polarisation (helicity $\\pm1$)'],
      ['L', C.series[1], 'longitudinal polarisation (helicity $0$)'],
      ['S', C.series[1], 'would-be Goldstone'],
      ['S', C.series[2], 'physical scalar $h$'],
      ['S', C.ink2, 'scalar component (symmetric phase)']
    ];
    legendBox.innerHTML = '';
    items.forEach(function (it) {
      legendBox.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' }, html: shapeSVG(it[0], it[1], C.surface) + '<span>' + K.rich(it[2]) + '</span>' }));
    });
  }

  /* ---------------------------------------------------------------- scene objects */
  var M = null, cards = [], toks = [], paths = [], labs = [];
  function htmlLabel(html, style) {
    var n = K.el('div', { html: K.rich(html) });
    n.style.lineHeight = '1.2';
    if (style) Object.assign(n.style, style);
    layer.appendChild(n);
    labs.push(n);
    return n;
  }
  function build() {
    gPaths.innerHTML = ''; gCards.innerHTML = ''; gTok.innerHTML = '';
    labs.forEach(function (n) { n.remove(); }); labs = [];
    cards = []; toks = []; paths = [];
    M = MODELS[st.model];
    // vector cards
    M.vectors.forEach(function (v, i) {
      var c = { kind: 'V', i: i, def: v };
      c.rect = K.svg('rect', { rx: 10, ry: 10, 'stroke-width': 1.2 }, gCards);
      c.hPre = htmlLabel('$' + v.pre + '$', { fontSize: '.98rem', fontWeight: '600' });
      c.hPost = htmlLabel('$' + v.post + '$', { fontSize: '.98rem', fontWeight: '600' });
      c.sPre = htmlLabel('massless · 2', { fontSize: '.68rem' });
      c.sPost = htmlLabel(v.massive ? 'massive · 3' : 'massless · 2', { fontSize: '.68rem' });
      c.mass = htmlLabel(v.mass, { fontSize: '.72rem' });
      cards.push(c);
      for (var j = 0; j < 2; j++) toks.push(mkTok('T', { card: i, j: j, tip: function (vv, jj) { return function (ph) { return '<b>' + K.tex(ph < 0.5 ? vv.pre : vv.post) + '</b>: transverse polarisation (helicity ' + (jj ? '−1' : '+1') + ')'; }; }(v, j) }));
    });
    // scalar card
    var sc = { kind: 'S', def: M.scalar };
    sc.rect = K.svg('rect', { rx: 10, ry: 10, 'stroke-width': 1.2 }, gCards);
    sc.hPre = htmlLabel('$' + M.scalar.pre + '$', { fontSize: '.98rem', fontWeight: '600' });
    sc.hPost = htmlLabel('$' + M.scalar.post + '$', { fontSize: '.98rem', fontWeight: '600' });
    sc.sPre = htmlLabel(M.scalar.preSub + ' · ' + M.scalar.comps.length, { fontSize: '.68rem' });
    sc.sPost = htmlLabel('real scalar · 1', { fontSize: '.68rem' });
    sc.mass = htmlLabel(M.scalar.hMass, { fontSize: '.72rem' });
    sc.vev = htmlLabel('$' + M.vev + '$', { fontSize: '.8rem', padding: '1px 6px', borderRadius: '6px' });
    cards.push(sc);
    var gi = 0;
    M.scalar.comps.forEach(function (comp, k) {
      var tk = mkTok('S', { comp: comp, k: k, gOrder: comp.role === 'G' ? gi++ : -1 });
      tk.lPre = htmlLabel('$' + comp.pre + '$', { fontSize: '.78rem' });
      tk.lPost = htmlLabel('$' + comp.post + '$', { fontSize: '.78rem', fontWeight: '600' });
      if (comp.role === 'G') {
        tk.path = K.svg('path', { fill: 'none', 'stroke-width': 1.4, 'stroke-dasharray': '3 4', 'stroke-linecap': 'round' }, gPaths);
      }
      toks.push(tk);
    });
    M.nG = gi;
    // L slots: a faint placeholder ring in every massive card (where the Goldstone will land)
    cards.forEach(function (c) { if (c.kind === 'V' && c.def.massive) c.slot = K.svg('rect', { rx: 2, 'stroke-width': 1.2, 'stroke-dasharray': '2 2.5', fill: 'none' }, gCards); });
    attachHover();
  }
  function mkTok(kind, o) {
    var g = K.svg('g', { style: 'cursor: default' }, gTok);
    var shape = kind === 'T' ? K.svg('circle', { r: 8 }, g) : K.svg('rect', { rx: 1.6 }, g);
    var t = Object.assign({ kind: kind, g: g, shape: shape }, o);
    g.__tok = t;
    return t;
  }

  /* ---------------------------------------------------------------- layout & animation */
  var Wd = 600, Hd = 330, R = 9, PITCH = 24, PAD = 12;
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp01(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function geometry() {
    Wd = Math.max(240, box.clientWidth);
    var nV = M.vectors.length;
    // a massive card = 3 slots + 2 paddings (PAD ≈ 0.47·PITCH) and keeps ≥ 10 px to its neighbour
    var colW = (Wd - 16) / Math.max(nV, 3);
    PITCH = Math.max(14, Math.min(30, (colW - 10) / 3.94));
    R = Math.max(5.5, Math.min(11, PITCH * 0.36));
    PAD = Math.max(6, Math.min(14, PITCH * 0.47));
    var narrow = Wd < 470;
    var cardV = narrow ? 88 : 96, cardS = narrow ? 104 : 112, gap = narrow ? 64 : 76;
    var yTop = 16, yBot = yTop + cardV + 22 + gap;
    Hd = yBot + cardS + 26 + (narrow ? 28 : 0);
    return { nV: nV, colW: (Wd - 16) / nV, yTop: yTop, yBot: yBot, cardV: cardV, cardS: cardS, narrow: narrow };
  }
  function cardBox(c, Gm, p2) {
    var w, cx, y, h;
    if (c.kind === 'V') {
      var slots = c.def.massive ? lerp(2, 3, p2) : 2;
      w = slots * PITCH + 2 * PAD;
      cx = 8 + Gm.colW * (c.i + 0.5);
      y = Gm.yTop; h = Gm.cardV;
    } else {
      var n = M.scalar.comps.length;
      w = Math.max(Gm.narrow ? 78 : 104, lerp(n, 1, p2) * PITCH + 2 * PAD);
      cx = Wd / 2;
      y = Gm.yBot; h = Gm.cardS;
    }
    return { x: cx - w / 2, y: y, w: w, h: h, cx: cx };
  }
  function tokenRowY(b) { return b.y + (b.h > 100 ? 50 : 52); }
  function bez(p0, p1, p2, p3, u) {
    var v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
      v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  }
  function place(n, x, y, ax, ay, op) {
    n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px';
    n.style.transform = 'translate(' + (-100 * ax) + '%,' + (-100 * ay) + '%)';
    n.style.opacity = op == null ? '1' : String(+op.toFixed(3));
    n.style.display = op === 0 ? 'none' : '';
  }
  function update() {
    if (!M || !C) return;
    var t = st.t, Gm = geometry();
    var p1 = ease(t / 0.25), p2 = ease((t - 0.25) / 0.55), p3 = ease((t - 0.8) / 0.2);
    K.attrs(svg, { viewBox: '0 0 ' + Wd + ' ' + Hd, width: Wd, height: Hd });
    box.style.height = Hd + 'px';
    var c0 = C.series[0], cG = C.series[1], cH = C.series[2], neutral = C.ink2;
    var boxes = cards.map(function (c) { return cardBox(c, Gm, p2); });
    // cards
    cards.forEach(function (c, idx) {
      var b = boxes[idx];
      var massive = c.kind === 'V' && c.def.massive;
      var fillCol = c.kind === 'S' ? cH : c0;
      K.attrs(c.rect, { x: b.x, y: b.y, width: b.w, height: b.h, fill: K.alpha(fillCol, (C.dark ? 0.1 : 0.06) + (massive ? 0.05 * p3 : 0)), stroke: K.alpha(C.ink, 0.18) });
      var hy = b.y + 17;
      var pn = c.kind === 'V' ? ease((t - 0.3) / 0.35) : ease((t - 0.72) / 0.22);
      // sequential crossfade (old name fades out, then the new one fades in)
      place(c.hPre, b.cx, hy, 0.5, 0.5, clamp01(1 - 2 * pn));
      place(c.hPost, b.cx, hy, 0.5, 0.5, clamp01(2 * pn - 1));
      c.pn = pn;
      var sy = b.y + b.h - 12;
      var fs = Gm.narrow ? '.62rem' : '.68rem';
      c.sPre.style.fontSize = fs; c.sPost.style.fontSize = fs;
      if (c.narrow !== Gm.narrow) {
        c.narrow = Gm.narrow;
        if (c.kind === 'V') {
          c.sPre.innerHTML = Gm.narrow ? '2 pol.' : 'massless · 2';
          c.sPost.innerHTML = Gm.narrow ? (c.def.massive ? '3 pol.' : '2 pol.') : (c.def.massive ? 'massive · 3' : 'massless · 2');
        } else {
          c.sPre.innerHTML = Gm.narrow ? M.scalar.comps.length + ' real' : M.scalar.preSub + ' · ' + M.scalar.comps.length;
          c.sPost.innerHTML = Gm.narrow ? '1 real' : 'real scalar · 1';
        }
      }
      place(c.sPre, b.cx, sy, 0.5, 0.5, clamp01(1 - 2 * p3));
      place(c.sPost, b.cx, sy, 0.5, 0.5, clamp01(2 * p3 - 1));
      c.sPre.style.color = C.ink2; c.sPost.style.color = massive ? C.ink : C.ink2;
      c.hPre.style.color = C.ink; c.hPost.style.color = C.ink;
      // mass label: above the top cards / below the scalar card, after breaking
      if (c.kind === 'V') place(c.mass, b.cx, b.y + b.h + 12, 0.5, 0.5, p3 > 0 ? p3 : 0);
      else place(c.mass, b.cx, b.y + b.h + (Gm.narrow ? 40 : 12), 0.5, 0.5, p3 > 0 ? p3 : 0);
      c.mass.style.color = C.ink2;
      if (c.slot) {
        var sx = b.cx + PITCH, sy2 = tokenRowY(b), s = R * 0.86;
        var vis = p2 > 0 && p3 < 1 ? Math.min(1, p2 * 3) * (1 - p3) : 0;
        K.attrs(c.slot, { x: sx - s, y: sy2 - s, width: 2 * s, height: 2 * s, transform: 'rotate(45 ' + sx + ' ' + sy2 + ')', stroke: K.alpha(cG, 0.7 * vis), visibility: vis > 0.01 ? 'visible' : 'hidden' });
      }
      if (c.vev) {
        c.vev.style.background = K.alpha(C.surface, 0.9); c.vev.style.color = C.ink;
        c.vev.style.boxShadow = 'inset 0 0 0 1px ' + K.alpha(C.ink, 0.15);
        var vx = b.x + b.w + 10, right = !Gm.narrow && vx + 160 < Wd;
        if (right) place(c.vev, vx, b.y + b.h / 2, 0, 0.5, t > 0 ? Math.min(1, p1 * 1.5) : 0);
        else place(c.vev, b.cx, b.y + b.h + 13, 0.5, 0.5, t > 0 ? Math.min(1, p1 * 1.5) : 0);
      }
    });
    var sBox = boxes[boxes.length - 1], nS = M.scalar.comps.length;
    // tokens
    toks.forEach(function (tk) {
      var x, y, rot = 0, fill, sz = R;
      if (tk.kind === 'T') {
        var b = boxes[tk.card], c = cards[tk.card];
        // two slots centred (massless) → first two of three slots (massive); b.cx follows the card width
        x = b.cx + (c.def.massive ? lerp(tk.j - 0.5, tk.j - 1, p2) : tk.j - 0.5) * PITCH;
        y = tokenRowY(b);
        fill = c0;
        K.attrs(tk.shape, { r: R, fill: fill, stroke: C.surface, 'stroke-width': 2 });
        K.attrs(tk.g, { transform: 'translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ')' });
        return;
      }
      var comp = tk.comp;
      var preX0 = Wd / 2 + (tk.k - (nS - 1) / 2) * PITCH, preY = tokenRowY(sBox);
      if (comp.role === 'h') {
        x = lerp(preX0, sBox.cx, p2); y = preY;
        fill = K.mix(neutral, cH, p1);
      } else {
        // Goldstone: S-curve from its slot in the scalar card to the L slot of its vector boson
        var endX = 8 + Gm.colW * (comp.to + 0.5) + PITCH, endY = tokenRowY({ y: Gm.yTop, h: Gm.cardV });
        var P0 = [preX0, preY], P3 = [endX, endY], dy = P0[1] - P3[1];
        var P1 = [P0[0], P0[1] - 0.55 * dy], P2 = [P3[0], P3[1] + 0.55 * dy];
        var nG = M.nG, lag = 0.14, u = clamp01((((t - 0.25) / 0.55) - lag * tk.gOrder) / (1 - lag * (nG - 1)));
        tk.arrive = clamp01((u - 0.72) / 0.22);
        u = ease(u);
        var pt = bez(P0, P1, P2, P3, u);
        x = pt[0]; y = pt[1];
        fill = K.mix(neutral, cG, p1);
        rot = 45 * p3;
        sz = R * lerp(0.92, 0.86, p3);
        // dashed guide of the path (visible while travelling)
        var d = 'M' + P0[0].toFixed(1) + ',' + P0[1].toFixed(1) + 'C' + P1[0].toFixed(1) + ',' + P1[1].toFixed(1) + ' ' + P2[0].toFixed(1) + ',' + P2[1].toFixed(1) + ' ' + P3[0].toFixed(1) + ',' + P3[1].toFixed(1);
        var pv = t > 0.2 && t < 0.92 ? Math.min(1, (t - 0.2) * 8) * Math.min(1, (0.92 - t) * 8) : 0;
        K.attrs(tk.path, { d: d, stroke: K.alpha(cG, 0.55 * pv), visibility: pv > 0.01 ? 'visible' : 'hidden' });
      }
      var s = comp.role === 'h' ? R * 0.92 : sz;
      K.attrs(tk.shape, { x: -s, y: -s, width: 2 * s, height: 2 * s, fill: fill, stroke: C.surface, 'stroke-width': 2 });
      K.attrs(tk.g, { transform: 'translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ') rotate(' + rot.toFixed(2) + ')' });
      // labels under scalar tokens: φ_k → G / h; Goldstone labels follow the token and fade on arrival
      var ly = y + R + 5;
      var fadeG = comp.role === 'G' ? 1 - ease(tk.arrive || 0) : clamp01(1 - 2 * (cards[cards.length - 1].pn || 0));
      place(tk.lPre, x, ly, 0.5, 0, (1 - p1) > 0.001 ? (1 - p1) : 0);
      place(tk.lPost, x, ly, 0.5, 0, p1 * fadeG > 0.001 ? p1 * fadeG : 0);
      tk.lPre.style.color = C.ink2; tk.lPost.style.color = C.ink;
    });
    // tally
    if (tallyNarrow !== Gm.narrow) fillTally();
    var broken = t >= 0.5;
    tallyRows[0].style.opacity = broken ? '0.5' : '1';
    tallyRows[1].style.opacity = broken ? '1' : '0.5';
    tallyRows[0].style.fontWeight = broken ? '400' : '600';
    tallyRows[1].style.fontWeight = broken ? '600' : '400';
    bPlay.innerHTML = K.rich(st.t >= 0.999 ? 'Restore the symmetry' : 'Break the symmetry');
  }
  var tallyRows = [K.el('div'), K.el('div')];
  tallyRows.forEach(function (n) { tally.appendChild(n); n.style.transition = 'opacity .2s'; });
  var tallyNarrow = null;
  function fillTally() {
    tallyNarrow = box.clientWidth < 470;
    var lab = (tallyNarrow ? 'display:block;' : 'display:inline-block;min-width:6.4em;') + 'color:var(--chart-ink-2)';
    tallyRows[0].innerHTML = '<span style="' + lab + '">symmetric:</span>' + K.tex(M.beforeTex);
    tallyRows[1].innerHTML = '<span style="' + lab + '">broken:</span>' + K.tex(M.afterTex);
  }
  function fillReadouts() {
    ro.setTex('G', M.G); ro.setTex('H', M.H);
    ro.set('dG', String(M.dimG)); ro.set('dH', String(M.dimH));
    ro.set('gen', K.rich(M.broken));
    ro.set('eat', String(M.dimG - M.dimH));
    ro.set('vac', K.tex(M.vac));
    var tot = 0; M.vectors.forEach(function () { tot += 2; }); tot += M.scalar.comps.length;
    ro.set('dof', String(tot));
  }

  /* ---------------------------------------------------------------- hover tooltips */
  function attachHover() {
    toks.forEach(function (tk) {
      tk.g.addEventListener('pointerenter', function () { showTip(tk); });
      // on touch screens pointerleave fires right after a tap: keep the tooltip until the next tap elsewhere
      tk.g.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') tip.hide(); });
      tk.g.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') { showTip(tk); e.stopPropagation(); } });
    });
  }
  f.root.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') tip.hide(); });   // tokens stop propagation
  function showTip(tk) {
    var html, t = st.t;
    if (tk.kind === 'T') html = tk.tip(t);
    else {
      var comp = tk.comp;
      if (t < 0.25) html = '<b>' + K.tex(comp.pre) + '</b>: real component of ' + K.tex(M.scalar.pre) + ' (' + M.scalar.preSub + ')';
      else if (comp.role === 'h') html = '<b>' + K.tex('h') + '</b>: ' + K.rich(comp.tip);
      else if (t < 0.8) html = '<b>' + K.tex(comp.post) + '</b>: ' + K.rich(comp.tip);
      else html = '<b>' + K.tex(M.vectors[comp.to].post) + '</b>: longitudinal polarisation (helicity 0) = the eaten ' + K.tex(comp.post);
    }
    var m = tk.g.transform.baseVal.consolidate();
    var x = m ? m.matrix.e : 0, y = m ? m.matrix.f : 0;
    tip.show(html, x, y);
  }

  /* ---------------------------------------------------------------- play */
  var anim = null;
  var loop = K.loop(box, function (dt) {
    if (!anim) { loop.stop(); return; }
    st.t = clamp01(st.t + anim.dir * dt / 3.6);
    sT.set(st.t, true);
    update();
    if ((anim.dir > 0 && st.t >= 1) || (anim.dir < 0 && st.t <= 0)) { anim = null; update(); loop.stop(); }
  });
  function stopAnim() { anim = null; loop.stop(); }
  function togglePlay() {
    if (anim) { stopAnim(); update(); return; }
    anim = { dir: st.t >= 0.999 ? -1 : 1 };
    loop.start();
  }
  function setModel(v) {
    stopAnim();
    st.model = v;
    build(); fillTally(); fillReadouts(); update();
    mixNote.innerHTML = M.mix ? K.rich(M.mix) : '';
    mixNote.style.display = M.mix ? '' : 'none';
  }

  /* ---------------------------------------------------------------- boot */
  readColors();
  drawLegend();
  setModel(st.model);
  if (window.ResizeObserver) { var lastW = 0; new ResizeObserver(function () { var w = box.clientWidth; if (Math.abs(w - lastW) > 1) { lastW = w; update(); } }).observe(box); }
  var offTheme = K.onTheme(function () { readColors(); drawLegend(); update(); });
  el.__dof = { st: st, update: update, setModel: setModel };
  return { destroy: function () { stopAnim(); loop.destroy(); offTheme(); } };
});
