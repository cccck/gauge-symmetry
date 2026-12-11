/* su2-double-cover — SU(2) → SO(3) and the 4π rotation (Electroweak §4).
 *
 * Everything is computed, nothing is drawn "by hand":
 *   U(θ) = exp(−iθ n̂·σ/2) = cos(θ/2)𝟙 − i sin(θ/2) n̂·σ      (built from the Pauli matrices, complex arithmetic)
 *   R_ij = ½ Tr(σ_i U σ_j U†)                                (the 3×3 matrix that rotates the body in panel A)
 *   U = a₀𝟙 + i a·σ  ⇒  (a₀, a·n̂) = (cos θ/2, −sin θ/2)       (panel B: great circle on SU(2) ≅ S³)
 *   ⟨↑_n̂|U|↑_n̂⟩ = e^{−iθ/2},  ⟨↓_n̂|U|↓_n̂⟩ = e^{+iθ/2}         (panel C: spinor phases)
 *   strip: characters Tr R = 1 + 2cos θ (period 2π) and Tr U = 2cos(θ/2) (period 4π).
 * Colour code shared by all panels: lap 1 (0 ≤ θ ≤ 2π) solid, lap 2 (2π ≤ θ ≤ 4π) dashed.
 */
VizKit.register('su2-double-cover', function (el, opts) {
  'use strict';
  var K = VizKit, cx = K.cx, PI = Math.PI, TAU = 2 * PI, FOUR = 4 * PI;
  opts = opts || {};
  var dataset = opts.dataset || {};

  /* ------------------------------------------------------------ colour helpers (local) */
  function parseCol(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      var h = c.slice(1);
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2]]; }
    return [128, 128, 128];
  }
  function mixc(a, b, t) {
    var A = parseCol(a), B = parseCol(b);
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(A[i] + (B[i] - A[i]) * t); }).join(',') + ')';
  }
  function rgba(c, a) { var A = parseCol(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }

  /* ------------------------------------------------------------ SU(2) algebra */
  var SIG = [
    [[[0, 0], [1, 0]], [[1, 0], [0, 0]]],     // σ1
    [[[0, 0], [0, -1]], [[0, 1], [0, 0]]],    // σ2
    [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]]     // σ3
  ];
  var ONE2 = [[[1, 0], [0, 0]], [[0, 0], [1, 0]]];
  /** U(θ) = cos(θ/2)𝟙 − i sin(θ/2) n̂·σ */
  function Uof(n, th) {
    var c = Math.cos(th / 2), s = Math.sin(th / 2);
    var M = cx.mscale(ONE2, c);
    for (var k = 0; k < 3; k++) M = cx.madd(M, cx.mscale(SIG[k], [0, -s * n[k]]));
    return M;
  }
  /** R_ij = ½ Tr(σ_i U σ_j U†); also records the largest imaginary part (should be ~1e-17). */
  function Rof(U) {
    var Ud = cx.dagger(U), R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], im = 0;
    for (var j = 0; j < 3; j++) {
      var Aj = cx.mmul(cx.mmul(U, SIG[j]), Ud);
      for (var i = 0; i < 3; i++) {
        var t = cx.trace(cx.mmul(SIG[i], Aj));
        R[i][j] = t[0] / 2;
        im = Math.max(im, Math.abs(t[1]) / 2);
      }
    }
    R.maxIm = im;
    return R;
  }
  /** Eigenvectors of n̂·σ: |↑_n̂⟩ (eigenvalue +1) and |↓_n̂⟩ (−1). */
  function spinBasis(n) {
    var b = Math.acos(K.clamp(n[2], -1, 1)), a = Math.atan2(n[1], n[0]);
    var cb = Math.cos(b / 2), sb = Math.sin(b / 2);
    return {
      up: [[cb, 0], [sb * Math.cos(a), sb * Math.sin(a)]],
      dn: [[-sb, 0], [cb * Math.cos(a), cb * Math.sin(a)]]
    };
  }
  /** ⟨ψ|M|ψ⟩ */
  function braket(psi, M) {
    var s = [0, 0];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) s = cx.add(s, cx.mul(cx.conj(psi[i]), cx.mul(M[i][j], psi[j])));
    return s;
  }
  function maxAbsDiff(A, B) {
    var m = 0;
    for (var i = 0; i < A.length; i++) for (var j = 0; j < A[i].length; j++) m = Math.max(m, Math.abs(A[i][j] - B[i][j]));
    return m;
  }

  var S3 = 1 / Math.sqrt(3);
  var AXES = {
    z: { n: [0, 0, 1], tex: '\\hat z' },
    x: { n: [1, 0, 0], tex: '\\hat x' },
    d: { n: [S3, S3, S3], tex: '(1,1,1)/\\sqrt3' }
  };
  var DEF = { axis: 'z', th: 0 };
  var st = { axis: DEF.axis, th: DEF.th, playing: false };
  var pre = String(dataset.preset || '').toLowerCase();
  if (pre === 'x') st.axis = 'x';
  else if (pre === '111' || pre === 'diag' || pre === 'd') st.axis = 'd';
  else if (pre === '2pi') st.th = TAU;

  var S = {};   // derived state
  function compute() {
    var n = AXES[st.axis].n, th = st.th;
    S.n = n;
    S.U = Uof(n, th);
    S.R = Rof(S.U);
    S.Rneg = Rof(cx.mscale(S.U, -1));
    S.Rrod = K.m3.axisAngle(n, th);
    var sb = spinBasis(n);
    S.pu = braket(sb.up, S.U);
    S.pd = braket(sb.dn, S.U);
    S.a0 = Math.cos(th / 2);
    S.an = -Math.sin(th / 2);
    S.trU = cx.trace(S.U)[0];
    S.trR = S.R[0][0] + S.R[1][1] + S.R[2][2];
    S.lap = th <= TAU + 1e-9 ? 1 : 2;
  }
  /** Which special point are we at? 'id' (θ≈0), 'minus' (θ≈2π), 'back' (θ≈4π) or ''. */
  function special() {
    var e = 0.012;
    if (st.th < e) return 'id';
    if (Math.abs(st.th - TAU) < e) return 'minus';
    if (st.th > FOUR - e) return 'back';
    return '';
  }

  /* ------------------------------------------------------------ frame + layout */
  var f = K.frame(el, {
    title: '$\\SU(2)\\to\\SO(3)$ and the $4\\pi$ rotation',
    subtitle: 'spin-½ rotation $U(\\theta)=e^{-\\ii\\theta\\,\\hat n\\cdot\\boldsymbol\\sigma/2}$ and the rotation $R(\\theta)$ it induces',
    layout: 'below'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var statusBar = K.el('div', {
    'aria-live': 'polite',
    style: {
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '4px 14px',
      margin: '2px 4px 10px', padding: '6px 12px', borderRadius: '9px', fontSize: '.84rem', lineHeight: '1.45',
      border: '1px solid var(--rule)', background: 'var(--bg-sunk)', color: 'var(--chart-ink)', minHeight: '2.4em',
      transition: 'background-color .25s, border-color .25s'
    }
  });
  f.stage.appendChild(statusBar);

  var grid = K.el('div', { style: { display: 'grid', gap: '12px 14px', alignItems: 'end' } });
  f.stage.appendChild(grid);

  function hidpi(canvas) {
    var api = { canvas: canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1 };
    api.size = function (w, h) {
      w = Math.max(60, Math.floor(w)); h = Math.max(60, Math.floor(h));
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (w === api.w && h === api.h && dpr === api.dpr) return false;
      api.w = w; api.h = h; api.dpr = dpr;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      api.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    };
    return api;
  }
  function makePanel(capHtml, interactive, aria) {
    var cell = K.el('div', { style: { minWidth: '0', display: 'flex', flexDirection: 'column', gap: '4px' } });
    var cap = K.el('div', { html: K.rich(capHtml), style: { fontSize: '.76rem', lineHeight: '1.35', color: 'var(--chart-ink-2)', minHeight: '1.4em', padding: '0 2px' } });
    var holder = K.el('div', { style: { position: 'relative', borderRadius: '10px', border: '1px solid var(--rule)', overflow: 'hidden' } });
    var canvas = K.el('canvas', { role: 'img', 'aria-label': aria, style: { display: 'block', touchAction: interactive ? 'none' : 'auto' } });
    var layer = K.el('div', { class: 'vk-label-layer' });
    holder.appendChild(canvas); holder.appendChild(layer);
    cell.appendChild(cap); cell.appendChild(holder);
    grid.appendChild(cell);
    return { el: cell, cap: cap, holder: holder, layer: layer, cv: hidpi(canvas) };
  }
  /** HTML label (TeX allowed) in an overlay layer; place(x, y) moves it. */
  function label(layer, html, style) {
    var n = K.el('div', { html: K.rich(html) });
    if (style) Object.assign(n.style, style);
    layer.appendChild(n);
    var api = {
      el: n, x: null, y: null, vis: true,
      place: function (x, y) {
        x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
        if (x !== api.x) { n.style.left = x + 'px'; api.x = x; }
        if (y !== api.y) { n.style.top = y + 'px'; api.y = y; }
        return api;
      },
      show: function (v) { v = !!v; if (v !== api.vis) { n.style.display = v ? '' : 'none'; api.vis = v; } return api; },
      html: function (h) { n.innerHTML = K.rich(h); return api; }
    };
    return api;
  }

  var PA = makePanel('<b>A</b> · body rotated by $R(\\theta)\\in\\SO(3)$', true, 'Three-dimensional view of a box rotated by the angle theta about the chosen axis');
  var PB = makePanel('<b>B</b> · $U(\\theta)\\in\\SU(2)\\cong S^3$, plane $(a_0,\\,\\boldsymbol a\\cdot\\hat n)$', false, 'Great circle on SU(2) traced by U(theta), with the antipodal element minus U');
  var PC = makePanel('<b>C</b> · phase $\\langle\\uparrow_{\\hat n}|U|\\uparrow_{\\hat n}\\rangle=e^{-\\ii\\theta/2}$', false, 'Phase dial of the spin-up amplitude, exp(-i theta/2)');
  PA.holder.appendChild(K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate the view' }));

  /* ------------------------------------------------------------ colours (re-read on theme change) */
  var COL = {};
  function readColors() {
    var c = K.colors(el);
    COL = c;
    COL.lap = [null, c.series[0], c.series[1]];      // lap 1 / lap 2 (also solid / dashed)
    COL.trR = c.series[2];                            // Tr R   (SO(3), spin 1)
    COL.trU = c.series[6];                            // Tr U   (SU(2), spin ½)
    COL.tint = [c.series[4], c.series[3], c.series[5]];   // faces ⟂ x', y', z'
  }
  readColors();

  /* ------------------------------------------------------------ canvas primitives */
  function seg(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function poly(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i].x, pts[i].y); else ctx.moveTo(pts[i].x, pts[i].y); }
  }
  function head(ctx, x0, y0, x1, y1, size, color) {
    var a = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - size * Math.cos(a - 0.4), y1 - size * Math.sin(a - 0.4));
    ctx.lineTo(x1 - size * Math.cos(a + 0.4), y1 - size * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function dot(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
    ctx.setLineDash([]); ctx.lineWidth = 2; ctx.strokeStyle = COL.surface; ctx.stroke();
  }
  function ring(ctx, x, y, r, stroke) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = COL.surface; ctx.fill();
    ctx.setLineDash([]); ctx.lineWidth = 2.5; ctx.strokeStyle = stroke; ctx.stroke();
  }
  function square(ctx, x, y, s, stroke) {
    ctx.setLineDash([]); ctx.fillStyle = COL.surface; ctx.fillRect(x - s, y - s, 2 * s, 2 * s);
    ctx.lineWidth = 1.6; ctx.strokeStyle = stroke; ctx.strokeRect(x - s, y - s, 2 * s, 2 * s);
  }
  var LABEL_BG = { background: 'var(--chart-surface)', padding: '0 3px', borderRadius: '4px', lineHeight: '1.25' };
  var BADGE = {
    transform: 'translate(-100%, 0)', padding: '2px 8px', borderRadius: '7px', fontSize: '.78rem', fontWeight: '600',
    background: 'var(--accent-soft)', border: '1px solid var(--accent-line)', color: 'var(--chart-ink)'
  };

  /* ------------------------------------------------------------ panel A: the body */
  // default view chosen so that the plane of rotation is seen at a good angle for all three preset axes
  var cam = { yaw: -1.0, pitch: -0.5, dist: 9, scale: 80, cx: 0, cy: 0 };
  var CAM0 = { yaw: cam.yaw, pitch: cam.pitch };
  var HB = [0.95, 0.62, 0.34];          // half-extents of the (deliberately asymmetric) body
  var CORNER = [HB[0], -HB[1], HB[2]];  // body-fixed marked corner (far from all three preset axes), leaves the trail
  var AX_L = 1.62;                      // half-length of the drawn rotation axis
  var FACES = [];
  (function () {
    for (var k = 0; k < 3; k++) for (var s = 1; s >= -1; s -= 2) {
      var a = (k + 1) % 3, b = (k + 2) % 3, pts = [];
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (q) {
        var v = [0, 0, 0]; v[k] = s * HB[k]; v[a] = q[0] * HB[a]; v[b] = q[1] * HB[b]; pts.push(v);
      });
      var nn = [0, 0, 0]; nn[k] = s;
      FACES.push({ k: k, s: s, pts: pts, n: nn, c: [nn[0] * HB[0], nn[1] * HB[1], nn[2] * HB[2]] });
    }
  })();
  var LIGHT = K.vec.unit([-0.42, 0.62, 0.66]);   // (right, up, toward viewer)

  // trail of the marked corner, R(φ)·corner for φ ∈ [0, 2π]; R(φ) again from U(φ) via the trace formula
  var TRAIL_N = 192, trail = { axis: null, pts: [] };
  function ensureTrail() {
    if (trail.axis === st.axis) return;
    trail.axis = st.axis; trail.pts = [];
    for (var i = 0; i <= TRAIL_N; i++) trail.pts.push(K.m3.apply(Rof(Uof(S.n, TAU * i / TRAIL_N)), CORNER));
  }
  function trailUpTo(phiEnd, endPt) {
    var out = [];
    for (var i = 0; i <= TRAIL_N; i++) { if (TAU * i / TRAIL_N >= phiEnd - 1e-9) break; out.push(trail.pts[i]); }
    out.push(endPt);
    return out;
  }

  var small = { fontSize: '.74rem', color: 'var(--chart-ink-2)' };
  var LA = {
    n: label(PA.layer, '$\\hat n$', Object.assign({ fontSize: '.92rem', fontWeight: '700' }, LABEL_BG)),
    b: [label(PA.layer, "$x'$", LABEL_BG), label(PA.layer, "$y'$", LABEL_BG), label(PA.layer, "$z'$", LABEL_BG)],
    t: [label(PA.layer, '$x$', small), label(PA.layer, '$y$', small), label(PA.layer, '$z$', small)],
    badge: label(PA.layer, '$R(\\theta)=\\one$', BADGE)
  };

  function drawA() {
    var cv = PA.cv, ctx = cv.ctx, w = cv.w, h = cv.h;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    cam.cx = w / 2; cam.cy = h / 2 + 8; cam.scale = Math.min(w, h) * 0.25;
    var R = S.R, n = S.n, dark = COL.dark;
    var cyw = Math.cos(cam.yaw), syw = Math.sin(cam.yaw), cpt = Math.cos(cam.pitch), spt = Math.sin(cam.pitch);
    var D = [cpt * syw, cpt * cyw, spt];                  // unit vector pointing away from the viewer
    var E = K.vec.scale(D, -cam.dist);                    // eye position (perspective centre)
    function P(v) { return K.project(v, cam); }
    function dep(v) { return D[0] * v[0] + D[1] * v[1] + D[2] * v[2]; }
    function Wd(v) { return K.m3.apply(R, v); }
    var back = [], front = [];

    // fixed space frame (small tripod, top-left)
    var O = { x: 34, y: 40 };
    ['x', 'y', 'z'].forEach(function (_, k) {
      var e = [0, 0, 0]; e[k] = 1;
      var x1 = cyw * e[0] - syw * e[1], up = -spt * (syw * e[0] + cyw * e[1]) + cpt * e[2];
      var ex = O.x + 20 * x1, ey = O.y - 20 * up;
      ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.3; ctx.setLineDash([]);
      seg(ctx, O.x, O.y, ex, ey);
      head(ctx, O.x, O.y, ex, ey, 5, COL.ink2);
      LA.t[k].place(O.x + 31 * x1, O.y - 31 * up);
    });

    // rotation axis n̂ (only the parts outside the body; R n̂ = n̂, so the exit point is the same in both frames)
    var te = Infinity;
    for (var k = 0; k < 3; k++) if (Math.abs(n[k]) > 1e-9) te = Math.min(te, HB[k] / Math.abs(n[k]));
    [1, -1].forEach(function (sg) {
      var a = K.vec.scale(n, sg * te), b = K.vec.scale(n, sg * AX_L);
      var mid = K.vec.scale(n, sg * (te + AX_L) / 2);
      (dep(mid) > 0 ? back : front).push(function () {
        var pa = P(a), pb = P(b);
        ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.7; ctx.setLineDash(sg > 0 ? [] : [5, 4]);
        seg(ctx, pa.x, pa.y, pb.x, pb.y); ctx.setLineDash([]);
        if (sg > 0) {
          head(ctx, pa.x, pa.y, pb.x, pb.y, 9, COL.ink);
          // right-handed sense of positive rotation about n̂
          var u = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : K.vec.unit(K.vec.cross(n, [0, 0, 1]));
          var v = K.vec.cross(n, u), c0 = K.vec.scale(n, AX_L - 0.36), pts = [];
          for (var i = 0; i <= 28; i++) {
            var ph = 0.2 * PI + 1.5 * PI * i / 28;
            pts.push(P(K.vec.add(c0, K.vec.add(K.vec.scale(u, 0.17 * Math.cos(ph)), K.vec.scale(v, 0.17 * Math.sin(ph))))));
          }
          ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.3; poly(ctx, pts); ctx.stroke();
          head(ctx, pts[pts.length - 2].x, pts[pts.length - 2].y, pts[pts.length - 1].x, pts[pts.length - 1].y, 6, COL.ink2);
        }
      });
    });
    LA.n.place(P(K.vec.scale(n, AX_L + 0.2)).x, P(K.vec.scale(n, AX_L + 0.2)).y);

    // trail of the marked corner: lap 1 solid, lap 2 dashed (geometrically the same circle)
    ensureTrail();
    var cur = Wd(CORNER);
    function pushTrail(pts, color, dash) {
      var run = [pts[0]], side = null;
      function flush() {
        if (run.length < 2) return;
        var r = run.slice();
        (side ? back : front).push(function () {
          ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.setLineDash(dash);
          poly(ctx, r.map(P)); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      for (var i = 1; i < pts.length; i++) {
        var isBack = dep(K.vec.scale(K.vec.add(pts[i - 1], pts[i]), 0.5)) > 0;
        if (side === null) side = isBack;
        if (isBack !== side) { flush(); run = [pts[i - 1]]; side = isBack; }
        run.push(pts[i]);
      }
      flush();
    }
    if (st.th > 1e-6) pushTrail(trailUpTo(Math.min(st.th, TAU), st.th <= TAU ? cur : CORNER), COL.lap[1], []);
    if (st.th > TAU + 1e-6) pushTrail(trailUpTo(st.th - TAU, cur), COL.lap[2], [7, 6]);
    (dep(cur) > 0 ? back : front).push(function () { var p = P(cur); dot(ctx, p.x, p.y, 5.5, COL.lap[S.lap]); });

    // body axes x', y', z' (= columns of R)
    var axisLab = [];
    for (k = 0; k < 3; k++) (function (k) {
      var e = [0, 0, 0]; e[k] = 1;
      var base = Wd(K.vec.scale(e, HB[k])), tip = Wd(K.vec.scale(e, HB[k] + 0.5)), lab = Wd(K.vec.scale(e, HB[k] + 0.68));
      var faceVisible = K.vec.dot(K.vec.sub(E, base), Wd(e)) > 0;
      var colr = mixc(COL.tint[k], COL.ink, dark ? 0.15 : 0.32);
      (faceVisible ? front : back).push(function () {
        var p0 = P(base), p1 = P(tip);
        ctx.strokeStyle = colr; ctx.lineWidth = 2.2; ctx.setLineDash([]);
        seg(ctx, p0.x, p0.y, p1.x, p1.y); head(ctx, p0.x, p0.y, p1.x, p1.y, 8, colr);
      });
      var pl = P(lab);
      if (Math.abs(K.vec.dot(Wd(e), n)) > 0.97) {      // body axis along n̂: push its label sideways, off the axis
        var p0 = P([0, 0, 0]), pn = P(n), dl = Math.hypot(pn.x - p0.x, pn.y - p0.y) || 1;
        var px = -(pn.y - p0.y) / dl, py = (pn.x - p0.x) / dl;
        if (px < 0) { px = -px; py = -py; }
        pl = { x: pl.x + 16 * px, y: pl.y + 16 * py };
      }
      axisLab.push({ k: k, pl: pl, front: faceVisible });
    })(k);

    // faces (back-face culling with the true eye point; a convex body needs no further sorting)
    var vis = [];
    FACES.forEach(function (F) {
      var cw = Wd(F.c), nw = Wd(F.n);
      if (K.vec.dot(K.vec.sub(E, cw), nw) <= 0) return;
      var nc = [cyw * nw[0] - syw * nw[1], -spt * (syw * nw[0] + cyw * nw[1]) + cpt * nw[2], -dep(nw)];
      var lum = 0.5 + 0.5 * Math.max(0, K.vec.dot(nc, LIGHT));
      vis.push({ F: F, d: dep(cw), lum: lum, pts: F.pts.map(function (v) { return P(Wd(v)); }) });
    });
    vis.sort(function (a, b) { return b.d - a.d; });
    // labels of body axes behind the body: dimmed, and hidden where the body covers them
    function inPoly(p, pts) {
      var sgn = 0;
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length], c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        if (Math.abs(c) < 1e-9) continue;
        if (!sgn) sgn = c > 0 ? 1 : -1; else if ((c > 0 ? 1 : -1) !== sgn) return false;
      }
      return true;
    }
    axisLab.forEach(function (a) {
      var covered = !a.front && vis.some(function (V) { return inPoly(a.pl, V.pts); });
      LA.b[a.k].show(!covered).place(a.pl.x, a.pl.y);
      LA.b[a.k].el.style.opacity = a.front ? '1' : '0.5';
      LA.b[a.k].el.style.background = a.front ? 'var(--chart-surface)' : 'transparent';
    });

    back.forEach(function (f) { f(); });
    vis.forEach(function (V) {
      var base = mixc(COL.surface, COL.tint[V.F.k], V.F.s > 0 ? (dark ? 0.62 : 0.5) : (dark ? 0.4 : 0.28));
      ctx.fillStyle = mixc(base, '#000000', (1 - V.lum) * (dark ? 0.55 : 0.3));
      poly(ctx, V.pts); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(COL.ink, dark ? 0.55 : 0.6); ctx.lineWidth = 1.1; ctx.setLineDash([]); ctx.stroke();
    });
    // ghost of the starting orientation (θ = 0): visible faces of the unrotated body, dashed
    ctx.strokeStyle = rgba(COL.ink, dark ? 0.55 : 0.5); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    FACES.forEach(function (F) {
      if (K.vec.dot(K.vec.sub(E, F.c), F.n) <= 0) return;
      poly(ctx, F.pts.map(P)); ctx.closePath(); ctx.stroke();
    });
    ctx.setLineDash([]);
    front.forEach(function (f) { f(); });

    var sp = special();
    LA.badge.show(!!sp).place(w - 10, 10);
  }

  /* ------------------------------------------------------------ panels B and C: unit circles */
  /** badge in the top-right corner; on small panels in the (always empty) bottom-right corner */
  function placeBadge(b, cv, on) {
    b.show(on);
    if (!on) return;
    var small = cv.w < 250;
    b.el.style.transform = small ? 'translate(-50%,-100%)' : 'translate(-100%,0)';
    if (small) b.place(cv.w / 2, cv.h - 5); else b.place(cv.w - 8, 10);
  }
  function circleGeom(cv) {
    var w = cv.w, h = cv.h, small = w < 250;                 // small panels keep a strip at the bottom for the badge
    var r = small ? Math.min(w * 0.28, (h - 30) * 0.34) : Math.min(w * 0.31, h * 0.33), oy = small ? h / 2 - 8 : h / 2 + 4;
    return { w: w, h: h, r: r, ox: w / 2, oy: oy, small: small, X: function (a) { return w / 2 + r * a; }, Y: function (b) { return oy - r * b; } };
  }
  function drawAxes(ctx, G, ext) {
    ctx.strokeStyle = COL.axis; ctx.lineWidth = 1; ctx.setLineDash([]);
    seg(ctx, G.X(-ext), G.Y(0), G.X(ext), G.Y(0));
    seg(ctx, G.X(0), G.Y(-ext), G.X(0), G.Y(ext));
    head(ctx, G.X(0), G.Y(0), G.X(ext), G.Y(0), 6, COL.axis);
    head(ctx, G.X(0), G.Y(0), G.X(0), G.Y(ext), 6, COL.axis);
    ctx.strokeStyle = rgba(COL.ink2, 0.45); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(G.ox, G.oy, G.r, 0, TAU); ctx.stroke();
  }
  /** lap-coloured path along the unit circle, canvas angle ψ = θ/2 (clockwise on screen = (cos ψ, −sin ψ)). */
  function drawLapArcs(ctx, G, rad) {
    var th = st.th;
    ctx.lineCap = 'round';
    if (th > 1e-6) {
      ctx.strokeStyle = COL.lap[1]; ctx.lineWidth = 3; ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(G.ox, G.oy, rad, 0, Math.min(th, TAU) / 2); ctx.stroke();
    }
    if (th > TAU + 1e-6) {
      ctx.strokeStyle = COL.lap[2]; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(G.ox, G.oy, rad, PI, th / 2); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  function radialTicks(ctx, G, n, len, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([]);
    for (var i = 0; i < n; i++) {
      var a = TAU * i / n, c = Math.cos(a), s = Math.sin(a);
      seg(ctx, G.ox + G.r * c, G.oy + G.r * s, G.ox + (G.r + len) * c, G.oy + (G.r + len) * s);
    }
  }

  var LB = {
    p1: label(PB.layer, '$+\\one$', LABEL_BG), m1: label(PB.layer, '$-\\one$', LABEL_BG),
    a0: label(PB.layer, '$a_0$', small), an: label(PB.layer, '$\\boldsymbol a\\cdot\\hat n$', small),
    tpi: label(PB.layer, '$\\theta=\\pi$', small), t3pi: label(PB.layer, '$\\theta=3\\pi$', small),
    U: label(PB.layer, '$U$', Object.assign({ fontWeight: '700' }, LABEL_BG)),
    mU: label(PB.layer, '$-U$', Object.assign({ fontWeight: '700' }, LABEL_BG)),
    badge: label(PB.layer, '', BADGE)
  };
  var BADGE_B = { id: '$U=+\\one$', minus: '$U(2\\pi)=-\\one$', back: '$U(4\\pi)=+\\one$' };
  var badgeBkey = null;

  function drawB() {
    var cv = PB.cv, ctx = cv.ctx;
    if (!cv.w) return;
    ctx.clearRect(0, 0, cv.w, cv.h);
    var G = circleGeom(cv), ext = 1.24;
    drawAxes(ctx, G, ext);
    radialTicks(ctx, G, 4, 5, COL.ink2);
    drawLapArcs(ctx, G, G.r);
    var psi = st.th / 2, ux = G.ox + G.r * Math.cos(psi), uy = G.oy + G.r * Math.sin(psi);
    var vx = 2 * G.ox - ux, vy = 2 * G.oy - uy;            // −U, the antipode = U(θ ± 2π)
    ctx.strokeStyle = rgba(COL.ink2, 0.85); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    seg(ctx, ux, uy, vx, vy); ctx.setLineDash([]);
    square(ctx, G.X(1), G.Y(0), 4.5, COL.ink);
    square(ctx, G.X(-1), G.Y(0), 4.5, COL.ink);
    ring(ctx, vx, vy, 6, COL.lap[S.lap === 1 ? 2 : 1]);
    dot(ctx, ux, uy, 6.5, COL.lap[S.lap]);
    // labels (the static ones keep clear of the circle, which the moving dots run along)
    if (G.X(ext) + 19 < cv.w) LB.a0.place(G.X(ext) + 10, G.Y(0) - 7); else LB.a0.place(G.X(ext) - 4, G.Y(0) - 13);
    LB.an.place(G.X(0) + 30, G.Y(ext) - 6);
    LB.p1.el.style.fontSize = LB.m1.el.style.fontSize = G.small ? '.74rem' : '';
    LB.p1.place(Math.min(G.X(1) + 19, cv.w - 11), G.Y(0) + 15);
    LB.m1.place(Math.max(G.X(-1) - 19, 11), G.Y(0) + 15);
    LB.tpi.show(!G.small).place(G.X(0) + 30, G.Y(-ext) + 6);
    LB.t3pi.show(!G.small).place(G.X(0) - 34, G.Y(ext) - 6);
    var c = Math.cos(psi), s = Math.sin(psi);
    LB.U.place(ux - 24 * c, uy - 24 * s);
    LB.mU.place(vx + 26 * c, vy + 26 * s);
    var sp = special();
    if (sp !== badgeBkey) { badgeBkey = sp; if (sp) LB.badge.html(BADGE_B[sp]); }
    placeBadge(LB.badge, cv, !!sp);
  }

  var LC = {
    re: label(PC.layer, '$\\mathrm{Re}$', small), im: label(PC.layer, '$\\mathrm{Im}$', small),
    up: label(PC.layer, '$\\uparrow$', Object.assign({ fontWeight: '700' }, LABEL_BG)),
    dn: label(PC.layer, '$\\downarrow$', Object.assign({ color: 'var(--chart-ink-2)' }, LABEL_BG)),
    ang: label(PC.layer, '$-\\theta/2$', small),
    badge: label(PC.layer, '', BADGE)
  };
  var BADGE_C = { id: 'phase $+1$', minus: 'phase $-1$', back: 'phase $+1$' };
  var badgeCkey = null;

  function drawC() {
    var cv = PC.cv, ctx = cv.ctx;
    if (!cv.w) return;
    ctx.clearRect(0, 0, cv.w, cv.h);
    var G = circleGeom(cv), ext = 1.24;
    drawAxes(ctx, G, ext);
    radialTicks(ctx, G, 24, 3.5, rgba(COL.ink2, 0.7));
    radialTicks(ctx, G, 4, 6, COL.ink2);
    drawLapArcs(ctx, G, G.r);
    // ±1 on the canvas, underneath the moving hands and dots (an HTML label would cover a dot passing by)
    ctx.fillStyle = COL.ink; ctx.font = '13px KaTeX_Main, "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('+1', G.X(1) - 15, G.Y(0) + 13);
    ctx.fillText('−1', G.X(-1) + 15, G.Y(0) + 13);
    var pu = S.pu, pd = S.pd;            // computed ⟨↑|U|↑⟩ and ⟨↓|U|↓⟩
    var ux = G.X(pu[0]), uy = G.Y(pu[1]), dx = G.X(pd[0]), dy = G.Y(pd[1]);
    // ↓ hand (dashed)
    ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    seg(ctx, G.ox, G.oy, dx, dy); ctx.setLineDash([]);
    ring(ctx, dx, dy, 4.5, COL.ink2);
    // phase angle arc −θ/2 (inner)
    var ra = G.r * 0.28;
    if (st.th > 1e-6) {
      ctx.strokeStyle = rgba(COL.ink, 0.75); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(G.ox, G.oy, ra, 0, st.th / 2); ctx.stroke();
    }
    // ↑ hand
    ctx.strokeStyle = COL.lap[S.lap]; ctx.lineWidth = 2.6;
    seg(ctx, G.ox, G.oy, ux, uy);
    dot(ctx, G.ox, G.oy, 3, COL.ink);
    square(ctx, G.X(1), G.Y(0), 3.5, COL.ink);
    square(ctx, G.X(-1), G.Y(0), 3.5, COL.ink);
    dot(ctx, ux, uy, 6.5, COL.lap[S.lap]);
    // ↑ sits at canvas angle ψ = θ/2 (clockwise), ↓ at −ψ (its mirror image in the real axis). Each label sits 16 px
    // radially outside its point and 9 px further away from the real axis, so the two never cross (where the points
    // meet, at θ = 0, 2π, 4π, ↑ is below and ↓ above in lap 1, the other way round in lap 2).
    var psi = st.th / 2, sgn = Math.sin(psi) > 1e-9 ? 1 : Math.sin(psi) < -1e-9 ? -1 : (S.lap === 1 ? 1 : -1);
    function inCanvas(p) { return [K.clamp(p[0], 8, cv.w - 8), K.clamp(p[1], 10, cv.h - 10)]; }
    var upP = inCanvas([ux + 16 * Math.cos(psi), uy + 16 * Math.sin(psi) + 9 * sgn]);
    var dnP = inCanvas([dx + 16 * Math.cos(psi), dy - 16 * Math.sin(psi) - 9 * sgn]);
    LC.up.place(upP[0], upP[1]);
    LC.dn.place(dnP[0], dnP[1]);
    // axis names beyond the arrow tips, moved elsewhere when a moving ↑/↓ label comes close
    function clear(c) { return Math.min(Math.hypot(c[0] - upP[0], c[1] - upP[1]), Math.hypot(c[0] - dnP[0], c[1] - dnP[1])); }
    function pick(cands) { for (var i = 0; i < cands.length; i++) if (clear(cands[i]) >= 24) return cands[i]; return cands.reduce(function (a, b) { return clear(b) > clear(a) + 0.5 ? b : a; }); }
    var reC = [[G.X(ext) - 2, G.Y(0) - 22], [G.X(ext) - 2, G.Y(0) + 22], [G.X(ext) - 2, G.Y(0) - 34], [G.X(ext) - 2, G.Y(0) + 34],
      [G.X(-ext) + 9, G.Y(0) - 16]];                      // last resort on small panels: above the left end of the axis
    if (G.X(ext) + 21 < cv.w) reC.unshift([G.X(ext) + 13, G.Y(0)]);
    var reP = pick(reC), imP = pick([[G.X(0) + 18, G.Y(ext) - 4], [G.X(0) - 18, G.Y(ext) - 4]]);
    LC.re.place(reP[0], reP[1]);
    LC.im.place(imP[0], imP[1]);
    var mid = K.clamp(st.th / 4, 0.2 * PI, 0.3 * PI);    // beside the arc, in the lower-right quadrant, clear of the '+1' label
    LC.ang.show(st.th > 0.5 && G.r > 70).place(G.ox + (ra + 24) * Math.cos(mid), G.oy + (ra + 12) * Math.sin(mid));
    var sp = special();
    if (sp !== badgeCkey) { badgeCkey = sp; if (sp) LC.badge.html(BADGE_C[sp]); }
    placeBadge(LC.badge, cv, !!sp);
  }

  /* ------------------------------------------------------------ strip: characters vs θ */
  var stripBox = K.el('div', { style: { position: 'relative', marginTop: '14px' } });
  f.stage.appendChild(stripBox);
  stripBox.appendChild(K.el('div', {
    html: K.rich('<b>Characters</b> · $\\Tr R(\\theta)=1+2\\cos\\theta$ has period $2\\pi$; $\\;\\Tr U(\\theta)=2\\cos\\tfrac{\\theta}{2}$ has period $4\\pi$'),
    style: { fontSize: '.76rem', lineHeight: '1.35', color: 'var(--chart-ink-2)', padding: '0 2px 2px' }
  }));
  var PI_TEX = ['0', '\\pi', '2\\pi', '3\\pi', '4\\pi'];
  var xt = [0, PI, TAU, 3 * PI, FOUR];
  [0.5, 1.5, 2.5, 3.5].forEach(function (k) { xt.push({ v: k * PI, minor: true }); });
  var CH = K.chart(stripBox, {
    height: 180, margin: { t: 12, r: 16, b: 42, l: 46 },
    x: { min: 0, max: FOUR, ticks: xt, label: 'rotation angle $\\theta$', format: function (v) { return K.tex(PI_TEX[Math.round(v / PI)] || ''); } },
    y: { min: -2.7, max: 3.9, ticks: [-2, -1, 0, 1, 2, 3], label: 'trace', format: function (v) { return v < 0 ? '−' + (-v) : String(v); } },
    ariaLabel: 'Traces of R and U as functions of the rotation angle',
    onResize: function () { drawStrip(); }
  });
  CH.svg.style.touchAction = 'pan-y';
  var g = {
    lap1: K.svg('rect', {}, CH.plot), lap2: K.svg('rect', {}, CH.plot),
    zero: K.svg('line', { 'stroke-width': 1 }, CH.plot),
    trR: K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, CH.plot),
    trU: K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, CH.plot),
    hover: K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' }, CH.overlay),
    cur: K.svg('line', { 'stroke-width': 1.5 }, CH.overlay),
    spec: [], dR: K.svg('circle', { r: 5, 'stroke-width': 2 }, CH.overlay), dU: K.svg('circle', { r: 5, 'stroke-width': 2 }, CH.overlay)
  };
  [[0, 3], [TAU, 3], [FOUR, 3], [0, 2], [TAU, -2], [FOUR, 2]].forEach(function (p) {
    g.spec.push({ p: p, n: K.svg('circle', { r: 4, 'stroke-width': 1.5 }, CH.overlay) });
  });
  var stripLabels = [];
  var stripTip = K.tooltip(stripBox);
  function trR(t) { return 1 + 2 * Math.cos(t); }
  function trU(t) { return 2 * Math.cos(t / 2); }
  function drawStrip() {
    var c = COL;
    K.attrs(g.lap1, { x: CH.x(0), y: CH.y(3.9), width: CH.x(TAU) - CH.x(0), height: CH.y(-2.7) - CH.y(3.9), fill: rgba(c.lap[1], c.dark ? 0.1 : 0.07) });
    K.attrs(g.lap2, { x: CH.x(TAU), y: CH.y(3.9), width: CH.x(FOUR) - CH.x(TAU), height: CH.y(-2.7) - CH.y(3.9), fill: rgba(c.lap[2], c.dark ? 0.1 : 0.07) });
    K.attrs(g.zero, { x1: CH.x(0), x2: CH.x(FOUR), y1: CH.y(0), y2: CH.y(0), stroke: c.axis });
    var ts = K.linspace(0, FOUR, 400);
    K.attrs(g.trR, { d: K.path(ts.map(function (t) { return [t, trR(t)]; }), CH.x, CH.y), stroke: c.trR });
    K.attrs(g.trU, { d: K.path(ts.map(function (t) { return [t, trU(t)]; }), CH.x, CH.y), stroke: c.trU });
    g.spec.forEach(function (s) { K.attrs(s.n, { cx: CH.x(s.p[0]), cy: CH.y(s.p[1]), fill: c.surface, stroke: c.ink }); });
    K.attrs(g.hover, { stroke: c.ink2 });
    stripLabels.forEach(function (n) { n.remove(); });
    stripLabels = [
      CH.label('lap 1', PI, 3.55, { fontSize: '.72rem', color: 'var(--chart-ink-2)' }),
      CH.label('lap 2', 3 * PI, 3.55, { fontSize: '.72rem', color: 'var(--chart-ink-2)' }),
      CH.label('$\\Tr R$', PI, -1.6, { fontSize: '.78rem', color: c.trR, fontWeight: '700' }),
      CH.label('$\\Tr U$', PI, 0.55, { fontSize: '.78rem', color: c.trU, fontWeight: '700' }),
    ];
    if (CH.iw > 480) stripLabels.push(
      CH.label('$R=\\one$', TAU + 0.62, 3.25, { fontSize: '.74rem' }),
      CH.label('$U=-\\one$', TAU + 0.9, -2.38, { fontSize: '.74rem' }),
      CH.label('$U=+\\one$', FOUR - 0.72, 1.3, { fontSize: '.74rem' }));
    drawStripMarker();
  }
  function drawStripMarker() {
    var t = st.th, c = COL;
    K.attrs(g.cur, { x1: CH.x(t), x2: CH.x(t), y1: CH.y(3.9), y2: CH.y(-2.7), stroke: c.ink });
    K.attrs(g.dR, { cx: CH.x(t), cy: CH.y(trR(t)), fill: c.trR, stroke: c.surface });
    K.attrs(g.dU, { cx: CH.x(t), cy: CH.y(trU(t)), fill: c.trU, stroke: c.surface });
  }
  /* Scrubbing the strip. Mouse/pen: press and drag. Touch: the stage lets vertical swipes scroll the page
     (touch-action: pan-y), so a finger only sets θ once the gesture is clearly horizontal, or on a tap. */
  var scrub = false, touch = null;
  function thetaAt(e) { var r = CH.svg.getBoundingClientRect(); return K.clamp(CH.xInv(e.clientX - r.left), 0, FOUR); }
  function startScrub(e) {
    scrub = true; try { CH.svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    stopPlay(); setTheta(thetaAt(e));
  }
  function showStripTip(t, isTouch) {
    K.attrs(g.hover, { x1: CH.x(t), x2: CH.x(t), y1: CH.y(3.9), y2: CH.y(-2.7), visibility: 'visible' });
    stripTip.show(K.tex('\\theta=' + (t / PI).toFixed(3) + '\\pi') + '<br>' + K.tex('\\Tr R=' + trR(t).toFixed(3)) +
      '<br>' + K.tex('\\Tr U=' + trU(t).toFixed(3)) + '<br><span style="color:var(--chart-ink-2)">' + (isTouch ? 'drag sideways to set θ' : 'click or drag to set θ') + '</span>', CH.x(t), CH.y(3.2));
  }
  function hideStripTip() { stripTip.hide(); K.attrs(g.hover, { visibility: 'hidden' }); }
  CH.svg.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') { touch = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    startScrub(e);
  });
  CH.svg.addEventListener('pointermove', function (e) {
    var isTouch = e.pointerType === 'touch';
    if (isTouch && !scrub) {
      if (!touch || e.pointerId !== touch.id) return;
      var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { touch = null; startScrub(e); }
      else { if (Math.abs(dy) > 8) touch = null; return; }        // vertical: leave it to the page scroll
    }
    var t = thetaAt(e);
    if (scrub) setTheta(t);
    showStripTip(t, isTouch);
  });
  CH.svg.addEventListener('pointerup', function (e) {
    if (touch && e.pointerId === touch.id) { stopPlay(); setTheta(thetaAt(e)); }   // a tap
    touch = null; scrub = false;
  });
  CH.svg.addEventListener('pointercancel', function () { touch = null; scrub = false; hideStripTip(); });
  CH.svg.addEventListener('pointerleave', hideStripTip);

  /* ------------------------------------------------------------ controls and readouts */
  var panel = f.panel;
  Object.assign(panel.style, { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(258px, 1fr))', gap: '16px 30px', alignItems: 'start' });
  function column() { var c = K.el('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '0' } }); panel.appendChild(c); return c; }
  var colCtl = column(), colMat = column(), colChk = column();

  if (opts.track === 'explorer') {
    colCtl.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Press <b>Play</b>. Watch the body in A come back after one full turn — while the point in B and the phase in C need <b>two</b> turns.') }));
  }
  var segAxis = K.segmented({
    parent: colCtl, label: 'Rotation axis', value: st.axis,
    options: [{ value: 'z', label: '$\\hat z$' }, { value: 'x', label: '$\\hat x$' }, { value: 'd', label: '$(1,1,1)/\\sqrt3$' }],
    onChange: function (v) { st.axis = v; update(); }
  });
  function fmtTheta(v) { return (v / PI).toFixed(3) + 'π <span style="opacity:.7">(' + Math.round(v * 180 / PI) + '°)</span>'; }
  var thSlider = K.slider({
    parent: colCtl, label: 'Rotation angle $\\theta$', min: 0, max: FOUR, step: 0.001, value: st.th, format: fmtTheta,
    onInput: function (v) { stopPlay(); var t = snap(v); if (t !== v) thSlider.set(t, true); st.th = t; update(); }
  });
  var btns = K.el('div', { class: 'vk-btns' });
  colCtl.appendChild(btns);
  var playBtn = K.button({ parent: btns, label: 'Play', primary: true, onClick: function () { if (st.playing) stopPlay(); else startPlay(); } });
  K.button({ parent: btns, label: '$\\theta=2\\pi$', title: 'Jump to one full turn', onClick: function () { stopPlay(); setTheta(TAU); } });
  K.button({ parent: btns, label: '$\\theta=4\\pi$', title: 'Jump to two full turns', onClick: function () { stopPlay(); setTheta(FOUR); } });
  K.button({ parent: btns, label: 'Reset', onClick: reset });

  function matrixWidget(parent, lhsTex, rows, cols, minW) {
    var wrap = K.el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } });
    wrap.appendChild(K.el('div', { html: K.tex(lhsTex), style: { fontSize: '.9rem' } }));
    var box = K.el('div', { class: 'vk-matrix', style: { position: 'relative', display: 'inline-grid', gridTemplateColumns: 'repeat(' + cols + ', auto)', columnGap: '14px', rowGap: '3px', padding: '4px 11px', fontSize: '.8rem', lineHeight: '1.3', color: 'var(--chart-ink)' } });
    var br = { position: 'absolute', top: '0', bottom: '0', width: '7px', borderStyle: 'solid', borderColor: 'var(--chart-ink-2)', borderWidth: '0' };
    box.appendChild(K.el('span', { style: Object.assign({}, br, { left: '0', borderLeftWidth: '1.5px', borderRadius: '50% 0 0 50% / 50% 0 0 50%' }) }));
    box.appendChild(K.el('span', { style: Object.assign({}, br, { right: '0', borderRightWidth: '1.5px', borderRadius: '0 50% 50% 0 / 0 50% 50% 0' }) }));
    var cells = [];
    for (var i = 0; i < rows * cols; i++) {
      var c = K.el('span', { style: { textAlign: 'right', minWidth: minW, whiteSpace: 'nowrap' } });
      box.appendChild(c); cells.push(c);
    }
    wrap.appendChild(box);
    parent.appendChild(wrap);
    return { el: wrap, set: function (texts) { texts.forEach(function (t, i) { if (cells[i].textContent !== t) cells[i].textContent = t; }); } };
  }
  function f3(v) { if (Math.abs(v) < 5e-4) return '0'; return v.toFixed(3).replace('-', '−'); }
  function fc(z) {
    var zr = Math.abs(z[0]) < 5e-4, zi = Math.abs(z[1]) < 5e-4;
    if (zr && zi) return '0';
    if (zi) return f3(z[0]);
    if (zr) return f3(z[1]) + 'i';
    return f3(z[0]) + (z[1] < 0 ? ' − ' : ' + ') + Math.abs(z[1]).toFixed(3) + 'i';
  }
  var gU = K.group(colMat, 'Spin-½ rotation');
  var matU = matrixWidget(gU, 'U(\\theta)=', 2, 2, '11ch');
  gU.appendChild(K.el('div', { class: 'vk-note', html: K.rich('$U=\\cos\\tfrac\\theta2\\,\\one-\\ii\\sin\\tfrac\\theta2\\,\\hat n\\cdot\\boldsymbol\\sigma=a_0\\one+\\ii\\,\\boldsymbol a\\cdot\\boldsymbol\\sigma$') }));
  var gR = K.group(colMat, 'Rotation it induces');
  var matR = matrixWidget(gR, 'R(\\theta)=', 3, 3, '5.2ch');
  gR.appendChild(K.el('div', { class: 'vk-note', html: K.rich('$R_{ij}=\\tfrac12\\Tr(\\sigma_iU\\sigma_jU^\\dagger)$, computed from the matrix $U$ above. Its columns are the body axes $x\',y\',z\'$ in space.') }));

  var gC = K.group(colChk, 'Checks');
  var ro = K.readout({
    parent: gC, rows: [
      { key: '$\\Tr U=2\\cos\\tfrac\\theta2$', id: 'trU' },
      { key: '$\\Tr R=1+2\\cos\\theta$', id: 'trR' },
      { key: '$\\langle\\uparrow_{\\hat n}|U|\\uparrow_{\\hat n}\\rangle$', id: 'pu' },
      { key: '$R[-U]$ vs $R[U]$', id: 'neg' },
      { key: 'trace formula vs Rodrigues', id: 'rod' }
    ]
  });
  var stmt = K.el('div', { style: { padding: '8px 10px', borderRadius: '9px', border: '1px solid var(--accent-line)', background: 'var(--accent-soft)', fontSize: '.84rem', lineHeight: '1.45' } });
  colChk.appendChild(stmt);
  var legendHost = K.el('div');
  colChk.appendChild(legendHost);
  /** Legend with TeX labels (local: the toolkit legend's `span` flex rule would also hit KaTeX's spans). */
  function legendEl(items) {
    var SWS = 'display:inline-block;flex:none;width:22px;height:8px';
    var wrap = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', lineHeight: '1.3' } });
    items.forEach(function (it) {
      var sw = '<svg width="22" height="8" style="' + SWS + '" aria-hidden="true"><line x1="2" y1="4" x2="20" y2="4" stroke="' + it.color +
        '" stroke-width="2.6" stroke-linecap="round"' + (it.dash ? ' stroke-dasharray="5 4"' : '') + '/></svg>';
      wrap.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' }, html: sw + '<div>' + K.rich(it.label) + '</div>' }));
    });
    return wrap;
  }
  function buildLegend() {
    legendHost.innerHTML = '';
    legendHost.appendChild(legendEl([
      { label: 'lap 1: $0\\le\\theta\\le2\\pi$', color: COL.lap[1] },
      { label: 'lap 2: $2\\pi\\le\\theta\\le4\\pi$', color: COL.lap[2], dash: true },
      { label: '$\\Tr R$', color: COL.trR },
      { label: '$\\Tr U$', color: COL.trU }
    ]));
  }
  buildLegend();
  K.note(colChk, 'B: $U$ (dot) and $-U$ (ring) are antipodal on $S^3$ and give the <i>same</i> $R$ — the kernel of $\\SU(2)\\to\\SO(3)$ is $\\{\\pm\\one\\}$, so $\\SO(3)\\cong\\SU(2)/\\mathbb Z_2$. C: the dashed hand is $\\langle\\downarrow_{\\hat n}|U|\\downarrow_{\\hat n}\\rangle=e^{+\\ii\\theta/2}$; at $\\theta=2\\pi$ both components flip sign.');

  // the statement, verified numerically for the current axis
  function verifyStatement() {
    var n = AXES[st.axis].n, U2 = Uof(n, TAU), R2 = Rof(U2), U4 = Uof(n, FOUR), e = 0;
    var I3 = K.m3.identity();
    var dR = maxAbsDiff(R2, I3);
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      e = Math.max(e, cx.abs(cx.add(U2[i][j], [i === j ? 1 : 0, 0])), cx.abs(cx.sub(U4[i][j], [i === j ? 1 : 0, 0])));
    }
    var ok = dR < 1e-12 && e < 1e-12;
    stmt.innerHTML = K.rich('<b>$R(2\\pi)=\\one$ but $U(2\\pi)=-\\one$</b>') +
      '<div>' + K.rich('Only after two turns: $U(4\\pi)=+\\one$.') + '</div>' +
      '<div style="font-size:.76rem;color:var(--chart-ink-2);margin-top:2px">' + (ok ? '<span class="vk-ok">✓</span> verified numerically for ' + K.tex('\\hat n=' + AXES[st.axis].tex) + ' (max. deviation ' + (Math.max(dR, e) === 0 ? '0' : K.fmt(Math.max(dR, e), 1)) + ')' : '<span class="vk-bad">✗</span> numerical check failed') + '</div>';
  }

  /* ------------------------------------------------------------ status line */
  var STATUS = {
    id: '$\\theta=0$: $\\;U=\\one$ and $R=\\one$. Press <b>Play</b>, drag the $\\theta$ slider, or click the strip below.',
    lap1: '<b>Lap 1</b> ($0<\\theta<2\\pi$): the body makes one full turn, while $U(\\theta)$ covers only <i>half</i> of its great circle.',
    minus: '<b>$\\theta=2\\pi$:</b> the body is back, $R(2\\pi)=\\one$ — but $U(2\\pi)=-\\one$: every spinor has changed sign.',
    lap2: '<b>Lap 2</b> ($2\\pi<\\theta<4\\pi$): the body repeats the same motion; $U(\\theta)=-U(\\theta-2\\pi)$ runs over the other half.',
    back: '<b>$\\theta=4\\pi$:</b> $U(4\\pi)=+\\one$ — only after two full turns is the spinor back where it started.'
  };
  var statusHtml = {}, statusKey = null;
  Object.keys(STATUS).forEach(function (k) { statusHtml[k] = '<span>' + K.rich(STATUS[k]) + '</span>'; });
  function updateStatus() {
    var k = special() || (st.th < TAU ? 'lap1' : 'lap2');
    if (k === statusKey) return;
    statusKey = k;
    statusBar.innerHTML = statusHtml[k];
    var hi = k === 'minus' || k === 'back';
    statusBar.style.background = hi ? 'var(--accent-soft)' : 'var(--bg-sunk)';
    statusBar.style.borderColor = hi ? 'var(--accent)' : 'var(--rule)';
  }

  function updateReadouts() {
    var U = S.U, R = S.R;
    matU.set([fc(U[0][0]), fc(U[0][1]), fc(U[1][0]), fc(U[1][1])]);
    matR.set([R[0][0], R[0][1], R[0][2], R[1][0], R[1][1], R[1][2], R[2][0], R[2][1], R[2][2]].map(f3));
    ro.set('trU', f3(S.trU));
    ro.set('trR', f3(S.trR));
    ro.set('pu', fc(S.pu));
    ro.set('neg', maxAbsDiff(S.Rneg, S.R) === 0 ? '<span class="vk-ok">✓</span> identical' : 'Δ = ' + K.fmt(maxAbsDiff(S.Rneg, S.R), 2));
    var dr = maxAbsDiff(S.R, S.Rrod);
    ro.set('rod', (dr < 1e-12 ? '<span class="vk-ok">✓</span> ' : '') + 'Δ = ' + (dr === 0 ? '0' : K.fmt(dr, 1)));
  }

  /* ------------------------------------------------------------ state changes, animation */
  function drawAll() { drawA(); drawB(); drawC(); }
  var verifiedAxis = null;
  function update() {
    compute();
    drawAll();
    drawStripMarker();
    updateReadouts();
    updateStatus();
    if (verifiedAxis !== st.axis) { verifiedAxis = st.axis; verifyStatement(); }
  }
  /** Soft detents. Moving TOWARDS 0, 2π or 4π snaps onto it within 0.04 rad (one slider pixel is ≈ 0.03 rad, wider
   *  than the 'special' window), and onto a multiple of 15° within 0.012 rad, so angles such as 2π/3 or π/2 + 2π can
   *  be hit exactly. Moving AWAY never snaps, so arrow keys (steps of 0.001 rad) can always leave a detent. */
  var DET = PI / 12;
  function snap(t, prev) {
    if (prev == null) prev = st.th;
    var p = Math.round(t / TAU) * TAU, q = Math.round(t / DET) * DET;
    if (Math.abs(t - p) < 0.04 && Math.abs(t - p) < Math.abs(prev - p) - 1e-12) return p;
    if (Math.abs(t - q) < 0.012 && Math.abs(t - q) < Math.abs(prev - q) - 1e-12) return q;
    return t;
  }
  function setTheta(t) { st.th = snap(K.clamp(t, 0, FOUR)); thSlider.set(st.th, true); update(); }
  var SPEED = 1.3;   // rad/s away from the special points
  var sliderClock = 0, hold = 0, HOLD = 1.5;                         // pause (s) at θ = 2π during Play
  var anim = K.loop(f.root, function (dt) {
    if (!st.playing) return;
    if (hold > 0) { hold -= dt; return; }
    var d = Math.abs(st.th - TAU * Math.round(st.th / TAU));          // distance to 0, 2π, 4π
    var x = Math.min(1, d / 0.6), ease = x * x * (3 - 2 * x);
    var prev = st.th;
    st.th += dt * SPEED * (0.22 + 0.78 * ease);                       // slows down near 0, 2π and 4π
    if (prev < TAU && st.th >= TAU) { st.th = TAU; hold = HOLD; }      // stop briefly on R = 𝟙, U = −𝟙
    var done = st.th >= FOUR;
    if (done) st.th = FOUR;
    sliderClock += dt;
    if (done || hold > 0 || sliderClock > 0.08) { sliderClock = 0; thSlider.set(st.th, true); }   // slider text ~12×/s, exact at the stops
    else thSlider.input.value = st.th;
    update();
    if (done) stopPlay();
  });
  function startPlay() {
    if (st.th >= FOUR - 1e-6) st.th = 0;
    hold = 0;
    st.playing = true; playBtn.innerHTML = 'Pause'; anim.start();
  }
  function stopPlay() {
    if (!st.playing) return;
    st.playing = false; playBtn.innerHTML = 'Play'; anim.stop();
  }
  function reset() {
    stopPlay();
    st.axis = DEF.axis; st.th = DEF.th;
    cam.yaw = CAM0.yaw; cam.pitch = CAM0.pitch;
    segAxis.set(st.axis, true);
    thSlider.set(st.th, true);
    update();
  }
  K.drag3d(PA.cv.canvas, cam, drawA);

  /* ------------------------------------------------------------ responsive layout */
  var lastW = 0;
  function layout(force) {
    var W = grid.clientWidth;
    if (!W || (!force && Math.abs(W - lastW) < 1)) return;
    lastW = W;
    if (W >= 700) {
      grid.style.gridTemplateColumns = 'minmax(0,1.45fr) minmax(0,1fr) minmax(0,1fr)';
      PA.el.style.gridColumn = '';
    } else {
      grid.style.gridTemplateColumns = 'minmax(0,1fr) minmax(0,1fr)';
      PA.el.style.gridColumn = '1 / -1';
    }
    var wa = PA.holder.clientWidth, wb = PB.holder.clientWidth, wc = PC.holder.clientWidth;
    if (W >= 700) {
      var hh = Math.round(K.clamp(wb * 1.06, 250, 350));
      PA.cv.size(wa, hh); PB.cv.size(wb, hh); PC.cv.size(wc, hh);
    } else {
      PA.cv.size(wa, Math.round(K.clamp(wa * 0.8, 250, 380)));
      var hs = Math.round(K.clamp(wb * 1.0, 150, 300));
      PB.cv.size(wb, hs); PC.cv.size(wc, hs);
    }
    drawAll();
  }
  var ro2 = window.ResizeObserver ? new ResizeObserver(function () { layout(false); }) : null;
  if (ro2) ro2.observe(grid); else window.addEventListener('resize', function () { layout(false); });

  var offTheme = K.onTheme(function () {
    readColors(); buildLegend(); drawStrip(); drawAll();
  });

  compute();
  layout(true);
  drawStrip();
  update();

  return {
    destroy: function () { stopPlay(); if (anim.destroy) anim.destroy(); if (ro2) ro2.disconnect(); offTheme(); }
  };
});
