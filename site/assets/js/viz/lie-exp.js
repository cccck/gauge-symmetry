/* lie-exp — The exponential map (Prelude §3).
 *
 *  U(1):  the Lie algebra u(1) = iℝ is the tangent line to the unit circle at 1. The map
 *         iθ ↦ e^{iθ} wraps the line around the circle without stretching (arc length |θ|).
 *         Kernel 2πiℤ: iθ and i(θ ± 2π) have the same image. A zoomed-out "ruler" shows the
 *         line over θ ∈ [−5π, 5π] with the fibre iθ + 2πiℤ and the kernel.
 *  SO(3): ω = θ n̂ in the closed ball |ω| ≤ π of so(3) ≅ ℝ³ ↦ R = exp(θ n̂·L), (L_i)_jk = −ε_ijk
 *         (real antisymmetric generators, named as on the Prelude pages; the Hermitian J_i = i L_i give
 *         R = exp(−iθ n̂·J)),
 *         evaluated with Rodrigues' formula. For θ > π the same rotation is represented by the
 *         antipodal point (2π − θ)(−n̂); antipodal boundary points are identified (SO(3) ≅ ℝP³).
 *
 *  Self-contained classic script; uses only VizKit. Local helpers (not in the toolkit): a pooled
 *  KaTeX label layer, a 3D camera with "grab" orbit dragging (camera above the xy-plane for
 *  elev > 0), a Lambert-shaded box and an exact ray–box occlusion test.
 *  data-preset: "so3" opens the SO(3) tab (default "u1").
 */
VizKit.register('lie-exp', function (el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI, TAU = 2 * Math.PI;
  opts = opts || {};
  var ds = opts.dataset || {};
  var preset = String(ds.preset || '').toLowerCase();
  var explorer = opts.track === 'explorer';

  /* ================================================================ helpers */
  function fx(v, d) { var s = (+v).toFixed(d); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; }
  function um(s) { return String(s).replace(/-/g, '\u2212'); }
  /** keep a short run of text + inline TeX on one line (e.g. an opening parenthesis and the formula after it) */
  function nw(s) { return '<span style="white-space:nowrap">' + s + '</span>'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeInOut(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var n = Math.sqrt(dot(a, a)) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }
  function mv(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
  function mT(M) { return [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]]; }
  /** exp(t n̂·L) with (L_i)_jk = −ε_ijk, i.e. (n̂·L)v = n̂ × v — Rodrigues: 1 + sin t N + (1 − cos t) N². */
  function rodrigues(n, t) {
    var c = Math.cos(t), s = Math.sin(t), C = 1 - c, x = n[0], y = n[1], z = n[2];
    return [[C * x * x + c, C * x * y - s * z, C * x * z + s * y],
            [C * x * y + s * z, C * y * y + c, C * y * z - s * x],
            [C * x * z - s * y, C * y * z + s * x, C * z * z + c]];
  }
  function perp(n) { return unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); }

  /* colours (theme values arrive as hex; rgb() also accepted) */
  function rgbOf(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      var h = c.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2]]; }
    return [128, 128, 128];
  }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* pooled HTML label layer (KaTeX); per frame only positions change, the DOM is never rebuilt */
  function labelLayer(host) {
    var layer = K.el('div', { class: 'vk-label-layer' });
    layer.style.textShadow = '0 0 3px var(--chart-surface), 0 0 2px var(--chart-surface), 0 0 1px var(--chart-surface)';
    host.appendChild(layer);
    var pool = {}, used = {};
    return {
      begin: function () { used = {}; },
      put: function (key, src, x, y, o) {
        o = o || {};
        var it = pool[key];
        if (!it) { it = pool[key] = { n: K.el('div'), src: null, tf: '' }; layer.appendChild(it.n); }
        if (it.src !== src) { it.n.innerHTML = o.html ? src : K.tex(src); it.src = src; }
        var tx = o.align === 'l' ? '0' : o.align === 'r' ? '-100%' : '-50%';
        var ty = o.valign === 't' ? '0' : o.valign === 'b' ? '-100%' : '-50%';
        var tf = 'translate(' + tx + ',' + ty + ')';
        if (it.tf !== tf) { it.n.style.transform = tf; it.tf = tf; }
        it.n.style.left = Math.round(x) + 'px'; it.n.style.top = Math.round(y) + 'px';
        it.n.style.color = o.color || '';
        it.n.style.fontSize = o.size || '';
        it.n.style.opacity = o.opacity == null ? '' : String(o.opacity);
        var bg = o.bg ? 'color-mix(in srgb, var(--chart-surface) 78%, transparent)' : '';
        if (it.bg !== bg) { it.n.style.background = bg; it.n.style.padding = bg ? '0 3px' : ''; it.n.style.borderRadius = bg ? '4px' : ''; it.bg = bg; }
        it.n.style.display = '';
        used[key] = true;
        return it.n;
      },
      end: function () { for (var k in pool) if (!used[k]) pool[k].n.style.display = 'none'; }
    };
  }

  /* 3D camera: yaw about z, then elevation (elev > 0 = camera above the xy-plane), mild perspective */
  function camera(cam, vp) {
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), ce = Math.cos(cam.elev), se = Math.sin(cam.elev);
    var right = [cy, -sy, 0], fwd = [ce * sy, ce * cy, -se], up = [se * sy, se * cy, ce];
    return {
      right: right, fwd: fwd, up: up, eye: scl(fwd, -vp.dist), vp: vp,
      P: function (p) {
        var depth = dot(p, fwd), f = vp.dist / (vp.dist + depth);
        return { x: vp.cx + dot(p, right) * vp.scale * f, y: vp.cy - dot(p, up) * vp.scale * f, d: depth, f: f };
      }
    };
  }
  /* drag to orbit, "grab" semantics: drag right → near side moves right; drag down → view from higher up */
  function orbit(target, cam, onChange) {
    var id = null, lx = 0, ly = 0;
    target.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      id = e.pointerId; lx = e.clientX; ly = e.clientY;
      try { target.setPointerCapture(id); } catch (err) { /* ignore */ }
      target.style.cursor = 'grabbing';
    });
    target.addEventListener('pointermove', function (e) {
      if (id === null || e.pointerId !== id) return;
      cam.yaw += (e.clientX - lx) * 0.0085;
      cam.elev = clamp(cam.elev + (e.clientY - ly) * 0.0085, -1.2, 1.45);
      lx = e.clientX; ly = e.clientY;
      onChange();
    });
    function up(e) { if (e.pointerId === id) { id = null; target.style.cursor = 'grab'; } }
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
    target.style.cursor = 'grab';
    target.style.touchAction = 'none';   // orbiting needs vertical drags; the stylesheet default (pan-y) would scroll the page
  }
  /* stroke a 3D polyline whose segments are classified (e.g. visible / hidden) with per-class styles */
  function strokeRuns(ctx, pts, cm, classify, styles) {
    var S = pts.map(cm.P), cur = null, path = null;
    function flush() {
      var s = styles[cur];
      if (!path || !s) return;
      ctx.save();
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1; ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
      ctx.lineCap = s.cap || 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(s.dash || []);
      ctx.stroke(path);
      ctx.restore();
    }
    for (var i = 0; i + 1 < pts.length; i++) {
      var k = classify(scl(add(pts[i], pts[i + 1]), 0.5), i);
      if (k !== cur) { flush(); cur = k; path = new Path2D(); path.moveTo(S[i].x, S[i].y); }
      path.lineTo(S[i + 1].x, S[i + 1].y);
    }
    flush();
  }
  function seg3(a, b, n) { var out = []; for (var i = 0; i <= n; i++) out.push(add(a, scl(sub(b, a), i / n))); return out; }
  function arrowHead(ctx, x, y, dx, dy, size, color) {
    var L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x + dx * size * 0.35, y + dy * size * 0.35);
    ctx.lineTo(x - dx * size + dy * size * 0.5, y - dy * size - dx * size * 0.5);
    ctx.lineTo(x - dx * size * 0.62, y - dy * size * 0.62);
    ctx.lineTo(x - dx * size - dy * size * 0.5, y - dy * size + dx * size * 0.5);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function dotMark(ctx, x, y, r, fill, ring, ringW) {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (ring) { ctx.lineWidth = ringW || 2; ctx.strokeStyle = ring; ctx.stroke(); }
    ctx.restore();
  }
  function convexHull(pts) {   // Andrew's monotone chain, 2D
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], hi = [];
    p.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (var i = p.length - 1; i >= 0; i--) { var q = p[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    hi.pop(); lo.pop();
    return lo.concat(hi);
  }

  /* the asymmetric body: a brick with three different edge lengths and six differently coloured faces */
  var HB = [0.95, 0.6, 0.34];
  var BOX = (function (h) {
    var V = [];
    for (var i = 0; i < 8; i++) V.push([(i & 1) ? h[0] : -h[0], (i & 2) ? h[1] : -h[1], (i & 4) ? h[2] : -h[2]]);
    return {
      V: V,
      F: [{ i: [1, 3, 7, 5], n: [1, 0, 0], key: 'red' }, { i: [0, 4, 6, 2], n: [-1, 0, 0], key: 'antired' },
          { i: [2, 6, 7, 3], n: [0, 1, 0], key: 'green' }, { i: [0, 1, 5, 4], n: [0, -1, 0], key: 'antigreen' },
          { i: [4, 5, 7, 6], n: [0, 0, 1], key: 'blue' }, { i: [0, 2, 3, 1], n: [0, 0, -1], key: 'antiblue' }],
      E: [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
    };
  })(HB);
  var LIGHT = unit([-0.45, 0.72, 0.55]);   // light direction in (right, up, toward viewer)
  function drawBody(ctx, cm, R, c) {
    var V = BOX.V.map(function (v) { return mv(R, v); }), S = V.map(cm.P);
    var surf = rgbOf(c.surface), faces = [];
    BOX.F.forEach(function (F) {
      var n = mv(R, F.n), ctr = [0, 0, 0];
      F.i.forEach(function (k) { ctr = add(ctr, V[k]); });
      ctr = scl(ctr, 0.25);
      if (dot(n, sub(cm.eye, ctr)) <= 1e-9) return;           // back face of a convex body
      faces.push({ F: F, n: n, d: dot(ctr, cm.fwd) });
    });
    faces.sort(function (a, b) { return b.d - a.d; });        // painter's order: far first
    faces.forEach(function (fc) {
      var base = mixc(rgbOf(c[fc.F.key]), surf, c.dark ? 0.1 : 0.12);
      var lam = Math.max(0, dot(fc.n, cm.right) * LIGHT[0] + dot(fc.n, cm.up) * LIGHT[1] - dot(fc.n, cm.fwd) * LIGHT[2]);
      var col = mixc(base, [0, 0, 0], (1 - lam) * (c.dark ? 0.36 : 0.24));
      col = mixc(col, [255, 255, 255], Math.pow(lam, 6) * (c.dark ? 0.1 : 0.2));
      ctx.beginPath();
      fc.F.i.forEach(function (k, j) { if (j) ctx.lineTo(S[k].x, S[k].y); else ctx.moveTo(S[k].x, S[k].y); });
      ctx.closePath();
      ctx.fillStyle = rgba(col); ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(mixc(col, [0, 0, 0], 0.45), 0.9); ctx.stroke();
    });
  }
  /* exact occlusion of world point P by the rotated box (convex): does the ray eye → P meet the box first? */
  function hiddenByBody(P, Rt, eye) {
    var e = mv(Rt, eye), p = mv(Rt, P);
    if (Math.abs(p[0]) < HB[0] - 1e-7 && Math.abs(p[1]) < HB[1] - 1e-7 && Math.abs(p[2]) < HB[2] - 1e-7) return true;
    var t0 = 0, t1 = 1 - 1e-5;
    for (var i = 0; i < 3; i++) {
      var d = p[i] - e[i];
      if (Math.abs(d) < 1e-12) { if (e[i] < -HB[i] || e[i] > HB[i]) return false; continue; }
      var ta = (-HB[i] - e[i]) / d, tb = (HB[i] - e[i]) / d;
      if (ta > tb) { var tmp = ta; ta = tb; tb = tmp; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) return false;
    }
    return true;
  }

  /* ================================================================ state */
  var DEF = { th1: 1.8, pol: 50 * PI / 180, az: 120 * PI / 180, th3: 2.25, ghost: true };
  var CAM0 = { yaw: -2.28, elev: 0.36 };
  var st = { mode: /so3|so\(3\)|rotation/.test(preset) ? 'so3' : 'u1', th1: DEF.th1, pol: DEF.pol, az: DEF.az, th3: DEF.th3, ghost: DEF.ghost };
  var cam = { yaw: CAM0.yaw, elev: CAM0.elev };
  var anim = null;   // {kind: 'wrap'|'so3', t, dur, from, to}

  /* ================================================================ frame */
  var f = K.frame(el, {
    title: 'The exponential map from a Lie algebra to its group',
    subtitle: '$\\uu(1)\\to\\U(1)$ and $\\so(3)\\to\\SO(3)$',
    layout: 'below', panelCols: true
  });
  var tabs = K.el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', margin: '0 0 6px' } });
  f.stage.appendChild(tabs);
  var segMode = K.segmented({
    parent: tabs, value: st.mode, ariaLabel: 'Group',
    options: [{ value: 'u1', label: '$\\U(1)$: the circle' }, { value: 'so3', label: '$\\SO(3)$: rotations' }],
    onChange: function (v) { setMode(v); }
  });
  var tabHint = K.el('div', { class: 'vk-hint' });
  tabs.appendChild(tabHint);

  /* ================================================================ stage: U(1) */
  var boxU = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(boxU);
  var cvU = K.canvas(boxU, { aspect: 2.1, minHeight: 330, maxHeight: 460 });
  cvU.canvas.setAttribute('role', 'img');
  cvU.canvas.setAttribute('aria-label', 'Unit circle U(1) with its tangent line at 1 (the Lie algebra iR); the segment from 0 to i theta is wound onto the circle, ending at e^(i theta). A ruler on the right shows the whole line with the kernel 2 pi i Z and the points i(theta + 2 pi k) that have the same image.');
  var labU = labelLayer(boxU);
  var legU = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 28px', fontSize: '.78rem', color: 'var(--chart-ink-2)', padding: '4px 4px 2px' } });
  f.stage.appendChild(legU);
  var geoU = null;

  /* ================================================================ stage: SO(3) */
  var boxS = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(boxS);
  var cvS = K.canvas(boxS, {
    get aspect() { return (boxS.clientWidth || 800) < 560 ? 0.56 : 2.1; },
    minHeight: 300, maxHeight: 760
  });
  cvS.canvas.setAttribute('role', 'img');
  cvS.canvas.setAttribute('aria-label', 'Left: the ball of radius pi of rotation vectors omega = theta n in so(3); right: a coloured box rotated by R = exp(theta n.L) about the axis n. For theta > pi the rotation vector re-enters the ball at the antipodal point.');
  var labS = labelLayer(boxS);
  boxS.appendChild(K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate the view · double-click to reset it' }));
  orbit(cvS.canvas, cam, function () { drawSO3(); });
  cvS.canvas.addEventListener('dblclick', function () { cam.yaw = CAM0.yaw; cam.elev = CAM0.elev; drawSO3(); });

  /* ================================================================ panel: U(1) */
  var gU1 = K.group(f.panel, 'Lie algebra element');
  var slU = K.slider({
    parent: gU1, label: 'Angle $\\theta$', min: -3 * PI, max: 3 * PI, step: 0.001, value: st.th1,
    format: function (v) { return K.tex(fx(v, 3) + '=' + fx(v / PI, 3) + '\\pi'); },
    onInput: function (v) { stopAnim(); st.th1 = v; drawU1(); updU1(); }
  });
  var rowU = K.el('div', { class: 'vk-btns' });
  gU1.appendChild(rowU);
  var btnWrap = K.button({ parent: rowU, label: 'Animate wrap', primary: true, title: 'Sweep θ from 0 to 3π: the line winds around the circle', onClick: function () { toggleWrap(); } });
  K.button({ parent: rowU, label: 'Reset', onClick: function () { resetU1(); } });
  gU1.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Or drag the point $e^{\\ii\\theta}$ around the circle ' + nw('($\\theta$ keeps') + ' counting turns), or the point $\\ii\\theta$ along the tangent line or the ruler.') }));
  var gU2 = K.group(f.panel, 'Its image in the group');
  var roU = K.readout({ parent: gU2, rows: [
    { key: '$e^{\\ii\\theta}$', id: 'z' },
    { key: '$\\theta \\bmod 2\\pi$', id: 'mod' },
    { key: 'Winding number', id: 'wind' },
    { key: 'Arc length', id: 'arc' }
  ] });
  gU2.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('$e^{\\ii\\theta}=\\cos\\theta+\\ii\\sin\\theta$; winding number = complete turns of the image arc (sign = direction).') }));
  var gU3 = K.group(f.panel, 'What it shows');
  if (explorer) gU3.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Think of the line as a string: $\\exp$ winds it around the circle without stretching it, so the arc is exactly as long as the segment.') }));
  K.note(gU3, '$\\exp:\\ii\\theta\\mapsto e^{\\ii\\theta}$ is a homomorphism $(\\ii\\R,+)\\to\\U(1)$: onto, locally one-to-one, with kernel $2\\pi\\ii\\Z$, so $\\U(1)\\cong\\ii\\R/2\\pi\\ii\\Z$. $\\exp$ is surjective for compact connected groups.');

  /* ================================================================ panel: SO(3) */
  function degFmt(v) { return K.tex(fx(v * 180 / PI, 1) + '^\\circ'); }
  var gS1 = K.group(f.panel, 'Rotation vector');
  var slPol = K.slider({ parent: gS1, label: 'Axis polar angle $\\vartheta$', min: 0, max: PI, step: 0.001, value: st.pol, format: degFmt,
    onInput: function (v) { st.pol = v; drawSO3(); updSO3(); } });
  var slAz = K.slider({ parent: gS1, label: 'Axis azimuth $\\varphi$', min: 0, max: TAU, step: 0.001, value: st.az, format: degFmt,
    onInput: function (v) { st.az = v; drawSO3(); updSO3(); } });
  var slTh = K.slider({ parent: gS1, label: 'Rotation angle $\\theta$', min: 0, max: TAU, step: 0.001, value: st.th3,
    format: function (v) { return K.tex(fx(v, 3) + '=' + fx(v / PI, 3) + '\\pi'); },
    onInput: function (v) { stopAnim(); st.th3 = v; drawSO3(); updSO3(); } });
  var gS2 = K.group(f.panel, 'Axis presets');
  var axRow = K.el('div', { class: 'vk-btns' });
  gS2.appendChild(axRow);
  [{ l: '$\\hat x$', p: PI / 2, a: 0 }, { l: '$\\hat y$', p: PI / 2, a: PI / 2 }, { l: '$\\hat z$', p: 0, a: 0 },
   { l: '$(1,1,1)/\\sqrt3$', p: Math.acos(1 / Math.sqrt(3)), a: PI / 4 }].forEach(function (o) {
    K.button({ parent: axRow, label: o.l, onClick: function () { st.pol = o.p; st.az = o.a; slPol.set(o.p, true); slAz.set(o.a, true); drawSO3(); updSO3(); } });
  });
  var rowS = K.el('div', { class: 'vk-btns', style: { marginTop: '4px' } });
  gS2.appendChild(rowS);
  var btnPlay = K.button({ parent: rowS, label: 'Play $\\theta: 0\\to2\\pi$', primary: true, onClick: function () { togglePlay3(); } });
  K.button({ parent: rowS, label: 'Reset', onClick: function () { resetSO3(); } });
  var cbGhost = K.checkbox({ parent: gS2, label: 'Initial orientation ' + nw('($\\theta=0$)'), value: st.ghost, onChange: function (v) { st.ghost = v; drawSO3(); } });
  if (explorer) gS2.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Every rotation is “turn by $\\theta$ about the axis $\\hat n$”. Store it as the arrow $\\theta\\hat n$: all rotations fit into a ball of radius $\\pi$.') }));
  var gS3 = K.group(f.panel, 'The rotation matrix');
  var roS = K.readout({ parent: gS3, rows: [
    { key: '$\\hat n$', id: 'n' },
    { key: '$\\theta$', id: 'th' },
    { key: 'in ball', id: 'w' },
    { key: '$R$', id: 'R' },
    { key: '$\\Tr R$', id: 'tr' }
  ] });
  var gS4 = K.group(f.panel, 'Notes');
  K.note(gS4, '$\\exp$ is surjective for compact connected groups: every rotation is $e^{\\theta\\hat n\\cdot\\boldsymbol L}$ with $0\\le\\theta\\le\\pi$. The rotation vector $\\theta\\hat n$ is unique for $\\theta<\\pi$; at $\\theta=\\pi$ the antipodal points $\\pm\\pi\\hat n$ give the same $R$, so they are identified ' + nw('($\\SO(3)\\cong\\R P^3$).') + '');
  K.note(gS4, '$(L_i)_{jk}=-\\epsilon_{ijk}$, so $(\\hat n\\cdot\\boldsymbol L)\\mathbf v=\\hat n\\times\\mathbf v$. Rodrigues: $R=\\one+\\sin\\theta\\,N+(1-\\cos\\theta)N^2$ with $N=\\hat n\\cdot\\boldsymbol L$. With the Hermitian generators $J_i=\\ii L_i$ the same rotation is $R=e^{-\\ii\\theta\\hat n\\cdot\\boldsymbol J}$. The loop $\\theta:0\\to2\\pi$ cannot be shrunk to a point: $\\pi_1(\\SO(3))=\\Z_2$.');
  var groupsU = [gU1, gU2, gU3], groupsS = [gS1, gS2, gS3, gS4];

  /* ================================================================ legend (U(1)) */
  function buildLegend() {
    var c = K.colors(el);
    function sw(inner) { return '<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" style="display:block;flex:none">' + inner + '</svg>'; }
    legU.innerHTML = '';
    [[sw('<line x1="1.5" y1="6" x2="16.5" y2="6" stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"/>'), 'segment $[0,\\ii\\theta]$ and its image arc'],
     [sw('<circle cx="9" cy="6" r="4" fill="none" stroke="' + c.accent + '" stroke-width="2"/>'), '$\\ii(\\theta+2\\pi k)$: same image $e^{\\ii\\theta}$'],
     [sw('<path d="M9 1.5 L13.5 6 L9 10.5 L4.5 6 Z" fill="' + c.ink2 + '"/>'), 'kernel $2\\pi\\ii\\Z$ (maps to $1$)'],
     [sw('<line x1="1.5" y1="6" x2="16.5" y2="6" stroke="' + c.ink2 + '" stroke-width="1.2" stroke-dasharray="3 3"/>'), 'tangent line, zoomed out on the ruler']
    ].forEach(function (it) {
      legU.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, [K.el('div', { html: it[0] }), K.el('div', { html: K.rich(it[1]) })]));
    });
  }

  /* ================================================================ U(1) drawing */
  var RU = 5 * PI;   // the ruler shows iθ for θ ∈ [−5π, 5π] (slider range ±3π; ghosts reach ±5π)
  function geomU1(W, H) {
    var small = W < 520;
    var R = Math.min(0.24 * H, 0.2 * W);
    var gap = clamp(W * 0.3, 92, 300);                 // tangent line → ruler
    var lp = small ? 40 : 64, rp = small ? 46 : 70;    // room for labels left of the circle / right of the ruler
    var content = lp + 2 * R + gap + rp;
    var x0 = Math.max(2, (W - content) / 2);
    var cx = x0 + lp + R, rTop = 40, rBot = H - 18;
    return {
      W: W, H: H, R: R, cx: cx, cy: H / 2, xt: cx + R, xr: cx + R + gap,
      rTop: rTop, rBot: rBot, ry0: (rTop + rBot) / 2, rs: (rBot - rTop) / (2 * RU), vis: (H / 2) / R
    };
  }
  function ryOf(g, th) { return g.ry0 - th * g.rs; }
  /* radius of the drawn image arc at parameter φ: the first turn lies exactly on the circle, later turns
     are offset inward (8.5 % of R per turn) so that windings stay visible */
  function coilR(g, phi) {
    var t = Math.abs(phi) / TAU, k = Math.floor(t);
    if (k < 1) return g.R;
    var s = Math.min(1, (t - k) / 0.14);
    s = s * s * (3 - 2 * s);
    return g.R - g.R * 0.085 * (k - 1 + s);
  }
  function piLabel(k) {   // TeX for kπi
    if (k === 0) return '0';
    var s = k < 0 ? '-' : '', a = Math.abs(k);
    return s + (a === 1 ? '' : a) + '\\pi\\ii';
  }
  function halfPiI(q) {   // TeX for (qπ/2)i
    if (q % 2 === 0) return piLabel(q / 2);
    var s = q < 0 ? '-' : '', a = Math.abs(q);
    return s + '\\tfrac{' + (a === 1 ? '' : a) + '\\pi}{2}\\ii';
  }

  function drawU1() {
    if (st.mode !== 'u1') return;
    var c = K.colors(el), ctx = cvU.ctx, W = cvU.width, H = cvU.height;
    var g = geoU = geomU1(W, H), th = st.th1;
    /* boxes of the ruler's labels (right-aligned at xr − 17): on narrow screens they reach into the area of
       the Re label and the tick labels of the tangent line, which are then faded */
    var rulerBoxes = [[th, 18]];
    [-1, 1].forEach(function (k) { if (Math.abs(th + k * TAU) <= RU + 1e-9) rulerBoxes.push([th + k * TAU, 60]); });
    function underRuler(x0, x1, y) {
      return rulerBoxes.some(function (b) { var yb = ryOf(g, b[0]); return x1 > g.xr - 17 - b[1] - 3 && x0 < g.xr - 14 && Math.abs(y - yb) < 15; }) ? 0.12 : 1;
    }
    var ink = rgbOf(c.ink), ink2 = rgbOf(c.ink2), acc = rgbOf(c.accent), surf = rgbOf(c.surface);
    cvU.clear();
    labU.begin();
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    /* zoom connectors: the whole visible tangent line ↔ the window [−vis, vis] on the ruler */
    var yA = ryOf(g, g.vis), yB = ryOf(g, -g.vis), xb = g.xr - 9;
    ctx.save();
    ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(ink2, c.dark ? 0.4 : 0.32);
    ctx.beginPath(); ctx.moveTo(g.xt + 3, 2); ctx.lineTo(xb, yA); ctx.moveTo(g.xt + 3, H - 2); ctx.lineTo(xb, yB); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = rgba(ink2, 0.6); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xb + 4, yA); ctx.lineTo(xb, yA); ctx.lineTo(xb, yB); ctx.lineTo(xb + 4, yB); ctx.stroke();

    /* axes of ℂ */
    ctx.strokeStyle = rgba(ink2, 0.45); ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(g.cx - g.R - 24, g.cy); ctx.lineTo(g.xt + 24, g.cy);
    ctx.moveTo(g.cx, g.cy + g.R + 22); ctx.lineTo(g.cx, g.cy - g.R - 26);
    ctx.stroke();
    arrowHead(ctx, g.xt + 26, g.cy, 1, 0, 7, rgba(ink2, 0.6));
    arrowHead(ctx, g.cx, g.cy - g.R - 28, 0, -1, 7, rgba(ink2, 0.6));
    labU.put('re', '\\mathrm{Re}', g.xt + 30, g.cy + 12, { align: 'l', color: 'var(--chart-ink-2)', size: '.72rem', opacity: underRuler(g.xt + 30, g.xt + 50, g.cy + 12) });
    /* label of e^{iθ}: radially outside the circle, or diagonally off the point when the point sits on or
       near an axis (θ ≈ kπ/2), where a radial label would sit on the axis line */
    var q4 = Math.round(th / (PI / 2)) * (PI / 2), dq = th - q4, eLab;
    if (Math.abs(dq) < 0.3) {
      var dd = q4 + (dq >= 0 ? 1 : -1) * PI / 4, sx = Math.cos(dd) > 0 ? 1 : -1, sy = Math.sin(dd) > 0 ? 1 : -1;
      var pex = g.cx + g.R * Math.cos(th), pey = g.cy - g.R * Math.sin(th);
      eLab = { x: pex + 8 * sx, y: pey - 8 * sy, o: { align: sx > 0 ? 'l' : 'r', valign: sy > 0 ? 'b' : 't' }, cx: pex + 20 * sx, cy: pey - 16 * sy };
    } else {
      eLab = { x: g.cx + (g.R + 21) * Math.cos(th), y: g.cy - (g.R + 21) * Math.sin(th), o: {} };
      eLab.cx = eLab.x; eLab.cy = eLab.y;
    }
    var elx = eLab.cx, ely = eLab.cy;
    function near(x, y) { return Math.hypot(x - elx, y - ely) < 30 ? 0.12 : 1; }   // fade static labels under e^{iθ}
    labU.put('im', '\\mathrm{Im}', g.cx + 8, g.cy - g.R - 28, { align: 'l', color: 'var(--chart-ink-2)', size: '.72rem', opacity: near(g.cx + 18, g.cy - g.R - 28) });

    /* unit circle U(1) */
    ctx.strokeStyle = rgba(ink, 0.85); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(g.cx, g.cy, g.R, 0, TAU); ctx.stroke();
    var tmod = ((th % TAU) + TAU) % TAU;               // put the U(1) label away from e^{iθ}
    var ua = Math.abs(Math.atan2(Math.sin(tmod - 2.36), Math.cos(tmod - 2.36))) > Math.abs(Math.atan2(Math.sin(tmod + 2.36), Math.cos(tmod + 2.36))) ? 2.36 : -2.36;
    labU.put('U1', '\\U(1)', g.cx + (g.R + 16) * Math.cos(ua), g.cy - (g.R + 16) * Math.sin(ua), { align: Math.cos(ua) < 0 ? 'r' : 'l', size: '.84rem' });
    labU.put('m1', '-1', g.cx - g.R - 5, g.cy + 11, { align: 'r', color: 'var(--chart-ink-2)', size: '.72rem', opacity: near(g.cx - g.R - 12, g.cy + 11) });
    labU.put('pi', '\\ii', g.cx - 6, g.cy - g.R - 9, { align: 'r', color: 'var(--chart-ink-2)', size: '.72rem', opacity: near(g.cx - 9, g.cy - g.R - 9) });
    labU.put('mi', '-\\ii', g.cx - 6, g.cy + g.R + 11, { align: 'r', color: 'var(--chart-ink-2)', size: '.72rem', opacity: near(g.cx - 12, g.cy + g.R + 11) });

    /* tangent line T_1 U(1) = u(1): vertical through 1, same scale as the circle */
    ctx.strokeStyle = rgba(ink2, 0.9); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(g.xt, 0); ctx.lineTo(g.xt, H); ctx.stroke();
    ctx.lineWidth = 1;
    for (var q = -8; q <= 8; q++) {
      if (q === 0) continue;
      var yq = g.cy - q * (PI / 2) * g.R;
      if (yq < 30 || yq > H - 30) continue;
      ctx.beginPath(); ctx.moveTo(g.xt - 4, yq); ctx.lineTo(g.xt + 4, yq); ctx.stroke();
      labU.put('tq' + q, halfPiI(q), g.xt + 8, yq, { align: 'l', color: 'var(--chart-ink-2)', size: '.7rem', opacity: underRuler(g.xt + 8, g.xt + 40, yq) });
    }
    var tlTop = th < -g.vis;    // keep clear of the "off scale" label at the bottom
    labU.put('tl', '\\text{tangent line } T_1\\U(1)=\\uu(1)', g.xt - 8, tlTop ? 12 : H - 12, { align: 'r', color: 'var(--chart-ink-2)', size: '.74rem' });

    /* projections cos θ, sin θ (faint) */
    var ex = g.cx + g.R * Math.cos(th), ey = g.cy - g.R * Math.sin(th);
    ctx.save(); ctx.setLineDash([2, 4]); ctx.strokeStyle = rgba(ink2, 0.5); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex, g.cy); ctx.moveTo(ex, ey); ctx.lineTo(g.cx, ey); ctx.stroke();
    ctx.restore();

    /* image arc: the segment [0, iθ] wound onto the circle */
    var endR = coilR(g, th);
    if (Math.abs(th) > 1e-4) {
      var n = Math.max(2, Math.ceil(Math.abs(th) / 0.012));
      ctx.strokeStyle = rgba(acc); ctx.lineWidth = 3;
      ctx.beginPath();
      for (var i = 0; i <= n; i++) {
        var ph = th * i / n, rr = coilR(g, ph), px = g.cx + rr * Math.cos(ph), py = g.cy - rr * Math.sin(ph);
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
      /* direction arrow placed shortly before the end (the end carries the marker) */
      var sg = th >= 0 ? 1 : -1, back = Math.min(Math.abs(th) * 0.5, 16 / g.R), pa = th - sg * back, ra = coilR(g, pa);
      if (Math.abs(th) > 0.35) arrowHead(ctx, g.cx + ra * Math.cos(pa), g.cy - ra * Math.sin(pa), -Math.sin(pa) * sg, -Math.cos(pa) * sg, 9, rgba(acc));
      if (endR < g.R - 0.5) {   // later turns lie inside the circle: connect the end to e^{iθ}
        ctx.save(); ctx.setLineDash([2, 3]); ctx.strokeStyle = rgba(acc, 0.85); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(g.cx + endR * Math.cos(th), g.cy - endR * Math.sin(th)); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.restore();
      }
    }

    /* the segment [0, iθ] on the tangent line (clipped to the canvas) */
    var yTh = g.cy - th * g.R, yClip = clamp(yTh, 6, H - 6), clipped = Math.abs(yClip - yTh) > 0.5;
    if (Math.abs(th) > 1e-4) {
      ctx.strokeStyle = rgba(acc); ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(g.xt, g.cy); ctx.lineTo(g.xt, yClip); ctx.stroke();
      if (clipped) arrowHead(ctx, g.xt, th > 0 ? 8 : H - 8, 0, th > 0 ? -1 : 1, 11, rgba(acc));
    }
    /* identity 1 and the points iθ, e^{iθ} */
    dotMark(ctx, g.xt, g.cy, 4.2, rgba(ink), rgba(surf), 1.6);
    labU.put('one', '1', g.xt - 7, g.cy + 12, { align: 'r', size: '.78rem' });
    if (!clipped) {
      dotMark(ctx, g.xt, yTh, 5.5, rgba(acc), rgba(surf), 2);
      labU.put('ith', '\\ii\\theta', g.xt - 10, yTh, { align: 'r' });
    } else {
      labU.put('ith', '\\ii\\theta\\ \\text{(off scale)}', g.xt - 12, th > 0 ? 14 : H - 14, { align: 'r', size: '.74rem' });
    }
    dotMark(ctx, ex, ey, 6, rgba(acc), rgba(surf), 2.2);
    labU.put('eith', 'e^{\\ii\\theta}', eLab.x, eLab.y, eLab.o);

    /* ---- the ruler: the whole line u(1) = iℝ, zoomed out ---- */
    var xr = g.xr;
    ctx.strokeStyle = rgba(ink2, 0.9); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(xr, g.rTop - 6); ctx.lineTo(xr, g.rBot + 6); ctx.stroke();
    arrowHead(ctx, xr, g.rTop - 9, 0, -1, 7, rgba(ink2, 0.9));
    var every = PI * g.rs >= 24 ? 1 : 2;
    for (var k = -10; k <= 10; k++) {   // ticks every π/2, labels every π (or 2π when tight)
      var yk = ryOf(g, k * PI / 2);
      if (yk < g.rTop - 1 || yk > g.rBot + 1) continue;
      var major = k % 2 === 0;
      ctx.lineWidth = 1; ctx.strokeStyle = rgba(ink2, major ? 0.9 : 0.5);
      ctx.beginPath(); ctx.moveTo(xr - (major ? 5 : 3), yk); ctx.lineTo(xr + (major ? 5 : 3), yk); ctx.stroke();
      if (major && (k / 2) % every === 0) labU.put('rk' + k, piLabel(k / 2), xr + 10, yk, { align: 'l', color: 'var(--chart-ink-2)', size: '.7rem' });
    }
    labU.put('rt', '\\uu(1)=\\ii\\R', xr, 13, { size: '.8rem' });
    /* kernel 2πiℤ */
    ctx.fillStyle = rgba(ink2, 0.95);
    for (var m = -2; m <= 2; m++) {
      var ym = ryOf(g, m * TAU);
      ctx.beginPath(); ctx.moveTo(xr, ym - 5.5); ctx.lineTo(xr + 5.5, ym); ctx.lineTo(xr, ym + 5.5); ctx.lineTo(xr - 5.5, ym); ctx.closePath(); ctx.fill();
    }
    /* segment [0, iθ] on the ruler */
    if (Math.abs(th) > 1e-4) {
      ctx.strokeStyle = rgba(acc); ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(xr, ryOf(g, 0)); ctx.lineTo(xr, ryOf(g, th)); ctx.stroke();
    }
    /* the fibre iθ + 2πiℤ: same image e^{iθ} */
    for (var kk = -4; kk <= 4; kk++) {
      if (kk === 0) continue;
      var tg = th + kk * TAU;
      if (Math.abs(tg) > RU + 1e-9) continue;
      var yg = ryOf(g, tg);
      dotMark(ctx, xr, yg, 5, rgba(surf), rgba(acc), 2);
      if (Math.abs(kk) === 1) labU.put('gh' + kk, '\\ii(\\theta' + (kk > 0 ? '+' : '-') + '2\\pi)', xr - 17, yg, { align: 'r', size: '.74rem' });
    }
    dotMark(ctx, xr, ryOf(g, th), 6, rgba(acc), rgba(surf), 2.2);
    labU.put('rth', '\\ii\\theta', xr - 17, ryOf(g, th), { align: 'r' });

    ctx.restore();
    labU.end();
    placeHandle('circle', ex, ey, true);
    placeHandle('line', g.xt, yTh, !clipped);
    placeHandle('ruler', xr, ryOf(g, th), true);
  }
  function updU1() {
    var th = st.th1, co = Math.cos(th), si = Math.sin(th);
    roU.set('z', K.tex(fx(co, 3) + (si < -0.0005 ? '-' : '+') + fx(Math.abs(si), 3) + '\\,\\ii'));
    var md = ((th % TAU) + TAU) % TAU;
    if (md > TAU - 5e-4) md = 0;
    roU.set('mod', K.tex(fx(md, 3)));
    var turns = th / TAU, nfull = turns >= 0 ? Math.floor(turns + 1e-9) : -Math.floor(-turns + 1e-9);
    roU.set('wind', um(String(nfull)) + ' <span style="color:var(--chart-ink-2)">(' + K.tex('\\theta/2\\pi=' + fx(turns, 3)) + ')</span>');
    roU.set('arc', K.tex('|\\theta|=' + fx(Math.abs(th), 3)));
  }

  /* U(1) pointer interaction: drag the point on the circle (continuous: θ keeps counting turns),
     the tangent line, or the ruler */
  var dragU = null;
  function ptU(e) { var r = cvU.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitU(p) {
    var g = geoU; if (!g) return null;
    if (Math.abs(p.x - g.xr) < 28 && p.y > g.rTop - 14 && p.y < g.rBot + 14) return 'ruler';
    if (Math.abs(p.x - g.xt) < 14) return 'line';
    var d = Math.hypot(p.x - g.cx, p.y - g.cy);
    if (d > g.R * 0.4 && d < g.R + 34) return 'circle';
    return null;
  }
  /* Touch: the canvas keeps the stylesheet's touch-action: pan-y, so a vertical swipe across it scrolls
     the page. Only three small grab handles on the draggable markers (e^{iθ}, iθ on the tangent line,
     iθ on the ruler) set touch-action: none, because those drags need vertical motion. A mouse can
     still press anywhere on the circle, the tangent line or the ruler. */
  var handleU = {};
  [['circle', 'grab'], ['line', 'ns-resize'], ['ruler', 'ns-resize']].forEach(function (h) {
    var n = K.el('div', { 'aria-hidden': 'true', style: {
      position: 'absolute', left: '0', top: '0', width: '44px', height: '44px', margin: '-22px 0 0 -22px',
      borderRadius: '50%', cursor: h[1], display: 'none'
    } });
    n.style.touchAction = 'none';
    n.dataset.kind = h[0];
    boxU.appendChild(n);
    handleU[h[0]] = n;
  });
  function placeHandle(kind, x, y, show) {
    var n = handleU[kind];
    n.style.display = show ? '' : 'none';
    if (show) { n.style.left = Math.round(x) + 'px'; n.style.top = Math.round(y) + 'px'; }
  }
  function setTh1(v) { st.th1 = clamp(v, -3 * PI, 3 * PI); slU.set(st.th1, true); drawU1(); updU1(); }
  boxU.addEventListener('pointerdown', function (e) {
    var p = ptU(e), hk = e.target && e.target.dataset ? e.target.dataset.kind : null;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    /* touch and pen drag only from a handle (elsewhere the gesture belongs to page scrolling) */
    var h = hk || (e.pointerType === 'mouse' ? hitU(p) : null);
    if (!h || !geoU) return;
    stopAnim();
    dragU = { kind: h, id: e.pointerId, phi: Math.atan2(geoU.cy - p.y, p.x - geoU.cx) };
    try { boxU.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (h !== 'circle' && !hk) moveU(p);   // a click on the line or ruler jumps there; a handle is grabbed in place
    else if (h !== 'circle') dragU.off = h === 'ruler' ? p.y - ryOf(geoU, st.th1) : p.y - (geoU.cy - st.th1 * geoU.R);
    e.preventDefault();
  });
  boxU.addEventListener('pointermove', function (e) {
    if (!dragU) {
      if (e.pointerType === 'mouse' && e.target === cvU.canvas) { var h = hitU(ptU(e)); cvU.canvas.style.cursor = h === 'circle' ? 'grab' : h ? 'ns-resize' : 'default'; }
      return;
    }
    if (e.pointerId === dragU.id) moveU(ptU(e));
  });
  function endU(e) { if (dragU && e.pointerId === dragU.id) dragU = null; }
  boxU.addEventListener('pointerup', endU);
  boxU.addEventListener('pointercancel', endU);
  function moveU(p) {
    var g = geoU, y = p.y - (dragU.off || 0);
    if (dragU.kind === 'ruler') setTh1((g.ry0 - y) / g.rs);
    else if (dragU.kind === 'line') setTh1((g.cy - y) / g.R);
    else {
      var phi = Math.atan2(g.cy - p.y, p.x - g.cx), d = phi - dragU.phi;
      while (d > PI) d -= TAU;
      while (d <= -PI) d += TAU;
      dragU.phi = phi;
      setTh1(st.th1 + d);
    }
  }

  /* ================================================================ SO(3) drawing */
  function axisN() { return [Math.sin(st.pol) * Math.cos(st.az), Math.sin(st.pol) * Math.sin(st.az), Math.cos(st.pol)]; }
  var RB = PI;   // radius of the ball in so(3)

  function drawSO3() {
    if (st.mode !== 'so3') return;
    var c = K.colors(el), ctx = cvS.ctx, W = cvS.width, H = cvS.height;
    var ink = rgbOf(c.ink), ink2 = rgbOf(c.ink2), acc = rgbOf(c.accent), surf = rgbOf(c.surface), rule = rgbOf(c.rule || c.grid);
    cvS.clear();
    labS.begin();
    var stacked = W < 560;
    var A = stacked ? { x0: 0, y0: 0, w: W, h: H / 2 } : { x0: 0, y0: 0, w: W / 2, h: H };
    var B = stacked ? { x0: 0, y0: H / 2, w: W, h: H / 2 } : { x0: W / 2, y0: 0, w: W / 2, h: H };
    var n = axisN(), th = st.th3, R = rodrigues(n, th);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    /* ---------- the ball |ω| ≤ π in so(3) ≅ ℝ³ ---------- */
    var mA = Math.min(A.w, A.h - 30);
    var vpA = { cx: A.x0 + A.w / 2, cy: A.y0 + 20 + (A.h - 20) / 2, scale: 0.33 * mA / RB, dist: 4.8 * RB };
    var ca = camera(cam, vpA), eyeA = ca.eye;
    var rs = vpA.scale * RB / Math.sqrt(1 - (RB / vpA.dist) * (RB / vpA.dist));   // exact silhouette radius
    var gr = ctx.createRadialGradient(vpA.cx - rs * 0.38, vpA.cy - rs * 0.42, rs * 0.05, vpA.cx, vpA.cy, rs);
    gr.addColorStop(0, rgba(acc, c.dark ? 0.17 : 0.11)); gr.addColorStop(1, rgba(acc, c.dark ? 0.05 : 0.03));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(vpA.cx, vpA.cy, rs, 0, TAU); ctx.fill();
    /* wireframe: latitudes and meridians; the far hemisphere dashed and faint */
    var circles = [];
    [-50, 0, 50].forEach(function (lat) {
      var z = RB * Math.sin(lat * PI / 180), r = RB * Math.cos(lat * PI / 180), pts = [];
      for (var i = 0; i <= 96; i++) { var a = TAU * i / 96; pts.push([r * Math.cos(a), r * Math.sin(a), z]); }
      circles.push(pts);
    });
    [0, 45, 90, 135].forEach(function (lon) {
      var a = lon * PI / 180, pts = [];
      for (var i = 0; i <= 96; i++) { var b = TAU * i / 96; pts.push([RB * Math.cos(b) * Math.cos(a), RB * Math.cos(b) * Math.sin(a), RB * Math.sin(b)]); }
      circles.push(pts);
    });
    circles.forEach(function (pts) {
      strokeRuns(ctx, pts, ca, function (m) { return dot(scl(unit(m), RB), eyeA) > RB * RB ? 1 : 0; }, {
        0: { color: rgba(ink2, c.dark ? 0.22 : 0.2), width: 1, dash: [2, 4] },
        1: { color: rgba(ink2, c.dark ? 0.42 : 0.36), width: 1 }
      });
    });
    ctx.strokeStyle = rgba(ink2, 0.8); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(vpA.cx, vpA.cy, rs, 0, TAU); ctx.stroke();
    /* coordinate axes ω_x, ω_y, ω_z (fainter behind the centre); their labels are placed last */
    var axL = [], important = [];
    [['\\omega_x', [1, 0, 0]], ['\\omega_y', [0, 1, 0]], ['\\omega_z', [0, 0, 1]]].forEach(function (a) {
      var p0 = scl(a[1], -RB), p1 = scl(a[1], RB * 1.2);
      strokeRuns(ctx, seg3(p0, p1, 24), ca, function (m) { return dot(m, ca.fwd) > 0 ? 0 : 1; }, {
        0: { color: rgba(ink2, 0.45), width: 1.1 }, 1: { color: rgba(ink2, 0.85), width: 1.1 }
      });
      var s1 = ca.P(p1), s0 = ca.P(scl(a[1], RB * 1.1));
      arrowHead(ctx, s1.x, s1.y, s1.x - s0.x, s1.y - s0.y, 7, rgba(ink2, 0.85));
      var sl = ca.P(scl(a[1], RB * 1.35));
      axL.push(['ax' + a[0], a[0], sl.x, sl.y]);
    });
    /* the one-parameter subgroup θ ↦ exp(θ n̂·L) traces the diameter along n̂ */
    var pPlus = scl(n, RB), pMinus = scl(n, -RB);
    strokeRuns(ctx, seg3(pMinus, pPlus, 2), ca, function () { return 0; }, { 0: { color: rgba(acc, 0.45), width: 1.2, dash: [4, 4] } });
    var rep, repLabel;
    if (th <= PI + 1e-9) {
      rep = scl(n, th); repLabel = '\\theta\\hat n';
      if (th > 1e-4) strokeRuns(ctx, seg3([0, 0, 0], rep, 2), ca, function () { return 0; }, { 0: { color: rgba(acc), width: 3.2 } });
    } else {
      rep = scl(n, -(TAU - th)); repLabel = '(2\\pi-\\theta)(-\\hat n)';
      strokeRuns(ctx, seg3([0, 0, 0], pPlus, 2), ca, function () { return 0; }, { 0: { color: rgba(acc, 0.5), width: 2.4 } });
      strokeRuns(ctx, seg3(pMinus, rep, 2), ca, function () { return 0; }, { 0: { color: rgba(acc), width: 2.8, dash: [6, 5] } });
    }
    /* antipodal boundary points ±πn̂: identified */
    var SP = ca.P(pPlus), SM = ca.P(pMinus), Sc = { x: vpA.cx, y: vpA.cy };
    /* screen-perpendicular to the n̂ line: the point label goes to the upper side, ±πn̂ labels below */
    var dnx = SP.x - SM.x, dny = SP.y - SM.y, dl = Math.hypot(dnx, dny) || 1;
    var ox = -dny / dl, oy = dnx / dl; if (oy > 0) { ox = -ox; oy = -oy; }
    if (dl < 8) { ox = 0; oy = -1; }
    if (th > PI - 1e-3) {
      if (Math.hypot(SP.x - SM.x, SP.y - SM.y) > rs * 0.7) {
        /* dotted bracket around the outside of the ball linking the two identified points */
        var aP = Math.atan2(SP.y - Sc.y, SP.x - Sc.x), aM = Math.atan2(SM.y - Sc.y, SM.x - Sc.x);
        var dA = aM - aP; while (dA > PI) dA -= TAU; while (dA <= -PI) dA += TAU;
        var alt = aP + dA - (dA > 0 ? TAU : -TAU);              // the other way round
        var mid1 = aP + dA / 2, mid2 = (aP + alt) / 2;
        var a1 = Math.sin(mid1) < Math.sin(mid2) ? aP + dA : alt;  // prefer the upper side of the screen
        var rr = rs + 12, am = (aP + a1) / 2;
        ctx.save(); ctx.setLineDash([1.5, 4]); ctx.strokeStyle = rgba(ink2, 0.9); ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(SP.x, SP.y); ctx.lineTo(Sc.x + rr * Math.cos(aP), Sc.y + rr * Math.sin(aP));
        ctx.arc(Sc.x, Sc.y, rr, aP, a1, a1 < aP);
        ctx.lineTo(SM.x, SM.y);
        ctx.stroke(); ctx.restore();
        var ix = Sc.x + (rr + 10) * Math.cos(am), iy = Sc.y + (rr + 10) * Math.sin(am);
        labS.put('ident', '\\text{identified}', ix, iy, { color: 'var(--chart-ink-2)', size: '.72rem', align: Math.cos(am) < -0.3 ? 'r' : Math.cos(am) > 0.3 ? 'l' : 'c', valign: Math.sin(am) < -0.3 ? 'b' : Math.sin(am) > 0.3 ? 't' : 'm', bg: true });
        important.push([ix, iy]);
      }
      [SP, SM].forEach(function (s) { dotMark(ctx, s.x, s.y, 5.2, rgba(surf), rgba(ink), 1.8); });
      if (dl > 40) {
        var ppx = SP.x - 21 * ox, ppy = SP.y - 21 * oy, pmx = SM.x - 23 * ox, pmy = SM.y - 23 * oy;
        labS.put('pp', '\\pi\\hat n', ppx, ppy, { size: '.76rem', bg: true });
        labS.put('pm', '-\\pi\\hat n', pmx, pmy, { size: '.76rem', bg: true });
        important.push([ppx, ppy], [pmx, pmy]);
      } else {   // n̂ (nearly) along the line of sight: both boundary points project to the same spot
        var pcx = (SP.x + SM.x) / 2 - 24 * ox, pcy = (SP.y + SM.y) / 2 - 24 * oy;
        labS.put('pp', '\\pm\\pi\\hat n', pcx, pcy, { size: '.76rem', bg: true });
        important.push([pcx, pcy]);
      }
    }
    var SR = ca.P(rep);
    dotMark(ctx, SR.x, SR.y, 6.5, rgba(acc), rgba(surf), 2.2);
    labS.put('rep', repLabel, SR.x + ox * 22, SR.y + oy * 22, { align: ox < -0.2 ? 'r' : ox > 0.2 ? 'l' : 'c', bg: true });
    important.push([SR.x + ox * 22 + (ox < -0.2 ? -30 : ox > 0.2 ? 30 : 0), SR.y + oy * 22], [SR.x, SR.y]);
    axL.forEach(function (a) {
      var dmin = 1e9;
      important.forEach(function (q) { dmin = Math.min(dmin, Math.hypot(q[0] - a[2], q[1] - a[3])); });
      labS.put(a[0], a[1], a[2], a[3], { color: 'var(--chart-ink-2)', size: '.76rem', opacity: dmin < 34 ? 0.15 : 1 });
    });
    labS.put('tA', '\\text{Lie algebra } \\so(3)\\cong\\R^3:\\ |\\boldsymbol\\omega|\\le\\pi', A.x0 + 12, A.y0 + 13, { align: 'l', size: '.8rem' });

    /* ---------- the body rotated by R = exp(θ n̂·L) ---------- */
    var mB = Math.min(B.w, B.h - 30);
    var vpB = { cx: B.x0 + B.w / 2, cy: B.y0 + 20 + (B.h - 20) / 2 - 2, scale: 0.215 * mB, dist: 7.5 };
    var cb = camera(cam, vpB), eyeB = cb.eye, Rt = mT(R);
    /* soft shadow on a ground plane z = −1.45 (vertical light) */
    if (cam.elev > 0.08) {
      var fade = Math.min(1, (cam.elev - 0.08) / 0.25), zg = -1.45, hp = [];
      BOX.V.forEach(function (v) { var w = mv(R, v); hp.push([w[0], w[1]]); });
      ctx.save();
      ctx.beginPath();
      for (var gi = 0; gi <= 72; gi++) { var ga = TAU * gi / 72, gs = cb.P([1.75 * Math.cos(ga), 1.75 * Math.sin(ga), zg]); if (gi) ctx.lineTo(gs.x, gs.y); else ctx.moveTo(gs.x, gs.y); }
      ctx.fillStyle = c.dark ? rgba([255, 255, 255], 0.035 * fade) : rgba(ink2, 0.035 * fade); ctx.fill();
      ctx.beginPath();
      convexHull(hp).forEach(function (q, i) { var s = cb.P([q[0], q[1], zg]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
      ctx.closePath();
      ctx.filter = 'blur(3px)';
      ctx.fillStyle = c.dark ? rgba([0, 0, 0], 0.5 * fade) : rgba(ink, 0.12 * fade); ctx.fill();
      ctx.restore();
    }
    /* initial orientation (θ = 0), dashed wireframe */
    if (st.ghost) {
      ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(ink2, 0.6); ctx.lineWidth = 1.1;
      ctx.beginPath();
      BOX.E.forEach(function (e2) { var a = cb.P(BOX.V[e2[0]]), b = cb.P(BOX.V[e2[1]]); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); });
      ctx.stroke(); ctx.restore();
    }
    drawBody(ctx, cb, R, c);
    function hid(m) { return hiddenByBody(m, Rt, eyeB) ? 1 : 0; }
    /* world axes x, y, z (parts hidden by the body suppressed); labels placed after the n̂ label */
    var bxL = [];
    [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]].forEach(function (a) {
      var p0 = scl(a[1], -1.5), p1 = scl(a[1], 1.68);
      strokeRuns(ctx, seg3(p0, p1, 60), cb, hid, { 0: { color: rgba(ink2, 0.75), width: 1.1 }, 1: null });
      var s1 = cb.P(p1), s0 = cb.P(scl(a[1], 1.58));
      if (!hiddenByBody(p1, Rt, eyeB)) arrowHead(ctx, s1.x, s1.y, s1.x - s0.x, s1.y - s0.y, 7, rgba(ink2, 0.8));
      var sl = cb.P(scl(a[1], 1.84));
      bxL.push(['bx' + a[0], a[0], sl.x, sl.y]);
    });
    /* rotation axis n̂ through the body (the part inside/behind it drawn faintly, "x-ray") */
    var q0 = scl(n, -1.5), q1 = scl(n, 1.78);
    strokeRuns(ctx, seg3(q0, q1, 90), cb, hid, {
      0: { color: rgba(acc), width: 2.4 }, 1: { color: rgba(acc, 0.6), width: 1.4, dash: [3, 4] }
    });
    var t1 = cb.P(q1), t0 = cb.P(scl(n, 1.66));
    arrowHead(ctx, t1.x, t1.y, t1.x - t0.x, t1.y - t0.y, 10, rgba(acc));
    var tl = cb.P(scl(n, 1.98));
    labS.put('nhat', '\\hat n', tl.x, tl.y, { size: '.86rem' });
    bxL.forEach(function (a) {
      labS.put(a[0], a[1], a[2], a[3], { color: 'var(--chart-ink-2)', size: '.78rem', opacity: Math.hypot(a[2] - tl.x, a[3] - tl.y) < 24 ? 0.12 : 1 });
    });
    /* sense of rotation (right-hand rule) around the axis near its tip; arc length ∝ θ (capped) */
    if (th > 1e-3) {
      var u = perp(n), w = cross(n, u), cc = scl(n, 1.34), rho = 0.33, arc = [];
      var span = Math.min(th, 1.8 * PI), a0 = 0.3;
      for (var ai = 0; ai <= 48; ai++) { var aa = a0 + span * ai / 48; arc.push(add(cc, add(scl(u, rho * Math.cos(aa)), scl(w, rho * Math.sin(aa))))); }
      strokeRuns(ctx, arc, cb, hid, { 0: { color: rgba(acc), width: 2.1 }, 1: { color: rgba(acc, 0.45), width: 1.3, dash: [2, 3] } });
      if (th > 0.25) { var ae = cb.P(arc[48]), ad = cb.P(arc[45]); arrowHead(ctx, ae.x, ae.y, ae.x - ad.x, ae.y - ad.y, 8, rgba(acc)); }
    }
    labS.put('tB', '\\text{Lie group } \\SO(3):\\ R=\\exp(\\theta\\,\\hat n\\cdot\\boldsymbol L)', B.x0 + 12, B.y0 + 13, { align: 'l', size: '.8rem' });

    /* exp arrow between the panels */
    if (!stacked) {
      var xm = W / 2, ym = vpA.cy;
      ctx.strokeStyle = rgba(rule, 1); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(xm, 34); ctx.lineTo(xm, ym - 30); ctx.moveTo(xm, ym + 18); ctx.lineTo(xm, H - 34); ctx.stroke();
      ctx.strokeStyle = rgba(ink2, 0.8); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(xm - 16, ym); ctx.lineTo(xm + 14, ym); ctx.stroke();
      arrowHead(ctx, xm + 17, ym, 1, 0, 8, rgba(ink2, 0.8));
      labS.put('exp', '\\exp', xm, ym - 14, { size: '.8rem', color: 'var(--chart-ink-2)' });
    } else {
      var yb = H / 2, xa = W - 26;
      ctx.strokeStyle = rgba(rule, 1); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(16, yb); ctx.lineTo(xa - 40, yb); ctx.stroke();
      ctx.strokeStyle = rgba(ink2, 0.8); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(xa, yb - 14); ctx.lineTo(xa, yb + 9); ctx.stroke();
      arrowHead(ctx, xa, yb + 12, 0, 1, 8, rgba(ink2, 0.8));
      labS.put('exp', '\\exp', xa - 8, yb - 2, { align: 'r', size: '.8rem', color: 'var(--chart-ink-2)' });
    }
    ctx.restore();
    labS.end();
  }
  function updSO3() {
    var n = axisN(), th = st.th3, R = rodrigues(n, th);
    roS.set('n', K.tex('(' + fx(n[0], 3) + ',\\,' + fx(n[1], 3) + ',\\,' + fx(n[2], 3) + ')'));
    roS.set('th', K.tex(fx(th, 3) + '\\ \\text{rad}=' + fx(th * 180 / PI, 1) + '^\\circ'));
    var inside = th <= PI + 1e-9, wn = inside ? th : TAU - th;
    roS.set('w', K.tex((inside ? '\\theta\\hat n' : '(2\\pi-\\theta)(-\\hat n)') + ',\\ |\\boldsymbol\\omega|=' + fx(wn, 3)));
    var rows = R.map(function (r) { return r.map(function (v) { return fx(v, 3); }).join('&'); }).join('\\\\');
    roS.set('R', K.tex('\\begin{pmatrix}' + rows + '\\end{pmatrix}'));
    var tr = R[0][0] + R[1][1] + R[2][2];
    roS.set('tr', K.tex(fx(tr, 3) + '=1+2\\cos\\theta'));
  }

  /* ================================================================ animation */
  var lp = K.loop(f.root, function (dt) {
    if (!anim) { lp.stop(); return; }
    anim.t += dt;
    var u = Math.min(1, anim.t / anim.dur);
    if (anim.kind === 'wrap') {
      st.th1 = anim.from + (anim.to - anim.from) * easeInOut(u);
      slU.set(st.th1, true); drawU1(); updU1();
    } else {
      st.th3 = anim.from + (anim.to - anim.from) * u;
      slTh.set(st.th3, true); drawSO3(); updSO3();
    }
    if (u >= 1) { anim = null; lp.stop(); syncButtons(); }
  });
  function syncButtons() {
    btnWrap.innerHTML = K.rich(anim && anim.kind === 'wrap' ? 'Stop' : 'Animate wrap');
    btnPlay.innerHTML = K.rich(anim && anim.kind === 'so3' ? 'Pause' : 'Play $\\theta: 0\\to2\\pi$');
  }
  function stopAnim() { if (anim) { anim = null; lp.stop(); syncButtons(); } }
  function toggleWrap() {
    if (anim && anim.kind === 'wrap') { stopAnim(); return; }
    anim = { kind: 'wrap', t: 0, dur: 5.2, from: 0, to: 3 * PI };
    syncButtons(); lp.start();
  }
  function togglePlay3() {
    if (anim && anim.kind === 'so3') { stopAnim(); return; }
    var from = st.th3 >= TAU - 0.01 ? 0 : st.th3;
    anim = { kind: 'so3', t: 0, dur: Math.max(0.6, 7.5 * (TAU - from) / TAU), from: from, to: TAU };
    syncButtons(); lp.start();
  }
  function resetU1() { stopAnim(); st.th1 = DEF.th1; slU.set(st.th1, true); drawU1(); updU1(); }
  function resetSO3() {
    stopAnim();
    st.pol = DEF.pol; st.az = DEF.az; st.th3 = DEF.th3; st.ghost = DEF.ghost;
    slPol.set(st.pol, true); slAz.set(st.az, true); slTh.set(st.th3, true); cbGhost.set(st.ghost, true);
    cam.yaw = CAM0.yaw; cam.elev = CAM0.elev;
    drawSO3(); updSO3();
  }

  /* ================================================================ modes, theme, resize */
  function setMode(m) {
    stopAnim();
    st.mode = m;
    var u = m === 'u1';
    boxU.style.display = u ? '' : 'none'; legU.style.display = u ? 'flex' : 'none';
    boxS.style.display = u ? 'none' : '';
    groupsU.forEach(function (g) { g.style.display = u ? '' : 'none'; });
    groupsS.forEach(function (g) { g.style.display = u ? 'none' : ''; });
    tabHint.innerHTML = K.rich(u ? 'The tangent line at $1$ is the Lie algebra; $\\exp$ wraps it around the circle.'
                                 : 'Each point $\\boldsymbol\\omega=\\theta\\hat n$ of the ball is a rotation by $\\theta$ about $\\hat n$.');
    if (u) { cvU.layout(); drawU1(); updU1(); } else { cvS.layout(); drawSO3(); updSO3(); }
  }
  cvU.onResize(function () { drawU1(); });
  cvS.onResize(function () { drawSO3(); });
  var offTheme = K.onTheme(function () { buildLegend(); drawU1(); drawSO3(); });

  buildLegend();
  segMode.set(st.mode, true);
  setMode(st.mode);
  updU1(); updSO3();

  return {
    destroy: function () { stopAnim(); lp.destroy(); if (offTheme) offTheme(); }
  };
});
