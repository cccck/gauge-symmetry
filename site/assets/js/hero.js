/* Landing-page hero: the SU(3) weight lattice. Weights of the 3, 3̄, 8 and 10 light up in turn;
   faint lines run along the six root directions. Pauses when off-screen; static if reduced motion.
   The diagram sits right of the text on wide screens; where that spot would cover text (phones, tablets)
   it moves to the nearest clear spot, shrinking if needed (the stylesheet leaves a band for it below the
   formula on phones), and is only drawn faintly if no clear spot exists. */
(function () {
  var cv = document.getElementById('hero-canvas');
  if (!cv) return;
  var hero = cv.parentNode;
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1, t0 = performance.now(), visible = true, raf = 0;
  var S3 = Math.sqrt(3);
  // simple roots α1 = (1, 0), α2 = (−1/2, √3/2); fundamental weights ω1 = (1/2, √3/6), ω2 = (0, √3/3)
  var w1 = [0.5, S3 / 6], w2 = [0, S3 / 3];
  function wt(a, b) { return [a * w1[0] + b * w2[0], a * w1[1] + b * w2[1]]; }
  // weights of a few irreps in Dynkin-label coordinates (multiplicity ignored for drawing)
  var IRREPS = [
    { name: '3', pts: [[1, 0], [-1, 1], [0, -1]] },
    { name: '3̄', pts: [[0, 1], [1, -1], [-1, 0]] },
    { name: '8', pts: [[1, 1], [2, -1], [-1, 2], [0, 0], [1, -2], [-2, 1], [-1, -1]] },
    { name: '10', pts: [[3, 0], [1, 1], [-1, 2], [-3, 3], [2, -1], [0, 0], [-2, 1], [1, -2], [-1, -1], [0, -3]] },
  ];
  // extent of every irrep over the whole rotation wobble, in lattice units (x right, y up)
  var EXT = (function () {
    var e = { l: 0, r: 0, b: 0, t: 0 };
    for (var rot = 0.14; rot <= 0.22; rot += 0.01) {
      var c = Math.cos(rot), s = Math.sin(rot);
      IRREPS.forEach(function (ir) {
        ir.pts.forEach(function (q) {
          var v = wt(q[0], q[1]), x = c * v[0] - s * v[1], y = s * v[0] + c * v[1];
          e.l = Math.min(e.l, x); e.r = Math.max(e.r, x); e.b = Math.min(e.b, y); e.t = Math.max(e.t, y);
        });
      });
    }
    return e;
  })();
  var place = { cx: 0, cy: 0, sc: 0, faint: false };
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  /** Screen box of the drawing (dots, hull and the label right of it) for a centre and scale. */
  function box(cx, cy, sc) { return [cx + EXT.l * sc - 8, cy - EXT.t * sc - 12, cx + EXT.r * sc + 40, cy - EXT.b * sc + 8]; }
  function hits(b, obs) {
    for (var i = 0; i < obs.length; i++) { var o = obs[i]; if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) return true; }
    return false;
  }
  /** Choose centre and scale so that the drawing covers no text: line boxes of the hero text, so the
   *  ragged ends of lines count as free space. Keeps the default spot whenever it is clear. */
  function layout() {
    var cr = cv.getBoundingClientRect(), obs = [], PAD = 10;
    Array.prototype.forEach.call(hero.querySelectorAll('.kicker, h1, p.sub, .formula'), function (el) {
      var rs;
      if (el.classList.contains('formula')) rs = [el.getBoundingClientRect()];
      else { var r = document.createRange(); r.selectNodeContents(el); rs = r.getClientRects(); }
      for (var i = 0; i < rs.length; i++) {
        var b = rs[i];
        if (b.width && b.height) obs.push([b.left - cr.left - PAD, b.top - cr.top - PAD, b.right - cr.left + PAD, b.bottom - cr.top + PAD]);
      }
    });
    var sc0 = Math.min(W, H) * 0.115, cx0 = W * 0.74, cy0 = H * 0.5;
    place = { cx: cx0, cy: cy0, sc: sc0, faint: false };
    if (!obs.length || !hits(box(cx0, cy0, sc0), obs)) return;
    var steps = [1, 0.85, 0.7];
    for (var k = 0; k < steps.length; k++) {
      var sc = sc0 * steps[k], best = null;
      for (var cy = 0; cy <= H; cy += 6) {
        for (var cx = 0; cx <= W; cx += 6) {
          var b = box(cx, cy, sc);
          if (b[0] < 4 || b[1] < 4 || b[2] > W - 4 || b[3] > H - 4 || hits(b, obs)) continue;
          var d = Math.hypot(cx - cx0, cy - cy0);   // stay as close to the default spot as possible
          if (!best || d < best.d) best = { cx: cx, cy: cy, d: d };
        }
      }
      if (best) { place = { cx: best.cx, cy: best.cy, sc: sc, faint: false }; return; }
    }
    place = { cx: cx0, cy: cy0, sc: sc0 * 0.7, faint: true };   // no clear spot: draw faintly behind the text
  }
  function resize() {
    cancelAnimationFrame(raf);   // draw() below starts the loop again
    var r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    draw(performance.now());
  }
  function draw(now) {
    var t = Math.max(0, (now - t0) / 1000);   // the first rAF timestamp can precede t0
    ctx.clearRect(0, 0, W, H);
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var ink = dark ? 'rgba(200,205,230,' : 'rgba(40,44,70,';
    var acc = [css('--acc-prelude'), css('--acc-ew'), css('--acc-strong'), css('--acc-higgs')];
    var cx = place.cx, cy = place.cy, sc = place.sc, fade = place.faint ? 0.3 : 1;
    var rot = reduce ? 0.18 : 0.18 + 0.035 * Math.sin(t * 0.12);
    var c = Math.cos(rot), s = Math.sin(rot);
    function P(v) { return [cx + sc * (c * v[0] - s * v[1]), cy - sc * (s * v[0] + c * v[1])]; }
    // lattice
    ctx.lineWidth = 1;
    for (var a = -9; a <= 9; a++) for (var b = -9; b <= 9; b++) {
      var p = P(wt(a, b));
      if (p[0] < -20 || p[0] > W + 20 || p[1] < -20 || p[1] > H + 20) continue;
      var d = Math.hypot(p[0] - cx, p[1] - cy) / (sc * 6);
      ctx.fillStyle = ink + (0.22 * Math.max(0, 1 - d * 0.7)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, 6.283); ctx.fill();
    }
    // root directions through the origin
    var roots = [[1, 0], [0.5, S3 / 2], [-0.5, S3 / 2]];
    ctx.strokeStyle = ink + '0.10)';
    roots.forEach(function (r) {
      var A = P([-12 * r[0], -12 * r[1]]), B = P([12 * r[0], 12 * r[1]]);
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
    });
    // cycling irreps
    var period = 4.5, k = reduce ? 2 : Math.floor(t / period) % IRREPS.length, ph = reduce ? 0.5 : (t % period) / period;
    var alpha = fade * (reduce ? 1 : Math.min(1, ph * 4) * Math.min(1, (1 - ph) * 4));
    var ir = IRREPS[k], col = acc[k % acc.length];
    var pts = ir.pts.map(function (q) { return P(wt(q[0], q[1])); });
    // hull
    var hull = convexHull(pts);
    ctx.globalAlpha = 0.85 * alpha;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); hull.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = col; ctx.globalAlpha = 0.07 * alpha; ctx.fill();
    ctx.globalAlpha = alpha;
    pts.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 6.283); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = dark ? '#0e1015' : '#fbfaf6'; ctx.stroke(); });
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = col; ctx.textAlign = 'left';
    var top = hull.reduce(function (m, p) { return p[0] > m[0] ? p : m; }, hull[0]);
    ctx.fillText(ir.name, top[0] + 14, top[1] + 5);
    ctx.globalAlpha = 1;
    if (!reduce && visible) raf = requestAnimationFrame(draw);
  }
  function convexHull(P) {
    var pts = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (pts.length < 3) return pts;
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 1e-9) lo.pop(); lo.push(p); });
    pts.slice().reverse().forEach(function (p) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 1e-9) up.pop(); up.push(p); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  // the hero changes size with the window, and its text reflows when fonts arrive
  if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
  else window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  // a running loop picks the new colours up by itself; a static drawing is redrawn
  document.addEventListener('themechange', function () { if (reduce || !visible) draw(performance.now()); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting; cancelAnimationFrame(raf); if (visible && !reduce) raf = requestAnimationFrame(draw);
  }).observe(cv);
  resize();
})();
