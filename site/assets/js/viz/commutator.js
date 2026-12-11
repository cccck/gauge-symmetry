/* commutator — Group commutator and Lie bracket (Prelude §4).
 *
 *  Generators (L_i)_jk = −ε_ijk, so e^{θ L_z} = R_z(θ) and [L_x, L_y] = L_z. With g = e^{εX},
 *  h = e^{εY} the group commutator K = g h g⁻¹ h⁻¹ acts on the body in the order h⁻¹, g⁻¹, h, g
 *  (rightmost first). A body-fixed point (a corner of the brick) leaves a trail: four arcs that
 *  almost close; the gap is K p − p ≈ ε²[X,Y] p (BCH). Exact axis/angle of K are computed from the
 *  3×3 matrices; closed forms for cross-checking: cos(θ_K/2) = 1 − 2 sin⁴(ε/2),
 *  axis ∝ sin(ε/2) X̂ − sin(ε/2) Ŷ + cos(ε/2) Ẑ.
 *
 *  Self-contained classic script; uses only VizKit. Local helpers (not in the toolkit): pooled KaTeX
 *  label layer, 3D camera with "grab" orbit dragging (camera above the xy-plane for elev > 0),
 *  Lambert-shaded box, exact ray–box occlusion test, custom legend (KaTeX-safe).
 */
VizKit.register('commutator', function (el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI, TAU = 2 * Math.PI;
  opts = opts || {};
  var explorer = opts.track === 'explorer';

  /* ================================================================ helpers */
  function fx(v, d) { var s = (+v).toFixed(d); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; }
  function sig(v, n) { if (v === 0) return '0'; var d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))); return fx(v, Math.min(d, 8)); }
  function um(s) { return String(s).replace(/-/g, '−'); }
  /** keep a short run of text + inline TeX on one line */
  function nw(s) { return '<span style="white-space:nowrap">' + s + '</span>'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeInOut(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function unit(a) { var n = norm(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }
  function mv(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
  function mm(A, B) { var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; return C; }
  function mT(M) { return [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]]; }
  function eye3() { return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; }
  /** exp(t n̂·L) with (L_i)_jk = −ε_ijk (Rodrigues); for n̂ = ẑ this is R_z(t), counter-clockwise. */
  function rodrigues(n, t) {
    var c = Math.cos(t), s = Math.sin(t), C = 1 - c, x = n[0], y = n[1], z = n[2];
    return [[C * x * x + c, C * x * y - s * z, C * x * z + s * y],
            [C * x * y + s * z, C * y * y + c, C * y * z - s * x],
            [C * x * z - s * y, C * y * z + s * x, C * z * z + c]];
  }
  /** axis and angle of a rotation matrix; atan2 keeps full precision for tiny angles (≈ ε²) */
  function axisAngle(R) {
    var x = R[2][1] - R[1][2], y = R[0][2] - R[2][0], z = R[1][0] - R[0][1], s2 = Math.hypot(x, y, z);
    var ang = Math.atan2(s2 / 2, (R[0][0] + R[1][1] + R[2][2] - 1) / 2);
    return { axis: s2 > 1e-15 ? [x / s2, y / s2, z / s2] : [0, 0, 1], angle: ang };
  }
  function orthonormalize(M) {   // Gram–Schmidt on the columns (keeps long step sequences exactly in SO(3))
    var c0 = [M[0][0], M[1][0], M[2][0]], c1 = [M[0][1], M[1][1], M[2][1]];
    c0 = unit(c0); c1 = unit(sub(c1, scl(c0, dot(c0, c1)))); var c2 = cross(c0, c1);
    return [[c0[0], c1[0], c2[0]], [c0[1], c1[1], c2[1]], [c0[2], c1[2], c2[2]]];
  }
  function perp(n) { return unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); }
  /** label alignment for a label set off from its anchor in the screen direction (dx, dy) */
  function alignFor(dx, dy) { return { align: dx > 0.4 ? 'l' : dx < -0.4 ? 'r' : 'c', valign: dy > 0.4 ? 't' : dy < -0.4 ? 'b' : 'm' }; }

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
        if (it.src !== src) { it.n.innerHTML = o.html ? src : K.tex(src); it.src = src; it.w = null; }
        var tx = o.align === 'l' ? '0' : o.align === 'r' ? '-100%' : '-50%';
        var ty = o.valign === 't' ? '0' : o.valign === 'b' ? '-100%' : '-50%';
        var tf = 'translate(' + tx + ',' + ty + ')';
        if (it.tf !== tf) { it.n.style.transform = tf; it.tf = tf; }
        it.n.style.color = o.color || '';
        it.n.style.fontSize = o.size || '';
        it.n.style.opacity = o.opacity == null ? '' : String(o.opacity);
        var bg = o.bg ? 'color-mix(in srgb, var(--chart-surface) 78%, transparent)' : '';
        if (it.bg !== bg) { it.n.style.background = bg; it.n.style.padding = bg ? '0 3px' : ''; it.n.style.borderRadius = bg ? '4px' : ''; it.bg = bg; it.w = null; }
        it.n.style.display = '';
        if (o.clamp) {   // keep the label inside the host box [w, h]; its size is measured once per content/font size
          var fs = o.size || '';
          if (it.w == null || it.fs !== fs) { it.w = it.n.offsetWidth; it.h = it.n.offsetHeight; it.fs = fs; }
          var bx = x - (o.align === 'l' ? 0 : o.align === 'r' ? it.w : it.w / 2), by = y - (o.valign === 't' ? 0 : o.valign === 'b' ? it.h : it.h / 2);
          var dx = Math.max(3, Math.min(bx, o.clamp[0] - 3 - it.w)) - bx, dy = Math.max(3, Math.min(by, o.clamp[1] - 3 - it.h)) - by;
          x += dx; y += dy;
          it.box = { l: bx + dx, t: by + dy, r: bx + dx + it.w, b: by + dy + it.h };
        } else it.box = null;
        it.n.style.left = Math.round(x) + 'px'; it.n.style.top = Math.round(y) + 'px';
        used[key] = true;
        return it.n;
      },
      end: function () { for (var k in pool) if (!used[k]) pool[k].n.style.display = 'none'; },
      /** screen box of a label placed this frame with the clamp option (null otherwise) */
      rect: function (key) { return used[key] && pool[key] ? pool[key].box : null; }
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
  function badge(ctx, x, y, txt, fill, ring, ink) {   // small numbered disc (step numbers on the trail)
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 8.5, 0, TAU); ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = ring; ctx.stroke();
    ctx.fillStyle = ink; ctx.font = '700 10.5px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5);
    ctx.restore();
  }
  function convexHull(pts) {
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
          { i: [4, 5, 7, 6], n: [0, 0, 1], key: 'blue' }, { i: [0, 2, 3, 1], n: [0, 0, -1], key: 'antiblue' }]
    };
  })(HB);
  var CORNER = [HB[0], HB[1], HB[2]];
  /* the marked body-fixed point: tip of a short pin on the (+,+,+) corner, placed on the body diagonal
     (1,1,1) so that the loop has the same shape for all three generator pairs (cyclic symmetry) */
  var P0 = [1.08, 1.08, 1.08];
  var LIGHT = unit([-0.45, 0.72, 0.55]);
  function drawBody(ctx, cm, R, c, mute) {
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
      var base = mixc(rgbOf(c[fc.F.key]), surf, mute);
      var lam = Math.max(0, dot(fc.n, cm.right) * LIGHT[0] + dot(fc.n, cm.up) * LIGHT[1] - dot(fc.n, cm.fwd) * LIGHT[2]);
      var col = mixc(base, [0, 0, 0], (1 - lam) * (c.dark ? 0.36 : 0.22));
      col = mixc(col, [255, 255, 255], Math.pow(lam, 6) * (c.dark ? 0.08 : 0.18));
      ctx.beginPath();
      fc.F.i.forEach(function (k, j) { if (j) ctx.lineTo(S[k].x, S[k].y); else ctx.moveTo(S[k].x, S[k].y); });
      ctx.closePath();
      ctx.fillStyle = rgba(col); ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(mixc(col, [0, 0, 0], 0.45), 0.85); ctx.stroke();
    });
  }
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

  /* ================================================================ the algebra */
  var AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  var LN = ['L_x', 'L_y', 'L_z'], HAT = ['\\hat x', '\\hat y', '\\hat z'], AXN = ['x', 'y', 'z'];
  var PAIRS = [{ X: 0, Y: 1, Z: 2 }, { X: 1, Y: 2, Z: 0 }, { X: 2, Y: 0, Z: 1 }];   // [X,Y] = Z in each case
  function rotA(i, t) { return rodrigues(AX[i], t); }                              // e^{t L_i}
  /* the four factors of K = g h g⁻¹ h⁻¹ in the order they act (rightmost first) */
  function stepsOf(pair) {
    var P = PAIRS[pair];
    return [{ gen: 'Y', axis: P.Y, sgn: -1, name: 'h^{-1}', num: 1 },
            { gen: 'X', axis: P.X, sgn: -1, name: 'g^{-1}', num: 2 },
            { gen: 'Y', axis: P.Y, sgn: 1, name: 'h', num: 3 },
            { gen: 'X', axis: P.X, sgn: 1, name: 'g', num: 4 }];
  }
  function Kmat(eps, pair) {
    var P = PAIRS[pair];
    return mm(mm(mm(rotA(P.X, eps), rotA(P.Y, eps)), rotA(P.X, -eps)), rotA(P.Y, -eps));
  }

  /* ================================================================ state */
  var DEF = { eps: 0.5, pair: 0, repeat: false };
  var CAM0 = { yaw: -1.85, elev: 0.45 };
  var st = { eps: DEF.eps, pair: DEF.pair, repeat: DEF.repeat };
  var cam = { yaw: CAM0.yaw, elev: CAM0.elev };
  var STEP_DUR = 0.85, PAUSE = 0.22, MAX_CYCLES = 40;
  var sim;
  function resetSim() {
    sim = { B: eye3(), k: 0, cycle: 0, cycles: 0, arcs: [], cur: null, startP: P0.slice(), last: null, playing: false, wait: 0 };
  }
  resetSim();

  /* ================================================================ frame */
  var f = K.frame(el, {
    title: 'Group commutator and Lie bracket',
    subtitle: 'four rotations ' + nw('$K=g\\,h\\,g^{-1}h^{-1}$,') + ' ' + nw('$g=e^{\\varepsilon X}$,') + ' ' + nw('$h=e^{\\varepsilon Y}$'),
    layout: 'side'
  });
  var colX = null, colY = null, colZ = null;   // generator colours, set from the theme

  /* --- formula strip: K = g h g⁻¹ h⁻¹ with the four factors as chips (lit as they are applied) */
  var strip = K.el('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 7px', margin: '0 2px 8px' } });
  f.stage.appendChild(strip);
  strip.appendChild(K.el('div', { html: K.tex('K\\;=') , style: { fontSize: '1.02rem', marginRight: '2px' } }));
  var chips = [3, 2, 1, 0].map(function (k) {
    var top = K.el('div', { style: { fontSize: '.92rem', lineHeight: '1.15' } });
    var bot = K.el('div', { style: { fontSize: '.68rem', color: 'var(--chart-ink-2)', lineHeight: '1.1', marginTop: '1px', whiteSpace: 'nowrap' } });
    var box = K.el('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3px 6px 2px', borderRadius: '9px', border: '1.5px solid var(--rule)', minWidth: '54px', transition: 'background-color .2s, border-color .2s' } }, [top, bot]);
    strip.appendChild(box);
    return { k: k, box: box, top: top, bot: bot };
  });
  var stripNote = K.el('div', { class: 'vk-hint', style: { marginLeft: '6px' } });
  strip.appendChild(stripNote);

  /* --- 3D view */
  var box3 = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box3);
  var cv = K.canvas(box3, { aspect: 1.62, minHeight: 290, maxHeight: 430 });
  cv.canvas.setAttribute('role', 'img');
  cv.canvas.setAttribute('aria-label', 'A coloured box with a pin; the pin tip leaves a trail of four arcs (rotations by epsilon about the X and Y axes, applied as h inverse, g inverse, h, g) that almost closes. The gap is the commutator K, approximately a rotation by epsilon squared about the third axis.');
  var lab = labelLayer(box3);
  box3.appendChild(K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate the view · double-click to reset it' }));
  orbit(cv.canvas, cam, function () { draw3D(); });
  cv.canvas.addEventListener('dblclick', function () { cam.yaw = CAM0.yaw; cam.elev = CAM0.elev; draw3D(); });

  /* --- lower row: tangent-plane zoom of the path | chart of the angle of K vs ε */
  var row = K.el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px 16px', marginTop: '10px' } });
  f.stage.appendChild(row);
  var zWrap = K.el('div');
  row.appendChild(zWrap);
  zWrap.appendChild(K.el('div', { class: 'vk-group-title', text: 'Path of the marked point, zoomed', style: { margin: '0 0 4px 2px' } }));
  var zBox = K.el('div', { style: { position: 'relative', border: '1px solid var(--rule)', borderRadius: '10px', overflow: 'hidden' } });
  zWrap.appendChild(zBox);
  var zc = K.canvas(zBox, { aspect: 1.32, minHeight: 210, maxHeight: 270 });
  zc.canvas.setAttribute('role', 'img');
  zc.canvas.setAttribute('aria-label', 'The path of the pin tip in the tangent plane at its starting point p, magnified; after four steps the gap K p minus p is compared with the BCH prediction epsilon squared [X,Y] p.');
  var zl = labelLayer(zBox);
  var cWrap = K.el('div');
  row.appendChild(cWrap);
  cWrap.appendChild(K.el('div', { class: 'vk-group-title', text: 'Rotation angle of K vs step angle', style: { margin: '0 0 4px 2px' } }));
  var chartBox = K.el('div', { style: { position: 'relative' } });
  cWrap.appendChild(chartBox);
  var EMAX = 1.25, YMAX = 1.6;
  var C = K.chart(chartBox, {
    aspect: 1.32, minHeight: 210, maxHeight: 270, ariaLabel: 'Rotation angle of K versus epsilon: exact curve and the BCH prediction epsilon squared',
    margin: { t: 12, r: 12, b: 40, l: 46 },
    x: { min: 0, max: EMAX, label: '$\\varepsilon$ [rad]', ticks: [0, 0.25, 0.5, 0.75, 1, 1.25] },
    y: { min: 0, max: YMAX, label: 'angle of $K$ [rad]', ticks: [0, 0.4, 0.8, 1.2, 1.6] },
    onResize: function () { drawChart(); }
  });
  var cExact = K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, C.plot);
  var cBCH = K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '6 4', 'stroke-linecap': 'round' }, C.plot);
  var cNow = K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '3 3' }, C.overlay);
  var mExact = K.svg('circle', { r: 4.5, 'stroke-width': 2 }, C.overlay);
  var mBCH = K.svg('circle', { r: 4.5, 'stroke-width': 2 }, C.overlay);
  var hLine = K.svg('line', { 'stroke-width': 1, visibility: 'hidden' }, C.overlay);
  var hDot = K.svg('circle', { r: 4, 'stroke-width': 2, visibility: 'hidden' }, C.overlay);
  var tip = K.tooltip(chartBox);
  var legC = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: '.76rem', color: 'var(--chart-ink-2)', padding: '2px 2px 0' } });
  cWrap.appendChild(legC);

  /* ================================================================ panel */
  var segPair = K.segmented({
    parent: f.panel, label: 'Generators (X, Y)', value: String(st.pair), ariaLabel: 'Generator pair',
    options: [{ value: '0', label: '$(L_x,L_y)$' }, { value: '1', label: '$(L_y,L_z)$' }, { value: '2', label: '$(L_z,L_x)$' }],
    onChange: function (v) { st.pair = +v; restart(); }
  });
  var slEps = K.slider({
    parent: f.panel, label: 'Step angle $\\varepsilon$', min: 0.05, max: 1.2, step: 0.005, value: st.eps,
    format: function (v) { return K.tex(fx(v, 3) + '\\ \\text{rad}=' + fx(v * 180 / PI, 1) + '^\\circ'); },
    onInput: function (v) { st.eps = v; restart(); }
  });
  var btnRow = K.el('div', { class: 'vk-btns' });
  f.panel.appendChild(btnRow);
  var btnStep = K.button({ parent: btnRow, label: 'Step', primary: true, onClick: function () { doStep(); } });
  var btnPlay = K.button({ parent: btnRow, label: 'Play', onClick: function () { togglePlay(); } });
  K.button({ parent: btnRow, label: 'Reset', onClick: function () { hardReset(); } });
  var cbRep = K.checkbox({ parent: f.panel, label: 'Repeat cycles (accumulate $K^n$)', value: st.repeat, onChange: function (v) { st.repeat = v; syncUI(); } });
  var gEx = K.group(f.panel, 'Exact, from the matrices');
  var ro = K.readout({ parent: gEx, rows: [
    { key: 'Axis of $K$', id: 'ax' },
    { key: 'Angle of $K$', id: 'ang' }
  ] });
  var gB = K.group(f.panel, 'BCH prediction');
  var ro2 = K.readout({ parent: gB, rows: [
    { key: '$e^{\\varepsilon^2[X,Y]}$', id: 'bch' },
    { key: 'Rel. error of $\\varepsilon^2$', id: 'rel' },
    { key: 'Axis tilt', id: 'tilt' }
  ] });
  var gS = K.group(f.panel, 'Animation');
  var ro3 = K.readout({ parent: gS, rows: [
    { key: 'Cycles completed', id: 'cyc' },
    { key: 'Net rotation of body', id: 'net' }
  ] });
  if (explorer) f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Each move turns the body by $\\varepsilon$ about a fixed axis. If rotations commuted, the four moves would cancel exactly; what is left over is a small rotation, by about $\\varepsilon^2$, about an axis close to the third one — the Lie bracket at work.') }));
  K.note(f.panel, 'BCH: $\\log K=\\varepsilon^2[X,Y]+\\tfrac12\\varepsilon^3[X+Y,[X,Y]]+O(\\varepsilon^4)$. Closed form (check): $\\cos\\tfrac{\\theta_K}{2}=1-2\\sin^4\\tfrac{\\varepsilon}{2}$, so $\\theta_K=\\varepsilon^2(1-\\varepsilon^2/12+\\dots)$, while the axis tilts by $\\arctan(\\sqrt2\\tan\\tfrac{\\varepsilon}{2})\\approx\\varepsilon/\\sqrt2$: the angle error is second order, the axis error first order. $(L_i)_{jk}=-\\epsilon_{ijk}$.');

  /* ================================================================ colours */
  function readColours() {
    var c = K.colors(el);
    colX = rgbOf(c.series[0]); colY = rgbOf(c.series[1]); colZ = rgbOf(c.series[2]);
    return c;
  }
  function genCol(s) { return s.gen === 'X' ? colX : colY; }
  function buildLegend() {
    var c = K.colors(el);
    legC.innerHTML = '';
    [['<line x1="1.5" y1="6" x2="20.5" y2="6" stroke="' + c.series[2] + '" stroke-width="2.4" stroke-linecap="round"/>', 'exact angle $\\theta_K$'],
     ['<line x1="1.5" y1="6" x2="20.5" y2="6" stroke="' + c.ink2 + '" stroke-width="2" stroke-dasharray="5 3"/>', 'BCH: $\\varepsilon^2$']
    ].forEach(function (it) {
      legC.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, [
        K.el('div', { html: '<svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true" style="display:block">' + it[0] + '</svg>' }),
        K.el('div', { html: K.rich(it[1]) })]));
    });
  }

  /* ================================================================ simulation */
  function poseNow() {
    if (!sim.cur) return sim.B;
    var s = stepsOf(st.pair)[sim.cur.k];
    return mm(rotA(s.axis, s.sgn * st.eps * easeInOut(sim.cur.t)), sim.B);
  }
  function finishCurrent() {
    var s = stepsOf(st.pair)[sim.cur.k];
    sim.arcs.push({ axis: s.axis, sgn: s.sgn, ang: st.eps, p0: mv(sim.B, P0), k: sim.cur.k, cycle: sim.cycle });
    sim.B = orthonormalize(mm(rotA(s.axis, s.sgn * st.eps), sim.B));
    sim.k = sim.cur.k + 1;
    sim.cur = null;
    if (sim.k === 4) { sim.cycles++; sim.last = { start: sim.startP, end: mv(sim.B, P0) }; }
    while (sim.arcs.length > 4 * MAX_CYCLES) sim.arcs.shift();
  }
  function beginStep() {
    if (sim.cur) finishCurrent();
    if (sim.k >= 4) {
      if (!st.repeat) { resetSim(); }
      else { sim.k = 0; sim.cycle++; sim.startP = mv(sim.B, P0); sim.last = null; }
    }
    sim.cur = { k: sim.k, t: 0 };
    lp.start();
  }
  function doStep() { sim.playing = false; beginStep(); syncUI(); }
  function togglePlay() {
    if (sim.playing) { sim.playing = false; syncUI(); return; }
    if (!sim.cur && sim.k >= 4 && !st.repeat) resetSim();   // start a fresh cycle first (resetSim replaces sim)
    sim.playing = true;
    if (!sim.cur) beginStep(); else lp.start();
    syncUI();
  }
  function restart() { resetSim(); lp.stop(); syncUI(); drawAll(); }
  function hardReset() { cam.yaw = CAM0.yaw; cam.elev = CAM0.elev; restart(); }
  var lp = K.loop(f.root, function (dt) {
    if (sim.cur) {   // a step always runs to completion; Play only decides whether the next one follows
      sim.cur.t = Math.min(1, sim.cur.t + dt / STEP_DUR);
      if (sim.cur.t >= 1) {
        finishCurrent();
        if (sim.playing) { if (sim.k < 4 || st.repeat) sim.wait = PAUSE; else sim.playing = false; }
        syncUI();
      }
    } else if (sim.playing) {
      sim.wait -= dt;
      if (sim.wait <= 0) { beginStep(); syncUI(); }
    }
    if (!sim.cur && !sim.playing) lp.stop();
    draw3D(); drawZoom();
  });

  /* ================================================================ UI sync + readouts */
  function syncUI() {
    var S = stepsOf(st.pair), P = PAIRS[st.pair];
    var next = sim.cur ? sim.cur.k : (sim.k >= 4 ? 0 : sim.k);
    var s = S[next];
    var lbl = 'Step ' + s.num + ': $' + s.name + '$';
    if (sim.k >= 4 && !sim.cur) lbl = st.repeat ? 'Next cycle' : 'Step 1 again';
    btnStep.innerHTML = K.rich(lbl);
    btnPlay.innerHTML = K.rich(sim.playing ? 'Pause' : 'Play');
    chips.forEach(function (ch) {
      var sk = S[ch.k], col = genCol(sk);
      var done = sim.k > ch.k || (sim.k >= 4), active = sim.cur && sim.cur.k === ch.k;
      if (sim.cur) done = ch.k < sim.cur.k;
      var src = 'e^{' + (sk.sgn < 0 ? '-' : '') + '\\varepsilon ' + LN[sk.axis] + '}';
      if (ch.src !== src) { ch.top.innerHTML = K.tex(src); ch.src = src; }
      var bsrc = sk.name + '|' + done;
      if (ch.bsrc !== bsrc) { ch.bot.innerHTML = '<b>' + sk.num + '</b>\u2009·\u2009' + K.tex(sk.name) + (done ? '\u2009✓' : ''); ch.bsrc = bsrc; }
      ch.box.style.borderColor = active ? rgba(col) : done ? rgba(col, 0.8) : 'var(--rule)';
      ch.box.style.backgroundColor = active ? rgba(col, 0.18) : done ? rgba(col, 0.08) : 'transparent';
    });
    stripNote.innerHTML = '← applied right to left; ' + (sim.cur ? 'applying step ' + (sim.cur.k + 1) + ' of 4' : sim.k >= 4 ? 'cycle complete' : sim.k === 0 ? 'ready' : 'after step ' + sim.k + ' of 4');
    ro3.set('cyc', String(sim.cycles));
    var net = axisAngle(sim.B);
    ro3.set('net', K.tex(fx(net.angle * 180 / PI, 2) + '^\\circ'));
    updReadouts();
  }
  function updReadouts() {
    var P = PAIRS[st.pair], eps = st.eps, KM = Kmat(eps, st.pair), aa = axisAngle(KM);
    ro.set('ax', K.tex('(' + aa.axis.map(function (v) { return fx(v, 3); }).join(',\\,') + ')'));
    ro.set('ang', K.tex(sig(aa.angle, 4) + '\\ \\text{rad}=' + sig(aa.angle * 180 / PI, 4) + '^\\circ'));
    ro2.set('bch', K.tex(sig(eps * eps, 4) + '\\ \\text{rad about }' + HAT[P.Z]));
    var rel = (eps * eps - aa.angle) / aa.angle * 100;
    ro2.set('rel', um((rel >= 0 ? '+' : '') + (Math.abs(rel) < 0.1 ? rel.toFixed(3) : rel.toFixed(2))) + ' %');
    var tilt = Math.acos(clamp(aa.axis[P.Z], -1, 1)) * 180 / PI;
    ro2.set('tilt', K.tex(fx(tilt, 2) + '^\\circ\\ \\text{from }' + HAT[P.Z]));
  }

  /* ================================================================ 3D drawing */
  function arcPoints(a, upto) {   // samples of the trail arc a (fraction upto ∈ [0,1] of the angle, eased)
    var n = Math.max(6, Math.ceil(a.ang * upto / 0.02)), out = [];
    for (var i = 0; i <= n; i++) out.push(mv(rotA(a.axis, a.sgn * a.ang * upto * i / n), a.p0));
    return out;
  }
  function currentArc() {
    if (!sim.cur) return null;
    var s = stepsOf(st.pair)[sim.cur.k];
    return { axis: s.axis, sgn: s.sgn, ang: st.eps, p0: mv(sim.B, P0), k: sim.cur.k, cycle: sim.cycle, frac: easeInOut(sim.cur.t) };
  }
  /* the full four-arc loop of the current cycle (predicted from its start point), for layout decisions */
  function loopPoints(n) {
    var S = stepsOf(st.pair), q = sim.startP.slice(), out = [];
    S.forEach(function (s) {
      for (var i = 0; i < n; i++) out.push(mv(rotA(s.axis, s.sgn * st.eps * i / n), q));
      q = mv(rotA(s.axis, s.sgn * st.eps), q);
    });
    out.push(q);
    return out;
  }
  var geo3 = null;
  /* labels p and Kp outside the loop (centre c): p set back against the gap, Kp beyond it. Before the gap
     exists, p is labelled away from the loop and (if given) from the body centre O. */
  function placePKp(layer, Sp, Sk, c, off, box, O) {
    var o = { size: '.8rem', bg: true, clamp: box }, A;
    if (!Sk) {
      var ox = Sp.x - c.x, oy = Sp.y - c.y, ol = Math.hypot(ox, oy) || 1; ox /= ol; oy /= ol;
      if (O) { var bx = Sp.x - O.x, by = Sp.y - O.y, bl = Math.hypot(bx, by) || 1; ox += bx / bl; oy += by / bl; ol = Math.hypot(ox, oy) || 1; ox /= ol; oy /= ol; }
      A = alignFor(ox, oy);
      layer.put('p', 'p', Sp.x + ox * off, Sp.y + oy * off, Object.assign({ align: A.align, valign: A.valign }, o));
      return;
    }
    var gx = Sk.x - Sp.x, gy = Sk.y - Sp.y, gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
    var nx = -gy, ny = gx;
    if (nx * ((Sp.x + Sk.x) / 2 - c.x) + ny * ((Sp.y + Sk.y) / 2 - c.y) < 0) { nx = -nx; ny = -ny; }
    var px = nx * 0.75 - gx * 0.66, py = ny * 0.75 - gy * 0.66, kx = nx * 0.75 + gx * 0.66, ky = ny * 0.75 + gy * 0.66;
    A = alignFor(px, py);
    layer.put('p', 'p', Sp.x + px * off, Sp.y + py * off, Object.assign({ align: A.align, valign: A.valign }, o));
    A = alignFor(kx, ky);
    layer.put('kp', 'Kp', Sk.x + kx * off, Sk.y + ky * off, Object.assign({ align: A.align, valign: A.valign }, o));
  }
  function draw3D() {
    var c = readColours(), ctx = cv.ctx, W = cv.width, H = cv.height;
    var ink = rgbOf(c.ink), ink2 = rgbOf(c.ink2), surf = rgbOf(c.surface);
    cv.clear();
    lab.begin();
    var vp = { cx: W / 2, cy: H / 2 + 6, scale: 0.235 * Math.min(W, H - 16), dist: 7.5 };
    var cm = camera(cam, vp), eye = cm.eye, Bn = poseNow(), Rt = mT(Bn);
    geo3 = { scale: vp.scale };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function hid(m) { return hiddenByBody(m, Rt, eye) ? 1 : 0; }
    var S = stepsOf(st.pair), P = PAIRS[st.pair];

    /* ground + soft shadow */
    if (cam.elev > 0.08) {
      var fade = Math.min(1, (cam.elev - 0.08) / 0.25), zg = -1.42, hp = [];
      BOX.V.forEach(function (v) { var w = mv(Bn, v); hp.push([w[0], w[1]]); });
      ctx.save();
      ctx.beginPath();
      for (var gi = 0; gi <= 72; gi++) { var ga = TAU * gi / 72, gs = cm.P([1.8 * Math.cos(ga), 1.8 * Math.sin(ga), zg]); if (gi) ctx.lineTo(gs.x, gs.y); else ctx.moveTo(gs.x, gs.y); }
      ctx.fillStyle = c.dark ? rgba([255, 255, 255], 0.035 * fade) : rgba(ink2, 0.035 * fade); ctx.fill();
      ctx.beginPath();
      convexHull(hp).forEach(function (q, i) { var s = cm.P([q[0], q[1], zg]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
      ctx.closePath();
      ctx.filter = 'blur(3px)';
      ctx.fillStyle = c.dark ? rgba([0, 0, 0], 0.5 * fade) : rgba(ink, 0.11 * fade); ctx.fill();
      ctx.restore();
    }

    drawBody(ctx, cm, Bn, c, c.dark ? 0.32 : 0.38);

    /* world axes; the generator axes X, Y and the bracket axis Z = [X,Y] colour-coded and labelled */
    var active = sim.cur ? S[sim.cur.k] : null;
    var axLabs = [];
    [0, 1, 2].forEach(function (i) {
      var role = i === P.X ? 'X' : i === P.Y ? 'Y' : 'Z';
      var col = role === 'X' ? colX : role === 'Y' ? colY : colZ;
      var isAct = active && active.axis === i;
      var p0 = scl(AX[i], -1.55), p1 = scl(AX[i], 1.72);
      var w = isAct ? 2.6 : role === 'Z' ? 1.6 : 1.4;
      strokeRuns(ctx, seg3(p0, p1, 70), cm, hid, { 0: { color: rgba(col, isAct ? 1 : 0.75), width: w }, 1: null });
      var s1 = cm.P(p1), s0 = cm.P(scl(AX[i], 1.6));
      if (!hiddenByBody(p1, Rt, eye)) arrowHead(ctx, s1.x, s1.y, s1.x - s0.x, s1.y - s0.y, isAct ? 9 : 7.5, rgba(col, isAct ? 1 : 0.85));
      var name = W < 520 ? (role === 'Z' ? '[X,Y]=' + LN[i] : role + '=' + LN[i])   // compact on phones (L_i names the axis)
        : role === 'Z' ? AXN[i] + '\\;([X,Y]=' + LN[i] + ')' : AXN[i] + '\\;(' + role + '=' + LN[i] + ')';
      var adx = s1.x - s0.x, ady = s1.y - s0.y, adl = Math.hypot(adx, ady);
      if (adl < 3) axLabs.push(['ax' + i, name, s1.x, s1.y - 10, 'c', 'b']);   // axis seen end-on
      else { adx /= adl; ady /= adl; var A = alignFor(adx, ady); axLabs.push(['ax' + i, name, s1.x + adx * 9, s1.y + ady * 9, A.align, A.valign]); }
      /* sense of the active rotation (right-hand rule; reversed for the inverse factors) */
      if (isAct) {
        var u = perp(AX[i]), v = cross(AX[i], u), cc = scl(AX[i], 1.34), rho = 0.24, arc = [];
        for (var a = 0; a <= 40; a++) { var aa = active.sgn * (0.3 + 1.45 * PI * a / 40); arc.push(add(cc, add(scl(u, rho * Math.cos(aa)), scl(v, rho * Math.sin(aa))))); }
        strokeRuns(ctx, arc, cm, hid, { 0: { color: rgba(col), width: 2 }, 1: { color: rgba(col, 0.35), width: 1.2, dash: [2, 3] } });
        var ae = cm.P(arc[40]), ad = cm.P(arc[37]);
        arrowHead(ctx, ae.x, ae.y, ae.x - ad.x, ae.y - ad.y, 8, rgba(col));
      }
    });

    /* trails: completed arcs (older cycles fainter) and the arc being drawn now */
    var arcs = sim.arcs.slice(), ca = currentArc();
    if (ca) arcs.push(ca);
    var badges = [];
    arcs.forEach(function (a) {
      var col = a.axis === P.X ? colX : colY, age = sim.cycle - a.cycle;
      var alpha = age === 0 ? 1 : Math.max(0.18, 0.6 - 0.04 * age);
      var pts = arcPoints(a, a.frac == null ? 1 : a.frac);
      if (age === 0) strokeRuns(ctx, pts, cm, hid, { 0: { color: rgba(surf, 0.9), width: 6.5 }, 1: null });   // casing
      strokeRuns(ctx, pts, cm, hid, {
        0: { color: rgba(col, alpha), width: age === 0 ? 3 : 2 },
        1: { color: rgba(col, alpha * 0.45), width: 1.5, dash: [3, 3] }
      });
      if (age === 0 && (a.frac == null || a.frac > 0.5)) badges.push({ p: cm.P(pts[Math.floor(pts.length / 2)]), q: pts[Math.floor(pts.length / 2)], k: a.k, col: col });
    });
    /* start point p of the current cycle and, after a full cycle, the gap K p − p */
    var Sst = cm.P(sim.startP);
    dotMark(ctx, Sst.x, Sst.y, 5.5, rgba(surf), rgba(ink), 1.8);
    if (sim.k >= 4 && !sim.cur && sim.last) {
      var Se = cm.P(sim.last.end);
      ctx.strokeStyle = rgba(colZ); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(Sst.x, Sst.y); ctx.lineTo(Se.x, Se.y); ctx.stroke();
      /* exact axis of K through the origin (dashed) */
      var KM = Kmat(st.eps, st.pair), aa2 = axisAngle(KM);
      strokeRuns(ctx, seg3([0, 0, 0], scl(aa2.axis, 1.62), 60), cm, hid, { 0: { color: rgba(colZ, 0.95), width: 1.8, dash: [6, 4] }, 1: null });
      var kt = cm.P(scl(aa2.axis, 1.62)), k0 = cm.P(scl(aa2.axis, 1.5)), zt = cm.P(scl(AX[P.Z], 1.62));
      var kdx = kt.x - k0.x, kdy = kt.y - k0.y, kdl = Math.hypot(kdx, kdy) || 1, pnx = kdy / kdl, pny = -kdx / kdl;
      if (pnx < 0) { pnx = -pnx; pny = -pny; }                       // default: to the right of the tip
      if (Math.hypot(kt.x - zt.x, kt.y - zt.y) > 2 && (kt.x - zt.x) * pnx + (kt.y - zt.y) * pny < 0) { pnx = -pnx; pny = -pny; }
      var AK = alignFor(pnx, pny);
      lab.put('kax', '\\text{axis of }K', kt.x + pnx * 9, kt.y + pny * 9, { align: AK.align, valign: AK.valign, size: '.76rem', bg: true, clamp: [W, H] });
    }
    var lc = { x: 0, y: 0 }, lpts = loopPoints(6).map(cm.P), lr = 0;
    lpts.forEach(function (q) { lc.x += q.x / lpts.length; lc.y += q.y / lpts.length; });
    lpts.forEach(function (q) { lr = Math.max(lr, Math.hypot(q.x - lc.x, q.y - lc.y)); });
    var smallLoop = lr < 34;
    if (!smallLoop) placePKp(lab, Sst, sim.k >= 4 && !sim.cur && sim.last ? cm.P(sim.last.end) : null, lc, 12, [W, H], cm.P([0, 0, 0]));
    if (smallLoop) {   // the loop is tiny here: mark the region that the lower panel magnifies
      ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = rgba(ink2, 0.85); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(lc.x, lc.y, Math.max(16, lr + 10), 0, TAU); ctx.stroke(); ctx.restore();
      lab.put('zoomhint', '\\text{magnified below}', lc.x + Math.max(16, lr + 10) + 6, lc.y + Math.max(16, lr + 10) * 0.7, { align: 'l', size: '.72rem', color: 'var(--chart-ink-2)' });
      badges = [];
    }
    var badgeBoxes = [];
    badges.forEach(function (b) {
      var dx = b.p.x - lc.x, dy = b.p.y - lc.y, L = Math.hypot(dx, dy) || 1, bx = b.p.x + 13 * dx / L, by = b.p.y + 13 * dy / L;
      badge(ctx, bx, by, String(b.k + 1), rgba(surf), rgba(b.col), rgba(ink));
      badgeBoxes.push({ l: bx - 10, t: by - 10, r: bx + 10, b: by + 10 });
    });
    /* the marked point now */
    var mp = mv(Bn, P0), Sm = cm.P(mp), cw = mv(Bn, CORNER);
    strokeRuns(ctx, seg3(cw, mp, 16), cm, hid, { 0: { color: rgba(ink, 0.8), width: 1.8 }, 1: { color: rgba(ink, 0.25), width: 1.2, dash: [2, 3] } });
    var mpHidden = hiddenByBody(mp, Rt, eye);
    dotMark(ctx, Sm.x, Sm.y, 5.8, rgba(ink, mpHidden ? 0.35 : 1), rgba(surf, mpHidden ? 0.35 : 1), 2);

    var keep = ['p', 'kp', 'kax'].map(lab.rect).filter(Boolean).concat(badgeBoxes);   // axis labels give way to these
    axLabs.forEach(function (a) {
      var n = lab.put(a[0], a[1], a[2], a[3], { color: 'var(--chart-ink-2)', size: '.74rem', align: a[4], valign: a[5], bg: true, clamp: [W, H] }), r = lab.rect(a[0]);
      if (r && keep.some(function (q) { return r.l < q.r && q.l < r.r && r.t < q.b && q.t < r.b; })) n.style.opacity = '0.15';
    });
    ctx.restore();
    lab.end();
  }

  /* ================================================================ tangent-plane zoom */
  function drawZoom() {
    var c = K.colors(el), ctx = zc.ctx, W = zc.width, H = zc.height;
    var ink = rgbOf(c.ink), ink2 = rgbOf(c.ink2), surf = rgbOf(c.surface), grid = rgbOf(c.grid);
    zc.clear();
    zl.begin();
    var P = PAIRS[st.pair], S = stepsOf(st.pair), ps = sim.startP;
    var nrm = unit(ps), u = unit(cross(AX[P.X], ps)), v = cross(nrm, u);
    function to2(q) { var d = sub(q, ps); return [dot(d, u), dot(d, v)]; }
    /* predicted full cycle from the current cycle start: fixes the zoom for the whole cycle */
    var full = [], q = ps.slice();
    S.forEach(function (s) {
      for (var i = 0; i <= 24; i++) full.push(to2(mv(rotA(s.axis, s.sgn * st.eps * i / 24), q)));
      q = mv(rotA(s.axis, s.sgn * st.eps), q);
    });
    var gapPred = scl(cross(AX[P.Z], ps), st.eps * st.eps);   // ε²[X,Y] p = ε² (Ẑ × p)
    full.push(to2(add(ps, gapPred)));
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    full.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var padL = 34, padR = 34, padT = 38, padB = 54;
    var zs = Math.min((W - padL - padR) / Math.max(1e-9, x1 - x0), (H - padT - padB) / Math.max(1e-9, y1 - y0));
    var ox = padL + ((W - padL - padR) - (x1 - x0) * zs) / 2 - x0 * zs, oy = padT + ((H - padT - padB) - (y1 - y0) * zs) / 2 + y1 * zs;
    function sp(p2) { return { x: ox + p2[0] * zs, y: oy - p2[1] * zs }; }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    /* faint cross-hair through p */
    var s0 = sp([0, 0]);
    ctx.strokeStyle = rgba(grid); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, s0.y); ctx.lineTo(W, s0.y); ctx.moveTo(s0.x, 0); ctx.lineTo(s0.x, H); ctx.stroke();
    /* faint preview of the whole four-arc path of this cycle (until it has been completed) */
    if (!(sim.k >= 4 && !sim.cur)) {
      ctx.save(); ctx.setLineDash([2, 4]); ctx.strokeStyle = rgba(ink2, c.dark ? 0.45 : 0.4); ctx.lineWidth = 1.3;
      ctx.beginPath();
      full.slice(0, -1).forEach(function (p2, i) { var q2 = sp(p2); if (i) ctx.lineTo(q2.x, q2.y); else ctx.moveTo(q2.x, q2.y); });
      ctx.stroke(); ctx.restore();
    }
    /* arcs of the current cycle */
    var arcs = sim.arcs.filter(function (a) { return a.cycle === sim.cycle; }), ca = currentArc();
    if (ca) arcs.push(ca);
    var mids = [];
    arcs.forEach(function (a) {
      var col = a.axis === P.X ? colX : colY, pts = arcPoints(a, a.frac == null ? 1 : a.frac).map(to2).map(sp);
      ctx.strokeStyle = rgba(col); ctx.lineWidth = 2.6;
      ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke();
      if (pts.length > 2) {
        var e1 = pts[pts.length - 1], e0 = pts[Math.max(0, pts.length - 3)];
        if (Math.hypot(e1.x - e0.x, e1.y - e0.y) > 0.5) arrowHead(ctx, e1.x, e1.y, e1.x - e0.x, e1.y - e0.y, 8, rgba(col));
        if (a.frac == null || a.frac > 0.5) mids.push({ m: pts[Math.floor(pts.length / 2)], k: a.k, col: col });
      }
    });
    var zc0 = { x: 0, y: 0 };
    full.forEach(function (p2) { var q2 = sp(p2); zc0.x += q2.x / full.length; zc0.y += q2.y / full.length; });
    mids.forEach(function (m) {
      var dx = m.m.x - zc0.x, dy = m.m.y - zc0.y, L = Math.hypot(dx, dy) || 1;
      badge(ctx, m.m.x + 14 * dx / L, m.m.y + 14 * dy / L, String(m.k + 1), rgba(surf), rgba(m.col), rgba(ink));
    });
    /* after a full cycle: the gap K p − p (solid) and the BCH prediction ε²[X,Y]p (dashed), drawn over the markers */
    var cycleDone = sim.k >= 4 && !sim.cur && sim.last;
    dotMark(ctx, s0.x, s0.y, cycleDone ? 4.2 : 5.5, rgba(surf), rgba(ink), 1.8);
    var cur = sp(to2(mv(poseNow(), P0)));
    dotMark(ctx, cur.x, cur.y, cycleDone ? 3.6 : 4.8, rgba(ink), rgba(surf), 1.6);
    if (cycleDone) {
      var e = sp(to2(sim.last.end)), g = sp(to2(add(ps, gapPred)));
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(ink2, 0.9); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(g.x, g.y); ctx.stroke(); ctx.restore();
      if (Math.hypot(g.x - s0.x, g.y - s0.y) > 14) arrowHead(ctx, g.x, g.y, g.x - s0.x, g.y - s0.y, 8, rgba(ink2, 0.9));
      ctx.strokeStyle = rgba(colZ); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      if (Math.hypot(e.x - s0.x, e.y - s0.y) > 14) arrowHead(ctx, e.x, e.y, e.x - s0.x, e.y - s0.y, 9, rgba(colZ));
      var gl = norm(sub(sim.last.end, ps)), gp = norm(gapPred);
      zl.put('gaps', '|Kp-p|=' + sig(gl, 4) + ',\\quad \\varepsilon^2|[X,Y]p|=' + sig(gp, 4), W / 2, H - 14, { size: '.74rem' });
    } else {
      zl.put('gaps', '\\text{after step 4: gap } Kp-p\\approx\\varepsilon^2[X,Y]\\,p', W / 2, H - 14, { size: '.74rem', color: 'var(--chart-ink-2)' });
    }
    placePKp(zl, s0, cycleDone ? sp(to2(sim.last.end)) : null, zc0, 11, [W, H]);
    /* zoom factor relative to the 3D view */
    if (geo3) zl.put('zf', '\\text{tangent plane at } p,\\ \\times' + fx(zs / geo3.scale, zs / geo3.scale < 10 ? 1 : 0), 10, 14, { align: 'l', size: '.72rem', color: 'var(--chart-ink-2)' });
    ctx.restore();
    zl.end();
  }

  /* ================================================================ chart */
  var curve = [];
  (function () { for (var i = 0; i <= 250; i++) { var e = EMAX * i / 250; curve.push([e, axisAngle(Kmat(e, 0)).angle]); } })();   // same for all pairs (cyclic symmetry)
  function drawChart() {
    var c = K.colors(el);
    K.attrs(cExact, { d: K.path(curve, C.x, C.y), stroke: c.series[2] });
    var bch = []; for (var i = 0; i <= 250; i++) { var e = EMAX * i / 250; bch.push([e, e * e]); }
    K.attrs(cBCH, { d: K.path(bch, C.x, C.y), stroke: c.ink2 });
    var eps = st.eps, th = axisAngle(Kmat(eps, st.pair)).angle;
    K.attrs(cNow, { x1: C.x(eps), x2: C.x(eps), y1: C.y(0), y2: C.y(YMAX), stroke: c.accent });
    K.attrs(mExact, { cx: C.x(eps), cy: C.y(th), fill: c.series[2], stroke: c.surface });
    K.attrs(mBCH, { cx: C.x(eps), cy: C.y(Math.min(eps * eps, YMAX)), fill: c.surface, stroke: c.ink2 });
    K.attrs(hLine, { stroke: c.axis });
    K.attrs(hDot, { fill: c.series[2], stroke: c.surface });
  }
  C.svg.addEventListener('pointermove', function (e) {
    var r = C.svg.getBoundingClientRect(), px = e.clientX - r.left;
    var eps = C.xInv(px);
    if (eps < 0 || eps > EMAX) { tip.hide(); K.attrs(hLine, { visibility: 'hidden' }); K.attrs(hDot, { visibility: 'hidden' }); return; }
    eps = Math.round(eps / 0.005) * 0.005;   // the slider's step: the values shown are the ones a click sets
    var th = axisAngle(Kmat(eps, st.pair)).angle;
    K.attrs(hLine, { x1: C.x(eps), x2: C.x(eps), y1: C.y(0), y2: C.y(YMAX), visibility: 'visible' });
    K.attrs(hDot, { cx: C.x(eps), cy: C.y(th), visibility: 'visible' });
    tip.show(K.tex('\\varepsilon=' + fx(eps, 3)) + '<br>' + K.tex('\\theta_K=' + fx(th, 4)) + '<br>' + K.tex('\\varepsilon^2=' + fx(eps * eps, 4)) +
      (eps > 0.01 ? '<br>rel. error ' + um(((eps * eps - th) / th >= 0 ? '+' : '') + fx((eps * eps - th) / th * 100, 2)) + ' %' : '') + '<br><span style="color:var(--chart-ink-2)">click to set ε</span>', C.x(eps), C.y(th));
  });
  C.svg.addEventListener('pointerleave', function () { tip.hide(); K.attrs(hLine, { visibility: 'hidden' }); K.attrs(hDot, { visibility: 'hidden' }); });
  C.svg.addEventListener('click', function (e) {
    var r = C.svg.getBoundingClientRect(), eps = clamp(C.xInv(e.clientX - r.left), 0.05, 1.2);
    eps = Math.round(eps / 0.005) * 0.005;
    st.eps = eps; slEps.set(eps, true); restart();
  });

  /* ================================================================ wiring */
  function drawAll() { draw3D(); drawZoom(); drawChart(); }
  cv.onResize(function () { draw3D(); drawZoom(); });
  zc.onResize(function () { drawZoom(); });
  var offTheme = K.onTheme(function () { readColours(); buildLegend(); syncUI(); drawAll(); });

  readColours();
  buildLegend();
  syncUI();
  drawAll();

  return { destroy: function () { lp.destroy(); if (offTheme) offTheme(); } };
});
