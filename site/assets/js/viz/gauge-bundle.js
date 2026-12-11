/*
 * gauge-bundle — Sections, gauge transformations and holonomy on a U(1) bundle over S¹ (Prelude §7).
 *
 * Total space S¹ × U(1): drawn as a torus (base angle x runs around the big circle, the fibre angle θ
 * around the tube; the fibres are the small circles) and as the unrolled square [0,2π) × [−π,π) whose
 * opposite edges are identified.
 *
 * Site conventions: D_x = ∂_x − iA,  ψ → e^{iα}ψ,  A → A + ∂_xα.
 *   section          ψ(x) = e^{iφ(x)}
 *   horizontal lift  D_xψ = 0  ⇔  θ'(x) = A(x)  ⇒  θ(x) = θ₀ + ∫_{x₀}^{x} A      (θ₀ = φ(x₀): we transport ψ(x₀))
 *   holonomy         θ(x₀+2π) − θ(x₀) = ∮A = Φ;  the lift closes up to the rotation e^{iΦ} of the fibre over x₀.
 * Gauge transformation α(x) = kx + a sin(x+φ₀): φ → φ+α, A → A+α', lift → lift+α, ∮A → Φ + 2πk, e^{iΦ} unchanged.
 *
 * Rendering: painter's algorithm for the shaded torus mesh (back faces culled, far faces first), cached in an
 * offscreen canvas while only the curves change; curves are split into visible / hidden runs by exact
 * occlusion tests against the torus (sphere tracing of its signed-distance function), hidden runs dashed.
 */
VizKit.register('gauge-bundle', function mount(el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI, TAU = 2 * Math.PI;
  opts = opts || {};
  var explorer = opts.track === 'explorer';
  var presetName = String((opts.dataset && opts.dataset.preset) || '').toLowerCase();

  /* ================================================================ colour helpers (local) */
  function rgb(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      var h = c.slice(1);
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2]]; }
    return [128, 128, 128];
  }
  function mixA(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  /** Keep a formula on one line inside running text (KaTeX would otherwise break it at a relation). */
  function nw(t) { return '<span style="white-space:nowrap">' + t + '</span>'; }
  function rgba(a, al) { return 'rgba(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ',' + (al == null ? 1 : al) + ')'; }

  var C = {};   // resolved theme colours
  function readColors() {
    var c = K.colors(el);
    C.dark = c.dark;
    C.surface = rgb(c.surface); C.ink = rgb(c.ink); C.ink2 = rgb(c.ink2); C.accent = rgb(c.accent);
    C.grid = rgb(c.grid);
    C.sec = rgb(c.series[2]);     // section ψ            (green)
    C.lift = rgb(c.series[1]);    // horizontal lift       (orange)
    C.gap = rgb(c.series[6]);     // holonomy gap e^{iΦ}  (purple)
    C.conn = rgb(c.series[0]);    // connection A(x)       (blue)
    C.css = c;
    // torus material: a soft, slightly accent-tinted neutral, lit from the upper left
    if (c.dark) {
      C.matLit = mixA(mixA(C.surface, C.ink, 0.34), C.accent, 0.16);
      C.matDark = mixA(C.surface, [0, 0, 0], 0.35);
      C.spec = mixA(C.matLit, C.ink, 0.55);
    } else {
      C.matLit = mixA(C.surface, C.accent, 0.07);
      C.matDark = mixA(mixA(C.surface, C.accent, 0.30), C.ink, 0.30);
      C.spec = [255, 255, 255];
    }
  }

  /* ================================================================ model */
  // Reference configuration ("original gauge"): fixed section and preset connection.
  var XB = PI / 2, RB = 0.72, CB = (1 + RB) / (1 - RB);       // bump: Poisson kernel centred at x = π/2
  function phi0(x) { return 0.32 + 0.58 * Math.sin(x - 0.62) + 0.2 * Math.sin(2 * x - 0.1); }
  function dphi0(x) { return 0.58 * Math.cos(x - 0.62) + 0.4 * Math.cos(2 * x - 0.1); }

  // default base point x0 = 0: there α(x0) = a sin φ0 = 0, so the default transformation leaves the gap exactly in place
  var DEF = { preset: 'bump', Phi: 0.6 * PI, x0: 0, k: 1, a: 0.8, ph: 0 };
  if (presetName === 'flat') DEF.preset = 'flat';
  else if (presetName === 'const' || presetName === 'constant') DEF.preset = 'const';
  var st = { preset: DEF.preset, Phi: DEF.Phi, x0: DEF.x0, k: DEF.k, a: DEF.a, ph: DEF.ph,
    show: { sec: true, lift: true, field: true, base: true, leaves: false } };
  var gauge = { K: 0, P: 0, Q: 0 };       // accumulated α(x) = K x + P sin x + Q cos x
  var anim = null;                        // running transformation (see alpha())
  var lastCheck = null;                   // invariance check of the last applied transformation

  function PhiEff() { return st.preset === 'flat' ? 0 : st.Phi; }
  /** Reference connection A₀ with ∮A₀ = Φ. */
  function A0(x) {
    if (st.preset === 'flat') return 0;
    if (st.preset === 'const') return st.Phi / TAU;
    return st.Phi * (1 - RB * RB) / (TAU * (1 - 2 * RB * Math.cos(x - XB) + RB * RB));
  }
  /** Antiderivative of A₀ on the universal cover: F₀' = A₀, F₀(x+2π) = F₀(x) + Φ (closed form). */
  function F0(x) {
    if (st.preset === 'flat') return 0;
    if (st.preset === 'const') return st.Phi * x / TAU;
    var u = x - XB, n = Math.floor((u + PI) / TAU), h = (u - TAU * n) / 2;     // h ∈ [−π/2, π/2)
    return st.Phi * (n + Math.atan2(CB * Math.sin(h), Math.cos(h)) / PI);
  }

  /* Large gauge transformations cannot be deformed to the identity (π₁(U(1)) = ℤ).  The animation therefore
     inserts the 2πk twist as a narrow kink at x_c (opposite the base point) and spreads it out:
       R_s(x) = x_c + 2πn + π T_s(t) − (1−s) c,   t = (x − x_c − 2πn)/π ∈ [−1,1),  c = princ(x_c+π) ∈ (−π,π],
       T_s(t) = (1−s) tanh(t/w)/tanh(1/w) + s t.
     R_s(x+2π) = R_s(x) + 2π for every s, R_0 ∈ 2πℤ (identity), R_1(x) = x: every frame is a genuine
     gauge transformation of winding k, so ∮A = Φ + 2πk and e^{iΦ} are exactly constant during the motion. */
  function wOf(s) { return 0.004 + 0.55 * s * s; }
  function Ts(t, s) { var w = wOf(s); return (1 - s) * Math.tanh(t / w) / Math.tanh(1 / w) + s * t; }
  function dTs(t, s) { var w = wOf(s), ch = Math.cosh(Math.min(300, Math.abs(t / w))); return (1 - s) / (w * ch * ch * Math.tanh(1 / w)) + s; }
  function Rs(x, s, xc) {
    var u = x - xc, n = Math.floor((u + PI) / TAU), t = (u - TAU * n) / PI;
    return xc + TAU * n + PI * Ts(t, s) - (1 - s) * princ(xc + PI);
  }
  function dRs(x, s, xc) { var u = x - xc, n = Math.floor((u + PI) / TAU); return dTs((u - TAU * n) / PI, s); }

  /** Current gauge function α(x) (on the universal cover) and its derivative. */
  function alpha(x) {
    var v = gauge.K * x + gauge.P * Math.sin(x) + gauge.Q * Math.cos(x);
    if (anim) v += anim.dk * (anim.dk ? Rs(x, anim.s, anim.xc) : 0) + anim.s * (anim.dP * Math.sin(x) + anim.dQ * Math.cos(x));
    return v;
  }
  function dalpha(x) {
    var v = gauge.K + gauge.P * Math.cos(x) - gauge.Q * Math.sin(x);
    if (anim) v += (anim.dk ? anim.dk * dRs(x, anim.s, anim.xc) : 0) + anim.s * (anim.dP * Math.cos(x) - anim.dQ * Math.sin(x));
    return v;
  }
  function Ktot() { return gauge.K + (anim ? anim.dk : 0); }
  /** Sample points of [a, b]: n uniform ones, plus a dense cluster around the kink while a large transformation runs. */
  function samples(a, b, n) {
    var xs = [], i;
    for (i = 0; i <= n; i++) xs.push(a + (b - a) * i / n);
    if (anim && anim.dk && anim.s < 0.999) {
      var half = Math.min(PI, 7 * PI * wOf(anim.s));
      for (var m = -1; m <= 2; m++) {
        var c = anim.xc + TAU * m;
        if (c + half < a || c - half > b) continue;
        for (i = 0; i <= 160; i++) {
          var t = -1 + 2 * i / 160, x = c + half * t * Math.abs(t);     // denser at the kink centre
          if (x > a && x < b) xs.push(x);
        }
      }
      xs.sort(function (p, q) { return p - q; });
    }
    return xs;
  }
  // current (gauge-transformed) configuration
  function phiC(x) { return phi0(x) + alpha(x); }
  function dphiC(x) { return dphi0(x) + dalpha(x); }
  function AC(x) { return A0(x) + dalpha(x); }
  /** Horizontal lift through ψ(x₀): θ(x) = φ(x₀) + ∫_{x₀}^{x} A, x ∈ [x₀, x₀+2π]. */
  function lift(x) { return phi0(st.x0) + F0(x) - F0(st.x0) + alpha(x); }
  function fluxC() { return lift(st.x0 + TAU) - lift(st.x0); }            // = ∮A = Φ + 2πk_tot
  function princ(a) { a = a - TAU * Math.floor((a + PI) / TAU); return a <= -PI ? a + TAU : a; }   // (−π, π]
  function holAngle() { return princ(fluxC()); }

  /* ================================================================ formatting */
  function minus(s) { return String(s).replace(/-/g, '−'); }
  function fmtPi(v, d) { var r = v / PI; if (Math.abs(r) < 5e-4) return '0'; return minus(r.toFixed(d == null ? 2 : d)) + 'π'; }
  function deg(v) { return minus((v * 180 / PI).toFixed(1)) + '°'; }
  function piTick(v) {
    var r = Math.round(v / PI * 2), s = r < 0 ? '-' : '', a = Math.abs(r);
    var t = a === 0 ? '0' : a === 1 ? '\\tfrac{\\pi}{2}' : a === 2 ? '\\pi' : a === 3 ? '\\tfrac{3\\pi}{2}' : a === 4 ? '2\\pi' : (a / 2) + '\\pi';
    return K.tex(s + t);
  }

  /* ================================================================ frame + layout */
  var f = K.frame(el, {
    title: 'Holonomy on a $\\U(1)$ bundle over the circle',
    subtitle: 'sections, connections, horizontal lifts and gauge transformations',
    layout: 'side'
  });
  f.root.classList.add('gb-root');

  // --- 3D view
  var box3 = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box3);
  var cv = K.canvas(box3, { aspect: 1.62, minHeight: 270, maxHeight: 470 });
  cv.canvas.setAttribute('aria-label', 'Torus S¹×U(1) with the section, the horizontal lift and the holonomy gap; drag to rotate');
  cv.canvas.setAttribute('role', 'img');
  var lab3 = K.el('div', { class: 'vk-label-layer' });
  box3.appendChild(lab3);
  box3.appendChild(K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate · double-click to reset view' }));
  var mesh = document.createElement('canvas'), mctx = mesh.getContext('2d');

  var legendBox = K.el('div', { style: { padding: '2px 6px 8px' } });
  f.stage.appendChild(legendBox);

  // --- unrolled strip
  var stripBox = K.el('div', { style: { position: 'relative', marginTop: '2px' } });
  f.stage.appendChild(stripBox);
  var stripTitle = K.el('div', { class: 'vk-group-title', style: { padding: '0 4px 2px' }, html: K.rich('Unrolled: $[0,2\\pi)\\times[-\\pi,\\pi)$, opposite edges identified') });
  stripBox.appendChild(stripTitle);
  var S = K.chart(stripBox, {
    aspect: 2.7, minHeight: 200, maxHeight: 300,
    margin: { t: 24, r: 18, b: 10, l: 54 },        // the x₀ label sits in the top margin, clear of the curves
    x: { min: 0, max: TAU, ticks: [0, PI / 2, PI, 1.5 * PI, TAU], format: function () { return ''; } },
    y: { min: -PI, max: PI, ticks: [-PI, -PI / 2, 0, PI / 2, PI], format: piTick, label: 'fibre angle $\\theta$' },
    onResize: function () { drawIdent(); drawStrip(); }
  });
  // The strip drag only moves x₀ (horizontal motion), so vertical swipes may keep scrolling the page on phones.
  S.svg.style.touchAction = 'pan-y';
  S.svg.style.cursor = 'ew-resize';

  // --- connection chart
  var aBox = K.el('div', { style: { position: 'relative', marginTop: '0' } });
  f.stage.appendChild(aBox);
  var Ach = K.chart(aBox, {
    height: 140, margin: { t: 8, r: 18, b: 46, l: 54 },
    x: { min: 0, max: TAU, ticks: [0, PI / 2, PI, 1.5 * PI, TAU], format: piTick, label: 'base point $x\\in S^1$' },
    y: { min: -1, max: 1, label: '$A(x)$' },
    onResize: function () { drawAChart(); }
  });
  var aLegend = K.el('div', { style: { padding: '0 6px 2px' } });
  aBox.appendChild(aLegend);
  var stageNotes = K.el('div', { style: { padding: '10px 6px 2px', display: 'grid', gap: '6px' } });
  f.stage.appendChild(stageNotes);

  /* ================================================================ controls */
  if (explorer) f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Drag the torus to turn it; drag sideways in the unrolled strip to move the base point $x_0$. Press “Apply gauge transformation” and watch: the section, the lift and $A$ change, but the purple gap keeps its size — the holonomy is gauge invariant.') }));

  var gC = K.group(f.panel, 'Connection $A(x)$');
  var segP = K.segmented({
    parent: gC, value: st.preset, ariaLabel: 'connection preset',
    options: [{ value: 'flat', label: 'flat $A=0$' }, { value: 'const', label: 'constant' }, { value: 'bump', label: 'bump' }],
    onChange: function (v) { finishAnim(); st.preset = v; syncPhiSlider(); rescaleA(true); requestDraw(); }
  });
  // The slider works in units of π: a step of π/100 on [−2π, 2π] does not divide the range exactly in floating
  // point, and the browser's step snapping then stops at 1.99π, so Φ = 2π (trivial holonomy) would be unreachable.
  var slPhi = K.slider({
    parent: gC, label: 'Flux $\\Phi=\\oint A\\,\\dd x$ at $\\alpha=0$', min: -2, max: 2, step: 0.01, value: st.Phi / PI,
    title: 'Total flux of the chosen connection before any gauge transformation; a transformation of winding k adds 2πk to ∮A dx',
    format: function (v) { return st.preset === 'flat' ? '0 (flat)' : fmtPi(v * PI); },
    onInput: function (v) { finishAnim(); st.Phi = v * PI; rescaleA(false); requestDraw(); }
  });
  function syncPhiSlider() {
    slPhi.input.disabled = st.preset === 'flat';
    slPhi.el.style.opacity = st.preset === 'flat' ? '0.55' : '';
    slPhi.set(st.Phi / PI, true);
  }

  var gL = K.group(f.panel, 'Horizontal lift');
  var slX0 = K.slider({
    parent: gL, label: 'Base point $x_0$', min: 0, max: TAU, step: PI / 180, value: st.x0,
    format: function (v) { return fmtPi(v); },
    onInput: function (v) { st.x0 = v; requestDraw(true); }
  });
  gL.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('The lift starts at $\\psi(x_0)$ and solves ' + nw('$D_x\\psi=(\\partial_x-\\ii A)\\psi=0$') + ' once around the circle.') }));

  var gG = K.group(f.panel, 'Gauge transformation');
  gG.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('$\\alpha(x)=kx+a\\sin(x+\\varphi_0)$<br>$\\psi\\to e^{\\ii\\alpha}\\psi,\\quad A\\to A+\\partial_x\\alpha$') }));
  var segK = K.segmented({
    parent: gG, label: 'Winding $k$', value: st.k, ariaLabel: 'winding number k',
    options: [-2, -1, 0, 1, 2].map(function (k) { return { value: k, label: '$' + k + '$' }; }),
    onChange: function (v) { st.k = v; rescaleA(false); requestDraw(); }
  });
  var slA = K.slider({
    parent: gG, label: 'Amplitude $a$', min: -1.5, max: 1.5, step: 0.05, value: st.a,
    format: function (v) { return minus(v.toFixed(2)); },
    onInput: function (v) { st.a = v; rescaleA(false); requestDraw(); }
  });
  var slPh = K.slider({
    parent: gG, label: 'Phase $\\varphi_0$', min: 0, max: TAU, step: PI / 36, value: st.ph,
    format: function (v) { return fmtPi(v); },
    onInput: function (v) { st.ph = v; rescaleA(false); requestDraw(); }
  });
  var bRow = K.el('div', { class: 'vk-btns' });
  gG.appendChild(bRow);
  var bApply = K.button({ parent: bRow, label: 'Apply gauge transformation', primary: true, onClick: function () { applyTransformation(false); } });
  var bUndo = K.button({ parent: bRow, label: 'Undo all', title: 'Transform back to the original gauge (α = 0)', onClick: function () { applyTransformation(true); } });
  K.button({ parent: bRow, label: 'Reset', title: 'All parameters, gauge and view back to the defaults', onClick: resetAll });

  var gS = K.group(f.panel, 'Show');
  var cbSec = K.checkbox({ parent: gS, label: 'section $\\psi=e^{\\ii\\varphi}$', value: st.show.sec, onChange: function (v) { st.show.sec = v; requestDraw(); } });
  var cbLift = K.checkbox({ parent: gS, label: 'horizontal lift + gap', value: st.show.lift, onChange: function (v) { st.show.lift = v; requestDraw(); } });
  var cbLeaves = K.checkbox({ parent: gS, label: 'lifts through 8 points of the fibre', value: st.show.leaves, onChange: function (v) { st.show.leaves = v; requestDraw(); } });
  var cbField = K.checkbox({ parent: gS, label: 'horizontal directions (slope $A$)', value: st.show.field, onChange: function (v) { st.show.field = v; requestDraw(); } });
  var cbBase = K.checkbox({ parent: gS, label: 'base circle $S^1$ and projection', value: st.show.base, onChange: function (v) { st.show.base = v; requestDraw(true); } });

  var gInv = K.group(f.panel, 'Gauge invariant');
  var roInv = K.readout({ parent: gInv, rows: [
    { key: 'holonomy $e^{\\ii\\Phi}$', id: 'eiphi' },
    { key: '$\\Phi \\bmod 2\\pi$', id: 'hol' },
    { key: "$\\varphi'-A$ at $x_0$", id: 'cov' }
  ] });
  var invCheck = K.el('div', { class: 'vk-note' });
  gInv.appendChild(invCheck);
  var gDep = K.group(f.panel, 'Gauge dependent');
  var roDep = K.readout({ parent: gDep, rows: [
    { key: '$\\oint A\\,\\dd x$', id: 'flux' },
    { key: 'winding of $\\psi$', id: 'wind' },
    { key: '$\\varphi(x_0)$', id: 'phix0' },
    { key: '$A(x_0)$', id: 'ax0' }
  ] });
  K.note(stageNotes, '<b>Gauge invariance.</b> The holonomy $e^{\\ii\\Phi}$ is gauge invariant; the section, $A$ and $\\oint A\\,\\dd x$ (shifted by $2\\pi k$) are not. ' + nw('$D_x\\psi=\\ii(\\varphi\'-A)\\psi$') + ' transforms like $\\psi$, so $\\varphi\'-A$ is invariant. On a one-dimensional base every connection is flat; its only invariant content is the holonomy.');
  K.note(stageNotes, '<b>Large gauge transformations.</b> For $k\\neq0$, $e^{\\ii\\alpha}$ winds around $\\U(1)$ and cannot be deformed to the identity ' + nw('$(\\pi_1(\\U(1))=\\Z)$') + '. The animation therefore inserts the $2\\pi k$ twist as a narrow kink opposite $x_0$ and spreads it out: every frame is a genuine gauge transformation, and the angle of the gap never changes. (The gap itself turns rigidly by $\\alpha(x_0)$ along the fibre; with the default $x_0=0$, $\\varphi_0=0$ it does not move at all.)');

  /* ================================================================ legends (local: TeX-safe) */
  function legendRow(parent, items) {
    var L = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', lineHeight: '1.5' } });
    items.forEach(function (it) {
      var sw = K.el('i', { style: { display: 'inline-block', width: '16px', height: (it.h || 3) + 'px', borderRadius: '2px', background: it.color, flex: 'none' } });
      if (it.kind === 'dash') { sw.style.background = 'repeating-linear-gradient(90deg,' + it.color + ' 0 4px,transparent 4px 7px)'; sw.style.height = '2px'; }
      L.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, [sw, K.el('div', { html: K.rich(it.label) })]));
    });
    parent.appendChild(L);
  }
  function buildLegends() {
    legendBox.innerHTML = ''; aLegend.innerHTML = '';
    var c = C.css;
    legendRow(legendBox, [
      { label: 'section $\\psi(x)=e^{\\ii\\varphi(x)}$', color: c.series[2] },
      { label: 'horizontal lift of $\\psi(x_0)$', color: c.series[1] },
      { label: 'holonomy gap $e^{\\ii\\Phi}$ (fibre over $x_0$)', color: c.series[6], h: 5 },
      { label: 'behind the torus', color: c.ink2, kind: 'dash' }
    ]);
    legendRow(aLegend, [
      { label: '$A(x)$, current gauge (shaded area $=\\oint A\\,\\dd x$)', color: c.series[0] },
      { label: '$\\partial_x\\alpha$ that “Apply” will add', color: c.ink2, kind: 'dash' }
    ]);
  }

  /* ================================================================ 3D camera */
  var RT = 1.0, rt = 0.4, ZB = -(rt + 0.52), OFF = 0.014;
  // The camera follows the base point: the fibre over x0 is always seen at the front left (where it is
  // seen obliquely, so the gap arc is visible); dragging adds a user offset to the yaw.
  var EL0 = 0.64, YAWB = -0.75 * PI;
  var cam = { yaw: YAWB - DEF.x0, yawOff: 0, el: EL0, dist: 7.2, scale: 100, cx: 0, cy: 0 };
  var B = {};     // camera basis (updated by setCamera)
  function setCamera() {
    cam.yaw = YAWB - st.x0 + cam.yawOff;
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), ce = Math.cos(cam.el), se = Math.sin(cam.el);
    B.cy = cy; B.sy = sy; B.ce = ce; B.se = se;
    B.C = [-cam.dist * ce * sy, -cam.dist * ce * cy, cam.dist * se];      // camera position (world)
    B.right = [cy, -sy, 0]; B.up = [se * sy, se * cy, ce]; B.fwd = [ce * sy, ce * cy, -se];
    var L = [-0.42 * B.right[0] + 0.72 * B.up[0] - 0.55 * B.fwd[0], -0.42 * B.right[1] + 0.72 * B.up[1] - 0.55 * B.fwd[1], -0.42 * B.right[2] + 0.72 * B.up[2] - 0.55 * B.fwd[2]];
    var nl = Math.hypot(L[0], L[1], L[2]); B.L = [L[0] / nl, L[1] / nl, L[2] / nl];
    var H = [B.L[0] - B.fwd[0], B.L[1] - B.fwd[1], B.L[2] - B.fwd[2]], nh = Math.hypot(H[0], H[1], H[2]);
    B.H = [H[0] / nh, H[1] / nh, H[2] / nh];
  }
  /** World → screen. Returns [sx, sy, depth]. */
  function proj(p) {
    var x1 = B.cy * p[0] - B.sy * p[1], y1 = B.sy * p[0] + B.cy * p[1];
    var depth = B.ce * y1 - B.se * p[2], up = B.se * y1 + B.ce * p[2];
    var fz = cam.dist / (cam.dist + depth);
    return [cam.cx + x1 * cam.scale * fz, cam.cy - up * cam.scale * fz, depth];
  }
  function projUnit(p) {   // scale 1, origin-centred (for fitting)
    var x1 = B.cy * p[0] - B.sy * p[1], y1 = B.sy * p[0] + B.cy * p[1];
    var depth = B.ce * y1 - B.se * p[2], up = B.se * y1 + B.ce * p[2];
    var fz = cam.dist / (cam.dist + depth);
    return [x1 * fz, -up * fz];
  }
  function torusPt(x, th, off) {
    var rr = rt + (off || 0), cx = Math.cos(x), sx = Math.sin(x), ct = Math.cos(th);
    return [(RT + rr * ct) * cx, (RT + rr * ct) * sx, rr * Math.sin(th)];
  }
  function torusN(x, th) { var ct = Math.cos(th); return [ct * Math.cos(x), ct * Math.sin(x), Math.sin(th)]; }
  function sdf(x, y, z) { var q = Math.hypot(x, y) - RT; return Math.hypot(q, z) - rt; }
  /** Is world point p visible from the camera (not occluded by the torus)? Sphere tracing along the segment. */
  function visible(p) {
    var c = B.C, dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], L = Math.hypot(dx, dy, dz);
    dx /= L; dy /= L; dz /= L;
    var t = 0, end = L - 0.03;
    for (var i = 0; i < 120 && t < end; i++) {
      var d = sdf(c[0] + t * dx, c[1] + t * dy, c[2] + t * dz);
      if (d < 6e-4) return false;
      t += d * 0.97;
    }
    return true;
  }
  function fitCamera(w, h) {
    // the scene is rotationally symmetric about z, so its projected extent depends on the elevation only
    function extent(elv) {
      var save = cam.el; cam.el = elv; setCamera();
      var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      for (var i = 0; i < 48; i++) {
        var x = TAU * i / 48;
        for (var j = 0; j < 16; j++) {
          var q = projUnit(torusPt(x, TAU * j / 16));
          if (q[0] < mnx) mnx = q[0]; if (q[0] > mxx) mxx = q[0]; if (q[1] < mny) mny = q[1]; if (q[1] > mxy) mxy = q[1];
        }
        if (st.show.base) {
          var b = projUnit([RT * Math.cos(x), RT * Math.sin(x), ZB]);
          if (b[0] < mnx) mnx = b[0]; if (b[0] > mxx) mxx = b[0]; if (b[1] < mny) mny = b[1]; if (b[1] > mxy) mxy = b[1];
        }
      }
      cam.el = save; setCamera();
      return { mnx: mnx, mxx: mxx, mny: mny, mxy: mxy };
    }
    var padX = 34, padT = 26, padB = 30;
    function scaleFor(e) { return Math.min((w - 2 * padX) / (e.mxx - e.mnx), (h - padT - padB) / (e.mxy - e.mny)); }
    var e0 = extent(EL0), e = extent(cam.el);
    cam.scale = Math.min(scaleFor(e0), scaleFor(e));
    cam.cx = w / 2 - cam.scale * (e.mnx + e.mxx) / 2;
    cam.cy = padT + (h - padT - padB) / 2 - cam.scale * (e.mny + e.mxy) / 2;
  }

  /* ================================================================ static torus mesh (cached) */
  var NU = 112, NV = 44;
  var VERT = [], NORM = [];
  (function () {
    for (var i = 0; i <= NU; i++) for (var j = 0; j <= NV; j++) {
      var x = TAU * i / NU, th = -PI + TAU * j / NV;
      VERT.push(torusPt(x, th)); NORM.push(torusN(x, th));
    }
  })();
  var NFIB = 24;

  function renderMesh() {
    var w = cv.width, h = cv.height, dpr = cv.dpr;
    if (mesh.width !== cv.canvas.width || mesh.height !== cv.canvas.height) { mesh.width = cv.canvas.width; mesh.height = cv.canvas.height; }
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mesh.width, mesh.height);
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fitCamera(w, h);
    setCamera();
    var ctx = mctx, P = new Array(VERT.length);
    for (var v = 0; v < VERT.length; v++) P[v] = proj(VERT[v]);
    var faces = [], cpos = B.C;
    for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) {
      var a = i * (NV + 1) + j, b = (i + 1) * (NV + 1) + j, c = b + 1, d = a + 1;
      var xm = TAU * (i + 0.5) / NU, tm = -PI + TAU * (j + 0.5) / NV;
      var pc = torusPt(xm, tm), n = torusN(xm, tm);
      var vx = cpos[0] - pc[0], vy = cpos[1] - pc[1], vz = cpos[2] - pc[2], vl = Math.hypot(vx, vy, vz);
      var facing = (n[0] * vx + n[1] * vy + n[2] * vz) / vl;
      if (facing <= -0.02) continue;                                     // back face
      faces.push({ a: a, b: b, c: c, d: d, z: vl, n: n, tm: tm, facing: facing });
    }
    faces.sort(function (p, q) { return q.z - p.z; });                    // far first
    ctx.lineJoin = 'round';
    for (var k = 0; k < faces.length; k++) {
      var F = faces[k], n2 = F.n;
      var diff = Math.max(0, n2[0] * B.L[0] + n2[1] * B.L[1] + n2[2] * B.L[2]);
      var spec = Math.pow(Math.max(0, n2[0] * B.H[0] + n2[1] * B.H[1] + n2[2] * B.H[2]), 36);
      var ao = 0.78 + 0.22 * (1 + Math.cos(F.tm)) / 2;                    // inner side of the tube a bit darker
      var rim = Math.pow(1 - Math.max(0, F.facing), 3) * 0.18;           // soft rim light at the silhouette
      var lev = Math.min(1, (0.30 + 0.70 * diff) * ao + rim);
      var col = mixA(C.matDark, C.matLit, lev);
      col = mixA(col, C.spec, (C.dark ? 0.35 : 0.55) * spec);
      var s = rgba(col, 1);
      var pa = P[F.a], pb = P[F.b], pc2 = P[F.c], pd = P[F.d];
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.lineTo(pc2[0], pc2[1]); ctx.lineTo(pd[0], pd[1]); ctx.closePath();
      ctx.fillStyle = s; ctx.fill();
      ctx.strokeStyle = s; ctx.lineWidth = 0.7; ctx.stroke();
    }
    // fibres (the small circles): visible parts only
    ctx.lineWidth = 0.8; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(C.dark ? C.ink : C.ink, C.dark ? 0.13 : 0.15);
    for (var fi = 0; fi < NFIB; fi++) {
      var xf = TAU * fi / NFIB, pts = [], vis = [];
      for (var q = 0; q <= 72; q++) { var w3 = torusPt(xf, -PI + TAU * q / 72, 0.004); pts.push(proj(w3)); vis.push(visible(w3)); }
      strokeRuns(ctx, pts, vis, true);
    }
    // base circle S¹ (below the torus)
    if (st.show.base) {
      var bp = [], bv = [];
      for (var q2 = 0; q2 <= 160; q2++) { var xb = TAU * q2 / 160, w4 = [RT * Math.cos(xb), RT * Math.sin(xb), ZB]; bp.push(proj(w4)); bv.push(visible(w4)); }
      ctx.strokeStyle = rgba(C.ink2, 0.9); ctx.lineWidth = 1.6; strokeRuns(ctx, bp, bv, true);
      ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(C.ink2, 0.45); ctx.lineWidth = 1.1; strokeRuns(ctx, bp, bv, false); ctx.restore();
    }
  }

  /** Stroke the runs of a polyline whose points have visibility flag === want. */
  function strokeRuns(ctx, pts, vis, want) {
    var open = false;
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var ok = vis[i] === want;
      if (i > 0 && vis[i] !== vis[i - 1]) {          // split the segment at its midpoint
        var mx = (pts[i][0] + pts[i - 1][0]) / 2, my = (pts[i][1] + pts[i - 1][1]) / 2;
        if (open) { ctx.lineTo(mx, my); open = false; }
        if (ok) { ctx.moveTo(mx, my); open = true; }
      }
      if (ok) { if (open) ctx.lineTo(pts[i][0], pts[i][1]); else { ctx.moveTo(pts[i][0], pts[i][1]); open = true; } }
      else open = false;
    }
    ctx.stroke();
  }
  /** A curve on (or near) the torus: hidden runs dashed and faint, visible runs with a halo. */
  function drawCurve3(ctx, W, color, width, o) {
    o = o || {};
    var pts = new Array(W.length), vis = new Array(W.length);
    for (var i = 0; i < W.length; i++) { pts[i] = proj(W[i]); vis[i] = visible(W[i]); }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (!o.noHidden) {
      if (o.xray && o.band) { ctx.lineWidth = o.band; ctx.strokeStyle = rgba(color, 0.16); strokeRuns(ctx, pts, vis, false); }
      ctx.setLineDash([4, 4]); ctx.lineWidth = Math.max(1.1, width * (o.xray ? 0.7 : 0.55)); ctx.strokeStyle = rgba(color, o.hiddenAlpha || 0.5);
      strokeRuns(ctx, pts, vis, false);
      ctx.setLineDash([]);
    }
    if (o.halo !== false) { ctx.lineWidth = width + 3.2; ctx.strokeStyle = rgba(C.surface, C.dark ? 0.55 : 0.8); strokeRuns(ctx, pts, vis, true); }
    if (o.band) { ctx.lineWidth = o.band; ctx.strokeStyle = rgba(color, 0.28); strokeRuns(ctx, pts, vis, true); }
    ctx.lineWidth = width; ctx.strokeStyle = rgba(color, o.alpha || 1);
    strokeRuns(ctx, pts, vis, true);
    ctx.restore();
    return { pts: pts, vis: vis };
  }
  function marker(ctx, p, vis, color, kind) {
    ctx.save();
    ctx.globalAlpha = vis ? 1 : 0.55;
    ctx.beginPath(); ctx.arc(p[0], p[1], kind === 'ring' ? 5.6 : 5.2, 0, TAU);
    if (kind === 'ring') { ctx.fillStyle = rgba(C.surface); ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = rgba(color); ctx.stroke(); }
    else { ctx.fillStyle = rgba(color); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = rgba(C.surface); ctx.stroke(); }
    ctx.restore();
  }
  function arrowHead(ctx, tip, from, color, size) {
    var dx = tip[0] - from[0], dy = tip[1] - from[1], L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    dx /= L; dy /= L;
    var s = size || 9;
    ctx.beginPath();
    ctx.moveTo(tip[0] + dx * 2, tip[1] + dy * 2);
    ctx.lineTo(tip[0] - dx * s - dy * s * 0.55, tip[1] - dy * s + dx * s * 0.55);
    ctx.lineTo(tip[0] - dx * s + dy * s * 0.55, tip[1] - dy * s - dx * s * 0.55);
    ctx.closePath(); ctx.fillStyle = rgba(color); ctx.fill();
  }

  // overlay labels for the 3D view (TeX rendered once; only positions change per frame)
  function mkLabel(tex, cls) {
    var n = K.el('div', { html: K.rich(tex) });
    n.style.fontSize = '.82rem';
    if (cls === 'pill') {
      n.style.padding = '1px 7px'; n.style.borderRadius = '9px';
      n.style.background = 'var(--chart-surface)'; n.style.border = '1.5px solid';
      n.style.boxShadow = '0 1px 3px rgba(0,0,0,.12)';
    }
    lab3.appendChild(n);
    return n;
  }
  var L3 = { gap: mkLabel('$e^{\\ii\\Phi}$', 'pill'), gap1: mkLabel('$e^{\\ii\\Phi}=1$: the lift closes', 'pill'), base: mkLabel('$S^1$'), x0: mkLabel('$x_0$'), pi: mkLabel('$\\pi$') };
  L3.pi.style.color = 'var(--chart-ink-2)';
  /** Position an overlay label (centred at p), kept inside the canvas. */
  function place(n, p, show) {
    n.style.display = show ? '' : 'none';
    if (!show) return;
    var hw = (n.offsetWidth || 30) / 2 + 3, hh = (n.offsetHeight || 18) / 2 + 2;
    var x = K.clamp(p[0], hw, cv.width - hw), y = K.clamp(p[1], hh, cv.height - hh - 16);   // keep clear of the drag hint
    n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px';
  }
  function boxOf(n) {
    if (n.style.display === 'none') return null;
    var w = n.offsetWidth, h = n.offsetHeight, x = parseFloat(n.style.left), y = parseFloat(n.style.top);
    return { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2, y: y, h: h };
  }
  /** Move label n vertically off the other overlay labels (on small canvases the holonomy pill can land on x₀). */
  function avoid(n, others) {
    for (var pass = 0; pass < 3; pass++) {
      var a = boxOf(n), moved = false;
      if (!a) return;
      for (var i = 0; i < others.length; i++) {
        var b = boxOf(others[i]);
        if (!b || a.r < b.l - 2 || a.l > b.r + 2 || a.b < b.t - 2 || a.t > b.b + 2) continue;
        var ny = a.y <= b.y ? b.t - 3 - a.h / 2 : b.b + 3 + a.h / 2;
        if (ny - a.h / 2 < 2 || ny + a.h / 2 > cv.height - 18) ny = a.y <= b.y ? b.b + 3 + a.h / 2 : b.t - 3 - a.h / 2;   // no room: other side
        n.style.top = ny.toFixed(1) + 'px'; a = boxOf(n); moved = true;
      }
      if (!moved) return;
    }
  }

  /* ================================================================ 3D frame */
  function render3D() {
    var ctx = cv.ctx, w = cv.width, h = cv.height;
    cv.clear();
    ctx.drawImage(mesh, 0, 0, w, h);
    var x0 = st.x0, i, NS = 300;
    // fibre over x0 (full circle; hidden half dashed)
    var fib = [];
    for (i = 0; i <= 96; i++) fib.push(torusPt(x0, -PI + TAU * i / 96, OFF * 0.5));
    drawCurve3(ctx, fib, C.ink2, 1.5, { halo: false, hiddenAlpha: 0.55 });
    // base point and projection
    if (st.show.base) {
      var bpt = [RT * Math.cos(x0), RT * Math.sin(x0), ZB], top = torusPt(x0, -PI / 2, 0.02);
      var line = [];
      for (i = 0; i <= 20; i++) line.push([bpt[0], bpt[1], top[2] + (ZB - top[2]) * i / 20]);
      ctx.save(); ctx.setLineDash([2, 4]);
      var lp = line.map(proj), lv = line.map(visible);
      ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(C.ink2, 0.85); strokeRuns(ctx, lp, lv, true);
      ctx.strokeStyle = rgba(C.ink2, 0.35); strokeRuns(ctx, lp, lv, false);
      ctx.restore();
      var bp2 = proj(bpt);
      ctx.beginPath(); ctx.arc(bp2[0], bp2[1], 4.5, 0, TAU); ctx.fillStyle = rgba(C.ink); ctx.globalAlpha = visible(bpt) ? 1 : 0.5; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(C.surface); ctx.stroke(); ctx.globalAlpha = 1;
      // labels: x0 outward from the base point, π beside the projection line, S¹ at the front-right of the circle
      var out = proj([1.22 * RT * Math.cos(x0), 1.22 * RT * Math.sin(x0), ZB - 0.06]);
      place(L3.x0, out, true);
      var mid = proj([bpt[0], bpt[1], (ZB + top[2]) / 2]), dir = proj([bpt[0] * 1.3, bpt[1] * 1.3, (ZB + top[2]) / 2]);
      var dx = dir[0] - mid[0], dy = dir[1] - mid[1], dl = Math.hypot(dx, dy) || 1;
      var tp = proj(top), plen = Math.hypot(tp[0] - bp2[0], tp[1] - bp2[1]);
      place(L3.pi, [mid[0] + dx / dl * 15, mid[1] + dy / dl * 15], plen > 34);
      var xs = -0.25 * PI - cam.yaw;                                   // front-right of the base circle
      if (Math.abs(princ(xs - x0)) < 0.5) xs += 0.6;
      place(L3.base, proj([1.16 * RT * Math.cos(xs), 1.16 * RT * Math.sin(xs), ZB - 0.05]), true);
    } else { place(L3.x0, null, false); place(L3.pi, null, false); place(L3.base, null, false); }

    // section ψ
    if (st.show.sec) {
      var sec = samples(0, TAU, NS).map(function (xx) { return torusPt(xx, phiC(xx), OFF); });
      drawCurve3(ctx, sec, C.sec, 2.6);
    }
    var thS = lift(x0), hol = holAngle();
    if (st.show.lift) {
      // lifts through other points of the fibre (all are rotated copies: the holonomy is a rigid rotation)
      if (st.show.leaves) {
        for (var lf = 1; lf < 8; lf++) {
          var leaf = [];
          for (i = 0; i <= 180; i++) { var xl = x0 + TAU * i / 180; leaf.push(torusPt(xl, lift(xl) + TAU * lf / 8, OFF)); }
          drawCurve3(ctx, leaf, C.lift, 1.2, { halo: false, alpha: 0.55, hiddenAlpha: 0.22 });
        }
      }
      var lxs = samples(x0, x0 + TAU, NS);
      var lp3 = lxs.map(function (x) { return torusPt(x, lift(x), OFF * 1.4); });
      var L = drawCurve3(ctx, lp3, C.lift, 2.6), NL = lxs.length - 1;
      // the gap: arc on the fibre over x0 from the start of the lift to its end
      var arc = [], na = Math.max(8, Math.ceil(Math.abs(hol) / TAU * 96));
      for (i = 0; i <= na; i++) arc.push(torusPt(x0, thS + hol * i / na, OFF * 2.6));
      var G = drawCurve3(ctx, arc, C.gap, 3.4, { band: 11, hiddenAlpha: 0.8, xray: true });
      if (Math.abs(hol) > 0.05) {
        var tipI = G.pts.length - 1;
        ctx.globalAlpha = G.vis[tipI] ? 1 : 0.6;
        arrowHead(ctx, G.pts[tipI], G.pts[Math.max(0, tipI - 3)], C.gap, 10);
        ctx.globalAlpha = 1;
      }
      // direction of travel of the lift (small arrow a quarter of the way round)
      var qi = 2, xq = x0 + 0.3 * TAU;
      while (qi < NL - 3 && lxs[qi] < xq) qi++;
      if (L.vis[qi]) arrowHead(ctx, L.pts[qi + 2], L.pts[qi - 2], C.lift, 8);
      marker(ctx, L.pts[0], L.vis[0], C.lift, 'ring');
      marker(ctx, L.pts[NL], L.vis[NL], C.lift, 'dot');
      // gap label: in screen space, beside the middle of the arc, away from the centre of the fibre circle
      var trivial = Math.abs(hol) < 1e-3, lab = trivial ? L3.gap1 : L3.gap;
      var gm = proj(torusPt(x0, thS + hol / 2, OFF * 2.6)), cen = proj([RT * Math.cos(x0), RT * Math.sin(x0), 0]);
      var ddx = gm[0] - cen[0], ddy = gm[1] - cen[1], ddl = Math.hypot(ddx, ddy) || 1;
      var lw = lab.offsetWidth || 40, lh = lab.offsetHeight || 20;
      var off = 14 + 0.5 * Math.abs(ddx / ddl) * lw + 0.5 * Math.abs(ddy / ddl) * lh;
      place(lab, [gm[0] + ddx / ddl * off, gm[1] + ddy / ddl * off], true);
      avoid(lab, [L3.x0, L3.pi, L3.base]);
      place(trivial ? L3.gap : L3.gap1, null, false);
      lab.style.borderColor = rgba(C.gap);
    } else { place(L3.gap, null, false); place(L3.gap1, null, false); }
  }

  /* ================================================================ strip (unrolled square) */
  var pField = K.svg('path', { fill: 'none', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, S.plot);
  var pSec = K.svg('path', { fill: 'none', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, S.plot);
  var gLeaves = K.svg('g', null, S.plot);
  var leafPaths = [];
  for (var lfi = 0; lfi < 7; lfi++) leafPaths.push(K.svg('path', { fill: 'none', 'stroke-width': 1.2, 'stroke-linejoin': 'round', opacity: 0.55 }, gLeaves));
  var pFib = K.svg('line', { 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, S.plot);
  var pLift = K.svg('path', { fill: 'none', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, S.plot);
  var pGapBand = K.svg('path', { fill: 'none', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.28 }, S.overlay);
  var pGap = K.svg('path', { fill: 'none', 'stroke-width': 3.2, 'stroke-linecap': 'round' }, S.overlay);
  var pGapHead = K.svg('path', null, S.overlay);
  var mStart = K.svg('circle', { r: 5.6, 'stroke-width': 2.4 }, S.overlay);
  var mGhost = K.svg('circle', { r: 5.6, 'stroke-width': 2, 'stroke-dasharray': '2 2' }, S.overlay);
  var mEnd = K.svg('circle', { r: 5.2, 'stroke-width': 2 }, S.overlay);
  var gIdent = K.svg('g', null, S.overlay);
  var sGapLab = S.label('$e^{\\ii\\Phi}$', 0, 0);
  sGapLab.style.padding = '0 6px'; sGapLab.style.borderRadius = '9px'; sGapLab.style.border = '1.5px solid';
  sGapLab.style.background = 'var(--chart-surface)'; sGapLab.style.fontSize = '.78rem';
  var sX0Lab = S.label('$x_0$', 0, 0);
  sX0Lab.style.fontSize = '.76rem'; sX0Lab.style.color = 'var(--chart-ink-2)';
  sX0Lab.style.background = 'var(--chart-surface)'; sX0Lab.style.padding = '0 4px'; sX0Lab.style.borderRadius = '6px';

  function wrapPath(xs, ths) {
    var X = S.x, Y = S.y, d = '';
    function kk(t) { return Math.floor((t + PI) / TAU); }
    var xa = xs[0], ta = ths[0], ka = kk(ta);
    d += 'M' + X(xa).toFixed(2) + ',' + Y(ta - TAU * ka).toFixed(2);
    for (var i = 1; i < xs.length; i++) {
      var xb = xs[i], tb = ths[i], kb = kk(tb), kc = ka;
      while (kc !== kb) {
        var up = kb > kc, tB = up ? PI + TAU * kc : -PI + TAU * kc;
        var fr = (tB - ta) / (tb - ta), xc = xa + fr * (xb - xa);
        d += 'L' + X(xc).toFixed(2) + ',' + Y(up ? PI : -PI).toFixed(2);
        kc += up ? 1 : -1;
        d += 'M' + X(xc).toFixed(2) + ',' + Y(up ? -PI : PI).toFixed(2);
      }
      d += 'L' + X(xb).toFixed(2) + ',' + Y(tb - TAU * kb).toFixed(2);
      xa = xb; ta = tb; ka = kb;
    }
    return d;
  }
  /** Lift (or a vertically shifted copy) as two pieces: [x0, 2π] and [0, x0] (horizontal wrap). */
  function liftPath(shift, n) {
    var x0 = st.x0, d = '';
    var xs = samples(x0, x0 + TAU, n), xs1 = [], t1 = [], xs2 = [], t2 = [];
    xs.forEach(function (x) {                       // split at x = 2π (horizontal wrap)
      var v = lift(x) + shift;
      if (x <= TAU) { xs1.push(x); t1.push(v); }
      if (x >= TAU) { xs2.push(x - TAU); t2.push(v); }
    });
    if (xs1.length && xs1[xs1.length - 1] < TAU) { xs1.push(TAU); t1.push(lift(TAU) + shift); }
    if (xs2.length && xs2[0] > 0) { xs2.unshift(0); t2.unshift(lift(TAU) + shift); }
    if (xs1.length > 1) d += wrapPath(xs1, t1);
    if (xs2.length > 1) d += wrapPath(xs2, t2);
    return d;
  }
  function wrapTheta(t) { return t - TAU * Math.floor((t + PI) / TAU); }

  function drawStrip() {
    if (!S.x) return;
    var X = S.x, Y = S.y, i;
    var cS = rgba(C.sec), cL = rgba(C.lift), cG = rgba(C.gap);
    // horizontal directions: at every point the horizontal subspace has slope dθ/dx = A(x)
    if (st.show.field) {
      var nx = Math.max(10, Math.round(S.iw / 30)), ny = Math.max(5, Math.round(S.ih / 30)), fd = '';
      var sxp = S.iw / TAU, syp = S.ih / TAU, half = Math.min(S.iw / nx, S.ih / ny) * 0.27;
      for (var ix = 0; ix < nx; ix++) {
        var x = (ix + 0.5) / nx * TAU, dX = sxp, dY = -AC(x) * syp, dl = Math.hypot(dX, dY);
        dX *= half / dl; dY *= half / dl;
        var px = X(x);
        for (var iy = 0; iy < ny; iy++) {
          var py = Y(-PI + (iy + 0.5) / ny * TAU);
          fd += 'M' + (px - dX).toFixed(1) + ',' + (py - dY).toFixed(1) + 'l' + (2 * dX).toFixed(1) + ',' + (2 * dY).toFixed(1);
        }
      }
      K.attrs(pField, { d: fd, stroke: rgba(C.conn, C.dark ? 0.42 : 0.36), visibility: 'visible' });
    } else pField.setAttribute('visibility', 'hidden');
    // section
    if (st.show.sec) {
      var xs = samples(0, TAU, 480), ts = xs.map(phiC);
      K.attrs(pSec, { d: wrapPath(xs, ts), stroke: cS, visibility: 'visible' });
    } else pSec.setAttribute('visibility', 'hidden');
    // fibre over x0
    var xfib = st.x0 < 1e-6 ? TAU : st.x0;
    K.attrs(pFib, { x1: X(xfib), x2: X(xfib), y1: Y(-PI), y2: Y(PI), stroke: rgba(C.ink2, 0.9) });
    var x0key = st.x0 < 1e-6 ? 'x_0=0\\equiv 2\\pi' : 'x_0';
    if (sX0Lab._k !== x0key) { sX0Lab._k = x0key; sX0Lab.innerHTML = K.tex(x0key); }
    // in the top margin, above the end of the fibre line (never on top of the curves)
    var lw0 = sX0Lab.offsetWidth || 30;
    sX0Lab.style.left = K.clamp(X(xfib) - lw0 / 2, 2, S.w - lw0 - 2) + 'px'; sX0Lab.style.top = (Y(PI) - 5) + 'px';
    sX0Lab.style.transform = 'translate(0,-100%)';
    // lift, leaves, gap
    var showL = st.show.lift;
    gLeaves.setAttribute('visibility', showL && st.show.leaves ? 'visible' : 'hidden');
    if (showL && st.show.leaves) for (i = 0; i < 7; i++) K.attrs(leafPaths[i], { d: liftPath(TAU * (i + 1) / 8, 240), stroke: cL });
    [pLift, pGap, pGapBand, pGapHead, mStart, mEnd, mGhost].forEach(function (n) { n.setAttribute('visibility', showL ? 'visible' : 'hidden'); });
    sGapLab.style.display = showL ? '' : 'none';
    if (showL) {
      K.attrs(pLift, { d: liftPath(0, 480), stroke: cL });
      // The fibre over x0 is the line x = x0; for x0 = 0 it is the left edge ≡ right edge, and the gap is drawn
      // on the right edge, where the lift arrives after its full turn (a ghost ring repeats the start there).
      var atEdge = st.x0 < 1e-6, xg = atEdge ? TAU : st.x0;
      var t0 = lift(st.x0), hol = holAngle(), px0 = X(st.x0), pxg = X(xg);
      var ga = [], gt = [];
      for (i = 0; i <= 24; i++) { ga.push(xg); gt.push(t0 + hol * i / 24); }
      var dG = wrapPath(ga, gt);
      K.attrs(pGap, { d: dG, stroke: cG }); K.attrs(pGapBand, { d: dG, stroke: cG });
      var tEnd = wrapTheta(t0 + hol), yEnd = Y(tEnd), sgn = hol >= 0 ? -1 : 1;    // screen direction of travel
      if (Math.abs(hol) > 0.08) K.attrs(pGapHead, { d: 'M' + pxg + ',' + (yEnd + sgn * 3) + 'l-5.5,' + (-sgn * 10) + 'l11,0z', fill: cG });
      else pGapHead.setAttribute('d', '');
      K.attrs(mStart, { cx: px0, cy: Y(wrapTheta(t0)), fill: rgba(C.surface), stroke: cL });
      K.attrs(mGhost, { cx: pxg, cy: Y(wrapTheta(t0)), fill: rgba(C.surface), stroke: rgba(C.lift, 0.55), visibility: atEdge ? 'visible' : 'hidden' });
      K.attrs(mEnd, { cx: pxg, cy: yEnd, fill: cL, stroke: rgba(C.surface) });
      var trivial = Math.abs(hol) < 1e-3, gkey = trivial ? 'e^{\\ii\\Phi}=1' : 'e^{\\ii\\Phi}';
      if (sGapLab._k !== gkey) { sGapLab._k = gkey; sGapLab.innerHTML = K.tex(gkey); }
      var ym = Y(wrapTheta(t0 + hol / 2)), right = xg < TAU - 1.1, dyT = '-50%';
      // no gap to sit beside: lift the label off the (closed) curve, above it if there is room
      if (trivial) { if (ym - 36 > S.margin.t) { ym -= 12; dyT = '-100%'; } else { ym += 12; dyT = '0'; } }
      sGapLab.style.left = (pxg + (right ? 14 : -14)) + 'px'; sGapLab.style.top = ym + 'px';
      sGapLab.style.transform = 'translate(' + (right ? '0' : '-100%') + ',' + dyT + ')';
      sGapLab.style.borderColor = cG;
    }
  }
  /** Edge identifications of the square: single chevrons on x = 0 ~ 2π, double chevrons on θ = −π ~ π. */
  function drawIdent() {
    if (!S.x) return;
    var X = S.x, Y = S.y;
    gIdent.innerHTML = '';
    var cI = rgba(C.ink2, 0.9), xl = X(0), xr = X(TAU), yt = Y(PI), yb = Y(-PI);
    function chev(x, y, dir, dbl) {   // dir: 'up' | 'right'
      for (var k = 0; k < (dbl ? 2 : 1); k++) {
        var o = (k - (dbl ? 0.5 : 0)) * 6;
        var d = dir === 'up' ? 'M' + (x - 4) + ',' + (y + 2.5 - o) + 'L' + x + ',' + (y - 2.5 - o) + 'L' + (x + 4) + ',' + (y + 2.5 - o)
          : 'M' + (x - 2.5 + o) + ',' + (y - 4) + 'L' + (x + 2.5 + o) + ',' + y + 'L' + (x - 2.5 + o) + ',' + (y + 4);
        K.svg('path', { d: d, fill: 'none', stroke: cI, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gIdent);
      }
    }
    var yc = Y(-0.72 * PI), xc2 = X(1.25 * PI);
    chev(xl, yc, 'up', false); chev(xr, yc, 'up', false); chev(xc2, yt, 'right', true); chev(xc2, yb, 'right', true);
  }

  // Drag sideways in the strip to move the base point. Mouse and pen act at once. A finger acts only once the
  // motion is clearly horizontal, or on a tap, so a vertical swipe still scrolls the page (touch-action: pan-y)
  // and does not move x₀ on the way.
  (function () {
    var drag = null;     // {id, x, y, active}
    function setFrom(e) {
      var r = S.svg.getBoundingClientRect(), px = e.clientX - r.left;
      var x = K.clamp(S.xInv(px), 0, TAU - 1e-6);
      st.x0 = x; slX0.set(x, true); requestDraw(true);
    }
    function capture(e) { try { S.svg.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ } }
    S.svg.addEventListener('pointerdown', function (e) {
      var r = S.svg.getBoundingClientRect(), py = e.clientY - r.top, px = e.clientX - r.left;
      if (px < S.margin.l - 6 || px > S.w - S.margin.r + 6 || py < S.margin.t - 6 || py > S.h - S.margin.b + 6) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: e.pointerType !== 'touch' };
      if (drag.active) { capture(e); setFrom(e); }
    });
    S.svg.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.active) {
        var mx = Math.abs(e.clientX - drag.x), my = Math.abs(e.clientY - drag.y);
        if (mx < 6 || mx < my) return;                  // not (yet) a sideways drag
        drag.active = true; capture(e);
      }
      setFrom(e);
    });
    S.svg.addEventListener('pointerup', function (e) {
      if (drag && e.pointerId === drag.id && !drag.active && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) setFrom(e);   // a tap
      drag = null;
    });
    S.svg.addEventListener('pointercancel', function () { drag = null; });   // the page took over (vertical scroll)
  })();

  /* ================================================================ connection chart */
  var aArea = K.svg('path', { stroke: 'none' }, Ach.plot);
  var aPend = K.svg('path', { fill: 'none', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, Ach.plot);
  var aLine = K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, Ach.plot);
  var aX0 = K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '3 3' }, Ach.plot);
  var aZero = K.svg('line', { 'stroke-width': 1 }, Ach.plot);
  var aRange = { min: -1, max: 1 };
  function pendingD(x) { return st.k + st.a * Math.cos(x + st.ph); }
  function niceCeil(v) { if (v <= 0) return 0; var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
  /** Fit the y-range of the A chart to the current A and A' (only re-lays out when needed). */
  function rescaleA(force, extra) {
    var mn = 0, mx = 0, i, x, v;
    for (i = 0; i <= 200; i++) {
      x = TAU * i / 200;
      v = AC(x); mn = Math.min(mn, v); mx = Math.max(mx, v);
      v = pendingD(x); mn = Math.min(mn, v); mx = Math.max(mx, v);
      if (extra) { v = extra(x); mn = Math.min(mn, v); mx = Math.max(mx, v); }
    }
    var hi = Math.max(0.5, niceCeil(mx * 1.12)), lo = mn < -1e-9 ? -Math.max(0.5, niceCeil(-mn * 1.12)) : (mx < 0.6 ? -0.5 : -0.1 * hi);
    if (force || hi > aRange.max + 1e-9 || lo < aRange.min - 1e-9 || hi < aRange.max * 0.55 || lo > aRange.min * 0.55 + 1e-9) {
      aRange = { min: lo, max: hi };
      var step = niceCeil((hi - lo) / 4), tk = [];
      for (var v2 = Math.ceil(lo / step - 1e-9) * step; v2 <= hi + 1e-9; v2 += step) tk.push(Math.abs(v2) < 1e-9 ? 0 : +v2.toPrecision(10));
      Ach.yAxis.ticks = tk;
      Ach.setY(lo, hi);
      drawAChart();
    }
  }
  function drawAChart() {
    if (!Ach.x) return;
    var X = Ach.x, Y = Ach.y, pts = [], pend = [], i;
    for (i = 0; i <= 400; i++) { var x = TAU * i / 400; pts.push([x, Math.max(aRange.min - 50, Math.min(aRange.max + 50, AC(x)))]); pend.push([x, pendingD(x)]); }
    var d = K.path(pts, X, Y);
    K.attrs(aLine, { d: d, stroke: rgba(C.conn) });
    K.attrs(aArea, { d: d + 'L' + X(TAU).toFixed(2) + ',' + Y(0).toFixed(2) + 'L' + X(0).toFixed(2) + ',' + Y(0).toFixed(2) + 'Z', fill: rgba(C.conn, 0.12) });
    K.attrs(aPend, { d: K.path(pend, X, Y), stroke: rgba(C.ink2, 0.85) });
    K.attrs(aX0, { x1: X(st.x0), x2: X(st.x0), y1: Y(aRange.min), y2: Y(aRange.max), stroke: rgba(C.ink2, 0.8) });
    K.attrs(aZero, { x1: X(0), x2: X(TAU), y1: Y(0), y2: Y(0), stroke: rgba(C.ink2, 0.55) });
  }

  /* ================================================================ readouts */
  function updateReadouts() {
    var x0 = st.x0, flux = fluxC(), hol = holAngle(), kt = Ktot();
    roInv.set('eiphi', minus(Math.cos(hol).toFixed(3)) + (Math.sin(hol) < 0 ? ' − ' : ' + ') + Math.abs(Math.sin(hol)).toFixed(3) + 'i');
    roInv.set('hol', deg(hol) + ' = ' + fmtPi(hol, 3));
    roInv.set('cov', minus((dphiC(x0) - AC(x0)).toFixed(3)));
    var fl = fmtPi(flux, 3);
    if (kt !== 0) fl = (Math.abs(PhiEff()) < 1e-9 ? '' : fmtPi(PhiEff(), 2) + (kt > 0 ? ' + ' : ' − ')) + (Math.abs(PhiEff()) < 1e-9 && kt < 0 ? '−' : '') + Math.abs(2 * kt) + 'π';
    roDep.set('flux', fl);
    roDep.set('wind', minus(String(kt)));
    roDep.set('phix0', minus(phiC(x0).toFixed(3)));
    roDep.set('ax0', minus(AC(x0).toFixed(3)));
    invCheck.innerHTML = lastCheck ? K.rich('Last transformation: $\\oint A$ changed by ' + lastCheck.dflux + ', $e^{\\ii\\Phi}$ by ' + lastCheck.dhol + ' <span class="vk-ok">✓ invariant</span>') : '';
  }

  /* ================================================================ gauge transformation (animated) */
  var loopH = K.loop(f.root, function () {
    if (!anim) { loopH.stop(); return; }
    var now = performance.now();
    if (anim.last != null) anim.t += Math.min(0.25, (now - anim.last) / 1000) / anim.dur;   // wall-clock, robust to slow frames
    anim.last = now;
    var t = Math.min(1, anim.t);
    anim.s = t < 1 ? Math.max(1e-4, t * t * (3 - 2 * t)) : 1;
    if (anim.t >= 1) { commitAnim(); return; }
    renderFrame();
  });
  function applyTransformation(undo) {
    finishAnim();
    var dk, dP, dQ;
    if (undo) { dk = -gauge.K; dP = -gauge.P; dQ = -gauge.Q; }
    else { dk = st.k; dP = st.a * Math.cos(st.ph); dQ = st.a * Math.sin(st.ph); }
    if (dk === 0 && Math.abs(dP) < 1e-12 && Math.abs(dQ) < 1e-12) { lastCheck = null; requestDraw(); return; }
    var before = { flux: fluxC(), hol: holAngle() };
    anim = { s: 1e-4, t: 0, dk: dk, dP: dP, dQ: dQ, xc: st.x0 + PI, dur: dk !== 0 ? 2.6 : 1.4, before: before };
    // keep the A chart's range fixed during the motion: fit the final configuration once
    rescaleA(true, function (x) { return A0(x) + gauge.K + dk + (gauge.P + dP) * Math.cos(x) - (gauge.Q + dQ) * Math.sin(x); });
    loopH.start();
  }
  function commitAnim() {
    if (!anim) return;
    var a = anim;
    gauge.K += a.dk; gauge.P += a.dP; gauge.Q += a.dQ;
    anim = null;
    var after = { flux: fluxC(), hol: holAngle() };
    var dfl = after.flux - a.before.flux, dh = princ(after.hol - a.before.hol);
    var dn = dfl / PI, dflS = Math.abs(dn - Math.round(dn)) < 1e-9 ? minus(String(Math.round(dn))) + 'π' : fmtPi(dfl, 3);
    lastCheck = { dflux: Math.abs(dfl) < 1e-9 ? '0' : dflS, dhol: (Math.abs(dh) < 5e-13 ? '0' : minus(dh.toExponential(1))) + ' rad' };
    loopH.stop();
    rescaleA(false);
    requestDraw();
  }
  function finishAnim() { if (anim) commitAnim(); }

  function resetAll() {
    finishAnim();
    st.preset = DEF.preset; st.Phi = DEF.Phi; st.x0 = DEF.x0; st.k = DEF.k; st.a = DEF.a; st.ph = DEF.ph;
    st.show = { sec: true, lift: true, field: true, base: true, leaves: false };
    gauge = { K: 0, P: 0, Q: 0 }; lastCheck = null;
    segP.set(st.preset, true); syncPhiSlider(); slX0.set(st.x0, true); segK.set(st.k, true); slA.set(st.a, true); slPh.set(st.ph, true);
    cbSec.set(true, true); cbLift.set(true, true); cbLeaves.set(false, true); cbField.set(true, true); cbBase.set(true, true);
    cam.yawOff = 0; cam.el = EL0;
    rescaleA(true);
    requestDraw(true);
  }

  /* ================================================================ drawing orchestration */
  var meshDirty = true, raf = 0;
  function renderFrame() {
    if (meshDirty) { renderMesh(); meshDirty = false; }
    render3D(); drawStrip(); drawAChart(); updateReadouts();
  }
  function requestDraw(meshToo) {
    if (meshToo) meshDirty = true;
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; renderFrame(); });
  }

  // 3D drag (elevation semantics: drag down = look more from above)
  (function () {
    var down = false, lx = 0, ly = 0, c = cv.canvas;
    c.style.cursor = 'grab';
    c.style.touchAction = 'none';      // orbiting needs vertical drags too (the shared stage CSS gives pan-y)
    c.addEventListener('pointerdown', function (e) { down = true; lx = e.clientX; ly = e.clientY; try { c.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ } c.style.cursor = 'grabbing'; });
    c.addEventListener('pointermove', function (e) {
      if (!down) return;
      cam.yawOff += (e.clientX - lx) * 0.008;
      cam.el = K.clamp(cam.el + (e.clientY - ly) * 0.008, -0.45, 1.45);
      lx = e.clientX; ly = e.clientY;
      requestDraw(true);
    });
    function up() { down = false; c.style.cursor = 'grab'; }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('dblclick', function () { cam.yawOff = 0; cam.el = EL0; requestDraw(true); });
  })();

  cv.onResize(function () { meshDirty = true; renderFrame(); });
  var offTheme = K.onTheme(function () { readColors(); buildLegends(); drawIdent(); meshDirty = true; renderFrame(); });

  readColors();
  buildLegends();
  syncPhiSlider();
  rescaleA(true);
  meshDirty = true;
  drawIdent();
  renderFrame();

  return {
    destroy: function () { loopH.destroy(); offTheme(); if (raf) cancelAnimationFrame(raf); },
    /** QA hook: numbers behind the picture. */
    debug: function () {
      var n = 4096, s = 0, i;
      for (i = 0; i < n; i++) s += AC(TAU * i / n);           // periodic trapezoid rule for ∮A
      return { fluxClosed: fluxC(), fluxNumeric: s * TAU / n, hol: holAngle(), Ktot: Ktot(), gauge: { K: gauge.K, P: gauge.P, Q: gauge.Q },
        cov: dphiC(st.x0) - AC(st.x0), phiX0: phiC(st.x0), AX0: AC(st.x0), animating: !!anim, preset: st.preset, Phi: st.Phi, x0: st.x0 };
    },
    /** QA hook: freeze a frame of the transformation animation at parameter s ∈ (0,1]. */
    _anim: function (s, dk, dP, dQ) { anim = { s: s, t: s, dk: dk, dP: dP || 0, dQ: dQ || 0, xc: st.x0 + PI, dur: 1e9, before: { flux: fluxC(), hol: holAngle() } }; renderFrame(); }
  };
});
