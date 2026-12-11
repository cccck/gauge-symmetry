/* higgs-decays — How the Higgs boson decays (Higgs §8).
 *
 * Standard-Model branching ratios at m_H = 125.1 GeV from the LHC Higgs Cross Section Working Group,
 * Yellow Report 4 (CERN-2017-002), exactly as listed in docs/CONSTANTS.md:
 *   bb 58.1 %, WW* 21.5 %, gg 8.18 %, ττ 6.26 %, cc 2.88 %, ZZ* 2.64 %, γγ 0.227 %, Zγ 0.154 %, μμ 0.0217 %.
 * Total width Γ_H = 4.10 MeV (YR4); partial widths Γ_i = BR_i × Γ_H; lifetime ħ/Γ_H.
 *
 * Horizontal bars (sorted by BR, or grouped by decay mechanism), linear | log scale with an animated
 * transition, a secondary top axis for the partial width, hover/tap tooltips (BR, Γ_i, mechanism),
 * discovery channels γγ and ZZ* → 4ℓ highlighted.
 */
VizKit.register('higgs-decays', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  injectStyle();

  /* ------------------------------------------------------------------ data */
  var MH = 125.1;                 // GeV   (CONSTANTS.md: quote 125.1 GeV)
  var GAMMA_H = 4.10;             // MeV   SM total width, YR4
  var HBAR = 6.582119569e-22;     // MeV s (CODATA, exact in SI)
  var HBARC = 197.327;            // MeV fm

  var MECH = {
    yuk:   { name: 'tree-level Yukawa coupling', legend: 'tree-level Yukawa ($hf\\bar f$)', slot: 0, hatch: false },
    gauge: { name: 'tree-level gauge coupling', legend: 'tree-level gauge ($hVV^*$)', slot: 1, hatch: false },
    loop:  { name: 'loop-induced', legend: 'loop-induced (top, $W$ loops)', slot: 6, hatch: true }
  };
  var MECH_ORDER = ['yuk', 'gauge', 'loop'];

  var CH = [
    { tex: 'b\\bar b', pct: 58.1, str: '58.1', mech: 'yuk',
      how: 'Fermions couple to $h$ through their Yukawa coupling $m_f/v$, so the rate grows like $N_c\\,m_f^2$. The $b$ quark is the heaviest fermion with $2m_f<m_H$ and comes in three colours, so it dominates (its running mass at the scale $m_H$ enters).' },
    { tex: 'WW^{*}', pct: 21.5, str: '21.5', mech: 'gauge',
      how: 'The $hWW$ vertex is $2m_W^2/v$. Because $m_H<2m_W$, one $W$ must be off-shell ($W^*$); the large coupling compensates the phase-space suppression.' },
    { tex: 'gg', pct: 8.18, str: '8.18', mech: 'loop',
      how: 'Gluons are massless and have no tree-level coupling to $h$. The top-quark loop dominates &mdash; the same loop that makes gluon fusion the main production mode at the LHC.' },
    { tex: '\\tau^+\\tau^-', pct: 6.26, str: '6.26', mech: 'yuk',
      how: 'Yukawa coupling $m_\\tau/v$; the rate scales as $m_\\tau^2$, with no colour factor.' },
    { tex: 'c\\bar c', pct: 2.88, str: '2.88', mech: 'yuk',
      how: 'Yukawa coupling $m_c/v$, colour factor 3. Hard to isolate at a hadron collider: it requires identifying charm jets.' },
    { tex: 'ZZ^{*}', pct: 2.64, str: '2.64', mech: 'gauge', disc: true, discTag: 'discovery channel via $ZZ^*\\to4\\ell$',
      how: 'The $hZZ$ vertex is $2m_Z^2/v$; one $Z$ is off-shell. <b>Discovery channel</b> $ZZ^*\\to4\\ell$ ($\\ell=e,\\mu$): rare, but all four leptons are measured precisely, giving a sharp mass peak over a small background.' },
    { tex: '\\gamma\\gamma', pct: 0.227, str: '0.227', mech: 'loop', disc: true, discTag: 'discovery channel: rare but clean',
      how: 'The photon is massless and neutral: $h$ couples to it only through loops of massive charged particles &mdash; mainly the $W$ loop, partly cancelled by the top loop. <b>Discovery channel</b>: a narrow peak in the two-photon mass spectrum.' },
    { tex: 'Z\\gamma', pct: 0.154, str: '0.154', mech: 'loop',
      how: 'Through $W$ and top loops, like $\\gamma\\gamma$. First evidence: ATLAS + CMS combination, 3.4&sigma; (2024).' },
    { tex: '\\mu^+\\mu^-', pct: 0.0217, str: '0.0217', mech: 'yuk',
      how: 'Yukawa coupling $m_\\mu/v$ of a second-generation lepton. Evidence: CMS 3.0&sigma; (2021), ATLAS 3.4&sigma; (2025); not yet observed at 5&sigma;.' }
  ];
  var N = CH.length;
  var SUM = CH.reduce(function (s, c) { return s + c.pct; }, 0);

  var LIN = { min: 0, max: 60 };
  var LOG = { min: 0.01, max: 100 };

  /* ----------------------------------------------------------------- state */
  var st = { log: false, sort: 'br', disc: true, hover: -1 };

  /* ----------------------------------------------------------------- frame */
  var f = K.frame(el, {
    title: 'How the Higgs boson decays',
    subtitle: 'SM branching ratios at $m_H=125.1\\GeV$',
    layout: 'side'
  });

  /* -------------------------------------------------------------- controls */
  if (opts.track === 'explorer') K.note(f.panel, 'Hover over (or tap) a bar to see its partial width and how that decay happens.');
  var segScale = K.segmented({
    parent: f.panel, label: 'Scale', value: 'lin',
    options: [{ value: 'lin', label: 'Linear' }, { value: 'log', label: 'Logarithmic' }],
    onChange: function (v) { setScale(v === 'log', true); }
  });
  var segSort = K.segmented({
    parent: f.panel, label: 'Order', value: 'br',
    options: [{ value: 'br', label: 'By BR' }, { value: 'mech', label: 'By mechanism' }],
    onChange: function (v) { st.sort = v; retarget(true); }
  });
  var cbDisc = K.checkbox({
    parent: f.panel, label: 'Highlight the discovery channels $\\gamma\\gamma$ and $ZZ^*\\to4\\ell$', value: true,
    onChange: function (v) { st.disc = v; render(); }
  });

  var gRo = K.group(f.panel, 'Total width and lifetime');
  var ro = K.readout({
    parent: gRo, rows: [
      { key: 'total width $\\Gamma_H$ (SM)', id: 'gam' },
      { key: 'lifetime $\\tau_H=\\hbar/\\Gamma_H$', id: 'tau' },
      { key: 'decay length $c\\tau_H$', id: 'ctau' },
      { key: '$\\Gamma_H/m_H$', id: 'ratio' },
      { key: 'measured $\\Gamma_H$ (off-shell)', id: 'meas' },
      { key: 'sum of listed BRs', id: 'sum' }
    ]
  });
  ro.set('gam', '4.10 MeV');
  ro.set('tau', K.fmt(HBAR / GAMMA_H, 2) + ' s');
  ro.set('ctau', K.fmt(HBARC / GAMMA_H, 2) + ' fm');
  ro.set('ratio', K.fmt(GAMMA_H * 1e-3 / MH, 2));
  ro.set('meas', '3.0<span class="hd-ud"><span>+1.5</span><span>\u22120.7</span></span> MeV');
  ro.set('sum', SUM.toFixed(2) + ' %');
  K.note(f.panel, 'Standard-Model predictions of the LHC Higgs Cross Section Working Group (Yellow Report 4) at $m_H=125.1\\GeV$; theory uncertainties not shown. Partial width $\\Gamma_i=\\mathrm{BR}_i\\times\\Gamma_H$ with $\\Gamma_H=4.10\\MeV$. The measured width (PDG 2026 average) assumes equal on- and off-shell couplings.');

  /* ----------------------------------------------------------------- chart */
  var box = K.el('div', { class: 'hd-box', style: { position: 'relative' } });
  f.stage.appendChild(box);
  var ROW_H = 40;
  var M_FULL = { l: 64, r: 70 };
  var M = { t: 50, r: M_FULL.r, b: 46, l: M_FULL.l };
  var C = null;
  /** Shrink the side margins while the box is narrower than they need (e.g. a zero-width layout pass during
   *  lazy mounting or printing), so the plot width never goes negative. Returns true if they changed. */
  function fitMargins() {
    var w = Math.max(120, box.clientWidth), full = M_FULL.l + M_FULL.r, room = w - 60;
    var sc = room >= full ? 1 : Math.max(0, room) / full, mm = C ? C.margin : M;
    var l = Math.floor(M_FULL.l * sc), r = Math.floor(M_FULL.r * sc);
    if (mm.l === l && mm.r === r) return false;
    mm.l = l; mm.r = r;
    return true;
  }
  fitMargins();
  // created before the chart's own ResizeObserver, so it runs first and the chart redraws with fitted margins
  var marginRO = window.ResizeObserver ? new ResizeObserver(function () { if (fitMargins() && C) C.redraw(); }) : null;
  if (marginRO) marginRO.observe(box);
  C = K.chart(box, {
    height: N * ROW_H + M.t + M.b, margin: M,
    x: { min: LIN.min, max: LIN.max, label: 'branching ratio [%]', ticks: linTicks(), format: linFmt },
    y: { min: 0, max: N, ticks: [] },
    ariaLabel: 'Horizontal bar chart of Higgs boson branching ratios',
    onResize: function () { relayout(); }
  });
  var X = C.xAxis;
  var uidp = 'hd' + Math.random().toString(36).slice(2, 8);

  // background layer (row bands) below the grid
  var gBack = K.svg('g', null);
  C.svg.insertBefore(gBack, C.svg.firstChild);
  var defs = K.svg('defs', null, C.svg);
  var hatchPat = K.svg('pattern', { id: uidp + '-hatch', patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: 'rotate(45)' }, defs);
  var hatchBg = K.svg('rect', { width: 6, height: 6 }, hatchPat);
  var hatchLn = K.svg('line', { x1: 1.5, y1: 0, x2: 1.5, y2: 6, 'stroke-width': 2.2 }, hatchPat);
  var gSep = K.svg('g', null, C.plot);
  var gTop = K.svg('g', { class: 'axis' }, C.overlay);

  var bands = CH.map(function () { return K.svg('rect', { x: 0, height: 0, width: 0, rx: 4 }, gBack); });
  var bars = CH.map(function () { return K.svg('rect', { rx: 2.5, 'stroke-width': 1 }, C.plot); });
  var catLab = CH.map(function (ch) {
    var n = K.el('div', { class: 'hd-cat', html: K.tex(ch.tex) });
    C.labels.appendChild(n); return n;
  });
  var valLab = CH.map(function (ch) {
    var n = K.el('div', { class: 'hd-val' }, [
      K.el('span', { class: 'hd-num', text: ch.str + ' %' }),
      ch.disc ? K.el('b', { class: 'hd-star', text: '\u2605', 'aria-hidden': 'true' }) : null,
      ch.disc ? K.el('span', { class: 'hd-tag', html: K.rich(ch.discTag) }) : null
    ]);
    C.labels.appendChild(n); return n;
  });
  var topLabs = [];
  var topTitle = K.el('div', { class: 'hd-top-title' });
  C.labels.appendChild(topTitle);

  var tip = K.tooltip(box);

  var legendEl = K.el('div', { class: 'hd-legend', role: 'list' });
  f.stage.appendChild(legendEl);
  var legendSw = {};
  MECH_ORDER.forEach(function (k) {
    var sw = K.svg('svg', { width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': 'true' });
    legendSw[k] = sw;
    legendEl.appendChild(K.el('div', { class: 'hd-li', role: 'listitem' }, [sw, K.el('div', { html: K.rich(MECH[k].legend) })]));
  });
  var discLegend = K.el('div', { class: 'hd-li', role: 'listitem' }, [
    K.el('b', { class: 'hd-star', text: '\u2605' }), K.el('div', { text: 'discovery channel (2012)' })
  ]);
  legendEl.appendChild(discLegend);

  /* ------------------------------------------------------------- geometry */
  var cur = CH.map(function () { return { yc: 0, x1: 0 }; });
  var tgt = CH.map(function () { return { yc: 0, x1: 0 }; });
  var from = null, tween = 0;
  var anim = K.loop(box, function (dt) {
    tween = Math.min(1, tween + dt / 0.5);
    var e = tween < 0.5 ? 4 * tween * tween * tween : 1 - Math.pow(-2 * tween + 2, 3) / 2;
    for (var i = 0; i < N; i++) {
      cur[i].yc = from[i].yc + (tgt[i].yc - from[i].yc) * e;
      cur[i].x1 = from[i].x1 + (tgt[i].x1 - from[i].x1) * e;
    }
    render();
    if (tween >= 1) anim.stop();
  });

  function order() {
    var idx = CH.map(function (_, i) { return i; });
    if (st.sort === 'br') idx.sort(function (a, b) { return CH[b].pct - CH[a].pct; });
    else idx.sort(function (a, b) {
      var ga = MECH_ORDER.indexOf(CH[a].mech), gb = MECH_ORDER.indexOf(CH[b].mech);
      return ga !== gb ? ga - gb : CH[b].pct - CH[a].pct;
    });
    return idx;
  }
  function rowH() { return C.ih / N; }
  function computeTargets() {
    var ord = order(), rh = rowH();
    ord.forEach(function (i, k) {
      tgt[i].yc = C.margin.t + (k + 0.5) * rh;
      tgt[i].x1 = C.x(Math.max(CH[i].pct, X.min));
    });
    return ord;
  }
  function startTween() {
    if (K.reducedMotion) { for (var i = 0; i < N; i++) { cur[i].yc = tgt[i].yc; cur[i].x1 = tgt[i].x1; } render(); return; }
    from = cur.map(function (o) { return { yc: o.yc, x1: o.x1 }; });
    tween = 0;
    anim.start();
  }
  function retarget(animate) {
    computeTargets();
    drawSeparators();
    if (animate) startTween();
    else { for (var i = 0; i < N; i++) { cur[i].yc = tgt[i].yc; cur[i].x1 = tgt[i].x1; } render(); }
  }

  /* ----------------------------------------------------------------- axes */
  function linTicks() { return [0, 10, 20, 30, 40, 50, 60]; }
  function linFmt(v) { return String(v); }
  function logFmt(v) { return v >= 1 ? String(v) : String(+v.toPrecision(2)); }
  function setScale(log, animate) {
    var saved = cur.map(function (o) { return { yc: o.yc, x1: o.x1 }; });
    st.log = log;
    if (log) { X.log = true; X.min = LOG.min; X.max = LOG.max; X.ticks = null; X.format = logFmt; X.label = 'branching ratio [%] (log scale)'; }
    else { X.log = false; X.min = LIN.min; X.max = LIN.max; X.ticks = linTicks(); X.format = linFmt; X.label = 'branching ratio [%]'; }
    C.redraw();                      // fires onResize → relayout() (immediate)
    if (animate) {
      for (var i = 0; i < N; i++) { cur[i].yc = saved[i].yc; cur[i].x1 = saved[i].x1; }
      startTween();
    }
  }

  /** Secondary (top) axis: partial width Γ_i = BR_i × Γ_H. */
  function drawTopAxis() {
    var c = K.colors(el);
    gTop.innerHTML = '';
    topLabs.forEach(function (n) { n.remove(); });
    topLabs = [];
    if (!(C.iw > 0)) return;
    var y0 = C.margin.t;
    K.svg('line', { x1: C.margin.l, x2: C.margin.l + C.iw, y1: y0, y2: y0 }, gTop);
    var tight = C.iw < 320;          // phones: label every MeV only, minor ticks in between
    var ticks = st.log
      ? [{ g: 1e-3, t: '1 keV' }, { g: 1e-2, t: '10 keV' }, { g: 0.1, t: '100 keV' }, { g: 1, t: '1 MeV' }]
      : tight ? [{ g: 0, t: '0' }, { g: 1, t: '1' }, { g: 2, t: '2 MeV' }]
        : [{ g: 0, t: '0' }, { g: 0.5, t: '0.5' }, { g: 1, t: '1' }, { g: 1.5, t: '1.5' }, { g: 2, t: '2 MeV' }];
    (st.log ? [2e-3, 3e-3, 5e-3, 2e-2, 3e-2, 5e-2, 0.2, 0.3, 0.5, 2, 3] : tight ? [0.5, 1.5] : []).forEach(function (g) {
      var px = C.x(100 * g / GAMMA_H);
      if (px >= C.margin.l && px <= C.margin.l + C.iw) K.svg('line', { x1: px, x2: px, y1: y0 - 3, y2: y0 }, gTop);
    });
    ticks.forEach(function (tk) {
      var br = 100 * tk.g / GAMMA_H, px = C.x(Math.max(br, X.min));
      if (st.log && br < X.min) return;
      if (px < C.margin.l - 0.5 || px > C.margin.l + C.iw + 0.5) return;
      K.svg('line', { x1: px, x2: px, y1: y0 - 5, y2: y0 }, gTop);
      var n = K.el('div', { class: 'hd-top-tick', text: tk.t });
      n.style.left = px + 'px'; n.style.top = (y0 - 14) + 'px';
      C.labels.appendChild(n); topLabs.push(n);
    });
    topTitle.innerHTML = K.rich('partial width $\\Gamma_i=\\mathrm{BR}_i\\times\\Gamma_H$');
    topTitle.style.left = (C.margin.l + C.iw / 2) + 'px';
    topTitle.style.top = '11px';
    gTop.setAttribute('stroke', c.axis);
  }
  function drawSeparators() {
    gSep.innerHTML = '';
    if (st.sort !== 'mech' || !(C.iw > 0)) return;
    var c = K.colors(el), ord = order(), rh = rowH();
    for (var k = 1; k < N; k++) {
      if (CH[ord[k]].mech !== CH[ord[k - 1]].mech) {
        var y = C.margin.t + k * rh;
        K.svg('line', { x1: C.margin.l, x2: C.margin.l + C.iw, y1: y, y2: y, stroke: c.ink2, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.7 }, gSep);
      }
    }
  }

  /* ---------------------------------------------------------------- render */
  function paint() {
    var c = K.colors(el);
    hatchBg.setAttribute('fill', K.alpha(c.series[MECH.loop.slot], c.dark ? 0.22 : 0.16));
    hatchLn.setAttribute('stroke', c.series[MECH.loop.slot]);
    CH.forEach(function (ch, i) {
      var col = c.series[MECH[ch.mech].slot];
      if (MECH[ch.mech].hatch) K.attrs(bars[i], { fill: 'url(#' + uidp + '-hatch)', stroke: col, 'fill-opacity': 1 });
      else K.attrs(bars[i], { fill: col, stroke: col, 'fill-opacity': 0.88 });
    });
    MECH_ORDER.forEach(function (k) {
      var sw = legendSw[k], col = c.series[MECH[k].slot];
      sw.innerHTML = '';
      if (MECH[k].hatch) {
        var d = K.svg('defs', null, sw);
        var p = K.svg('pattern', { id: uidp + '-lh', patternUnits: 'userSpaceOnUse', width: 4, height: 4, patternTransform: 'rotate(45)' }, d);
        K.svg('rect', { width: 4, height: 4, fill: K.alpha(col, c.dark ? 0.22 : 0.16) }, p);
        K.svg('line', { x1: 1, y1: 0, x2: 1, y2: 4, stroke: col, 'stroke-width': 1.6 }, p);
        K.svg('rect', { x: 1, y: 2, width: 12, height: 10, rx: 2, fill: 'url(#' + uidp + '-lh)', stroke: col }, sw);
      } else K.svg('rect', { x: 1, y: 2, width: 12, height: 10, rx: 2, fill: col, 'fill-opacity': 0.88, stroke: col }, sw);
    });
    discLegend.querySelector('.hd-star').style.color = c.accent;
    valLab.forEach(function (n) { var s = n.querySelector('.hd-star'); if (s) s.style.color = c.accent; });
  }
  function render() {
    if (!(C.iw > 0) || !(C.ih > 0)) return;          // not laid out yet
    var c = K.colors(el), rh = rowH(), bh = Math.min(22, rh * 0.62);
    var x0 = C.margin.l, wide = C.iw >= 380;
    for (var i = 0; i < N; i++) {
      var g = cur[i], w = Math.max(0, g.x1 - x0);
      K.attrs(bars[i], { x: x0, y: g.yc - bh / 2, width: w, height: bh });
      catLab[i].style.left = (x0 - 9) + 'px'; catLab[i].style.top = g.yc + 'px';
      valLab[i].style.left = (Math.max(g.x1, x0) + 6) + 'px'; valLab[i].style.top = g.yc + 'px';
      var hl = (st.disc && CH[i].disc), hov = st.hover === i;
      var tag = valLab[i].querySelector('.hd-tag'), star = valLab[i].querySelector('.hd-star');
      if (tag) tag.style.display = (hl && wide) ? '' : 'none';
      if (star) star.style.display = hl ? '' : 'none';
      K.attrs(bands[i], {
        x: 4, y: g.yc - rh / 2 + 1, width: Math.max(0, C.w - 8), height: Math.max(0, rh - 2),
        fill: hl ? K.alpha(c.accent, c.dark ? 0.16 : 0.11) : (hov ? K.alpha(c.ink, c.dark ? 0.07 : 0.045) : 'none'),
        stroke: hl ? K.alpha(c.accent, 0.55) : 'none'
      });
      if (hl && hov) bands[i].setAttribute('fill', K.alpha(c.accent, c.dark ? 0.24 : 0.18));
      catLab[i].classList.toggle('hd-strong', hl || hov);
    }
  }
  function relayout() {
    drawTopAxis();
    retarget(false);
  }

  /* ----------------------------------------------------------------- hover */
  function rowAt(py) {
    var ord = order(), rh = rowH(), k = Math.floor((py - C.margin.t) / rh);
    if (k < 0 || k >= N) return -1;
    return ord[k];
  }
  function fmtWidth(mev) {
    if (mev >= 0.1) return K.fmt(mev, 3) + ' MeV';
    return K.fmt(mev * 1000, 3) + ' keV';
  }
  function perMillion(pct) {
    return String(Math.round(pct * 1e4)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  function showTip(i) {
    var ch = CH[i];
    var html = '<div class="hd-tip-head">' + K.tex('H\\to ' + ch.tex) + '</div>' +
      '<div class="hd-tip-nums">BR = <b>' + ch.str + ' %</b> &middot; ' + K.tex('\\Gamma_i') + ' = <b>' + fmtWidth(ch.pct / 100 * GAMMA_H) + '</b><br>' +
      '&asymp; ' + perMillion(ch.pct) + ' of every million Higgs bosons</div>' +
      '<div class="hd-tip-mech">' + MECH[ch.mech].name + '</div>' +
      '<div class="hd-tip-how">' + K.rich(ch.how) + '</div>';
    tip.show(html, Math.min(cur[i].x1, C.margin.l + C.iw * 0.6), cur[i].yc - 8);
  }
  function onMove(e) {
    var r = C.svg.getBoundingClientRect(), py = e.clientY - r.top, px = e.clientX - r.left;
    var i = (px >= 0 && px <= C.w) ? rowAt(py) : -1;
    if (i !== st.hover) { st.hover = i; render(); }
    if (i < 0) tip.hide(); else showTip(i);
  }
  function unhover() { if (st.hover !== -1) { st.hover = -1; render(); } tip.hide(); }
  C.svg.addEventListener('pointermove', onMove);
  C.svg.addEventListener('pointerdown', onMove);
  // on touch screens pointerleave fires right after a tap: keep the tooltip until a scroll or a tap elsewhere
  C.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') unhover(); });
  C.svg.addEventListener('pointercancel', unhover);
  function onDocDown(e) { if (st.hover !== -1 && !C.svg.contains(e.target)) unhover(); }
  document.addEventListener('pointerdown', onDocDown);

  /* ------------------------------------------------------------ lifecycle */
  var unTheme = K.onTheme(function () { paint(); drawTopAxis(); drawSeparators(); render(); });
  paint();
  relayout();

  return {
    destroy: function () { anim.destroy(); unTheme(); if (marginRO) marginRO.disconnect(); document.removeEventListener('pointerdown', onDocDown); },
    // small hooks for QA / page scripts
    setScale: function (log) { segScale.set(log ? 'log' : 'lin'); },
    setSort: function (s) { segSort.set(s); },
    _state: st, _cb: cbDisc
  };

  /* ---------------------------------------------------------------- style */
  function injectStyle() {
    if (document.getElementById('hd-style')) return;
    var css = [
      '.hd-box .vk-label-layer > .hd-cat { transform: translate(-100%,-50%); font-size: .88rem; color: var(--chart-ink); }',
      '.hd-box .vk-label-layer > .hd-cat.hd-strong { font-weight: 700; }',
      '.hd-box .vk-label-layer > .hd-val { transform: translate(0,-50%); display: flex; align-items: baseline; gap: 10px; font-size: .78rem; font-variant-numeric: tabular-nums; color: var(--chart-ink); }',
      '.hd-box .hd-num { font-weight: 600; }',
      '.hd-box .hd-tag { color: var(--chart-ink-2); font-size: .74rem; }',
      '.hd-box .vk-label-layer > .hd-top-tick { transform: translate(-50%,-50%); font-size: .7rem; color: var(--chart-ink-2); }',
      '.hd-box .vk-label-layer > .hd-top-title { transform: translate(-50%,-50%); font-size: .74rem; color: var(--chart-ink-2); }',
      '.hd-star { font-weight: 400; }',
      '.hd-val .hd-star { margin-left: -4px; }',
      '.hd-val .hd-tag { margin-left: -5px; }',
      '.hd-legend { display: flex; flex-wrap: wrap; gap: 6px 18px; padding: 2px 6px 4px; font-size: .78rem; color: var(--chart-ink-2); }',
      '.hd-li { display: flex; align-items: center; gap: 7px; }',
      '.hd-legend .hd-li svg { flex: none; display: inline; width: 14px; height: 14px; }',
      '.hd-li .hd-star { width: 14px; text-align: center; }',
      '.hd-ud { display: inline-flex; flex-direction: column; vertical-align: middle; font-size: .68em; line-height: 1.05; margin: 0 2px 0 1px; text-align: left; }',
      '.hd-tip-head { font-weight: 700; margin-bottom: 2px; }',
      '.hd-tip-nums { font-variant-numeric: tabular-nums; }',
      '.hd-tip-mech { margin-top: 5px; font-size: .7rem; letter-spacing: .08em; text-transform: uppercase; color: var(--chart-ink-2); font-weight: 700; }',
      '.hd-tip-how { margin-top: 2px; color: var(--chart-ink); }'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'hd-style'; s.textContent = css;
    document.head.appendChild(s);
  }
});
