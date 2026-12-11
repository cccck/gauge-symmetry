/* Reference example for figure authors (not used on any page; open dev/viz.html?id=_example).
   Shows the VizKit patterns: frame, chart with log axis + TeX labels, sliders, segmented control,
   readouts, tooltip/crosshair, theme changes, and a drag-to-rotate 3D canvas. */
VizKit.register('_example', function (el, opts) {
  var K = VizKit;
  var f = K.frame(el, { title: 'Reference example: running coupling and a 3D surface', subtitle: 'Toolkit demo', layout: 'side' });

  // --- state
  var st = { a0: 0.118, nf: 5, mode: 'chart' };

  // --- controls
  var g1 = K.group(f.panel, 'Parameters');
  K.slider({ parent: g1, label: '$\\alpha_s(m_Z)$', min: 0.10, max: 0.13, step: 0.001, value: st.a0, format: function (v) { return v.toFixed(3); }, onInput: function (v) { st.a0 = v; draw(); } });
  K.slider({ parent: g1, label: 'Active flavours $n_f$', min: 3, max: 6, step: 1, value: st.nf, format: function (v) { return String(v); }, onInput: function (v) { st.nf = v; draw(); } });
  K.segmented({ parent: f.panel, label: 'View', value: st.mode, options: [{ value: 'chart', label: 'Chart' }, { value: '3d', label: '3D' }], onChange: function (v) { st.mode = v; show(); } });
  var ro = K.readout({ parent: f.panel, rows: [{ key: '$\\beta_0$', id: 'b0' }, { key: '$\\Lambda^{(1\\text{-loop})}$', id: 'lam' }] });
  K.note(f.panel, 'One-loop running only; flavour thresholds ignored.');

  // --- chart view
  var chartBox = K.el('div');
  f.stage.appendChild(chartBox);
  var C = K.chart(chartBox, {
    aspect: 1.7, minHeight: 260,
    x: { min: 1, max: 1000, log: true, label: '$Q$ [GeV]' },
    y: { min: 0, max: 0.5, label: '$\\alpha_s(Q)$' },
    onResize: function () { draw(); }
  });
  var line = K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, C.plot);
  var dot = K.svg('circle', { r: 4.5, 'stroke-width': 2, visibility: 'hidden' }, C.overlay);
  var tip = K.tooltip(chartBox);
  C.svg.addEventListener('pointermove', function (e) {
    var r = C.svg.getBoundingClientRect(), px = e.clientX - r.left;
    var q = C.xInv(px);
    if (q < 1 || q > 1000) { tip.hide(); return; }
    var a = alpha(q);
    K.attrs(dot, { cx: C.x(q), cy: C.y(a), visibility: 'visible' });
    tip.show(K.tex('Q=' + q.toPrecision(3) + '\\,\\mathrm{GeV}') + '<br>' + K.tex('\\alpha_s=' + a.toFixed(4)), C.x(q), C.y(a));
  });
  C.svg.addEventListener('pointerleave', function () { tip.hide(); K.attrs(dot, { visibility: 'hidden' }); });

  function b0() { return 11 - 2 * st.nf / 3; }
  function alpha(q) { return st.a0 / (1 + b0() * st.a0 / (4 * Math.PI) * Math.log(q * q / (91.1876 * 91.1876))); }

  // --- 3D view
  var box3 = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box3);
  var cv = K.canvas(box3, { aspect: 1.5, minHeight: 260, maxHeight: 460 });
  var cam = { yaw: 0.7, pitch: -0.55, dist: 9, scale: 60, cx: 0, cy: 0 };   // pitch < 0: look down onto the surface
  K.drag3d(cv.canvas, cam, draw3d);
  box3.appendChild(K.el('div', { class: 'vk-drag-hint', text: 'Drag to rotate' }));
  cv.onResize(draw3d);

  function draw3d() {
    var c = K.colors(el), ctx = cv.ctx, w = cv.width, h = cv.height;
    cam.cx = w / 2; cam.cy = h * 0.58; cam.scale = Math.min(w, h) * 0.17;
    cv.clear();
    var quads = [], N = 26, R = 2.2;
    function V(x, y) { var r2 = x * x + y * y; return Math.min(1.6, 0.35 * (r2 - 1.4) * (r2 - 1.4) - 0.6); }
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
      var x0 = -R + 2 * R * i / N, x1 = -R + 2 * R * (i + 1) / N, y0 = -R + 2 * R * j / N, y1 = -R + 2 * R * (j + 1) / N;
      var pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(function (p) { return K.project([p[0], p[1], V(p[0], p[1])], cam); });
      var depth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4;
      quads.push({ pts: pts, depth: depth, z: V((x0 + x1) / 2, (y0 + y1) / 2) });
    }
    quads.sort(function (a, b) { return b.depth - a.depth; });
    quads.forEach(function (q) {
      ctx.beginPath(); q.pts.forEach(function (p, k) { if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.closePath();
      var t = K.clamp((q.z + 0.6) / 1.6, 0, 1);
      ctx.fillStyle = K.mix('#257de0', '#f2a600', t);
      ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = K.alpha(c.surface, 0.5); ctx.lineWidth = 0.6; ctx.stroke();
    });
  }

  function draw() {
    var c = K.colors(el);
    var pts = K.logspace(1, 1000, 200).map(function (q) { return [q, alpha(q)]; });
    K.attrs(line, { d: K.path(pts, C.x, C.y), stroke: c.series[0] });
    K.attrs(dot, { fill: c.series[0], stroke: c.surface });
    ro.set('b0', K.fmt(b0(), 4));
    ro.set('lam', K.fmt(91.1876 * Math.exp(-2 * Math.PI / (b0() * st.a0)) * 1000, 3) + ' MeV');
  }
  function show() {
    chartBox.style.display = st.mode === 'chart' ? '' : 'none';
    box3.style.display = st.mode === '3d' ? '' : 'none';
    if (st.mode === '3d') { cv.layout(); draw3d(); } else { C.redraw(); }
  }
  K.onTheme(function () { draw(); draw3d(); });
  show(); draw();
  return {};
});
