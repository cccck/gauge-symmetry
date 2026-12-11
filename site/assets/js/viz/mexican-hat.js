/*
 * mexican-hat — Spontaneous symmetry breaking (Higgs §2; data-preset="chiral" in QCD §10).
 *
 *   V(φ) = −μ²|φ|² + λ|φ|⁴ − ε Re φ ,   φ = (φ1 + iφ2)/√2   (dimensionless units, tree level)
 *
 * Scene coordinates: X = Re φ, Y = Im φ (so |φ|² = X² + Y²), height z = ZS·V.
 * The ball is a homogeneous field configuration with canonical components φ_i = √2·X_i obeying
 *   φ̈_i = −∂V/∂φ_i − γ φ̇_i      ⇔      Ẍ_i = −½ ∂V/∂X_i − γ Ẋ_i ,
 * so small oscillations about the minimum have ω² = eigenvalues of ∂²V/∂φ_i∂φ_j = masses².
 *
 * Rendering: local camera (yaw + elevation looked at from above; VizKit.project's positive pitch
 * views the scene from below, so a local projection with the same formulae is used), shaded polar
 * mesh cut at a level rim, painter's algorithm into a cached offscreen canvas (coarse mesh while
 * dragging, fine mesh when idle); per-frame overlay (ball, trail, mode arrows) whose occlusion by
 * the surface is decided by ray-marching the height field toward the eye.
 */
VizKit.register('mexican-hat', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var chiral = String((opts.dataset || {}).preset || '').toLowerCase() === 'chiral';
  var explorer = opts.track === 'explorer';

  /* ------------------------------------------------------------------ constants */
  var RDOM = 2.4;            // maximal |φ| of the mesh (covers the rim for all slider values)
  var VCAP = 0.5;            // the surface is cut at this level (level rim)
  var ZS = 0.6;              // vertical display scale: world z = ZS·V
  var VLOW = -1.75;          // deepest minimum over the slider ranges (μ²=1, λ=0.2, ε=0.3: −1.735)
  var SPEED = 3.2;           // simulation time units per wall-clock second
  var DEF = { mu2: 1, lam: 0.25, eps: chiral ? 0.08 : 0, gamma: 0.06 };
  var P = { mu2: DEF.mu2, lam: DEF.lam, eps: DEF.eps, gamma: DEF.gamma };
  // the vacuum (θ = 0, where the tilt puts it) starts at the back-left of the bowl, where the inner
  // walls face the camera, so both mode arrows are fully visible
  var TH0 = 0;
  var CAM0 = { yaw: 2.16, pitch: 0.95 };
  var cam = { yaw: CAM0.yaw, pitch: CAM0.pitch, dist: 16, s: 100, cx: 0, cy: 0 };
  var PITCH_MIN = 0.12, PITCH_MAX = 1.45;

  var L = chiral ? {
    title: 'Chiral symmetry breaking: the tilted Mexican hat',
    re: '$\\sigma$', im: '$\\pi$',
    radial: '$\\sigma$ mode', angular0: 'pion (Goldstone)', angularTilt: 'pion (pseudo-Goldstone)',
    angular0S: 'pion', angularTiltS: 'pion',
    symR: '$\\sigma$ direction', symA: '$\\pi$ direction',
    mr: 'm_\\sigma^2', ma: 'm_\\pi^2', mrN: 'm_\\sigma', maN: 'm_\\pi',
    kickR: 'Kick radially ($\\sigma$)', kickA: 'Kick along the valley ($\\pi$)',
    // the plotted coordinate is Re φ = σ/√2 (φ = (σ + iπ)/√2, canonical σ and π)
    xsX: '$\\mathrm{Re}\\,\\phi=\\sigma/\\sqrt2$ (along $\\pi=0$)'
  } : {
    title: 'Spontaneous symmetry breaking: the Mexican-hat potential',
    re: '$\\mathrm{Re}\\,\\phi$', im: '$\\mathrm{Im}\\,\\phi$',
    radial: 'Higgs mode $h$', angular0: 'Goldstone mode', angularTilt: 'pseudo-Goldstone mode',
    angular0S: 'Goldstone mode', angularTiltS: 'pseudo-Goldstone',
    symR: '$\\mathrm{Re}\\,\\phi$ mode', symA: '$\\mathrm{Im}\\,\\phi$ mode',
    mr: 'm_h^2', ma: 'm_G^2', mrN: 'm_h', maN: 'm_G',
    kickR: 'Kick radially ($h$)', kickA: 'Kick along the valley',
    xsX: '$\\mathrm{Re}\\,\\phi$ (real axis, $\\mathrm{Im}\\,\\phi=0$)'
  };

  /* ------------------------------------------------------------------ physics */
  function V(x, y) { var r2 = x * x + y * y; return -P.mu2 * r2 + P.lam * r2 * r2 - P.eps * x; }
  function dVdX(x, y) { var k = -2 * P.mu2 + 4 * P.lam * (x * x + y * y); return [k * x - P.eps, k * y]; }
  // Ẍ = −½ ∂V/∂X  (canonical φ_i = √2 X_i); damping is applied separately (exactly)
  function acc(x, y, o) { var k = P.mu2 - 2 * P.lam * (x * x + y * y); o[0] = k * x + 0.5 * P.eps; o[1] = k * y; }
  // analytic canonical Hessian ∂²V/∂φ_i∂φ_j = ½ ∂²V/∂X_i∂X_j  → [a, b, d]
  function hessPhi(x, y) {
    var r2 = x * x + y * y;
    return [-P.mu2 + 2 * P.lam * r2 + 4 * P.lam * x * x, 4 * P.lam * x * y, -P.mu2 + 2 * P.lam * r2 + 4 * P.lam * y * y];
  }
  // numerical canonical Hessian: central differences in φ_i = √2 X_i
  function hessNum(x, y) {
    // step 3e-4: truncation error λh²/2 ≲ 1e-7 and round-off ~1e-8 (h = 1e-3 left ~1e-6 noise at μ² = 0)
    var h = 3e-4, s = Math.SQRT1_2, p1 = x * Math.SQRT2, p2 = y * Math.SQRT2;
    function F(a, b) { return V(a * s, b * s); }
    var f0 = F(p1, p2);
    return [
      (F(p1 + h, p2) - 2 * f0 + F(p1 - h, p2)) / (h * h),
      (F(p1 + h, p2 + h) - F(p1 + h, p2 - h) - F(p1 - h, p2 + h) + F(p1 - h, p2 - h)) / (4 * h * h),
      (F(p1, p2 + h) - 2 * f0 + F(p1, p2 - h)) / (h * h)
    ];
  }
  function eig2(H) {
    var a = H[0], b = H[1], d = H[2], m = (a + d) / 2, q = Math.sqrt((a - d) * (a - d) / 4 + b * b);
    var l1 = m + q, l2 = m - q;
    var v1 = Math.abs(b) > 1e-14 ? [b, l1 - a] : (a >= d ? [1, 0] : [0, 1]);
    var n1 = Math.hypot(v1[0], v1[1]) || 1;
    v1 = [v1[0] / n1, v1[1] / n1];
    return { l1: l1, l2: l2, v1: v1, v2: [-v1[1], v1[0]] };
  }
  /** Largest positive root of g(x) = 2λx³ − μ²x − ε/2 (= ½ ∂V/∂X on the real axis): Newton from the right (g convex on x>0). */
  function vacuumX() {
    if (!(P.eps > 0) && !(P.mu2 > 0)) return 0;
    var x = 1, i;
    for (i = 0; i < 60 && 2 * P.lam * x * x * x - P.mu2 * x - P.eps / 2 <= 0; i++) x *= 2;
    for (i = 0; i < 200; i++) {
      var g = 2 * P.lam * x * x * x - P.mu2 * x - P.eps / 2, gp = 6 * P.lam * x * x - P.mu2, dx = g / gp;
      x -= dx;
      if (Math.abs(dx) < 1e-15 * Math.max(1, x)) break;
    }
    return x;
  }
  /** Radius of the valley floor (minimum of V along the ray at angle th), or −1 if that ray has no trough. */
  function valleyR(th) {
    var e = P.eps * Math.cos(th);
    // h(ρ) = dV/dρ = 4λρ³ − 2μ²ρ − ε cosθ, convex on ρ > 0
    if (P.mu2 <= 0 && !(e > 0)) return -1;
    if (e < 0) {   // h(0) > 0: a trough exists only if h dips below 0 at its minimum ρm = √(μ²/6λ)
      var rm = Math.sqrt(P.mu2 / (6 * P.lam));
      if (4 * P.lam * rm * rm * rm - 2 * P.mu2 * rm - e >= 0) return -1;
    }
    var r = 1, i;
    for (i = 0; i < 60 && 4 * P.lam * r * r * r - 2 * P.mu2 * r - e <= 0; i++) r *= 2;
    for (i = 0; i < 100; i++) {
      var h = 4 * P.lam * r * r * r - 2 * P.mu2 * r - e, hp = 12 * P.lam * r * r - 2 * P.mu2, dr = h / hp;
      r -= dr;
      if (Math.abs(dr) < 1e-13) break;
    }
    return r;
  }
  /** Radius along angle th where V first reaches VCAP (level rim), capped at RDOM. */
  function rimR(th) {
    var c = Math.cos(th), s = Math.sin(th), prev = 0, r;
    for (r = 0.04; r <= RDOM + 1e-9; r += 0.04) {
      if (V(r * c, r * s) >= VCAP) {
        var lo = prev, hi = r;
        for (var k = 0; k < 40; k++) { var mid = (lo + hi) / 2; if (V(mid * c, mid * s) >= VCAP) hi = mid; else lo = mid; }
        return (lo + hi) / 2;
      }
      prev = r;
    }
    return RDOM;
  }

  // analysis of the current potential: vacuum, numerical Hessian eigenvalues, analytic checks
  var A = {};
  function analyse() {
    var x0 = vacuumX();
    A.x0 = x0;
    A.Vmin = V(x0, 0);
    A.vAnalytic = P.mu2 > 0 ? Math.sqrt(P.mu2 / (2 * P.lam)) : 0;
    var Hn = hessNum(x0, 0), E = eig2(Hn);
    if (x0 > 1e-9) {   // radial = eigenvector closer to the X axis (the vacuum lies on the positive real axis)
      if (Math.abs(E.v1[0]) >= Math.abs(E.v2[0])) { A.mr2 = E.l1; A.ma2 = E.l2; } else { A.mr2 = E.l2; A.ma2 = E.l1; }
    } else { A.mr2 = Hn[0]; A.ma2 = Hn[2]; }
    A.degenerate = x0 <= 1e-9;
    A.phase = P.mu2 > 1e-9 ? 'broken' : (P.mu2 < -1e-9 ? 'symmetric' : 'critical');
    A.mr2An = -P.mu2 + 6 * P.lam * x0 * x0;                   // analytic curvature along X at (x0, 0)
    A.ma2An = x0 > 1e-12 ? P.eps / (2 * x0) : -P.mu2;          // = −μ² + 2λx0² by the minimum condition
  }

  /* ------------------------------------------------------------------ the ball */
  var ball = { x: 0, y: 0, vx: 0, vy: 0 };
  var trail = [];            // {x, y, z, t}
  var clock = 0;
  var lastAngle = 0;         // last well-defined polar angle of the ball (anchor of the mode arrows)
  var showTrailOn = true, showXS = false;
  function placeAtVacuum(th) {
    analyse();
    if (P.eps > 0 || !(P.mu2 > 0)) { ball.x = A.x0; ball.y = 0; }
    else { ball.x = A.x0 * Math.cos(th); ball.y = A.x0 * Math.sin(th); }
    ball.vx = ball.vy = 0;
  }
  function capEnergy() {   // keep the ball inside the drawn bowl: E = |Ẋ|² + V (= ½|φ̇|² + V) ≤ VCAP − margin
    var Emax = VCAP - 0.06, Ev = V(ball.x, ball.y), T = ball.vx * ball.vx + ball.vy * ball.vy;
    if (Ev + T > Emax && T > 0) { var k = Math.sqrt(Math.max(0, Emax - Ev) / T); ball.vx *= k; ball.vy *= k; }
  }
  /** After a change of μ², λ or ε the old position may lie far above the new rim: slide the ball inward
      along its ray to just below the rim (at rest) so that it always stays on the drawn surface. */
  function confineBall() {
    var lim = VCAP - 0.08;
    if (V(ball.x, ball.y) > lim) {
      var r = Math.hypot(ball.x, ball.y), th = r > 1e-9 ? Math.atan2(ball.y, ball.x) : lastAngle;
      var c = Math.cos(th), sn = Math.sin(th), lo = 0, hi = r;
      for (var k = 0; k < 50; k++) { var mid = (lo + hi) / 2; if (V(mid * c, mid * sn) <= lim) lo = mid; else hi = mid; }
      ball.x = lo * c; ball.y = lo * sn; ball.vx = ball.vy = 0;
    }
    capEnergy();
  }
  var aTmp = [0, 0];
  // "kick along the valley" in the broken phase = a tangential push lasting one radial period, so the
  // centrifugal response is nearly adiabatic and the ball rolls instead of bouncing up the walls
  var push = null;   // {t, T, a}
  function accTot(x, y, o) {
    acc(x, y, o);
    if (push) { var r = Math.hypot(x, y) || 1; o[0] -= y / r * push.a; o[1] += x / r * push.a; }
  }
  function step(h) {       // velocity Verlet + exact damping factor
    accTot(ball.x, ball.y, aTmp);
    ball.vx += 0.5 * h * aTmp[0]; ball.vy += 0.5 * h * aTmp[1];
    ball.x += h * ball.vx; ball.y += h * ball.vy;
    accTot(ball.x, ball.y, aTmp);
    ball.vx += 0.5 * h * aTmp[0]; ball.vy += 0.5 * h * aTmp[1];
    if (push) { push.t += h; if (push.t >= push.T) push = null; }
    var damp = Math.exp(-P.gamma * h);
    ball.vx *= damp; ball.vy *= damp;
    var r = Math.hypot(ball.x, ball.y);
    if (r > RDOM) {
      ball.x *= RDOM / r; ball.y *= RDOM / r;
      var vr = (ball.vx * ball.x + ball.vy * ball.y) / RDOM;
      if (vr > 0) { ball.vx -= 2 * vr * ball.x / RDOM; ball.vy -= 2 * vr * ball.y / RDOM; }
    }
  }
  function unstableHere() { return eig2(hessPhi(ball.x, ball.y)).l2 < -1e-6; }
  function atRest() {
    var g = dVdX(ball.x, ball.y);
    return Math.hypot(ball.vx, ball.vy) < 3e-4 && Math.hypot(g[0], g[1]) < 6e-4 && !unstableHere();
  }

  /* ------------------------------------------------------------------ DOM */
  var f = K.frame(el, { title: L.title, subtitle: '$V(\\phi)=-\\mu^2|\\phi|^2+\\lambda|\\phi|^4-\\epsilon\\,\\mathrm{Re}\\,\\phi$', layout: 'side' });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }
  var box3 = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box3);
  var cvOpts = { minHeight: 300, maxHeight: 600 };
  Object.defineProperty(cvOpts, 'aspect', { get: function () { return box3.clientWidth < 520 ? 1.0 : 1.2; } });
  var cv = K.canvas(box3, cvOpts);
  var layer = K.el('div', { class: 'vk-label-layer' });
  box3.appendChild(layer);
  var dragHint = K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate' });
  box3.appendChild(dragHint);

  function mkLabel(html, size, weight) {
    var n = K.el('div', { html: K.rich(html) });
    n.style.padding = '1px 6px'; n.style.borderRadius = '6px'; n.style.lineHeight = '1.35';
    n.style.fontSize = size || '.8rem'; if (weight) n.style.fontWeight = weight;
    layer.appendChild(n);
    return n;
  }
  var labRe = mkLabel(L.re, '.9rem'), labIm = mkLabel(L.im, '.9rem');
  var labRad = mkLabel(L.radial, '.76rem', '650'), labAng = mkLabel(L.angular0, '.76rem', '650');
  var labValley = mkLabel('vacuum manifold $S^1$', '.74rem', '650');

  var xsBox = K.el('div', { style: { display: 'none', marginTop: '4px' } });
  f.stage.appendChild(xsBox);

  /* ------------------------------------------------------------------ panel */
  if (explorer) f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich(chiral
    ? 'The ball is the vacuum. The radial kick climbs the wall: costly, a massive $\\sigma$. The pion kick rolls along the gently tilted valley: cheap, a light pion.'
    : 'The ball is the vacuum. Kick it up the wall (costs energy: a massive mode) or along the valley (free: a massless mode).') }));
  var gPot = K.group(f.panel, 'Potential');
  function phaseText(v) { return v > 1e-9 ? 'broken phase' : (v < -1e-9 ? 'symmetric phase' : 'critical point'); }
  var sMu = K.slider({ parent: gPot, label: '$\\mu^2$', min: -1, max: 1, step: 0.01, value: P.mu2,
    format: function (v) { return K.fixed(v, 2) + ' <span style="opacity:.75">· ' + phaseText(v) + '</span>'; },
    onInput: function (v) { P.mu2 = Math.abs(v) < 0.005 ? 0 : v; paramsChanged(); } });
  var sLam = K.slider({ parent: gPot, label: '$\\lambda$', min: 0.2, max: 2, step: 0.01, value: P.lam,
    format: function (v) { return K.fixed(v, 2); }, onInput: function (v) { P.lam = v; paramsChanged(); } });
  var sEps = K.slider({ parent: gPot, label: 'Tilt $\\epsilon$', min: 0, max: 0.3, step: 0.005, value: P.eps,
    format: function (v) { return K.fixed(v, 3) + (v > 0 ? ' <span style="opacity:.75">· explicit breaking</span>' : ''); },
    onInput: function (v) { P.eps = v; paramsChanged(); } });

  var gBall = K.group(f.panel, 'The vacuum (ball)');
  var btns = K.el('div', { class: 'vk-btns' });
  gBall.appendChild(btns);
  K.button({ parent: btns, label: L.kickR, primary: true, onClick: function () { kick('radial'); } });
  K.button({ parent: btns, label: L.kickA, primary: true, onClick: function () { kick('angular'); } });
  K.button({ parent: btns, label: 'Drop from the top', title: 'Put the ball (almost) at φ = 0, at rest', onClick: dropTop });
  K.button({ parent: btns, label: 'Reset', onClick: reset });
  var sGam = K.slider({ parent: gBall, label: 'Damping $\\gamma$', min: 0, max: 0.3, step: 0.01, value: P.gamma,
    format: function (v) { return K.fixed(v, 2); }, onInput: function (v) { P.gamma = v; } });
  K.checkbox({ parent: gBall, label: 'Show trail', value: true, onChange: function (v) { showTrailOn = v; if (!v) trail.length = 0; paint(); } });
  K.checkbox({ parent: gBall, label: 'Cross-section along the ' + (chiral ? '$\\sigma$ axis' : 'real axis'), value: false,
    onChange: function (v) { showXS = v; xsBox.style.display = v ? '' : 'none'; if (v) { XS.redraw(); drawXS(); } } });

  var ro = K.readout({ parent: f.panel, rows: [
    { key: 'Vacuum $|\\langle\\phi\\rangle|$', id: 'vac' },
    { key: 'analytic $v/\\sqrt2=\\sqrt{\\mu^2/2\\lambda}$', id: 'van' },
    { key: '$' + L.mr + '$ (radial)', id: 'mr' },
    { key: '$' + L.ma + '$ (along valley)', id: 'ma' },
    { key: 'analytic', id: 'chk' },
    { key: '$' + L.mrN + '/' + L.maN + '$', id: 'ratio' }
  ] });
  var noteBox = K.el('div', { style: { padding: '8px 6px 2px', display: 'grid', gap: '6px' } });
  f.stage.appendChild(noteBox);
  var vanKey = ro.el.querySelectorAll('.k')[1], chkKey = ro.el.querySelectorAll('.k')[4];
  K.note(noteBox, 'Tree level, dimensionless units. Masses² = eigenvalues of $\\partial^2V/\\partial\\phi_i\\partial\\phi_j$ at the minimum ($\\phi=(\\phi_1+\\ii\\phi_2)/\\sqrt2$), computed numerically. They are the squared angular frequencies of small oscillations of the ball, which obeys $\\ddot{\\boldsymbol\\phi}=-\\nabla V-\\gamma\\dot{\\boldsymbol\\phi}$.');
  if (chiral) K.note(noteBox, '<b>Quark masses tilt the hat</b> ($\\epsilon\\propto m_q$): the vacuum becomes unique and the pion a pseudo-Goldstone boson, $m_\\pi^2=\\epsilon/(2|\\langle\\phi\\rangle|)\\propto m_q$ — the analogue of the Gell-Mann–Oakes–Renner relation. Schematic: one pion direction is drawn; two-flavour QCD has three.');
  else K.note(noteBox, 'Global $\\U(1)$: the flat direction is a massless Goldstone boson; if the symmetry is gauged it is eaten by the gauge field. A tilt $\\epsilon>0$ breaks the symmetry explicitly and makes it a light pseudo-Goldstone.');

  /* ------------------------------------------------------------------ colours */
  // valley colour: a fixed categorical slot, not the chapter accent (the accent is red on the strong pages,
  // where it would merge with the red ball and its trail)
  var C = null, STOPS = null, SHELL = null, BALL = null, VALC = null, VALT = null;
  function hexRGB(s) {
    s = String(s).trim();
    if (s[0] === '#') { var h = s.slice(1); if (h.length === 3) h = h.split('').map(function (q) { return q + q; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var m = s.match(/rgba?\(([^)]+)\)/); if (m) { var p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2]]; }
    return [128, 128, 128];
  }
  function mixRGB(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function readColors() {
    C = K.colors(el);
    // violet → blue → teal → amber (viridis-like, from the categorical theme palette)
    var ink = hexRGB(C.dark ? C.bg : C.ink), sur = hexRGB(C.surface);
    var blue = hexRGB(C.series[0]), teal = hexRGB(C.series[2]);
    STOPS = [mixRGB(blue, ink, C.dark ? 0.3 : 0.4), blue, mixRGB(blue, teal, 0.6), mixRGB(teal, sur, C.dark ? 0.35 : 0.55)];
    SHELL = mixRGB(hexRGB(C.ink2), hexRGB(C.surface), C.dark ? 0.3 : 0.58);
    BALL = hexRGB(C.series[7]);
    VALC = C.series[3];
    VALT = C.dark ? C.series[3] : K.mix(C.series[3], C.ink, 0.4);   // darker amber for legible label text
    [labRe, labIm, labRad, labAng, labValley].forEach(function (n) { n.style.background = K.alpha(C.surface, 0.82); n.style.color = C.ink; });
  }
  function ramp(t) {
    t = Math.max(0, Math.min(1, t)) * (STOPS.length - 1);
    var i = Math.min(STOPS.length - 2, Math.floor(t));
    return mixRGB(STOPS[i], STOPS[i + 1], t - i);
  }
  function rgbStr(r, g, b) { return 'rgb(' + Math.round(Math.max(0, Math.min(255, r))) + ',' + Math.round(Math.max(0, Math.min(255, g))) + ',' + Math.round(Math.max(0, Math.min(255, b))) + ')'; }

  /* ------------------------------------------------------------------ camera */
  var CM = {};
  function setupCamera() {
    var w = cv.width, h = cv.height;
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), ca = Math.cos(cam.pitch), sa = Math.sin(cam.pitch);
    CM = { cy: cy, sy: sy, ca: ca, sa: sa };
    // scale: a disc of radius 2.25 (the default rim ≈ 2.11 plus room for labels), independent of yaw/pitch
    cam.s = Math.min(w, h * 1.1) * 0.84 / (2 * 2.25);
    cam.cx = w / 2; cam.cy = 0;
    // vertical centre: middle of the projected extent of the current hat (rim circle, valley, crown)
    var lo = 1e9, hi = -1e9, n = 48, z0 = VCAP * ZS, zv = Math.min(A.Vmin, 0) * ZS;
    for (var k = 0; k < n; k++) {
      var th = 2 * Math.PI * k / n, rr = rimR(th), c = Math.cos(th), s = Math.sin(th);
      var p1 = proj(rr * c, rr * s, z0, {}), p2 = proj(A.x0 * c, A.x0 * s, zv, {});
      lo = Math.min(lo, p1.y, p2.y); hi = Math.max(hi, p1.y, p2.y);
    }
    cam.cy = h / 2 - (lo + hi) / 2 + 4;
    CM.right = [cy, -sy, 0];
    CM.fwd = [ca * sy, ca * cy, -sa];
    CM.up = [sa * sy, sa * cy, ca];
    CM.eye = [-cam.dist * sy * ca, -cam.dist * cy * ca, cam.dist * sa];
    var Lc = [-0.5, -0.35, 0.79], ln = Math.hypot(Lc[0], Lc[1], Lc[2]);       // key light: upper left, slightly in front
    CM.light = [0, 1, 2].map(function (i) { return (Lc[0] * CM.right[i] + Lc[1] * CM.fwd[i] + Lc[2] * CM.up[i]) / ln; });
    var hv = [CM.light[0] - CM.fwd[0], CM.light[1] - CM.fwd[1], CM.light[2] - CM.fwd[2]], hn = Math.hypot(hv[0], hv[1], hv[2]);
    CM.half = [hv[0] / hn, hv[1] / hn, hv[2] / hn];
  }
  var PT = { x: 0, y: 0, d: 0, f: 1 };
  function proj(x, y, z, o) {
    o = o || PT;
    var xr = CM.cy * x - CM.sy * y, yr = CM.sy * x + CM.cy * y;
    var depth = CM.ca * yr - CM.sa * z, up = CM.sa * yr + CM.ca * z;
    var fct = cam.dist / (cam.dist + depth);
    o.x = cam.cx + xr * cam.s * fct; o.y = cam.cy - up * cam.s * fct; o.d = depth; o.f = fct;
    return o;
  }
  /** Is the world point visible, i.e. not hidden by the surface? (ray march toward the eye) */
  function visible(px, py, pz) {
    var ex = CM.eye[0] - px, ey = CM.eye[1] - py, ez = CM.eye[2] - pz;
    if (ez <= 1e-9) return true;
    var tTop = (VCAP * ZS + 0.02 - pz) / ez;
    if (tTop <= 0) return true;
    var Lh = tTop * Math.hypot(ex, ey);
    var n = Math.max(6, Math.min(220, Math.ceil(Lh / 0.03)));
    var R2 = RDOM * RDOM;
    for (var k = 1; k <= n; k++) {
      var t = tTop * k / n, x = px + ex * t, y = py + ey * t;
      if (x * x + y * y > R2) continue;
      var v = V(x, y);
      if (v > VCAP) continue;
      if (v * ZS > pz + ez * t + 2e-3) return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------ scene cache */
  var cache = document.createElement('canvas'), cctx = cache.getContext('2d');
  var hiTimer = 0;
  function build(hi) {
    var w = cv.width, h = cv.height, dpr = cv.dpr;
    var W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cache.width !== W || cache.height !== H) { cache.width = W; cache.height = H; }
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, W, H);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    setupCamera();
    if (A.phase) setModeLabels();   // the label length depends on the canvas width
    [labRe, labIm, labRad, labAng, labValley].forEach(function (n) { n._w = null; });
    drawGroundShadow(cctx);
    drawSurface(cctx, hi);
    drawCurves(cctx);
    prepareLabels();
  }
  function scheduleHi() {
    clearTimeout(hiTimer);
    hiTimer = setTimeout(function () { build(true); paint(); }, 160);
  }
  function drawGroundShadow(ctx) {
    // soft contact shadow under the hat (grounds the object visually)
    var rm = 0;
    for (var k = 0; k < 24; k++) rm = Math.max(rm, rimR(2 * Math.PI * k / 24));
    var z = (Math.min(A.Vmin, 0) - 0.35) * ZS, p = proj(0, 0, z, {});
    var rx = 1.12 * rm * cam.s * p.f, ry = rx * Math.max(0.18, CM.sa);
    var g = cctx.createRadialGradient(p.x, p.y, rx * 0.2, p.x, p.y, rx);
    var a = C.dark ? 0.45 : 0.14;
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, ry / rx); ctx.translate(-p.x, -p.y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rx, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
  }

  function niceStep(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), q = raw / p; return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * p; }

  function drawSurface(ctx, hi) {
    var nr = hi ? 48 : 30, nt = hi ? 144 : 90;
    var i, j, k, q;
    var rim = new Float64Array(nt), cs = new Float64Array(nt), sn = new Float64Array(nt);
    for (j = 0; j < nt; j++) { var th = 2 * Math.PI * j / nt; cs[j] = Math.cos(th); sn[j] = Math.sin(th); rim[j] = rimR(th); }
    var NV = (nr + 1) * nt;
    var X = new Float64Array(NV), Y = new Float64Array(NV), VV = new Float64Array(NV);
    var SX = new Float32Array(NV), SY = new Float32Array(NV), D = new Float32Array(NV);
    for (i = 0; i <= nr; i++) {
      var s = i / nr;
      s = s * (0.6 + 0.4 * s);   // slightly denser rings near the centre (the hump is curved there)
      for (j = 0; j < nt; j++) {
        var id = i * nt + j, r = rim[j] * s;
        X[id] = r * cs[j]; Y[id] = r * sn[j];
        VV[id] = V(X[id], Y[id]);
        proj(X[id], Y[id], VV[id] * ZS, PT);
        SX[id] = PT.x; SY[id] = PT.y; D[id] = PT.d;
      }
    }
    var NF = nr * nt, order = new Array(NF), FD = new Float32Array(NF);
    for (i = 0; i < nr; i++) for (j = 0; j < nt; j++) {
      var j1 = (j + 1) % nt, f0 = i * nt + j;
      FD[f0] = (D[i * nt + j] + D[(i + 1) * nt + j] + D[(i + 1) * nt + j1] + D[i * nt + j1]) * 0.25;
      order[f0] = f0;
    }
    order.sort(function (a, b) { return FD[b] - FD[a]; });

    var vmin = Math.min(A.Vmin, 0), vspan = VCAP - vmin;
    var stepV = niceStep(vspan / 7), levels = [];
    for (var lv = Math.ceil((vmin + 1e-9) / stepV) * stepV; lv < VCAP - 1e-9; lv += stepV) levels.push(+lv.toFixed(10));
    var contourCol = C.dark ? 'rgba(0,0,0,0.30)' : K.alpha(C.ink, 0.15);
    var rimCol = K.alpha(C.dark ? C.surface : C.ink, C.dark ? 0.6 : 0.28);
    var Lx = CM.light[0], Ly = CM.light[1], Lz = CM.light[2], Hx = CM.half[0], Hy = CM.half[1], Hz = CM.half[2];
    var amb = C.dark ? 0.34 : 0.40, dif = C.dark ? 0.74 : 0.68, ksp = C.dark ? 0.20 : 0.26;
    var ids = [0, 0, 0, 0], cvv = [0, 0, 0, 0], EXP = 0.45;
    ctx.lineJoin = 'round';
    for (k = 0; k < NF; k++) {
      var fi = order[k];
      i = (fi / nt) | 0; j = fi - i * nt;
      var jj = (j + 1) % nt;
      ids[0] = i * nt + j; ids[1] = (i + 1) * nt + j; ids[2] = (i + 1) * nt + jj; ids[3] = i * nt + jj;
      var mx = 0, my = 0, msx = 0, msy = 0;
      for (q = 0; q < 4; q++) { mx += X[ids[q]]; my += Y[ids[q]]; msx += SX[ids[q]]; msy += SY[ids[q]]; cvv[q] = VV[ids[q]]; }
      mx *= 0.25; my *= 0.25; msx *= 0.25; msy *= 0.25;
      var g = dVdX(mx, my), nx = -ZS * g[0], ny = -ZS * g[1], nz = 1, nn = Math.hypot(nx, ny, nz);
      nx /= nn; ny /= nn; nz /= nn;
      var vm = V(mx, my);
      var front = nx * (CM.eye[0] - mx) + ny * (CM.eye[1] - my) + nz * (CM.eye[2] - vm * ZS) > 0;
      var base;
      if (front) base = ramp((vm - vmin) / vspan);
      else { nx = -nx; ny = -ny; nz = -nz; base = SHELL; }
      var ld = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      var sp = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 56) * ksp * (front ? 1 : 0.5);
      var kf = amb + dif * ld;
      ctx.beginPath();
      for (q = 0; q < 4; q++) {   // slightly enlarged polygon hides anti-aliasing seams
        var px = SX[ids[q]], py = SY[ids[q]], dx = px - msx, dy = py - msy, dl = Math.hypot(dx, dy) || 1;
        if (q) ctx.lineTo(px + dx / dl * EXP, py + dy / dl * EXP); else ctx.moveTo(px + dx / dl * EXP, py + dy / dl * EXP);
      }
      ctx.closePath();
      ctx.fillStyle = rgbStr(base[0] * kf + 255 * sp, base[1] * kf + 255 * sp, base[2] * kf + 255 * sp);
      ctx.fill();
      // equipotential contours inside this face (painter's order ⇒ correctly occluded)
      if (front) {
        var vlo = Math.min(cvv[0], cvv[1], cvv[2], cvv[3]), vhi = Math.max(cvv[0], cvv[1], cvv[2], cvv[3]);
        for (var li = 0; li < levels.length; li++) {
          var lev = levels[li];
          if (lev <= vlo || lev >= vhi) continue;
          var pts = [];
          for (q = 0; q < 4; q++) {
            var q2 = (q + 1) & 3, a0 = cvv[q] - lev, a1 = cvv[q2] - lev;
            if ((a0 < 0) !== (a1 < 0)) { var tt = a0 / (a0 - a1); pts.push(SX[ids[q]] + (SX[ids[q2]] - SX[ids[q]]) * tt, SY[ids[q]] + (SY[ids[q2]] - SY[ids[q]]) * tt); }
          }
          if (pts.length >= 4) {
            ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]);
            if (pts.length >= 8) { ctx.moveTo(pts[4], pts[5]); ctx.lineTo(pts[6], pts[7]); }
            ctx.strokeStyle = contourCol; ctx.lineWidth = 0.8; ctx.stroke();
          }
        }
      }
      if (i === nr - 1) {   // rim edge
        ctx.beginPath(); ctx.moveTo(SX[ids[1]], SY[ids[1]]); ctx.lineTo(SX[ids[2]], SY[ids[2]]);
        ctx.strokeStyle = rimCol; ctx.lineWidth = 1.1; ctx.stroke();
      }
    }
  }

  /* curves on the surface: field axes (meridians) and the valley (vacuum manifold) */
  var VALLEY = [], AXES = [];
  function polyVis(list) { list.forEach(function (q) { if (q) q.vis = visible(q.x, q.y, q.z); }); }
  function strokeRuns(ctx, list, wantVis) {
    var p = { x: 0, y: 0 }, pen = false;
    ctx.beginPath();
    for (var k = 0; k < list.length; k++) {
      var q = list[k];
      if (!q || q.vis !== wantVis) {
        if (pen && q) { proj(q.x, q.y, q.z, p); ctx.lineTo(p.x, p.y); }   // close the gap to the switch point
        pen = false; continue;
      }
      proj(q.x, q.y, q.z, p);
      if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
      pen = true;
    }
  }
  function drawCurves(ctx) {
    var k, n;
    // meridians along the Re φ and Im φ axes, from rim to rim
    AXES = [];
    [[1, 0], [0, 1]].forEach(function (d) {
      var r1 = rimR(Math.atan2(d[1], d[0])), r0 = rimR(Math.atan2(-d[1], -d[0])), list = [];
      n = 160;
      for (k = 0; k <= n; k++) { var s = -r0 + (r0 + r1) * k / n, x = s * d[0], y = s * d[1]; list.push({ x: x, y: y, z: V(x, y) * ZS + 0.008 }); }
      polyVis(list);
      AXES.push(list);
    });
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    AXES.forEach(function (list) {
      ctx.setLineDash([2, 4]); ctx.lineWidth = 1; ctx.strokeStyle = K.alpha(C.ink, 0.22); strokeRuns(ctx, list, false); ctx.stroke();
      ctx.setLineDash([]); ctx.lineWidth = 1.1; ctx.strokeStyle = K.alpha(C.ink, C.dark ? 0.45 : 0.36); strokeRuns(ctx, list, true); ctx.stroke();
      // arrow head at the positive end (on the rim)
      var a = list[list.length - 1], b = list[list.length - 6];
      var pa = proj(a.x, a.y, a.z, {}), pb = proj(b.x, b.y, b.z, {});
      var ang = Math.atan2(pa.y - pb.y, pa.x - pb.x), sz = 8;
      ctx.globalAlpha = a.vis ? 1 : 0.45;
      ctx.fillStyle = K.alpha(C.ink, C.dark ? 0.8 : 0.7);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pa.x - sz * Math.cos(ang - 0.4), pa.y - sz * Math.sin(ang - 0.4));
      ctx.lineTo(pa.x - sz * Math.cos(ang + 0.4), pa.y - sz * Math.sin(ang + 0.4));
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    });
    ctx.restore();
    // valley floor: the vacuum manifold S¹ for ε = 0, the tilted trough otherwise
    VALLEY = [];
    if (P.mu2 > 0) {
      n = 240;
      for (k = 0; k <= n; k++) {
        var th = 2 * Math.PI * k / n, r = valleyR(th);
        if (r < 0) { VALLEY.push(null); continue; }
        var x = r * Math.cos(th), y = r * Math.sin(th);
        VALLEY.push({ x: x, y: y, z: V(x, y) * ZS + 0.006 });
      }
      polyVis(VALLEY);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash([3, 4]); ctx.lineWidth = 1.3; ctx.strokeStyle = K.alpha(VALC, 0.6); strokeRuns(ctx, VALLEY, false); ctx.stroke();
      ctx.setLineDash([]); strokeRuns(ctx, VALLEY, true);
      ctx.lineWidth = 4.4; ctx.strokeStyle = K.alpha(C.surface, 0.55); ctx.stroke();
      ctx.lineWidth = 2.1; ctx.strokeStyle = VALC; ctx.stroke();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ labels */
  // Labels are HTML (TeX) boxes positioned by their top-left corner. All five on-canvas labels are
  // placed every frame (placeLabels): candidate positions are scored by their weighted overlap with
  // obstacles (the ball, the mode arrows, labels placed before) plus a cost for sliding a label back
  // inside the canvas; the best one wins. A small hysteresis keeps labels from flickering between
  // candidates while the ball moves. Candidate anchors that depend only on the camera and the potential
  // (axis ends, valley points) are computed in build.
  var AXC = [[], []];        // candidate anchors for the Re φ / Im φ axis labels
  var VCANDS = [];           // candidate anchors for the valley label
  var PREV = {};             // label name -> key of the candidate chosen last time
  var HYST = 90;             // extra cost for switching candidate
  var W_BALL = 14, W_LABEL = 8, W_ARROW = 0.8, W_SHIFT = 7;
  function setHTML(n, html) { if (n._html !== html) { n._html = html; n.innerHTML = K.rich(html); n._w = null; } }
  function measure(n) {
    if (n._w == null || !n._w) { var r = n.getBoundingClientRect(); n._w = Math.ceil(r.width); n._h = Math.ceil(r.height); }
  }
  function rectAt(n, x, y, dir) {
    measure(n);
    var ax = 0.5, ay = 0.5;
    if (dir) {
      if (Math.abs(dir[0]) > Math.abs(dir[1]) * 0.55) ax = dir[0] > 0 ? 0 : 1;
      if (Math.abs(dir[1]) > Math.abs(dir[0]) * 0.55) ay = dir[1] > 0 ? 0 : 1;
    }
    var l = x - ax * n._w, t = y - ay * n._h;
    return { l: l, t: t, r: l + n._w, b: t + n._h };
  }
  function overlapArea(a, b) {
    var w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return w > 0 && h > 0 ? w * h : 0;
  }
  /** Slide a rect back inside the canvas (3 px margin); returns the shift length in px. */
  function keepInside(R) {
    var W = cv.width, H = cv.height, dx = 0, dy = 0;
    if (R.l < 3) dx = 3 - R.l; else if (R.r > W - 3) dx = Math.max(W - 3 - R.r, 3 - R.l);
    if (R.t < 3) dy = 3 - R.t; else if (R.b > H - 3) dy = Math.max(H - 3 - R.b, 3 - R.t);
    R.l += dx; R.r += dx; R.t += dy; R.b += dy;
    return Math.abs(dx) + Math.abs(dy);
  }
  /** avoid: list of rects {l,t,r,b} with a weight w. name: hysteresis slot. */
  function choose(n, cands, avoid, name) {
    var bestR = null, bestS = Infinity, bestC = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i], R = rectAt(n, c.x, c.y, c.dir), sc = (c.pen || 0) + W_SHIFT * keepInside(R);
      if (name && PREV[name] != null && c.key !== PREV[name]) sc += HYST;
      var lab = 0;
      for (var j = 0; j < avoid.length; j++) {
        var ov = overlapArea(R, avoid[j]);
        sc += avoid[j].w * ov;
        if (avoid[j].lab) lab += ov;
      }
      if (sc < bestS - 1e-6) { bestS = sc; bestR = R; bestC = c; R.labOv = lab; }
    }
    if (name) PREV[name] = bestC.key;
    bestR.alpha = bestC.alpha == null ? 1 : bestC.alpha;
    return bestR;
  }
  function apply(n, R) {
    n.style.transform = 'none';
    n.style.left = R.l.toFixed(1) + 'px'; n.style.top = R.t.toFixed(1) + 'px';
    n.style.opacity = String(R.alpha == null ? 1 : R.alpha);
  }
  /** Candidate anchors that depend only on the camera and the potential (called from build). */
  function prepareLabels() {
    var o = proj(0, 0, 0, {});
    [0, 1].forEach(function (ax) {
      var list = AXES[ax], a = list[list.length - 1];
      var p = proj(a.x, a.y, a.z, {});
      var vx = p.x - o.x, vy = p.y - o.y, vl = Math.hypot(vx, vy) || 1, al = a.vis ? 1 : 0.45;
      vx /= vl; vy /= vl;
      AXC[ax] = [
        { key: 'a', x: p.x + vx * 10, y: p.y + vy * 10, dir: [vx, vy], alpha: al },
        { key: 'b', x: p.x + vx * 10 - vy * 16, y: p.y + vy * 10 + vx * 16, dir: [vx, vy], pen: 30, alpha: al },
        { key: 'c', x: p.x + vx * 10 + vy * 16, y: p.y + vy * 10 - vx * 16, dir: [vx, vy], pen: 30, alpha: al },
        { key: 'd', x: p.x + vx * 26, y: p.y + vy * 26, dir: [vx, vy], pen: 45, alpha: al }
      ];
    });
    // valley label: anchors every 22.5° along the valley
    VCANDS = [];
    labValley.style.display = 'none';
    if (!VALLEY.length) return;
    setHTML(labValley, P.eps > 0 ? 'valley (tilted)' : 'vacuum manifold $S^1$');
    labValley.style.color = VALT;
    var cen = proj(0, 0, Math.min(A.Vmin, 0) * ZS, {});
    for (var k = 0; k < 16; k++) {
      var q = VALLEY[Math.round(k / 16 * (VALLEY.length - 1))];
      if (!q) continue;
      var sp = proj(q.x, q.y, q.z, {}), dx = sp.x - cen.x, dy = sp.y - cen.y, dl = Math.hypot(dx, dy) || 1;
      VCANDS.push({ key: 'v' + k, th: 2 * Math.PI * k / 16, x: sp.x + dx / dl * 8, y: sp.y + dy / dl * 8, dir: [dx / dl, dy / dl], vis: q.vis });
    }
    if (VCANDS.length) labValley.style.display = '';
  }
  function placeValleyLabel(avoid) {
    if (!VCANDS.length) return null;
    var thb = Math.hypot(ball.x, ball.y) > 1e-6 ? Math.atan2(ball.y, ball.x) : lastAngle;
    var cands = VCANDS.map(function (c) {
      // prefer the side of the valley opposite the ball (the mode arrows live near the ball), and visible points
      return { key: c.key, x: c.x, y: c.y, dir: c.dir, pen: 70 * (1 + Math.cos(c.th - thb)) + (c.vis ? 0 : 4000), alpha: c.vis ? 1 : 0.6 };
    });
    var R = choose(labValley, cands, avoid, 'valley');
    if (R.labOv > 30) R.alpha = 0;   // crowded view (e.g. seen almost edge-on): drop the least important label
    apply(labValley, R);
    return R;
  }
  /** Place every on-canvas label (called each frame after the mode arrows are drawn). */
  function placeLabels(R2, A2) {
    var bs = ballScreen(), br = bs.Rp + 5, avoid = [];
    avoid.push({ l: bs.x - br, t: bs.y - br, r: bs.x + br, b: bs.y + br, w: W_BALL });
    [R2, A2].forEach(function (P2) {
      for (var i = 0; i < P2.length; i += 3) avoid.push({ l: P2[i].x - 5, t: P2[i].y - 5, r: P2[i].x + 5, b: P2[i].y + 5, w: W_ARROW });
    });
    function placed(R) { avoid.push({ l: R.l, t: R.t, r: R.r, b: R.b, w: W_LABEL, lab: true }); }
    [[labRe, 0], [labIm, 1]].forEach(function (pair) {
      var R = choose(pair[0], AXC[pair[1]], avoid, 'ax' + pair[1]);
      apply(pair[0], R); placed(R);
    });
    function tipCands(P2, penFirst, penLast) {
      var nn = P2.length, out = [];
      [[nn - 1, nn - 5, penLast, 'L'], [0, 4, penFirst, 'F']].forEach(function (e) {
        var t = P2[e[0]], q = P2[e[1]], dx = t.x - q.x, dy = t.y - q.y, dl = Math.hypot(dx, dy) || 1;
        dx /= dl; dy /= dl;
        var pen = e[2] + (t.vis ? 0 : 1500), al = t.vis ? 1 : 0.55;
        out.push({ key: e[3], x: t.x + dx * 10, y: t.y + dy * 10, dir: [dx, dy], pen: pen, alpha: al });
        out.push({ key: e[3] + '+', x: t.x - dy * 13, y: t.y + dx * 13, dir: [-dy, dx], pen: pen + 35, alpha: al });
        out.push({ key: e[3] + '-', x: t.x + dy * 13, y: t.y - dx * 13, dir: [dy, -dx], pen: pen + 35, alpha: al });
        out.push({ key: e[3] + '>', x: t.x + dx * 30, y: t.y + dy * 30, dir: [dx, dy], pen: pen + 50, alpha: al });
        out.push({ key: e[3] + '++', x: t.x - dy * 30, y: t.y + dx * 30, dir: [-dy, dx], pen: pen + 80, alpha: al });
        out.push({ key: e[3] + '--', x: t.x + dy * 30, y: t.y - dx * 30, dir: [dy, -dx], pen: pen + 80, alpha: al });
      });
      return out;
    }
    var RR = choose(labRad, tipCands(R2, 60, 0), avoid, 'rad');
    apply(labRad, RR); placed(RR);
    var RA = choose(labAng, tipCands(A2, 0, 0), avoid, 'ang');
    apply(labAng, RA); placed(RA);
    placeValleyLabel(avoid);
  }

  /* ------------------------------------------------------------------ overlay (per frame) */
  function modeAnchor() {
    if (P.mu2 > 0) {
      var r = Math.hypot(ball.x, ball.y);
      if (r > 0.08 * Math.max(A.x0, 0.2)) lastAngle = Math.atan2(ball.y, ball.x);
      var rv = valleyR(lastAngle);
      if (rv > 0) return { r: rv, th: lastAngle, valley: true };
    }
    return { r: A.x0, th: 0, valley: false };
  }
  function drawCurve3(ctx, pts, color, width) {
    var P2 = pts.map(function (q) { var s = proj(q[0], q[1], q[2], {}); s.vis = visible(q[0], q[1], q[2]); return s; });
    function path(vis) {
      ctx.beginPath(); var pen = false;
      for (var k = 0; k < P2.length; k++) {
        var s = P2[k];
        if (s.vis !== vis) { if (pen) ctx.lineTo(s.x, s.y); pen = false; continue; }
        if (pen) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y);
        pen = true;
      }
    }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4; ctx.strokeStyle = K.alpha(color, 0.65); path(false); ctx.stroke();
    ctx.setLineDash([]); path(true);
    ctx.lineWidth = width + 3; ctx.strokeStyle = K.alpha(C.surface, 0.75); ctx.stroke();
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
    function head(a, b) {
      var ang = Math.atan2(a.y - b.y, a.x - b.x), s = 10;
      ctx.beginPath(); ctx.moveTo(a.x + Math.cos(ang) * 2, a.y + Math.sin(ang) * 2);
      ctx.lineTo(a.x - s * Math.cos(ang - 0.42), a.y - s * Math.sin(ang - 0.42));
      ctx.lineTo(a.x - s * Math.cos(ang + 0.42), a.y - s * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.globalAlpha = a.vis ? 1 : 0.5;
      ctx.lineWidth = 2.6; ctx.strokeStyle = K.alpha(C.surface, 0.75); ctx.stroke();
      ctx.fillStyle = color; ctx.fill();
      ctx.globalAlpha = 1;
    }
    var n = P2.length;
    head(P2[n - 1], P2[n - 3]); head(P2[0], P2[2]);
    ctx.restore();
    return P2;
  }
  function drawModes(ctx) {
    var an = modeAnchor(), n = 28, k, pr = [], pa = [], lift = 0.03, a;
    var c = Math.cos(an.th), s = Math.sin(an.th);
    if (an.valley) {
      a = Math.min(0.44 * an.r, 0.62, 0.8 * (rimR(an.th) - an.r));
      a = Math.max(a, 0.18);
      for (k = 0; k <= n; k++) { var rr = an.r + a * (-1 + 2 * k / n); pr.push([rr * c, rr * s, V(rr * c, rr * s) * ZS + lift]); }
      var dth = Math.min(0.7, 1.1 * a / an.r);
      for (k = 0; k <= n; k++) {
        var th = an.th + dth * (-1 + 2 * k / n), rv = valleyR(th);
        if (rv < 0) rv = an.r;
        var x = rv * Math.cos(th), y = rv * Math.sin(th);
        pa.push([x, y, V(x, y) * ZS + lift]);
      }
    } else {
      a = Math.max(0.2, 0.5 * Math.min(rimR(0), rimR(Math.PI / 2)));
      for (k = 0; k <= n; k++) { var xx = an.r + a * (-1 + 2 * k / n); pr.push([xx, 0, V(xx, 0) * ZS + lift]); }
      for (k = 0; k <= n; k++) { var yy = a * (-1 + 2 * k / n); pa.push([an.r, yy, V(an.r, yy) * ZS + lift]); }
    }
    var colR = C.series[1], colA = C.series[4];
    var R2 = drawCurve3(ctx, pr, colR, 2.4);
    var A2 = drawCurve3(ctx, pa, colA, 2.4);
    placeLabels(R2, A2);
    labRad.style.boxShadow = 'inset 3px 0 0 ' + colR; labAng.style.boxShadow = 'inset 3px 0 0 ' + colA;
  }
  function drawTrail(ctx) {
    if (!showTrailOn || trail.length < 2) return;
    var p = {}, q = {}, life = 4.0, vis = true;
    ctx.save(); ctx.lineCap = 'round';
    for (var k = 1; k < trail.length; k++) {
      var a = trail[k - 1], b = trail[k];
      var age = clock - b.t;
      if (age > life) continue;
      var al = Math.pow(1 - age / life, 1.3);
      if (k % 3 === 1) vis = visible(b.x, b.y, b.z);
      proj(a.x, a.y, a.z, p); proj(b.x, b.y, b.z, q);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      ctx.strokeStyle = K.alpha(C.series[7], (vis ? 0.9 : 0.3) * al);
      ctx.lineWidth = vis ? 2.2 : 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }
  function ballRadius() { return Math.max(6.5, Math.min(11, 0.019 * Math.min(cv.width, cv.height))); }
  /** Screen geometry of the ball: centre one radius off the surface (along the normal), contact point, radius. */
  function ballScreen() {
    var R = ballRadius(), rw = R / cam.s;
    var z = V(ball.x, ball.y) * ZS;
    var g = dVdX(ball.x, ball.y), nx = -ZS * g[0], ny = -ZS * g[1], nn = Math.hypot(nx, ny, 1);
    var bx = ball.x + rw * nx / nn, by = ball.y + rw * ny / nn, bz = z + rw / nn;
    var c0 = proj(bx, by, bz, {});
    return { x: c0.x, y: c0.y, Rp: R * c0.f, c0: c0, base: proj(ball.x, ball.y, z, {}), bx: bx, by: by, bz: bz, rw: rw };
  }
  function drawBall(ctx) {
    var bs = ballScreen(), c0 = bs.c0, base = bs.base, bx = bs.bx, by = bs.by, bz = bs.bz, rw = bs.rw;
    var vis = ((visible(bx, by, bz + rw * 0.8) ? 1 : 0) + (visible(bx, by, bz) ? 1 : 0) + (visible(bx, by, bz - rw * 0.6) ? 1 : 0)) / 3;
    var Rp = bs.Rp;
    ctx.save();
    if (vis > 0) {
      var sh = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, Rp * 1.3);
      sh.addColorStop(0, 'rgba(0,0,0,' + (0.34 * vis) + ')'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.ellipse(base.x + Rp * 0.15, base.y + Rp * 0.1, Rp * 1.3, Rp * 1.3 * (0.35 + 0.6 * CM.sa), 0, 0, 2 * Math.PI); ctx.fill();
    }
    if (vis < 1) {
      ctx.setLineDash([3, 3]); ctx.lineWidth = 1.6; ctx.strokeStyle = K.alpha(C.series[7], 0.85);
      ctx.beginPath(); ctx.arc(c0.x, c0.y, Rp, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    }
    if (vis > 0) {
      ctx.globalAlpha = vis;
      var b = BALL;
      var gr = ctx.createRadialGradient(c0.x - Rp * 0.38, c0.y - Rp * 0.42, Rp * 0.08, c0.x, c0.y, Rp * 1.02);
      gr.addColorStop(0, rgbStr(b[0] + (255 - b[0]) * 0.7, b[1] + (255 - b[1]) * 0.7, b[2] + (255 - b[2]) * 0.7));
      gr.addColorStop(0.45, rgbStr(b[0], b[1], b[2]));
      gr.addColorStop(1, rgbStr(b[0] * 0.5, b[1] * 0.5, b[2] * 0.5));
      ctx.beginPath(); ctx.arc(c0.x, c0.y, Rp, 0, 2 * Math.PI);
      ctx.fillStyle = gr; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = K.alpha(C.surface, 0.9); ctx.stroke();
    }
    ctx.restore();
  }
  function paint() {
    var ctx = cv.ctx;
    cv.clear();
    ctx.drawImage(cache, 0, 0, cv.width, cv.height);
    drawModes(ctx);
    drawTrail(ctx);
    drawBall(ctx);
  }

  /* ------------------------------------------------------------------ cross-section */
  var XS = K.chart(xsBox, {
    height: 220, margin: { t: 14, r: 16, b: 44, l: 54 },
    x: { min: -RDOM, max: RDOM, label: L.xsX },
    y: { min: -1.8, max: 0.6, label: '$V$' },
    onResize: function () { drawXS(); }
  });
  var xsG = K.svg('g', null, XS.plot), xsO = K.svg('g', null, XS.overlay);
  var xsLegend = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', margin: '2px 0 4px 54px', alignItems: 'center' } });
  xsBox.appendChild(xsLegend);
  var xsTip = K.tooltip(xsBox);
  var xsHair = K.svg('line', { visibility: 'hidden', 'stroke-width': 1 }, XS.overlay);
  function xsMove(e) {
    var r = XS.svg.getBoundingClientRect(), xv = XS.xInv(e.clientX - r.left);
    if (xv < -RDOM || xv > RDOM) { xsTip.hide(); xsHair.setAttribute('visibility', 'hidden'); return; }
    var vv = V(xv, 0);
    K.attrs(xsHair, { x1: XS.x(xv), x2: XS.x(xv), y1: XS.margin.t, y2: XS.h - XS.margin.b, stroke: C.axis, visibility: 'visible' });
    // the abscissa is Re φ in both presets (in the chiral one Re φ = σ/√2)
    xsTip.show(K.tex('\\mathrm{Re}\\,\\phi=' + xv.toFixed(3)) + '<br>' + K.tex('V=' + vv.toFixed(4)), XS.x(xv), XS.y(Math.max(-1.8, Math.min(0.6, vv))));
  }
  XS.svg.addEventListener('pointermove', xsMove);
  // touch: a tap (no pointermove) shows the readout; it stays until the next tap elsewhere in the figure
  // (pointerleave fires right after a tap on touch screens, so it must not hide the tooltip there)
  XS.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') xsMove(e); });
  XS.svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; xsTip.hide(); xsHair.setAttribute('visibility', 'hidden'); });
  f.root.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && !XS.svg.contains(e.target)) { xsTip.hide(); xsHair.setAttribute('visibility', 'hidden'); } });
  function negativeAxisMin() {
    // tilted & broken: stationary point of V(x,0) on x<0 that is a local min along x (a saddle of V)
    if (!(P.mu2 > 0) || !(P.eps > 0)) return null;
    var xm = -Math.sqrt(P.mu2 / (6 * P.lam));
    // V'(x) = −2μ²x + 4λx³ − ε has a separate root on x < −√(μ²/6λ) iff V' > 0 at that local maximum of V'
    if (-2 * P.mu2 * xm + 4 * P.lam * xm * xm * xm - P.eps <= 0) return null;
    var x = -1, i;
    for (i = 0; i < 60 && (-2 * P.mu2 * x + 4 * P.lam * x * x * x - P.eps) >= 0; i++) x *= 2;
    for (i = 0; i < 100; i++) { var g = -2 * P.mu2 * x + 4 * P.lam * x * x * x - P.eps, gp = -2 * P.mu2 + 12 * P.lam * x * x, dx = g / gp; x -= dx; if (Math.abs(dx) < 1e-13) break; }
    return x < 0 ? x : null;
  }
  function drawXS() {
    if (!showXS || !C) return;
    xsG.innerHTML = ''; xsO.innerHTML = '';
    var n = 320, pts = [], pts0 = [], k;
    for (k = 0; k <= n; k++) { var x = -RDOM + 2 * RDOM * k / n; pts.push([x, V(x, 0)]); pts0.push([x, -P.mu2 * x * x + P.lam * x * x * x * x]); }
    var items = [{ label: '$V$ along the ' + (chiral ? '$\\sigma$ axis' : 'real axis'), color: C.series[0] }];
    K.svg('line', { x1: XS.x(-RDOM), x2: XS.x(RDOM), y1: XS.y(0), y2: XS.y(0), stroke: C.axis, 'stroke-width': 1 }, xsG);
    if (P.eps > 0) {
      K.svg('path', { d: K.path(pts0, XS.x, XS.y), fill: 'none', stroke: C.ink2, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, xsG);
      items.push({ label: 'untilted, $\\epsilon=0$', color: C.ink2, kind: 'dash' });
    }
    if (A.mr2 > 1e-6) {   // harmonic approximation: V0 + ½ m_r² δφ1² = V0 + m_r² δX²
      var hp = [];
      for (k = 0; k <= 100; k++) { var dx = -1.4 + 2.8 * k / 100; hp.push([A.x0 + dx, A.Vmin + A.mr2 * dx * dx]); }
      K.svg('path', { d: K.path(hp, XS.x, XS.y), fill: 'none', stroke: C.series[1], 'stroke-width': 2, 'stroke-dasharray': '0.1 4.5', 'stroke-linecap': 'round' }, xsG);
      items.push({ label: 'harmonic: $V_0+\\tfrac12' + L.mr + '\\,(\\delta\\phi_1)^2$', color: C.series[1], kind: 'dots' });
    }
    K.svg('path', { d: K.path(pts, XS.x, XS.y), fill: 'none', stroke: C.series[0], 'stroke-width': 2, 'stroke-linejoin': 'round' }, xsG);
    function dot(x, y, filled) { K.svg('circle', { cx: XS.x(x), cy: XS.y(y), r: 4.5, fill: filled ? C.series[0] : C.surface, stroke: filled ? C.surface : C.series[0], 'stroke-width': 2 }, xsO); }
    if (P.eps === 0 && P.mu2 > 0) { dot(A.x0, A.Vmin, true); dot(-A.x0, A.Vmin, true); }
    else dot(A.x0, A.Vmin, true);
    var xsd = negativeAxisMin();
    if (xsd !== null) dot(xsd, V(xsd, 0), false);
    items.push({ label: xsd !== null ? 'vacuum (filled), saddle point (open)' : 'vacuum', color: C.series[0], kind: 'dot' });
    xsLegend.innerHTML = '';
    items.forEach(function (it) {
      var sw = K.el('i', { style: { display: 'inline-block', flex: '0 0 auto' } });
      if (it.kind === 'dot') Object.assign(sw.style, { width: '9px', height: '9px', borderRadius: '50%', background: it.color });
      else if (it.kind === 'dash') Object.assign(sw.style, { width: '16px', height: '0', borderTop: '2px dashed ' + it.color });
      else if (it.kind === 'dots') Object.assign(sw.style, { width: '17px', height: '3px', background: 'radial-gradient(circle, ' + it.color + ' 0 1.3px, transparent 1.6px) 0 50% / 5.6px 3px repeat-x' });
      else Object.assign(sw.style, { width: '16px', height: '3px', borderRadius: '2px', background: it.color });
      xsLegend.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, [sw, K.el('div', { html: K.rich(it.label) })]));
    });
  }

  /* ------------------------------------------------------------------ readouts */
  function num(v, d) { if (!isFinite(v)) return '—'; if (Math.abs(v) < 5e-7) return '0'; return K.fixed(v, d); }
  /** masses²: 4 decimals, but at least 3 significant figures for small pseudo-Goldstone values */
  function num2(v) { if (!isFinite(v)) return '—'; if (Math.abs(v) < 2e-6) return '0'; return Math.abs(v) < 0.01 ? K.fmt(v, 3) : K.fixed(v, 4); }
  function updateReadouts() {
    ro.set('vac', num2(A.x0));
    // v/√2 = √(μ²/2λ) is the vacuum of the untilted hat; with ε > 0 the true minimum lies slightly further out
    var vkey = P.eps > 0 ? 'untilted $v/\\sqrt2=\\sqrt{\\mu^2/2\\lambda}$' : 'analytic $v/\\sqrt2=\\sqrt{\\mu^2/2\\lambda}$';
    if (vanKey._k !== vkey) { vanKey._k = vkey; vanKey.innerHTML = K.rich(vkey); }
    ro.set('van', A.phase === 'broken' ? num(A.vAnalytic, 4) : '0');
    ro.set('mr', num2(A.mr2));
    ro.set('ma', num2(A.ma2));
    var key, chk;
    if (A.degenerate) { key = P.mu2 < 0 ? 'analytic $-\\mu^2$ (both)' : 'analytic (both)'; chk = num2(-P.mu2); }
    else if (P.eps === 0) { key = 'analytic $2\\mu^2$, $0$'; chk = num2(2 * P.mu2) + ', 0'; }
    else { key = 'analytic $\\epsilon/2|\\langle\\phi\\rangle|$'; chk = num2(A.ma2An); }
    if (chkKey._k !== key) { chkKey._k = key; chkKey.innerHTML = K.rich(key); }
    ro.set('chk', chk);
    // the smallest physical eigenvalue on the sliders is ε/(2|⟨φ⟩|) ≈ 1.6×10⁻³, far above the 1e-5 noise floor
    var ratio = (A.ma2 > 1e-5 && A.mr2 > 1e-5) ? Math.sqrt(A.mr2 / A.ma2) : Infinity;
    ro.set('ratio', isFinite(ratio) ? K.fixed(ratio, 2) : (A.mr2 > 1e-5 ? '∞' : '—'));
    setModeLabels();
  }
  function setModeLabels() {
    var narrow = cv.width < 440;   // phones: shorter on-canvas labels
    setHTML(labRad, A.phase === 'broken' ? L.radial : L.symR);
    setHTML(labAng, A.phase === 'broken' ? (P.eps > 0 ? (narrow ? L.angularTiltS : L.angularTilt) : (narrow ? L.angular0S : L.angular0)) : L.symA);
  }

  /* ------------------------------------------------------------------ interaction */
  var loop = K.loop(box3, frame);
  var buildPending = false;
  function requestBuild() {
    if (buildPending) return;
    buildPending = true;
    requestAnimationFrame(function () { buildPending = false; build(false); paint(); scheduleHi(); });
  }
  K.drag3d(cv.canvas, cam, function () {
    cam.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, cam.pitch));
    dragHint.style.opacity = '0';
    requestBuild();
  }, { pitchLimit: PITCH_MAX });

  function paramsChanged() {
    trail.length = 0;
    analyse();
    updateReadouts();
    requestBuild();
    if (showXS) drawXS();
    if (K.reducedMotion) { placeAtVacuum(lastAngle); trail.length = 0; return; }
    confineBall();
    loop.start();
  }
  function kick(kind) {
    analyse();
    var r = Math.hypot(ball.x, ball.y), er, eth, u;
    if (P.mu2 > 0 && r > 0.08 * Math.max(A.x0, 0.2)) { var th = Math.atan2(ball.y, ball.x); er = [Math.cos(th), Math.sin(th)]; eth = [-Math.sin(th), Math.cos(th)]; }
    else if (P.mu2 > 0 && P.eps === 0) { er = [Math.cos(lastAngle), Math.sin(lastAngle)]; eth = [-Math.sin(lastAngle), Math.cos(lastAngle)]; }
    else { er = [1, 0]; eth = [0, 1]; }
    if (kind === 'radial') {
      u = Math.sqrt(Math.max(A.mr2, 0.05)) * 0.26 * Math.max(A.x0, 0.7);     // amplitude ≈ 0.26|⟨φ⟩| (≥ 0.18)
      ball.vx += u * er[0]; ball.vy += u * er[1];
    } else if (P.mu2 > 0) {
      var rr = Math.max(A.x0, 0.3);
      var uFree = 0.45 * rr;                                                  // ≈ 0.45 rad per time unit
      // tilted valley: pendulum with energy ε r (1 − cos θa); aim at θa ≈ 65°
      var uOsc = P.eps > 0 ? Math.sqrt(P.eps * rr * (1 - Math.cos(65 * Math.PI / 180))) : Infinity;
      u = Math.min(uFree, uOsc);
      var Tr = 2 * Math.PI / Math.sqrt(Math.max(A.mr2, 0.2));
      if (push) { push.T = push.t + Tr; push.a += u / Tr; } else push = { t: 0, T: Tr, a: u / Tr };
    } else {
      u = Math.sqrt(Math.max(A.ma2, 0.05)) * 0.26 * Math.max(A.x0, 0.7);
      ball.vx += u * eth[0]; ball.vy += u * eth[1];
    }
    capEnergy();
    loop.start();
  }
  function dropTop() {
    var a = Math.random() * 2 * Math.PI;
    ball.x = 0.012 * Math.cos(a); ball.y = 0.012 * Math.sin(a); ball.vx = ball.vy = 0;
    trail.length = 0; push = null;
    loop.start();
    paint();
  }
  function reset() {
    P.mu2 = DEF.mu2; P.lam = DEF.lam; P.eps = DEF.eps; P.gamma = DEF.gamma;
    sMu.set(P.mu2, true); sLam.set(P.lam, true); sEps.set(P.eps, true); sGam.set(P.gamma, true);
    cam.yaw = CAM0.yaw; cam.pitch = CAM0.pitch;
    lastAngle = TH0;
    placeAtVacuum(TH0);
    trail.length = 0; push = null;
    PREV = {};   // forget the label hysteresis: Reset restores the default label layout too
    loop.stop();
    updateReadouts();
    build(true); paint();
    if (showXS) drawXS();
  }
  function frame(dt) {
    clock += dt;
    var T = dt * SPEED, n = Math.max(1, Math.ceil(T / 0.008)), hs = T / n;
    if (unstableHere()) { ball.vx += (Math.random() - 0.5) * 2e-4; ball.vy += (Math.random() - 0.5) * 2e-4; }   // fluctuations
    for (var k = 0; k < n; k++) step(hs);
    if (push) capEnergy();
    var moving = !!push || !atRest();
    if (moving && showTrailOn) {
      trail.push({ x: ball.x, y: ball.y, z: V(ball.x, ball.y) * ZS + 0.012, t: clock });
      if (trail.length > 420) trail.shift();
    }
    while (trail.length && clock - trail[0].t > 4.0) trail.shift();
    paint();
    if (!moving && !trail.length) loop.stop();
  }

  /* ------------------------------------------------------------------ boot */
  readColors();
  analyse();
  lastAngle = TH0;
  placeAtVacuum(TH0);
  updateReadouts();
  cv.onResize(function () { build(true); paint(); });
  build(true); paint();
  var offTheme = K.onTheme(function () { readColors(); build(true); paint(); if (showXS) { XS.redraw(); drawXS(); } });

  // test hooks for automated QA (no effect on the figure)
  el.__mh = { P: P, A: A, ball: ball, analyse: analyse, kick: kick, cam: cam, V: V, hessNum: hessNum, eig2: eig2, step: step,
    placeAtVacuum: placeAtVacuum, loop: loop, rebuild: function () { build(true); paint(); }, paramsChanged: paramsChanged, paint: paint, build: build };

  return { destroy: function () { loop.destroy(); clearTimeout(hiTimer); offTheme(); } };
});
