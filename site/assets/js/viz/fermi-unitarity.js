/* fermi-unitarity — Fermi theory vs W exchange (Electroweak §3).
 *
 * ν_μ e⁻ → μ⁻ ν_e at tree level, all fermion masses neglected (G_F from docs/CONSTANTS.md):
 *   Fermi contact      σ_F = G_F² s / π                       a₀ = √2 G_F s /(4π)        (pure J = 0)
 *   t-channel W        σ_W = (G_F² m_W²/π) · s/(s + m_W²)      a₀ = (√2 G_F m_W²/4π) ln(1 + s/m_W²) = (g²/16π) ln(1 + s/m_W²)
 *   J = 0 bound        |Re a₀| ≤ ½   ⇔   σ = 8π|a₀|²/s ≤ 2π/s   (electron-spin averaged, valid for a PURE J = 0 amplitude)
 * σ_F meets the bound at s* = √2 π/G_F  (√s* ≈ 617 GeV).  1 GeV⁻² = 3.894×10⁸ pb.
 * σ_W meets 2π/s at s_c = [π² + π√(π² + 2G_F²m_W⁴)]/(G_F² m_W²)  (√s_c ≈ 4.74 TeV for m_W = 80.36 GeV).  That is NOT a
 * unitarity violation: 2π/s bounds only a pure J = 0 amplitude, while W exchange spreads over many partial waves; its J = 0
 * wave is ≈ 0.07 there and reaches ½ only at √s ≈ 5×10¹⁴ GeV.
 * The m_W slider keeps G_F fixed, so g = √(8G_F/√2) m_W changes.
 */
VizKit.register('fermi-unitarity', function (el, opts) {
  'use strict';
  var K = VizKit, PI = Math.PI, SQ2 = Math.SQRT2, LN10 = Math.LN10;
  opts = opts || {};
  var dataset = opts.dataset || {};

  /* ------------------------------------------------------------ constants (docs/CONSTANTS.md) */
  var GF = 1.1663785e-5;          // GeV⁻², PDG26
  var PB = 3.894e8;               // pb per GeV⁻²
  var ME = 0.51099895e-3;         // GeV
  var MW0 = 80.36;                // GeV (world average 80.3625 ± 0.0077, rounded)
  var X0 = 1, X1 = 5000;          // √s range [GeV]
  var S_STAR = SQ2 * PI / GF;     // GeV²
  var RT_STAR = Math.sqrt(S_STAR);
  var PLANCK_L10 = 19;            // readouts beyond ~10¹⁹ GeV are reported as "> 10¹⁹ GeV"

  var st = { mw: MW0, view: 'sigma', lab: false };
  var pre = String(dataset.preset || '').toLowerCase();
  if (pre === 'a0') st.view = 'a0';
  if (pre === 'lab') st.lab = true;

  /* ------------------------------------------------------------ physics */
  function sigF(s) { return GF * GF * s / PI * PB; }                                   // pb
  function sigW(s, mw) { var m2 = mw * mw; return GF * GF * m2 / PI * s / (s + m2) * PB; }
  function sigB(s) { return 2 * PI / s * PB; }
  function a0F(s) { return SQ2 * GF * s / (4 * PI); }
  function a0W(s, mw) { var m2 = mw * mw; return SQ2 * GF * m2 / (4 * PI) * Math.log1p(s / m2); }
  function gOf(mw) { return Math.sqrt(8 * GF / SQ2) * mw; }
  /** log10 of the √s at which the J = 0 wave of W exchange reaches ½. */
  function log10RootW(mw) {
    var m2 = mw * mw, X = SQ2 * PI / (GF * m2);                  // ln(1 + s/m²) = X
    if (X < 600) return 0.5 * Math.log10(m2 * Math.expm1(X));
    return Math.log10(mw) + X / (2 * LN10);
  }
  /** s at which σ_W = 2π/s, i.e. G_F² m² s² = 2π² (s + m²). */
  function crossW(mw) { var m2 = mw * mw, A = GF * GF * m2; return (PI * PI + PI * Math.sqrt(PI * PI + 2 * A * m2)) / A; }
  function eLab(rts) { return rts * rts / (2 * ME); }             // E_ν = s/(2 m_e)  [GeV]
  function rtsOfE(E) { return Math.sqrt(2 * ME * E); }

  var VIEWS = {
    sigma: {
      y0: 1e-3, y1: 1e8, e0: -3, e1: 8,
      ylab: '$\\sigma(\\nu_\\mu e^-\\to\\mu^-\\nu_e)$ [pb]',
      excl: 'excluded for a pure $J=0$ amplitude', exclLeg: 'excluded for a pure $J=0$ amplitude',
      F: function (s) { return sigF(s); }, W: function (s) { return sigW(s, st.mw); }, B: sigB
    },
    a0: {
      y0: 1e-7, y1: 1e2, e0: -7, e1: 2,
      ylab: '$|a_0|$, the $J=0$ partial wave',
      excl: 'excluded by unitarity: $|\\mathrm{Re}\\,a_0|>\\tfrac12$', exclLeg: 'excluded: $|\\mathrm{Re}\\,a_0|>\\tfrac12$',
      F: a0F, W: function (s) { return a0W(s, st.mw); }, B: function () { return 0.5; }
    }
  };

  /* ------------------------------------------------------------ formatting */
  function sup(e) { return '10<sup>' + (e < 0 ? '−' + (-e) : e) + '</sup>'; }
  function pow10(v) { var e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : sup(e); }
  /** a×10ⁿ with `sig` significant digits (plain for 0.01 ≤ |v| < 10⁴). */
  function sci(v, sig) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 0.01 && a < 1e4) return K.fmt(v, sig);
    var e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
    if (Math.abs(+m.toPrecision(sig)) >= 10) { e += 1; m /= 10; }
    return (+m.toPrecision(sig)).toString().replace('-', '−') + '×' + sup(e);
  }
  function fromLog10(l, sig) {          // number given by its log10 (may be astronomically large)
    var e = Math.floor(l), m = Math.pow(10, l - e);
    if (+m.toPrecision(sig) >= 10) { e += 1; m /= 10; }
    if (e >= -2 && e < 4) return K.fmt(Math.pow(10, l), sig);
    return (+m.toPrecision(sig)).toString() + '×' + sup(e);
  }
  /** an energy in GeV with a sensible unit: 617 GeV, 4.74 TeV, 5.2×10¹⁴ GeV */
  function fmtE(gev) {
    if (!isFinite(gev)) return '—';
    if (gev >= 1e5) return sci(gev, 2) + ' GeV';
    if (gev >= 1000) return (gev / 1000).toPrecision(3) + ' TeV';
    return gev.toPrecision(3) + ' GeV';
  }
  /** where a₀ᵂ reaches ½, as "≈ 5.2×10¹⁴ GeV" (or "> 10¹⁹ GeV" beyond the Planck scale) */
  function atRootW(mw) {
    var lr = log10RootW(mw);
    if (lr > PLANCK_L10) return '&gt; 10<sup>19</sup> GeV';
    return '≈ ' + (lr < 5 ? fmtE(Math.pow(10, lr)) : fromLog10(lr, 2) + ' GeV');
  }
  function unit(view) { return view === 'sigma' ? ' pb' : ''; }

  /** Legend with TeX labels and inline-sized swatches (the stage CSS would stretch an svg to 100 %). */
  var SWS = 'display:inline-block;flex:none;';
  function legendEl(items) {
    var wrap = K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: '.78rem', color: 'var(--chart-ink-2)', lineHeight: '1.3' } });
    items.forEach(function (it) {
      var sw;
      if (it.kind === 'dash') sw = '<svg width="20" height="8" style="' + SWS + 'width:20px;height:8px" aria-hidden="true"><line x1="1" y1="4" x2="19" y2="4" stroke="' + it.color + '" stroke-width="2" stroke-dasharray="5 3"/></svg>';
      else if (it.kind === 'area') sw = '<svg width="16" height="12" style="' + SWS + 'width:16px;height:12px" aria-hidden="true"><rect x="0.5" y="0.5" width="15" height="11" rx="2" fill="' + it.fill + '" stroke="' + it.color + '" stroke-width="1"/></svg>';
      else sw = '<svg width="20" height="8" style="' + SWS + 'width:20px;height:8px" aria-hidden="true"><line x1="2" y1="4" x2="18" y2="4" stroke="' + it.color + '" stroke-width="2.5" stroke-linecap="round"/></svg>';
      wrap.appendChild(K.el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' }, html: sw + '<div>' + K.rich(it.label) + '</div>' }));
    });
    return wrap;
  }

  /* ------------------------------------------------------------ frame */
  var f = K.frame(el, {
    title: 'Fermi theory vs $W$ exchange',
    subtitle: '$\\nu_\\mu e^-\\to\\mu^-\\nu_e$ at tree level, and the $J=0$ unitarity bound',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }

  var box = K.el('div', { style: { position: 'relative' } });
  f.stage.appendChild(box);
  function decades(e0, e1) { var t = []; for (var e = e0; e <= e1; e++) t.push({ v: Math.pow(10, e) }); return t; }
  var MT = 16, MT_LAB = 58;
  var C = K.chart(box, {
    aspect: 1.28, minHeight: 330, maxHeight: 560,
    margin: { t: st.lab ? MT_LAB : MT, r: 22, b: 46, l: 64 },
    x: { min: X0, max: X1, log: true, label: '$\\sqrt s$ [GeV]' },
    y: { min: VIEWS[st.view].y0, max: VIEWS[st.view].y1, log: true, label: VIEWS[st.view].ylab, ticks: decades(VIEWS[st.view].e0, VIEWS[st.view].e1), format: pow10 },
    ariaLabel: 'Cross-section of muon-neutrino electron scattering versus centre-of-mass energy',
    onResize: function () { if (C.w > 0) drawAll(); }
  });
  C.svg.style.touchAction = 'pan-y';     // horizontal finger drags move the crosshair; vertical swipes scroll the page

  var P = {
    excl: K.svg('path', { stroke: 'none' }, C.plot),
    mwLine: K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '2 4' }, C.plot),
    plateau: K.svg('line', { 'stroke-width': 1.2, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round' }, C.plot),
    bound: K.svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '7 5' }, C.plot),
    W: K.svg('path', { fill: 'none', 'stroke-width': 2.25, 'stroke-linejoin': 'round' }, C.plot),
    F: K.svg('path', { fill: 'none', 'stroke-width': 2.25, 'stroke-linejoin': 'round' }, C.plot),
    drop: K.svg('line', { 'stroke-width': 1, 'stroke-dasharray': '3 3' }, C.overlay),
    mwDot: K.svg('circle', { r: 4, 'stroke-width': 2 }, C.overlay),
    wx: K.svg('circle', { r: 4.5, 'stroke-width': 2 }, C.overlay),      // σ_W meets 2π/s (σ view) / a₀ᵂ reaches ½ (a₀ view)
    cross: K.svg('circle', { r: 5.5, 'stroke-width': 2 }, C.overlay),
    hline: K.svg('line', { 'stroke-width': 1, visibility: 'hidden' }, C.overlay),
    hF: K.svg('circle', { r: 4.5, 'stroke-width': 2, visibility: 'hidden' }, C.overlay),
    hW: K.svg('circle', { r: 4.5, 'stroke-width': 2, visibility: 'hidden' }, C.overlay),
    hB: K.svg('circle', { r: 4.5, 'stroke-width': 2, visibility: 'hidden' }, C.overlay),
    top: K.svg('g', { class: 'axis' }, C.svg)
  };

  /* labels in the chart's HTML layer (TeX allowed) */
  function lab(html, style) {
    var n = K.el('div', { html: K.rich(html) });
    Object.assign(n.style, { fontSize: '.76rem' }, style || {});
    C.labels.appendChild(n);
    return {
      el: n,
      at: function (x, y, tr) { n.style.left = x + 'px'; n.style.top = y + 'px'; if (tr) n.style.transform = tr; n.style.display = ''; return this; },
      hide: function () { n.style.display = 'none'; return this; },
      html: function (h) { n.innerHTML = K.rich(h); return this; }
    };
  }
  var PILL = { padding: '0 3px', borderRadius: '4px' };
  var L = {
    F: lab('Fermi contact', Object.assign({ fontWeight: '700' }, PILL)),
    W: lab('$W$ exchange', Object.assign({ fontWeight: '700' }, PILL)),
    B: lab('$J=0$ bound', Object.assign({ color: 'var(--chart-ink-2)' }, PILL)),
    excl: lab(VIEWS[st.view].excl, Object.assign({ color: 'var(--chart-ink-2)', fontSize: '.72rem' }, PILL)),
    cross: lab('$\\sqrt{s_*}\\approx617\\GeV$', Object.assign({ fontWeight: '650' }, PILL)),
    mw: lab('$\\sqrt s=m_W$', { color: 'var(--chart-ink-2)', fontSize: '.72rem' }),
    plateau: lab('$G_F^2m_W^2/\\pi$', { color: 'var(--chart-ink-2)', fontSize: '.72rem' }),
    topTitle: lab('$E_\\nu$ [GeV] in the lab frame ($e^-$ at rest), $E_\\nu=s/2m_e$', { color: 'var(--chart-ink-2)', fontSize: '.74rem' })
  };
  var exclKey = st.view;
  var topTicks = [];

  var tip = K.tooltip(box);
  var TT = {
    rts: K.tex('\\sqrt s'), E: K.tex('E_\\nu'),
    sF: K.tex('\\sigma_F'), sW: K.tex('\\sigma_W'), sB: K.tex('2\\pi/s'),
    aF: K.tex('a_0^{F}'), aW: K.tex('a_0^{W}'), aB: K.tex('\\tfrac12'),
    fOver: K.rich('$\\sigma_F>2\\pi/s$: unitarity violated'),
    wOver: K.rich('$\\sigma_W>2\\pi/s$: <b>no</b> violation (not pure $J=0$)'),
    aFOver: K.rich('$a_0^F>\\tfrac12$: unitarity violated'),
    aWOver: K.rich('$a_0^W>\\tfrac12$: violated (strong coupling)')
  };

  /* ------------------------------------------------------------ colours */
  var COL;
  function readColors() {
    var c = K.colors(el);
    COL = c;
    COL.F = c.series[1]; COL.W = c.series[0]; COL.B = c.ink2; COL.ex = c.series[7];
  }
  readColors();

  /* ------------------------------------------------------------ label placement (keeps direct labels off the curves) */
  var curvesPx = [];
  function rectAt(n, x, y, ax, ay) { var w = n.offsetWidth, h = n.offsetHeight, l = x + ax * w, t = y + ay * h; return { l: l, t: t, r: l + w, b: t + h }; }
  function hitsCurves(R, pad) {
    for (var i = 0; i < curvesPx.length; i++) {
      var Pc = curvesPx[i];
      for (var j = 0; j < Pc.length; j++) { var p = Pc[j]; if (p[0] >= R.l - pad && p[0] <= R.r + pad && p[1] >= R.t - pad && p[1] <= R.b + pad) return true; }
    }
    return false;
  }
  function overlaps(R, list) { return list.some(function (Q) { return R.l < Q.r + 2 && Q.l < R.r + 2 && R.t < Q.b + 1 && Q.t < R.b + 1; }); }
  function insidePlot(R) { var m = C.margin; return R.l >= m.l + 2 && R.r <= C.w - m.r - 2 && R.t >= m.t + 2 && R.b <= C.h - m.b - 2; }
  /** Put label q at the first candidate {x, y, ax, ay} (ax, ay: anchor as fraction of its size) inside the plot, clear of curves and `taken`. */
  function place(q, cands, taken) {
    q.el.style.display = '';
    var best = cands[0];
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i], R = rectAt(q.el, c.x, c.y, c.ax, c.ay);
      if (insidePlot(R) && !hitsCurves(R, 3) && !overlaps(R, taken)) { best = c; break; }
    }
    q.at(best.x, best.y, 'translate(' + (best.ax * 100) + '%,' + (best.ay * 100) + '%)');
    taken.push(rectAt(q.el, best.x, best.y, best.ax, best.ay));
  }

  /* ------------------------------------------------------------ drawing */
  var XS = K.logspace(X0, X1, 320);
  function curve(fn) { return XS.map(function (x) { return [x, fn(x * x)]; }); }
  function inY(v) { return v >= C.yAxis.min && v <= C.yAxis.max; }
  function clampY(v) { return Math.min(C.yAxis.max, Math.max(C.yAxis.min, v)); }
  function toPx(pts) { var out = []; pts.forEach(function (p) { if (p[1] > 0 && isFinite(p[1])) out.push([C.x(p[0]), C.y(p[1])]); }); return out; }

  function drawAll() {
    if (!(C.w > 0)) return;
    var V = VIEWS[st.view], c = COL, m = C.margin, sig = st.view === 'sigma';
    var yTop = C.yAxis.max * 10;               // beyond the plot top (clipped)
    // excluded region above the bound
    var bpts = curve(V.B), wpts = curve(V.W), fpts = curve(V.F);
    var d = K.path(bpts, C.x, function (v) { return C.y(Math.min(v, yTop)); });
    d += 'L' + C.x(X1).toFixed(2) + ',' + C.y(yTop).toFixed(2) + 'L' + C.x(X0).toFixed(2) + ',' + C.y(yTop).toFixed(2) + 'Z';
    K.attrs(P.excl, { d: d, fill: K.alpha(c.ex, c.dark ? 0.1 : 0.065) });
    K.attrs(P.bound, { d: K.path(bpts, C.x, function (v) { return C.y(Math.min(v, yTop)); }), stroke: c.B });
    K.attrs(P.W, { d: K.path(wpts, C.x, C.y), stroke: c.W });
    K.attrs(P.F, { d: K.path(fpts, C.x, C.y), stroke: c.F });
    curvesPx = [toPx(fpts), toPx(wpts), toPx(bpts)];
    // √s = m_W marker: there the W curve has fallen to half the Fermi value (s/(s+m²) = ½; for a₀ to ln2 of it)
    var xm = C.x(st.mw), ym = C.y(clampY(V.W(st.mw * st.mw)));
    K.attrs(P.mwLine, { x1: xm, x2: xm, y1: ym, y2: C.h - m.b, stroke: c.ink2 });
    K.attrs(P.mwDot, { cx: xm, cy: ym, fill: c.surface, stroke: c.W });
    var mwLeft = st.mw > RT_STAR / 2.6 && st.mw < RT_STAR;          // keep clear of the crossing's drop line
    L.mw.at(xm + (mwLeft ? -5 : 5), C.h - m.b - 11, mwLeft ? 'translate(-100%,-50%)' : 'translate(0,-50%)');
    var taken = [rectAt(L.mw.el, xm + (mwLeft ? -5 : 5), C.h - m.b - 11, mwLeft ? -1 : 0, -0.5)];
    // the high-energy plateau of σ_W
    if (sig) {
      var pl = GF * GF * st.mw * st.mw / PI * PB;          // σ_W(∞)
      K.attrs(P.plateau, { x1: C.x(X0), x2: C.x(X1), y1: C.y(pl), y2: C.y(pl), stroke: K.alpha(c.W, 0.75), visibility: 'visible' });
      L.plateau.at(C.x(X0) + 6, C.y(pl) - 9, 'translate(0,-50%)');
      taken.push(rectAt(L.plateau.el, C.x(X0) + 6, C.y(pl) - 9, 0, -0.5));
    } else {
      K.attrs(P.plateau, { visibility: 'hidden' }); L.plateau.hide();
    }
    // the crossing of the Fermi curve with the bound
    var yc = sig ? sigF(S_STAR) : 0.5, xc = C.x(RT_STAR);
    K.attrs(P.cross, { cx: xc, cy: C.y(yc), fill: c.F, stroke: c.surface });
    K.attrs(P.drop, { x1: xc, x2: xc, y1: C.y(yc) + 6, y2: C.h - m.b, stroke: c.ink2 });
    L.cross.at(xc - 12, C.y(yc), 'translate(-100%,-50%)');      // inside the allowed wedge left of the crossing
    taken.push(rectAt(L.cross.el, xc - 12, C.y(yc), -1, -0.5));
    // W exchange vs the dashed line: σ view — σ_W meets 2π/s (allowed: not pure J = 0); a₀ view — a₀ᵂ reaches ½ (a real violation)
    var rc = Math.sqrt(crossW(st.mw)), lr = log10RootW(st.mw);
    if (sig && rc <= X1) K.attrs(P.wx, { cx: C.x(rc), cy: C.y(sigB(rc * rc)), fill: c.surface, stroke: c.ink2, visibility: 'visible' });
    else if (!sig && lr <= Math.log10(X1)) K.attrs(P.wx, { cx: C.x(Math.pow(10, lr)), cy: C.y(0.5), fill: c.W, stroke: c.surface, visibility: 'visible' });
    else K.attrs(P.wx, { visibility: 'hidden' });
    var lbg = K.alpha(c.surface, 0.86);
    [L.cross, L.W, L.F, L.B, L.excl].forEach(function (q) { q.el.style.background = lbg; });
    // direct labels, placed clear of the curves
    if (exclKey !== st.view) { exclKey = st.view; L.excl.html(V.excl); }
    place(L.excl, sig
      ? [{ x: C.x(X1) - 8, y: m.t + 8, ax: -1, ay: 0 }, { x: C.x(X1) - 8, y: m.t + 30, ax: -1, ay: 0 }]
      : [{ x: C.x(X1) - 8, y: m.t + 8, ax: -1, ay: 0 }, { x: C.x(X0) + 10, y: m.t + 8, ax: 0, ay: 0 }], taken);
    if (sig) {
      var xb = C.iw < 420 ? 25 : 18, yb = sigB(xb * xb);
      place(L.B, [{ x: C.x(xb) - 2, y: C.y(yb) + 8, ax: -1, ay: 0 }, { x: C.x(xb) + 10, y: C.y(yb) - 4, ax: 0, ay: -1 }], taken);
    } else {
      place(L.B, [{ x: C.x(1.6), y: C.y(0.5) + 7, ax: 0, ay: 0 }, { x: C.x(1.6), y: C.y(0.5) - 6, ax: 0, ay: -1 }], taken);
    }
    var fc = [];
    [2000, 1500, 1000, 3000, 700].forEach(function (x) { var y = C.y(V.F(x * x)); fc.push({ x: C.x(x) - 10, y: y - 4, ax: -1, ay: -1 }); });
    [2000, 1000].forEach(function (x) { var y = C.y(V.F(x * x)); fc.push({ x: C.x(x) + 10, y: y + 6, ax: 0, ay: 0 }); });
    place(L.F, fc, taken);
    // W label: right end of its curve, below or above it (the offset follows the curve across the label's width)
    L.W.el.style.display = '';
    var wl = L.W.el.offsetWidth, wc = [];
    [X1, 2500, 1200].forEach(function (xr) {
      var xR = C.x(xr) - 6, xL = Math.max(m.l, xR - wl);
      var yR = C.y(clampY(V.W(xr * xr))), xl = C.xInv(xL), yL = C.y(clampY(V.W(xl * xl)));
      wc.push({ x: xR, y: Math.max(yR, yL) + 7, ax: -1, ay: 0 }, { x: xR, y: Math.min(yR, yL) - 6, ax: -1, ay: -1 });
    });
    place(L.W, wc, taken);
    drawTopAxis();
  }

  function drawTopAxis() {
    P.top.innerHTML = '';
    topTicks.forEach(function (n) { n.remove(); });
    topTicks = [];
    if (!st.lab) { L.topTitle.hide(); return; }
    var m = C.margin, y = m.t;
    K.svg('line', { x1: m.l, x2: C.w - m.r, y1: y, y2: y }, P.top);
    var E0 = eLab(X0), E1 = eLab(X1);
    for (var e = Math.ceil(Math.log10(E0)); e <= Math.floor(Math.log10(E1)); e++) {
      for (var k = 1; k <= 9; k++) {
        var E = k * Math.pow(10, e);
        if (E < E0 || E > E1) continue;
        var x = C.x(rtsOfE(E));
        K.svg('line', { x1: x, x2: x, y1: y, y2: y - (k === 1 ? 5 : 3) }, P.top);
        if (k === 1 && (C.iw > 520 || e % 2 === 1)) {
          var n = K.el('div', { class: 'vk-tick', html: sup(e) });
          Object.assign(n.style, { left: x + 'px', top: (y - 13) + 'px', color: 'var(--chart-ink-2)', fontSize: '.72rem' });
          C.labels.appendChild(n);
          topTicks.push(n);
        }
      }
    }
    L.topTitle.at(m.l + C.iw / 2, 12, 'translate(-50%,-50%)');
  }

  /* ------------------------------------------------------------ hover (mouse) and tap / horizontal drag (touch) */
  var touchTip = false;
  function hover(e) {
    var r = C.svg.getBoundingClientRect(), px = e.clientX - r.left;
    var x = C.xInv(px);
    if (!(x >= X0 && x <= X1)) { unhover(); return; }
    var V = VIEWS[st.view], s = x * x, vF = V.F(s), vW = V.W(s), vB = V.B(s), c = COL, m = C.margin;
    K.attrs(P.hline, { x1: C.x(x), x2: C.x(x), y1: m.t, y2: C.h - m.b, stroke: c.ink2, visibility: 'visible' });
    [[P.hF, vF, c.F], [P.hW, vW, c.W], [P.hB, vB, c.B]].forEach(function (q) {
      K.attrs(q[0], { cx: C.x(x), cy: C.y(clampY(q[1])), fill: q[2], stroke: c.surface, visibility: inY(q[1]) ? 'visible' : 'hidden' });
    });
    var u = unit(st.view), sw = function (col) { return '<i style="display:inline-block;width:10px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px;background:' + col + '"></i>'; };
    var html = TT.rts + ' = ' + sci(x, 3) + ' GeV' + (st.lab ? '<br>' + TT.E + ' = ' + sci(eLab(x), 2) + ' GeV' : '') + '<br>' +
      (st.view === 'sigma'
        ? sw(c.F) + TT.sF + ' = ' + sci(vF, 3) + u + '<br>' + sw(c.W) + TT.sW + ' = ' + sci(vW, 3) + u + '<br>' + sw(c.B) + TT.sB + ' = ' + sci(vB, 3) + u
        : sw(c.F) + TT.aF + ' = ' + sci(vF, 3) + '<br>' + sw(c.W) + TT.aW + ' = ' + sci(vW, 3) + '<br>' + sw(c.B) + 'bound ' + TT.aB);
    var notes = [];
    if (vF > vB) notes.push(st.view === 'sigma' ? TT.fOver : TT.aFOver);
    if (vW > vB) notes.push(st.view === 'sigma' ? TT.wOver : TT.aWOver);
    if (notes.length) html += '<div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--rule);color:var(--chart-ink-2)">' + notes.join('<br>') + '</div>';
    tip.show(html, C.x(x), C.y(clampY(Math.max(vF, vW))));
  }
  function unhover() {
    tip.hide();
    [P.hline, P.hF, P.hW, P.hB].forEach(function (n) { K.attrs(n, { visibility: 'hidden' }); });
  }
  C.svg.addEventListener('pointermove', hover);
  C.svg.addEventListener('pointerdown', function (e) { touchTip = e.pointerType === 'touch'; hover(e); });
  C.svg.addEventListener('pointercancel', function () { touchTip = false; unhover(); });     // the page started to scroll
  // on touch screens pointerleave follows every tap: keep the readout until the next tap elsewhere
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  function tapOutside(e) { if (touchTip && !C.svg.contains(e.target)) { touchTip = false; unhover(); } }
  document.addEventListener('pointerdown', tapOutside, true);

  /* ------------------------------------------------------------ controls */
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Hover (or tap) the chart to read off the values. Move $m_W$: well below $\\sqrt s\\approx m_W$ the two theories agree; above it the $W$ propagator stops the growth.') }));
  }
  var gW = K.group(f.panel, 'W boson');
  var slMw = K.slider({
    parent: gW, label: 'Mass $m_W$', min: 20, max: 300, step: 0.01, value: st.mw,
    format: function (v) { return v.toFixed(2) + ' GeV'; },
    onInput: function (v) { st.mw = v; update(); }
  });
  var btns = K.el('div', { class: 'vk-btns' });
  gW.appendChild(btns);
  K.button({ parent: btns, label: 'Measured $m_W$', title: 'm_W = 80.36 GeV', onClick: function () { slMw.set(MW0); } });
  K.button({ parent: btns, label: 'Reset', onClick: reset });

  var segView = K.segmented({
    parent: f.panel, label: 'Plot', value: st.view,
    options: [{ value: 'sigma', label: 'cross-section $\\sigma$' }, { value: 'a0', label: 'partial wave $|a_0|$' }],
    onChange: function (v) { setView(v); }
  });
  var cbLab = K.checkbox({ parent: f.panel, label: 'lab-frame axis $E_\\nu=s/2m_e$', value: st.lab, onChange: function (v) { setLab(v); } });

  var below = K.el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', padding: '4px 6px 2px' } });
  f.stage.appendChild(below);
  var legendHost = K.el('div');
  below.appendChild(legendHost);
  function buildLegend() {
    legendHost.innerHTML = '';
    legendHost.appendChild(legendEl([
      { label: 'Fermi contact', color: COL.F },
      { label: '$W$ exchange', color: COL.W },
      { label: '$J=0$ bound', color: COL.B, kind: 'dash' },
      { label: VIEWS[st.view].exclLeg, color: K.alpha(COL.ex, 0.5), fill: K.alpha(COL.ex, COL.dark ? 0.16 : 0.1), kind: 'area' }
    ]));
  }
  buildLegend();

  var ro = K.readout({
    parent: f.panel, rows: [
      { key: '$\\sqrt{s_*}=(\\sqrt2\\pi/G_F)^{1/2}$', id: 'rts' },
      { key: '$\\sigma_F(s_*)=\\sqrt2\\,G_F$', id: 'sstar' },
      { key: '$E_\\nu$ at $s_*$ (lab)', id: 'elab' },
      { key: '$g=\\sqrt{8G_F/\\sqrt2}\\,m_W$', id: 'g' },
      { key: '$\\sigma_W(\\infty)=G_F^2m_W^2/\\pi$', id: 'plat' },
      { key: '$\\sigma_W=2\\pi/s$ at $\\sqrt s$', id: 'crossW' },
      { key: '$a_0^W=\\tfrac12$ at $\\sqrt s$', id: 'rootW' }
    ]
  });
  // the verdict on the σ_W crossing, recomputed for the current m_W
  var verdict = K.el('div', {
    'aria-live': 'polite',
    style: { padding: '8px 10px', borderRadius: '9px', border: '1px solid var(--accent-line)', background: 'var(--accent-soft)', fontSize: '.8rem', lineHeight: '1.45', color: 'var(--chart-ink)' }
  });
  f.panel.appendChild(verdict);
  K.note(below, 'Tree level, fermion masses neglected; $G_F=1.1663785\\times10^{-5}\\,\\mathrm{GeV}^{-2}$, $1\\,\\mathrm{GeV}^{-2}=3.894\\times10^{8}\\,$pb. ' +
    'Dashed: the $J=0$ unitarity bound $|\\mathrm{Re}\\,a_0|\\le\\tfrac12$. For this electron-spin-averaged cross-section it reads $\\sigma\\le2\\pi/s$, ' +
    'a limit on a <i>pure</i> $J=0$ amplitude such as the Fermi contact term. $W$ exchange is not pure $J=0$, so $\\sigma_W$ rising above the dashed line ' +
    '(at $\\sqrt s\\approx4.7\\TeV$ for the measured $m_W$) is <b>not</b> a unitarity violation: there its $J=0$ part, $a_0^W=\\tfrac{g^2}{16\\pi}\\ln(1+s/m_W^2)$, ' +
    'is only $\\approx0.07$, far below $\\tfrac12$ (see the $|a_0|$ plot).');

  /* ------------------------------------------------------------ state */
  var verdictKey = null;
  function updateVerdict() {
    var mw = st.mw, g = gOf(mw), sc = crossW(mw), rc = Math.sqrt(sc), aC = a0W(sc, mw), lr = log10RootW(mw);
    var key = rc.toPrecision(3) + '|' + aC.toPrecision(2) + '|' + lr.toFixed(2) + '|' + g.toFixed(2);
    if (key === verdictKey) return;
    verdictKey = key;
    function wave(lead) { return K.rich(lead + ', $a_0^W=\\tfrac{g^2}{16\\pi}\\ln(1+s/m_W^2)$, is only $' + K.fmt(aC, 2) + '$ there'); }
    var html;
    var strong = lr <= Math.log10(X1);
    if (rc <= X1) {
      html = '<b>' + K.rich('$\\sigma_W$ above the dashed line: not a violation.') + '</b> ' +
        K.rich('$\\sigma_W$ rises above $2\\pi/s$ at $\\sqrt s\\approx$') + ' ' + fmtE(rc) +
        K.rich(', but that line bounds only a pure $J=0$ amplitude. $W$ exchange spreads over many partial waves: ') + wave('its $J=0$ wave');
      if (strong) html += '. ' + K.rich('With $g\\approx' + g.toFixed(2) + '$, however, $a_0^W$ itself exceeds $\\tfrac12$ above $\\sqrt s$') + ' ' + atRootW(mw) +
        K.rich(': a genuine tree-level violation, because the coupling is strong (see the $|a_0|$ plot).');
      else html += K.rich(' and reaches $\\tfrac12$ only at $\\sqrt s$') + ' ' + atRootW(mw) + '.';
    } else {
      html = '<b>' + K.rich('$\\sigma_W$ stays below the dashed line up to $5\\TeV$.') + '</b> ' +
        K.rich('It would meet $2\\pi/s$ at $\\sqrt s\\approx$') + ' ' + fmtE(rc) +
        K.rich('. Even that would not be a unitarity violation, since the line bounds only a pure $J=0$ amplitude: ') + wave('the $J=0$ wave of $W$ exchange') +
        K.rich(' and reaches $\\tfrac12$ only at $\\sqrt s$') + ' ' + atRootW(mw) + '.';
    }
    verdict.innerHTML = html;
  }
  function updateReadouts() {
    ro.set('rts', RT_STAR.toFixed(1) + ' GeV');
    ro.set('sstar', sci(sigF(S_STAR), 3) + ' pb');
    ro.set('elab', sci(eLab(RT_STAR), 2) + ' GeV');
    ro.set('g', gOf(st.mw).toFixed(4));
    ro.set('plat', sci(GF * GF * st.mw * st.mw / PI * PB, 4) + ' pb');
    ro.set('crossW', '≈ ' + fmtE(Math.sqrt(crossW(st.mw))));
    ro.set('rootW', atRootW(st.mw));
    updateVerdict();
  }
  function update() { drawAll(); updateReadouts(); }
  function setView(v) {
    st.view = v;
    var V = VIEWS[v];
    C.yAxis.label = V.ylab;
    C.yAxis.ticks = decades(V.e0, V.e1);
    unhover();
    C.setY(V.y0, V.y1);              // redraws axes; onResize → drawAll
    buildLegend();
    drawAll();
  }
  function setLab(v) {
    st.lab = v;
    C.margin.t = v ? MT_LAB : MT;
    C.redraw();
    drawAll();
  }
  function reset() {
    st.mw = MW0; slMw.set(MW0, true);
    if (st.view !== 'sigma') { segView.set('sigma', true); setView('sigma'); }
    if (st.lab) { cbLab.set(false, true); setLab(false); }
    update();
  }

  var offTheme = K.onTheme(function () { readColors(); buildLegend(); drawAll(); });
  update();
  return { destroy: function () { offTheme(); document.removeEventListener('pointerdown', tapOutside, true); } };
});
