/* anomaly-checker — Gauge anomaly cancellation (Electroweak §7).
 *
 * One generation of Weyl fermions: Q_L (N_c, 2)_{Y_Q}, u_R (N_c, 1)_{Y_u}, d_R (N_c, 1)_{Y_d},
 * L_L (1, 2)_{Y_L}, e_R (1, 1)_{Y_e}. Right-handed fields enter every anomaly coefficient with a
 * minus sign (equivalently: as left-handed conjugates with hypercharge −Y).
 *
 * All arithmetic is exact: hypercharges are rationals {n, d} (sliders move in steps of 1/36; the
 * buttons may set other exact fractions, e.g. Y_Q = 1/(2N_c)). Every displayed value is a reduced
 * fraction. Denominators stay below 2520^3 and numerators far below 2^53, so plain integers are
 * exact; a guard falls back to decimals should that ever fail.
 */
VizKit.register('anomaly-checker', function (el, opts) {
  'use strict';
  var K = VizKit;
  opts = opts || {};
  var dataset = opts.dataset || {};
  injectStyle();

  /* ------------------------------------------------------------ exact rationals */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function Q(n, d) {
    if (d === undefined) d = 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function qadd(a, b) { var L = lcm(a.d, b.d); return Q(a.n * (L / a.d) + b.n * (L / b.d), L); }
  function qmul(a, b) {
    var g1 = gcd(a.n, b.d) || 1, g2 = gcd(b.n, a.d) || 1;
    return Q((a.n / g1) * (b.n / g2), (a.d / g2) * (b.d / g1));
  }
  function qint(k) { return Q(k, 1); }
  function qpow(a, p) { var r = qint(1); for (var i = 0; i < p; i++) r = qmul(r, a); return r; }
  function qval(a) { return a.n / a.d; }
  function qsafe(a) { return Number.isSafeInteger(a.n) && Number.isSafeInteger(a.d); }
  function qcopy(a) { return { n: a.n, d: a.d }; }
  /** TeX of a reduced fraction: 0, 3, -\tfrac{13}{18}. */
  function qtex(a, big) {
    if (!qsafe(a)) return K.fmt(qval(a), 6).replace(/<[^>]+>/g, '');
    if (a.d === 1) return String(a.n);
    return (a.n < 0 ? '-' : '') + (big ? '\\dfrac{' : '\\tfrac{') + Math.abs(a.n) + '}{' + a.d + '}';
  }
  /** Plain-text fraction with a typographic minus: −1/3. */
  function qtxt(a) {
    if (!qsafe(a)) return K.fmt(qval(a), 6);
    return (a.n < 0 ? '−' : '') + Math.abs(a.n) + (a.d === 1 ? '' : '/' + a.d);
  }
  /** TeX of a factor inside a product, parenthesised when negative or fractional. */
  function qfac(a) { var s = qtex(a); return (a.n < 0 || a.d !== 1) ? '\\left(' + s + '\\right)' : s; }

  var texCache = {};
  var texCount = 0;
  function T(src) { if (!(src in texCache)) { if (++texCount > 400) { texCache = {}; texCount = 1; } texCache[src] = K.tex(src); } return texCache[src]; }

  /* -------------------------------------------------------------------- model */
  var FIELDS = [
    { k: 'Q', y: 'Y_Q', name: 'Q_L', quark: true, doublet: true, slot: 0, desc: 'quark doublet', rep: '(\\rep{N_c},\\rep{2})' },
    { k: 'u', y: 'Y_u', name: 'u_R', quark: true, doublet: false, slot: 1, desc: 'up-type singlet', rep: '(\\rep{N_c},\\rep{1})' },
    { k: 'd', y: 'Y_d', name: 'd_R', quark: true, doublet: false, slot: 2, desc: 'down-type singlet', rep: '(\\rep{N_c},\\rep{1})' },
    { k: 'L', y: 'Y_L', name: 'L_L', quark: false, doublet: true, slot: 3, desc: 'lepton doublet', rep: '(\\rep{1},\\rep{2})' },
    { k: 'e', y: 'Y_e', name: 'e_R', quark: false, doublet: false, slot: 4, desc: 'charged-lepton singlet', rep: '(\\rep{1},\\rep{1})' }
  ];
  var FBY = {}; FIELDS.forEach(function (f) { FBY[f.k] = f; });
  var SM = { Q: Q(1, 6), u: Q(2, 3), d: Q(-1, 3), L: Q(-1, 2), e: Q(-1, 1) };
  var YMIN = -2, YMAX = 2, STEPS = 36;

  var st = { Y: copyY(SM), Nc: 3, incQ: true, incL: true };
  function copyY(Y) { var o = {}; for (var k in Y) o[k] = qcopy(Y[k]); return o; }
  function included(f) { return f.quark ? st.incQ : st.incL; }

  /*
   * Conditions. Each term: field k, integer coefficient c(N_c), power p of Y.
   * Weights: SU(N)^2U(1) and SU(2)^2U(1) carry the common factor T(fund) = 1/2 (dropped);
   * the doublet Q_L counts twice in SU(N)^2U(1) (two colour multiplets) and N_c times in SU(2)^2U(1).
   */
  var CONDS = [
    { id: 'su3u1', kind: 'sum', p: 1,
      title: function () { return '\\SU(' + st.Nc + ')_c^2\\,\\U(1)_Y'; },
      terms: [{ k: 'Q', c: function () { return 2; }, sym: '2Y_Q' }, { k: 'u', c: function () { return -1; }, sym: 'Y_u' }, { k: 'd', c: function () { return -1; }, sym: 'Y_d' }] },
    { id: 'su2u1', kind: 'sum', p: 1,
      title: function () { return '\\SU(2)_L^2\\,\\U(1)_Y'; },
      terms: [{ k: 'Q', c: function (N) { return N; }, sym: 'N_cY_Q' }, { k: 'L', c: function () { return 1; }, sym: 'Y_L' }] },
    { id: 'u1cube', kind: 'sum', p: 3,
      title: function () { return '\\U(1)_Y^3'; },
      terms: [{ k: 'Q', c: function (N) { return 2 * N; }, sym: '2N_cY_Q^3' }, { k: 'u', c: function (N) { return -N; }, sym: 'N_cY_u^3' },
        { k: 'd', c: function (N) { return -N; }, sym: 'N_cY_d^3' }, { k: 'L', c: function () { return 2; }, sym: '2Y_L^3' }, { k: 'e', c: function () { return -1; }, sym: 'Y_e^3' }] },
    { id: 'grav', kind: 'sum', p: 1,
      title: function () { return '\\text{grav}^2\\,\\U(1)_Y'; },
      terms: [{ k: 'Q', c: function (N) { return 2 * N; }, sym: '2N_cY_Q' }, { k: 'u', c: function (N) { return -N; }, sym: 'N_cY_u' },
        { k: 'd', c: function (N) { return -N; }, sym: 'N_cY_d' }, { k: 'L', c: function () { return 2; }, sym: '2Y_L' }, { k: 'e', c: function () { return -1; }, sym: 'Y_e' }] },
    { id: 'su3cube', kind: 'struct', p: 0,
      title: function () { return '\\SU(' + st.Nc + ')_c^3'; },
      terms: [{ k: 'Q', c: function () { return 2; }, sym: '2' }, { k: 'u', c: function () { return -1; }, sym: '1' }, { k: 'd', c: function () { return -1; }, sym: '1' }] },
    { id: 'witten', kind: 'witten',
      title: function () { return '\\text{Witten }\\SU(2)_L'; } }
  ];

  /** Evaluate one condition: {status: ok|trivial|na|bad, value, terms:[{k,c,value,...}], formula, reason}. */
  function evaluate(C) {
    var N = st.Nc, out = { C: C, terms: [], value: qint(0) };
    if (C.kind === 'witten') {
      var nq = st.incQ ? N : 0, nl = st.incL ? 1 : 0, n = nq + nl;
      out.nq = nq; out.nl = nl; out.count = n;
      out.status = n % 2 === 0 ? 'ok' : 'bad';
      out.formula = st.incQ && st.incL ? 'N_c+1' : st.incQ ? 'N_c' : st.incL ? '1' : '0';
      return out;
    }
    var colour = C.id === 'su3u1' || C.id === 'su3cube';
    if (colour && N === 1) { out.status = 'na'; out.reason = 'no colour group for $N_c=1$'; out.formula = symFormula(C, true); return out; }
    if (C.id === 'su3cube' && N === 2) { out.status = 'trivial'; out.reason = '$\\SU(2)$ has no cubic invariant ($d^{abc}=0$)'; out.formula = '0'; return out; }
    C.terms.forEach(function (t) {
      var f = FBY[t.k];
      if (!included(f)) return;
      var c = t.c(N), v = C.kind === 'struct' ? qint(c) : qmul(qint(c), qpow(st.Y[t.k], C.p));
      out.terms.push({ k: t.k, c: c, value: v, sym: t.sym, f: f });
      out.value = qadd(out.value, v);
    });
    out.formula = symFormula(C, false);
    if (!out.terms.length) {
      out.status = 'trivial';
      out.reason = colour ? 'no coloured fermions' : C.id === 'su2u1' ? 'no $\\SU(2)_L$ doublets' : 'no fermions';
      return out;
    }
    out.status = out.value.n === 0 ? 'ok' : 'bad';
    return out;
  }
  function symFormula(C, all) {
    var s = '';
    C.terms.forEach(function (t) {
      if (!all && !included(FBY[t.k])) return;
      var neg = t.c(st.Nc) < 0;
      s += (s ? (neg ? '-' : '+') : (neg ? '-' : '')) + t.sym;
    });
    if (C.kind === 'struct') s += '=0';
    return s || '0';
  }
  /** Substituted arithmetic for a term, e.g. -3\left(\tfrac23\right)^3 = -\tfrac89 */
  function termArith(C, t) {
    if (C.kind === 'struct') return (t.c > 0 ? '+' : '-') + Math.abs(t.c) + '\\,A(\\rep{N_c})';
    var y = st.Y[t.k], s = (t.c < 0 ? '-' : '') + (Math.abs(t.c) === 1 ? '' : Math.abs(t.c) + '\\cdot ');
    s += qfac(y) + (C.p === 3 ? '^3' : '');
    return s + '=' + qtex(t.value);
  }

  /* ---------------------------------------------------------------- frame/UI */
  var f = K.frame(el, {
    title: 'Gauge anomaly cancellation in one generation',
    subtitle: 'exact arithmetic with the hypercharges $Y$ <span style="white-space:nowrap">($Q=T^3+Y$)</span>',
    layout: 'side'
  });
  if (f.head) { f.head.style.flexWrap = 'wrap'; f.head.style.rowGap = '2px'; }
  var stage = K.el('div', { class: 'vz-ac' });
  f.stage.appendChild(stage);

  var verdict = K.el('div', { class: 'vz-ac-verdict', 'aria-live': 'polite' });
  stage.appendChild(verdict);
  var legendBox = K.el('div', { class: 'vz-ac-legend' });
  stage.appendChild(legendBox);

  var rowsBox = K.el('div', { class: 'vz-ac-rows' });
  stage.appendChild(rowsBox);
  var rows = CONDS.map(function (C) {
    var lab = K.el('div', { class: 'vz-ac-lab' });
    var t = K.el('div', { class: 't' }), fm = K.el('div', { class: 'f' });
    lab.appendChild(t); lab.appendChild(fm);
    var barBox = K.el('div', { class: 'vz-ac-bar' });
    var svgEl = K.svg('svg', { height: C.kind === 'witten' ? 40 : 42, 'aria-hidden': 'true' }, barBox);
    svgEl.style.touchAction = 'pan-y';
    var res = K.el('div', { class: 'vz-ac-res' });
    var val = K.el('div', { class: 'vz-ac-val' }), pill = K.el('div', { class: 'vz-ac-pill' });
    res.appendChild(val); res.appendChild(pill);
    var row = K.el('div', { class: 'vz-ac-row' }, [lab, barBox, res]);
    rowsBox.appendChild(row);
    return { C: C, row: row, t: t, fm: fm, svg: svgEl, barBox: barBox, val: val, pill: pill, ev: null, hits: [] };
  });

  // charges table
  var chargeBox = K.el('div', { class: 'vz-ac-charges' });
  stage.appendChild(chargeBox);
  chargeBox.appendChild(K.el('div', { class: 'vz-ac-sub', html: K.rich('Electric charges $Q=T^3+Y$ implied by the inputs') }));
  var tableWrap = K.el('div', { class: 'vz-ac-tablewrap' });
  chargeBox.appendChild(tableWrap);
  var table = K.el('table', { class: 'vk-table vz-ac-table' });
  tableWrap.appendChild(table);

  var tip = K.tooltip(f.stage);

  /* panel */
  if (opts.track === 'explorer') {
    f.panel.appendChild(K.el('div', { class: 'vk-hint', html: K.rich('Each slider moves one hypercharge in steps of $1/36$. In every row the coloured blocks are the contributions of the five multiplets; a condition holds when the blocks pointing right and left balance exactly.') }));
  }
  var gY = K.group(f.panel, 'Hypercharges (steps of 1/36)');
  var sliders = {};
  FIELDS.forEach(function (fd) {
    sliders[fd.k] = K.slider({
      parent: gY, label: '$' + fd.y + '$ &nbsp;<span class="vz-ac-fieldtag">$' + fd.name + '$</span>',
      min: YMIN * STEPS, max: YMAX * STEPS, step: 1, value: Math.round(qval(st.Y[fd.k]) * STEPS),
      format: function (k) { return qtxt(Q(k, STEPS)); },
      onInput: function (k) { st.Y[fd.k] = Q(k, STEPS); msg(''); update(); }
    });
    sliders[fd.k].input.setAttribute('aria-label', 'Hypercharge ' + fd.y.replace('_', ' ') + ' in units of 1/36');
  });
  var ncSeg = K.segmented({
    parent: f.panel, label: 'Number of colours $N_c$', value: st.Nc,
    options: [1, 2, 3, 4, 5, 6, 7].map(function (n) { return { value: n, label: String(n) }; }),
    onChange: function (v) { st.Nc = v; msg(''); update(); }
  });
  var gInc = K.group(f.panel, 'Field content');
  var cbQ = K.checkbox({ parent: gInc, label: 'include quarks $Q_L,u_R,d_R$', value: st.incQ, onChange: function (v) { st.incQ = v; msg(''); update(); } });
  var cbL = K.checkbox({ parent: gInc, label: 'include leptons $L_L,e_R$', value: st.incL, onChange: function (v) { st.incL = v; msg(''); update(); } });

  var gB = K.group(f.panel, 'Actions');
  var btns = K.el('div', { class: 'vk-btns' });
  gB.appendChild(btns);
  K.button({ parent: btns, label: 'Standard Model', primary: true, onClick: function () { setSM(); msg(''); update(); } });
  K.button({ parent: btns, label: 'Solve from $Y_Q$', title: 'Unique non-trivial solution for the current Y_Q and N_c', onClick: solveFromYQ });
  K.button({ parent: btns, label: 'Yukawa-fixed $Y_Q$', title: 'Set Y_Q = 1/(2N_c) (required by Yukawa couplings to the Higgs) and solve', onClick: function () {
    st.Y.Q = Q(1, 2 * st.Nc); solve(true); } });
  K.button({ parent: btns, label: 'Random', onClick: randomise });
  K.button({ parent: btns, label: 'Remove leptons', onClick: function () { setSM(); st.incL = false; msg('Standard-Model hypercharges with the leptons removed.'); update(); } });
  var msgEl = K.el('div', { class: 'vk-hint vz-ac-msg', 'aria-live': 'polite' });
  gB.appendChild(msgEl);
  var yukNote = K.el('div', { class: 'vk-note vz-ac-note' });
  chargeBox.appendChild(yukNote);
  K.note(chargeBox, 'Weyl-fermion counting for one generation (no $\\nu_R$); right-handed fields enter with a minus sign. The factor $T(\\rep{N_c})=T(\\rep2)=\\tfrac12$ common to the two non-abelian mixed anomalies is dropped. $\\SU(N_c)^3$ is shown in units of the anomaly $A(\\rep{N_c})$ of one fundamental. Witten’s anomaly is global: an odd number of $\\SU(2)$ doublets is inconsistent.');

  function msg(s) { msgEl.innerHTML = s ? K.rich(s) : ''; }

  function setSM() { st.Y = copyY(SM); st.Nc = 3; st.incQ = true; st.incL = true; }
  /** Unique non-trivial solution: Y_L = −N_c Y_Q, Y_e = −2N_c Y_Q, {Y_u, Y_d} = Y_Q(1 ± N_c). */
  function solution(YQ, N) {
    return { Q: YQ, u: qmul(YQ, qint(1 + N)), d: qmul(YQ, qint(1 - N)), L: qmul(YQ, qint(-N)), e: qmul(YQ, qint(-2 * N)) };
  }
  function solve(yukawa) {
    var S = solution(st.Y.Q, st.Nc), bad = null;
    FIELDS.forEach(function (fd) { var v = qval(S[fd.k]); if (!bad && (v < YMIN - 1e-12 || v > YMAX + 1e-12)) bad = fd; });
    if (bad) {
      var lim = Q(YMAX, 2 * st.Nc);
      msg('Not applied: the solution would need $' + bad.y + '=' + qtex(S[bad.k]) + '$, outside $[-2,2]$. With $N_c=' + st.Nc + '$ choose $|Y_Q|\\le' + qtex(lim) + '$.');
      update();
      return;
    }
    st.Y = S; st.incQ = true; st.incL = true;
    if (st.Y.Q.n === 0) msg('With $Y_Q=0$ the solution is trivial: $Y_L=Y_e=0$ and $Y_u=-Y_d$ (set here to $0$).');
    else if (yukawa) msg('$Y_Q=\\tfrac{1}{2N_c}=' + qtex(st.Y.Q) + '$: the charges of left- and right-handed components now agree.');
    else msg('Solved: $Y_L=-N_cY_Q$, $Y_e=-2N_cY_Q$, $Y_{u,d}=Y_Q(1\\pm N_c)$.');
    update();
  }
  function solveFromYQ() { solve(false); }
  function randomise() {
    FIELDS.forEach(function (fd) { st.Y[fd.k] = Q(6 * (Math.floor(Math.random() * 13) - 6), STEPS); });
    msg('Random hypercharges (multiples of $1/6$).');
    update();
  }

  /* ------------------------------------------------------------- rendering */
  function syncControls() {
    FIELDS.forEach(function (fd) {
      var s = sliders[fd.k], y = st.Y[fd.k];
      s.set(Math.max(YMIN * STEPS, Math.min(YMAX * STEPS, Math.round(qval(y) * STEPS))), true);
      // exact value in the output even when it is not a multiple of 1/36
      var out = s.el.querySelector('output');
      var onGrid = (STEPS % y.d) === 0;
      out.innerHTML = qtxt(y) + (onGrid ? '' : ' <span class="vz-ac-offgrid" title="not a multiple of 1/36; the slider shows the nearest step">≈</span>');
    });
    ncSeg.set(st.Nc, true);
    cbQ.set(st.incQ, true);
    cbL.set(st.incL, true);
  }

  function legend() {
    var c = K.colors(el);
    legendBox.innerHTML = '';
    var items = K.el('div', { class: 'vz-ac-keys' });
    FIELDS.forEach(function (fd) {
      var sw = K.el('i', { class: 'vz-ac-sw' });
      sw.style.background = c.series[fd.slot];
      var on = included(fd);
      items.appendChild(K.el('span', { class: on ? '' : 'off' }, [sw, K.el('span', { html: T(fd.name) })]));
    });
    legendBox.appendChild(items);
    legendBox.appendChild(K.el('div', { class: 'vz-ac-legend-note', html: 'blocks: contributions (right = positive, left = negative) · Σ = total · each row has its own scale' }));
  }

  function update() {
    syncControls();
    legend();
    var nBad = 0;
    rows.forEach(function (r) {
      var ev = evaluate(r.C);
      r.ev = ev;
      if (ev.status === 'bad') nBad++;
      r.t.innerHTML = T(r.C.title());
      r.fm.innerHTML = ev.reason ? K.rich(ev.reason) : (r.C.kind === 'struct' ? K.rich('vector-like; units of $A(\\rep{N_c})$') : T(ev.formula));
      if (r.C.kind === 'witten') {
        r.fm.innerHTML = 'number of doublets ' + T(ev.formula);
        r.val.innerHTML = T(ev.count + '\\ \\text{doublet' + (ev.count === 1 ? '' : 's') + '}');
      } else if (ev.status === 'na') {
        r.val.innerHTML = '<span class="vz-ac-dim">—</span>';
      } else if (r.C.kind === 'struct' && ev.terms.length) {
        r.val.innerHTML = T('2-1-1=0');
      } else {
        r.val.innerHTML = T('=' + qtex(ev.value, true));
      }
      setPill(r.pill, ev, r.C);
      r.row.classList.toggle('is-bad', ev.status === 'bad');
      r.row.classList.toggle('is-na', ev.status === 'na' || ev.status === 'trivial');
    });
    verdict.innerHTML = nBad === 0
      ? '<span class="vk-ok">✓</span> <b>All gauge anomalies cancel</b> <span class="vz-ac-dim">— ' + (st.incQ && st.incL ? 'quarks and leptons together' : 'for this field content') + '</span>'
      : '<span class="vk-bad">✗</span> <b>' + nBad + ' of 6 conditions violated</b> <span class="vz-ac-dim">— the gauge theory would be inconsistent</span>';
    drawBars();
    charges();
    yukNote.innerHTML = K.rich('Yukawa couplings to the Higgs ($Y_\\Phi=\\tfrac12$) also fix the normalisation: $Y_Q=\\tfrac{1}{2N_c}=' + qtex(Q(1, 2 * st.Nc)) + '$, so $Q_u=\\tfrac12+\\tfrac1{2N_c}=' + qtex(Q(st.Nc + 1, 2 * st.Nc)) + '$ and $Q_d=' + qtex(Q(1 - st.Nc, 2 * st.Nc)) + '$ for $N_c=' + st.Nc + '$.');
  }

  function setPill(p, ev, C) {
    var cls = 'vz-ac-pill ', txt;
    if (C.kind === 'witten') {
      if (ev.status === 'ok') { cls += 'ok'; txt = '✓ even'; } else { cls += 'bad'; txt = '✗ odd'; }
    } else if (ev.status === 'ok') { cls += 'ok'; txt = '✓ cancels'; }
    else if (ev.status === 'trivial') { cls += 'ok'; txt = '✓ trivially'; }
    else if (ev.status === 'na') { cls += 'na'; txt = 'n/a'; }
    else { cls += 'bad'; txt = '✗ anomalous'; }
    p.className = cls;
    p.textContent = txt;
  }

  /* bars ------------------------------------------------------------------- */
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim()); if (!m) return 0.2;
    var v = [0, 2, 4].map(function (i) { var c = parseInt(m[1].slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function labelInk(fill) { var L = lum(fill); return (1.05 / (L + 0.05)) >= ((L + 0.05) / (0.0036 + 0.05)) ? '#ffffff' : '#0b0b0b'; }
  /** Path of a rect with rounded corners only on the outer end (dir = +1 right, −1 left). */
  function endRounded(x0, x1, y, h, r, dir) {
    var w = x1 - x0; r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (dir > 0) return 'M' + x0 + ',' + y + 'H' + (x1 - r) + 'Q' + x1 + ',' + y + ' ' + x1 + ',' + (y + r) + 'V' + (y + h - r) + 'Q' + x1 + ',' + (y + h) + ' ' + (x1 - r) + ',' + (y + h) + 'H' + x0 + 'Z';
    return 'M' + x1 + ',' + y + 'H' + (x0 + r) + 'Q' + x0 + ',' + y + ' ' + x0 + ',' + (y + r) + 'V' + (y + h - r) + 'Q' + x0 + ',' + (y + h) + ' ' + (x0 + r) + ',' + (y + h) + 'H' + x1 + 'Z';
  }

  function drawBars() {
    var c = K.colors(el);
    rows.forEach(function (r) {
      var s = r.svg, W = Math.max(120, r.barBox.clientWidth), H = +s.getAttribute('height');
      s.setAttribute('width', W); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      s.innerHTML = '';
      r.hits = [];
      if (r.C.kind === 'witten') { drawWitten(r, W, H, c); return; }
      var ev = r.ev, cx = Math.round(W / 2) + 0.5;
      K.svg('line', { x1: cx, x2: cx, y1: 1, y2: H - 1, stroke: c.axis, 'stroke-width': 1 }, s);
      if (ev.status === 'na' || !ev.terms.length) {
        K.svg('text', { x: cx + 8, y: H / 2 + 4, fill: c.ink2, 'font-size': 11, text: ev.status === 'na' ? 'not applicable' : 'no contributing fields' }, s);
        return;
      }
      var pos = ev.terms.filter(function (t) { return t.value.n > 0; });
      var neg = ev.terms.filter(function (t) { return t.value.n < 0; });
      var sp = pos.reduce(function (a, t) { return a + qval(t.value); }, 0);
      var sn = neg.reduce(function (a, t) { return a - qval(t.value); }, 0);
      var M = Math.max(sp, sn, Math.abs(qval(ev.value)));
      if (M === 0) {
        K.svg('text', { x: cx + 8, y: 20, fill: c.ink2, 'font-size': 11, text: 'every contribution vanishes' }, s);
        drawNet(s, cx, 0, 0, c, H);
        return;
      }
      var half = W / 2 - 10, k = half / M, y = 5, bh = 18;
      [[pos, 1], [neg, -1]].forEach(function (grp) {
        var list = grp[0], dir = grp[1], acc = 0;
        list.forEach(function (t, i) {
          var w = Math.abs(qval(t.value)) * k;
          var a = cx + dir * acc, b = cx + dir * (acc + w);
          acc += w;
          var x0 = Math.min(a, b) + 1, x1 = Math.max(a, b) - 1;
          if (x1 - x0 < 1.2) { var mid = (x0 + x1) / 2; x0 = mid - 0.6; x1 = mid + 0.6; }
          var fill = c.series[t.f.slot];
          var last = i === list.length - 1;
          K.svg('path', { d: last ? endRounded(x0, x1, y, bh, 4, dir) : 'M' + x0 + ',' + y + 'H' + x1 + 'V' + (y + bh) + 'H' + x0 + 'Z', fill: fill }, s);
          if (x1 - x0 >= 17) {
            K.svg('text', { x: (x0 + x1) / 2, y: y + bh / 2 + 4.5, 'text-anchor': 'middle', fill: labelInk(fill), 'font-size': 12.5, 'font-style': 'italic', 'font-family': 'KaTeX_Math, "Times New Roman", serif', text: t.f.k === 'Q' ? 'Q' : t.f.k === 'L' ? 'L' : t.f.k }, s);
          }
          r.hits.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0: y - 3, y1: y + bh + 3, t: t });
        });
      });
      drawNet(s, cx, qval(ev.value) * k, qval(ev.value), c, H);
      r.hits.push({ x0: 0, x1: W, y0: y + bh + 3, y1: H, net: true });
    });
  }
  function drawNet(s, cx, dx, v, c, H) {
    var y = 29, h = 7;
    if (v === 0) {
      K.svg('circle', { cx: cx, cy: y + h / 2, r: 4.5, fill: c.surface, stroke: c.ink, 'stroke-width': 2 }, s);
      K.svg('text', { x: cx + 10, y: y + h / 2 + 4, fill: c.ink2, 'font-size': 11, text: 'Σ = 0' }, s);
      return;
    }
    var len = Math.max(2, Math.abs(dx)), x0 = dx > 0 ? cx : cx - len;
    K.svg('path', { d: endRounded(x0, x0 + len, y, h, 3, dx > 0 ? 1 : -1), fill: c.ink }, s);
    var tx = dx > 0 ? cx + len + 6 : cx - len - 6;
    K.svg('text', { x: tx, y: y + h / 2 + 4, 'text-anchor': dx > 0 ? 'start' : 'end', fill: c.ink2, 'font-size': 11, text: 'Σ' }, s);
  }
  function drawWitten(r, W, H, c) {
    var s = r.svg, ev = r.ev, toks = [];
    for (var i = 0; i < ev.nq; i++) toks.push(FBY.Q);
    for (var j = 0; j < ev.nl; j++) toks.push(FBY.L);
    var tw = 22, th = 18, gapIn = 3, gapPair = 13;
    var total = 0;
    toks.forEach(function (t, i) { total += tw + (i ? (i % 2 ? gapIn : gapPair) : 0); });
    var extra = toks.length % 2 ? 58 : 0;               // room for the "unpaired" note after an odd last token
    var x = Math.max(8, W / 2 - (total + extra) / 2), y = 5;
    toks.forEach(function (t, i) {
      if (i) x += i % 2 ? gapIn : gapPair;
      var fill = c.series[t.slot];
      K.svg('rect', { x: x, y: y, width: tw, height: th, rx: 4, fill: fill }, s);
      K.svg('text', { x: x + tw / 2, y: y + th / 2 + 4.5, 'text-anchor': 'middle', fill: labelInk(fill), 'font-size': 12.5, 'font-style': 'italic', 'font-family': 'KaTeX_Math, "Times New Roman", serif', text: t.k }, s);
      r.hits.push({ x0: x - 2, x1: x + tw + 2, y0: 0, y1: H, tok: t });
      if (i % 2 === 1) {
        var xa = x - tw - gapIn, xb = x + tw;
        K.svg('path', { d: 'M' + (xa + 2) + ',' + (y + th + 6) + 'V' + (y + th + 10) + 'H' + (xb - 2) + 'V' + (y + th + 6), fill: 'none', stroke: c.ink2, 'stroke-width': 1.2 }, s);
      } else if (i === toks.length - 1) {
        K.svg('rect', { x: x - 2.5, y: y - 2.5, width: tw + 5, height: th + 5, rx: 6, fill: 'none', stroke: c.ink, 'stroke-width': 1.3, 'stroke-dasharray': '3 2.5' }, s);
        K.svg('text', { x: x + tw + 8, y: y + th / 2 + 4, fill: c.ink2, 'font-size': 11, text: 'unpaired' }, s);
      }
      x += tw;
    });
    if (!toks.length) K.svg('text', { x: W / 2, y: 22, 'text-anchor': 'middle', fill: c.ink2, 'font-size': 11, text: 'no doublets' }, s);
  }

  /* hover on bars ---------------------------------------------------------- */
  rows.forEach(function (r) {
    function hoverAt(e) {
      var b = r.svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      var hit = null;
      r.hits.forEach(function (h) { if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) hit = h; });
      if (!hit) { tip.hide(); return; }
      var sb = f.stage.getBoundingClientRect(), px = e.clientX - sb.left, py = e.clientY - sb.top;
      var C = r.C, html;
      if (hit.tok) {
        html = '<b>' + T(hit.tok.name) + '</b> — ' + hit.tok.desc + '<br>' + (hit.tok.k === 'Q' ? 'one $\\SU(2)$ doublet per colour' : 'one $\\SU(2)$ doublet');
        html = K.rich(html);
      } else if (hit.net) {
        var sum = r.ev.terms.map(function (t, i) { return (t.value.n < 0 ? '-' : (i ? '+' : '')) + qtexAbs(t.value); }).join('');
        html = '<b>' + T('\\Sigma=' + qtex(r.ev.value)) + '</b><br>' + T(sum + '=' + qtex(r.ev.value));
      } else {
        var t = hit.t;
        html = '<b>' + T(termArith(C, t)) + '</b><br>' + K.rich('$' + t.f.name + '$ ' + t.f.desc + ', $' + t.f.rep + '_{' + t.f.y + '}$');
      }
      tip.show(html, px, py);
    }
    r.svg.addEventListener('pointermove', hoverAt);
    // touch: a tap shows the tooltip and it stays (pointerleave follows every tap); a scroll or a tap elsewhere hides it
    r.svg.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') hoverAt(e); });
    r.svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') tip.hide(); });
    r.svg.addEventListener('pointercancel', function () { tip.hide(); });
  });
  function docDown(e) {
    if (e.pointerType !== 'touch' || !tip.el.classList.contains('on')) return;
    if (!rows.some(function (r) { return r.svg.contains(e.target); })) tip.hide();
  }
  document.addEventListener('pointerdown', docDown, true);
  function qtexAbs(a) { return qtex(Q(Math.abs(a.n), a.d)); }

  /* charges --------------------------------------------------------------- */
  function charges() {
    var Y = st.Y, H = Q(1, 2), mH = Q(-1, 2);
    var data = [
      { name: 'up-type quark', L: 'u_L', lq: qadd(H, Y.Q), lt: '\\tfrac12+Y_Q', R: 'u_R', rq: Y.u, quark: true },
      { name: 'down-type quark', L: 'd_L', lq: qadd(mH, Y.Q), lt: '-\\tfrac12+Y_Q', R: 'd_R', rq: Y.d, quark: true },
      { name: 'neutrino', L: '\\nu_L', lq: qadd(H, Y.L), lt: '\\tfrac12+Y_L', R: null, quark: false },
      { name: 'charged lepton', L: 'e_L', lq: qadd(mH, Y.L), lt: '-\\tfrac12+Y_L', R: 'e_R', rq: Y.e, quark: false }
    ];
    var narrow = stage.classList.contains('narrow');
    var html = '<thead><tr>' + (narrow ? '' : '<th></th>') + '<th>left-handed ($T^3=\\pm\\tfrac12$)</th><th>right-handed' + (narrow ? '' : ' ($T^3=0$)') + '</th><th>Yukawa' + (narrow ? '' : ' term') + '</th></tr></thead><tbody>';
    data.forEach(function (d) {
      var on = d.quark ? st.incQ : st.incL;
      var lcell = '$' + d.L + ':\\ ' + d.lt + '=' + qtex(d.lq) + '$';
      var rcell = d.R ? '$' + d.R + ':\\ ' + qtex(d.rq) + '$' : '<span class="vz-ac-dim">no $\\nu_R$</span>';
      var ycell;
      if (!d.R) ycell = '<span class="vz-ac-dim">—</span>';
      else if (d.lq.n === d.rq.n && d.lq.d === d.rq.d) ycell = '<span class="vk-ok">✓</span>' + (narrow ? '' : ' allowed');
      else ycell = '<span class="vk-bad">✗</span>' + (narrow ? '' : ' forbidden');
      html += '<tr class="' + (on ? '' : 'off') + '" title="' + d.name + '">' + (narrow ? '' : '<td>' + d.name + '</td>') + '<td>' + lcell + '</td><td>' + rcell + '</td><td>' + ycell + '</td></tr>';
    });
    html += '</tbody>';
    table.innerHTML = K.rich(html);
  }

  /* layout ----------------------------------------------------------------- */
  function relayout() {
    var w = stage.clientWidth, was = stage.classList.contains('narrow');
    stage.classList.toggle('narrow', w < 600);
    if (was !== (w < 600)) charges();
    drawBars();
  }
  var ro = null;
  if (window.ResizeObserver) {
    var lastW = 0;
    ro = new ResizeObserver(function () { var w = stage.clientWidth; if (Math.abs(w - lastW) > 0.5) { lastW = w; relayout(); } });
    ro.observe(stage);
  } else window.addEventListener('resize', relayout);

  var offTheme = K.onTheme(function () { legend(); drawBars(); });

  /* presets */
  var preset = (dataset.preset || '').toLowerCase();
  if (preset === 'no-leptons') { setSM(); st.incL = false; }
  else if (preset === 'nc5' || preset === 'yukawa-nc5') { st.Nc = 5; st.Y.Q = Q(1, 10); st.Y = solution(st.Y.Q, 5); }

  stage.classList.toggle('narrow', stage.clientWidth < 600);
  update();

  return { destroy: function () { offTheme(); if (ro) ro.disconnect(); document.removeEventListener('pointerdown', docDown, true); } };

  /* ----------------------------------------------------------------- style */
  function injectStyle() {
    if (document.getElementById('vz-ac-style')) return;
    var css = [
      '.vz-ac{display:flex;flex-direction:column;gap:8px;padding:2px 4px 4px}',
      '.vz-ac-verdict{font-size:.95rem;line-height:1.35;padding:2px 2px 0}',
      '.vz-ac-verdict .vk-ok,.vz-ac-verdict .vk-bad{font-size:1.05rem;margin-right:2px}',
      '.vz-ac-dim{color:var(--chart-ink-2);font-weight:400}',
      '.vz-ac-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;font-size:.78rem;color:var(--chart-ink-2);padding:0 2px 4px}',
      '.vz-ac-keys{display:flex;flex-wrap:wrap;gap:4px 12px}',
      '.vz-ac-keys>span{display:inline-flex;align-items:center;gap:5px;color:var(--chart-ink)}',
      '.vz-ac-keys>span.off{opacity:.38}',
      '.vz-ac-keys .katex{font-size:1.02em}',
      '.vz-ac-sw{display:inline-block;width:12px;height:12px;border-radius:3px}',
      '.vz-ac-legend-note{font-size:.74rem}',
      '.vz-ac-rows{display:flex;flex-direction:column}',
      '.vz-ac-row{display:grid;grid-template-columns:minmax(0,15.5em) minmax(0,1fr) 8.6em;gap:4px 14px;align-items:center;padding:8px 2px;border-top:1px solid var(--rule)}',
      '.vz-ac-row:last-child{border-bottom:1px solid var(--rule)}',
      '.vz-ac-lab .t{font-weight:600;color:var(--chart-ink);font-size:.9rem}',
      '.vz-ac-lab .t .katex{font-size:1.06em}',
      '.vz-ac-lab .f{color:var(--chart-ink-2);font-size:.78rem;margin-top:3px;line-height:1.35}',
      '.vz-ac-lab .f .katex{font-size:1em}',
      '.vz-ac-bar{min-width:0}',
      '.vz-ac-bar svg{display:block;width:100%;overflow:visible}',
      '.vz-ac-res{display:flex;flex-direction:column;align-items:flex-end;gap:5px;text-align:right}',
      '.vz-ac-val{font-variant-numeric:tabular-nums;color:var(--chart-ink);white-space:nowrap}',
      '.vz-ac-val .katex{font-size:1.04em}',
      '.vz-ac-pill{display:inline-flex;align-items:center;padding:1px 9px;border-radius:999px;font-size:.74rem;font-weight:700;white-space:nowrap;border:1px solid var(--rule-strong);color:var(--chart-ink-2)}',
      '.vz-ac-pill.ok{color:var(--series-6);border-color:color-mix(in srgb,var(--series-6) 50%,transparent);background:color-mix(in srgb,var(--series-6) 9%,transparent)}',
      '.vz-ac-pill.bad{color:var(--series-8);border-color:color-mix(in srgb,var(--series-8) 55%,transparent);background:color-mix(in srgb,var(--series-8) 10%,transparent)}',
      '.vz-ac-row.is-na .vz-ac-lab .t{color:var(--chart-ink-2)}',
      '.vz-ac-row.is-bad{background:linear-gradient(90deg,color-mix(in srgb,var(--series-8) 6%,transparent),transparent 70%)}',
      '.vz-ac.narrow .vz-ac-row{grid-template-columns:minmax(0,1fr) auto;gap:6px 10px}',
      '.vz-ac.narrow .vz-ac-bar{grid-column:1/-1;grid-row:2}',
      '.vz-ac-charges{margin-top:8px}',
      '.vz-ac-sub{font-size:.7rem;letter-spacing:.1em;text-transform:uppercase;color:var(--chart-ink-2);font-weight:700;margin:4px 2px 6px}',
      '.vz-ac-sub .katex{text-transform:none;letter-spacing:0;font-size:1.15em}',
      '.vz-ac-tablewrap{overflow-x:auto}',
      '.vz-ac-table td,.vz-ac-table th{white-space:nowrap;text-align:left !important}',
      '.vz-ac-table th{font-size:.74rem}',
      '.vz-ac-table th .katex{font-size:1em}',
      '.vz-ac-table tr.off td{opacity:.38}',
      '.vz-ac-table .katex{font-size:1em}',
      '.vz-ac-fieldtag{color:var(--chart-ink-2);font-weight:400;font-size:.92em}',
      '.vz-ac-offgrid{color:var(--chart-ink-2);cursor:help}',
      '.vz-ac-msg:empty{display:none}',
      '.vz-ac-msg{color:var(--chart-ink)}',
      '.vz-ac-charges .vk-note{margin:8px 2px 0}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'vz-ac-style';
    s.textContent = css;
    document.head.appendChild(s);
  }
});
