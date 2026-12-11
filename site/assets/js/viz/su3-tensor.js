/* su3-tensor — Tensor products and colour singlets (Strong force, §6).
 *
 * Exact computation in the browser:
 *   - weights/multiplicities of each irrep by Freudenthal's recursion (integer arithmetic),
 *   - the product multiset {μ1+μ2} with multiplicities m1·m2,
 *   - decomposition by peeling: the highest remaining weight (maximal height, ties → larger a) is
 *     dominant, hence the highest weight (p,q) of an irreducible summand; its full weight system is
 *     subtracted and the procedure repeats. Dimensions are checked (dim R1·dim R2 = Σ dim R).
 *   - Casimirs C2(p,q) = (p²+q²+pq+3p+3q)/3 and one-gluon-exchange factors
 *     c_R = ½[C2(R) − C2(R1) − C2(R2)] as exact fractions.
 * Conventions as in su3-weights: (T3,T8) plane, ω1 = (1/2, √3/6), ω2 = (0, √3/3).
 */
(function () {
  'use strict';

  /* ================================================================ exact SU(3) core */
  /* core-begin */
  var S3 = Math.sqrt(3);
  var POS = [[2, -1], [-1, 2], [1, 1]];
  var POS_RC = [[1, 0], [0, 1], [1, 1]];
  function key(a, b) { return a + ',' + b; }
  function unkey(k) { var s = k.split(','); return [+s[0], +s[1]]; }
  function ip6(x, y) { return 2 * x[0] * y[0] + x[0] * y[1] + x[1] * y[0] + 2 * x[1] * y[1]; }
  function weylDim(p, q) { return (p + 1) * (q + 1) * (p + q + 2) / 2; }
  function toT(a, b) { return [a / 2, (a + 2 * b) * S3 / 6]; }
  function freudenthal(p, q) {
    var LR = [p + 1, q + 1], nLR = ip6(LR, LR), top = p + q, byDepth = {}, map = {}, dim = 0;
    for (var s = 0; s <= 2 * top; s++) {
      for (var m = Math.max(0, s - top); m <= Math.min(s, top); m++) {
        var n = s - m, mu = [p - 2 * m + n, q + m - 2 * n], val;
        if (s === 0) val = 1;
        else {
          var num = 0;
          for (var r = 0; r < 3; r++) {
            for (var k = 1; ; k++) {
              var mm = m - k * POS_RC[r][0], nn = n - k * POS_RC[r][1];
              if (mm < 0 || nn < 0) break;
              var mk = byDepth[mm + ',' + nn];
              if (mk) num += mk * ip6([mu[0] + k * POS[r][0], mu[1] + k * POS[r][1]], POS[r]);
            }
          }
          num *= 2;
          var muR = [mu[0] + 1, mu[1] + 1], den = nLR - ip6(muR, muR);
          if (den <= 0) { if (num !== 0) throw new Error('Freudenthal: inconsistent recursion'); val = 0; }
          else { if (num % den !== 0) throw new Error('Freudenthal: non-integer multiplicity'); val = num / den; }
        }
        if (val) { byDepth[m + ',' + n] = val; map[key(mu[0], mu[1])] = val; dim += val; }
      }
    }
    return { map: map, dim: dim };
  }
  function productMap(A, B) {
    var P = {};
    Object.keys(A).forEach(function (ka) {
      var x = unkey(ka);
      Object.keys(B).forEach(function (kb) {
        var y = unkey(kb), k = key(x[0] + y[0], x[1] + y[1]);
        P[k] = (P[k] || 0) + A[ka] * B[kb];
      });
    });
    return P;
  }
  /** Height functional used to find the highest remaining weight: (a+b), ties broken by larger a. */
  function height(w) { return (w[0] + w[1]) * 1000 + w[0]; }
  /** Peel irreducible summands off a weight multiset. Returns [{p,q,map,dim}] in peeling order. */
  function decompose(P) {
    var rem = Object.assign({}, P), comps = [];
    for (var guard = 0; guard < 64; guard++) {
      var best = null, bh = -Infinity;
      Object.keys(rem).forEach(function (k) { if (rem[k] > 0) { var w = unkey(k), h = height(w); if (h > bh) { bh = h; best = w; } } });
      if (!best) return comps;
      if (best[0] < 0 || best[1] < 0) throw new Error('highest remaining weight is not dominant');
      var F = freudenthal(best[0], best[1]);
      Object.keys(F.map).forEach(function (k) {
        rem[k] = (rem[k] || 0) - F.map[k];
        if (rem[k] < 0) throw new Error('peeling produced a negative multiplicity');
      });
      comps.push({ p: best[0], q: best[1], map: F.map, dim: F.dim });
    }
    throw new Error('decomposition did not terminate');
  }
  // Weyl orbit / hull of a dominant weight (for outlines)
  var E = [[1, 0], [0, 1]];
  var SM = { 1: [[-1, 0], [1, 1]], 2: [[1, 1], [0, -1]], 3: [[0, -1], [-1, 0]] };
  function mapply(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]]; }
  function mmul(A, B) { return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]; }
  function hullVerts(a, b) {
    var seen = {}, vs = [];
    [E, SM[1], SM[2], mmul(SM[1], SM[2]), mmul(SM[2], SM[1]), SM[3]].forEach(function (M) {
      var v = mapply(M, [a, b]), k = key(v[0], v[1]);
      if (!seen[k]) { seen[k] = 1; vs.push(v); }
    });
    vs.sort(function (u, v) { var tu = toT(u[0], u[1]), tv = toT(v[0], v[1]); return Math.atan2(tu[1], tu[0]) - Math.atan2(tv[1], tv[0]); });
    return vs;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  /* core-end */

  /* ============================================================== exact fractions & TeX */
  function frac(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return [n / g, d / g]; }
  function fracTex(f) {
    var n = f[0], d = f[1];
    if (n === 0) return '0';
    var s = n < 0 ? '-' : '';
    n = Math.abs(n);
    return d === 1 ? s + n : s + '\\tfrac{' + n + '}{' + d + '}';
  }
  function c2(p, q) { return frac(p * p + q * q + p * q + 3 * p + 3 * q, 3); }
  function fsub(a, b) { return frac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
  function fhalf(a) { return frac(a[0], 2 * a[1]); }
  function triality(p, q) { return ((p - q) % 3 + 3) % 3; }
  function irrepTex(p, q) {
    var d = weylDim(p, q), prime = (p === 4 && q === 0) || (p === 0 && q === 4) ? "'" : '';
    return (p < q ? '\\crep{' + d + '}' : '\\rep{' + d + '}') + prime;
  }
  function t3Tex(a) { var f = frac(a, 2); return fracTex(f); }
  function t8Tex(a, b) {
    var f = frac(a + 2 * b, 6), n = f[0], d = f[1];
    if (n === 0) return '0';
    var s = n < 0 ? '-' : '', num = (Math.abs(n) === 1 ? '' : Math.abs(n)) + '\\sqrt3';
    return d === 1 ? s + num : s + '\\tfrac{' + num + '}{' + d + '}';
  }

  /* ============================================================== local CSS */
  function injectCss() {
    if (document.getElementById('vk-css-su3-tensor')) return;
    var css = [
      '.su3t-holder{position:relative;width:100%;}',
      '.vk-stage svg.su3t-svg{display:block;width:100%;touch-action:manipulation;-webkit-user-select:none;user-select:none;}',
      '.su3t-holder .vk-label-layer>.su3t-lab{font-size:.78rem;line-height:1;padding:1px 4px;border-radius:4px;background:color-mix(in srgb,var(--chart-surface) 80%,transparent);}',
      '.su3t-holder .vk-label-layer>.su3t-num{font-size:.66rem;font-weight:700;line-height:1;color:var(--chart-ink);}',
      '.su3t-holder .vk-label-layer>.su3t-axis{color:var(--chart-ink-2);font-size:.8rem;background:transparent;}',
      '.su3t-eq{display:flex;flex-wrap:wrap;align-items:center;gap:4px 2px;padding:2px 4px 8px;min-height:92px;}',
      '.su3t-mini{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 4px 3px;border-radius:9px;border:1px solid transparent;cursor:default;}',
      '.su3t-mini.comp{cursor:pointer;}',
      '.su3t-mini.comp:hover,.su3t-mini.comp.on{border-color:var(--rule-strong);background:color-mix(in srgb,var(--chart-surface) 70%,var(--bg-sunk));}',
      '.vk-stage .su3t-mini > svg{display:block;width:auto;height:auto;touch-action:auto;}',
      '.su3t-mini .nm{font-size:.86rem;line-height:1.1;color:var(--chart-ink);}',
      '.su3t-mini .nm .katex{font-size:1.05em;}',
      '.su3t-mini.placeholder .ph{display:grid;place-items:center;border:1.5px dashed var(--rule-strong);border-radius:8px;color:var(--chart-ink-2);font-size:1.1rem;}',
      '.su3t-op{font-size:1.15rem;color:var(--chart-ink-2);padding:0 3px;align-self:center;margin-bottom:16px;}',
      '.su3t-op .katex{font-size:1em;}',
      '.su3t-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:6px 6px 2px;font-size:.78rem;color:var(--chart-ink-2);}',
      '.su3t-li{display:flex;align-items:center;gap:6px;white-space:nowrap;}',
      '.vk-stage .su3t-li > svg{flex:none;display:block;width:22px;height:14px;touch-action:auto;}',
      '.su3t-li .katex{font-size:1em;}',
      '.su3t-result{margin:12px 6px 4px;font-size:1rem;color:var(--chart-ink);line-height:1.6;}',
      '.su3t-result .katex{font-size:1.08em;}',
      '.su3t-result .sub{display:block;font-size:.82rem;color:var(--chart-ink-2);}',
      '.su3t-tablewrap{margin:8px 4px 2px;overflow-x:auto;}',
      '.su3t-tablewrap .cap{font-size:.78rem;color:var(--chart-ink-2);margin:0 2px 6px;line-height:1.45;}',
      '.su3t-tablewrap .cap .katex{font-size:1em;}',
      '.su3t-table td,.su3t-table th{white-space:nowrap;}',
      '.su3t-table.compact td,.su3t-table.compact th{padding:4px 4px;}',
      '.su3t-table td .katex,.su3t-table th .katex{font-size:1em;}',
      '.su3t-table tr.row{cursor:pointer;}',
      '.su3t-table tr.row:hover td,.su3t-table tr.row.on td{background:color-mix(in srgb,var(--chart-surface) 70%,var(--bg-sunk));}',
      '.su3t-table .sw{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;vertical-align:-1px;border:2px solid;box-sizing:border-box;}',
      '.su3t-attr{color:var(--series-6);font-weight:650;}',
      '.su3t-rep{color:var(--series-8);font-weight:650;}',
      '.su3t-zero{color:var(--chart-ink-2);font-weight:650;}',
      '.su3t-ok{color:var(--series-6);font-weight:700;}',
      '.su3t-bad{color:var(--series-8);font-weight:700;}',
      '.su3t-hint{margin:0 4px 8px;}',
      '.su3t-seg .vk-seg button{min-width:2.3em;padding:5px 7px;}',
      '.su3t-presets .vk-btn{padding:5px 9px;}',
      '.su3t-steps .vk-btn{padding:6px 10px;}',
      '.su3t-steps .vk-btn:disabled{opacity:.4;cursor:default;}',
      '.su3t-steps .vk-btn:disabled:hover{border-color:var(--rule-strong);color:var(--chart-ink);}',
      '.su3t-stephint{min-height:3.9em;}',
      '.su3t-svg[data-focus] [data-layer]{opacity:.12;}'
    ];
    for (var i = 0; i < 8; i++) css.push('.su3t-svg[data-focus="' + i + '"] [data-layer="' + i + '"]{opacity:1;}');
    var s = document.createElement('style');
    s.id = 'vk-css-su3-tensor';
    s.textContent = css.join('\n');
    document.head.appendChild(s);
  }

  /* ============================================================== figure */
  VizKit.register('su3-tensor', function (el, opts) {
    var K = VizKit;
    injectCss();
    var f = K.frame(el, {
      title: 'Tensor products of $\\SU(3)$ irreps',
      subtitle: 'add the weights, then peel off irreducible pieces',
      layout: 'side'
    });

    var OPT = [
      { v: '1', p: 0, q: 0 }, { v: '3', p: 1, q: 0 }, { v: '3b', p: 0, q: 1 }, { v: '6', p: 2, q: 0 },
      { v: '6b', p: 0, q: 2 }, { v: '8', p: 1, q: 1 }, { v: '10', p: 3, q: 0 }
    ];
    function optOf(v) { return OPT.filter(function (o) { return o.v === v; })[0]; }
    var st = { r1: '3', r2: '3b', triple: false, added: false, peeled: 0, numbers: true, auto: false, focus: null };

    // data-preset: '3x3b', '3x3', '8x8', '3x3x3', any 'AxB' with A,B in {1,3,3b,6,6b,8,10};
    // optional suffix ':added' or ':done' to open at a later step (e.g. '8x8:done').
    var openAt = null;
    (function applyPreset(ps) {
      if (!ps) return;
      ps = String(ps).trim().toLowerCase().replace(/bar/g, 'b').replace(/\s+/g, '');
      var parts = ps.split(':');
      openAt = parts[1] || null;
      var fs = parts[0].split(/x|⊗|\*/);
      if (fs.length === 3 && fs.every(function (x) { return x === '3'; })) { st.triple = true; st.r1 = '3'; st.r2 = '3'; return; }
      if (fs.length === 2 && optOf(fs[0]) && optOf(fs[1])) { st.r1 = fs[0]; st.r2 = fs[1]; }
    })(opts.dataset && opts.dataset.preset);

    /* ---------------------------------------------------------------- stage */
    if (opts.track === 'explorer') {
      f.stage.appendChild(K.el('div', { class: 'vk-hint su3t-hint', html: K.rich('A product state $|\\mu_1\\rangle\\otimes|\\mu_2\\rangle$ has weight $\\mu_1+\\mu_2$. Collect all such sums, then repeatedly remove the complete weight diagram that starts at the highest weight still left: what remains at the end is nothing, and the removed pieces are the irreducible parts.') }));
    }
    var eqBar = K.el('div', { class: 'su3t-eq', 'aria-live': 'polite' });
    f.stage.appendChild(eqBar);
    var holder = K.el('div', { class: 'su3t-holder' });
    f.stage.appendChild(holder);
    var svg = K.svg('svg', { class: 'su3t-svg', role: 'img', 'aria-label': 'Weight multiset of the tensor product' }, holder);
    var L = {};
    ['grid', 'hulls', 'copies', 'units', 'marks'].forEach(function (n) { L[n] = K.svg('g', null, svg); });
    var labels = K.el('div', { class: 'vk-label-layer' });
    holder.appendChild(labels);
    var tip = K.tooltip(holder);
    var legendBox = K.el('div', { class: 'su3t-legend' });
    f.stage.appendChild(legendBox);
    var resultBox = K.el('div', { class: 'su3t-result' });
    f.stage.appendChild(resultBox);
    var tableBox = K.el('div', { class: 'su3t-tablewrap' });
    f.stage.appendChild(tableBox);

    /* ---------------------------------------------------------------- panel */
    function segOpts() { return OPT.map(function (o) { return { value: o.v, label: '$' + irrepTex(o.p, o.q) + '$', title: '(p,q) = (' + o.p + ',' + o.q + ')' }; }); }
    var g1 = K.group(f.panel, 'Factor $R_1$');
    var w1 = K.el('div', { class: 'su3t-seg' }); g1.appendChild(w1);
    var seg1 = K.segmented({ parent: w1, ariaLabel: 'First factor', value: st.r1, options: segOpts(), onChange: function (v) { stopAll(); st.triple = false; st.r1 = v; rebuild(); } });
    var g2 = K.group(f.panel, 'Factor $R_2$');
    var w2 = K.el('div', { class: 'su3t-seg' }); g2.appendChild(w2);
    var seg2 = K.segmented({ parent: w2, ariaLabel: 'Second factor', value: st.r2, options: segOpts(), onChange: function (v) { stopAll(); if (st.triple) { st.triple = false; st.r1 = '3'; } st.r2 = v; rebuild(); } });

    var gP = K.group(f.panel, 'Presets');
    var pRow = K.el('div', { class: 'vk-btns su3t-presets' }); gP.appendChild(pRow);
    [
      { lab: '$\\rep3\\otimes\\crep3$', t: 'quark–antiquark: mesons', r1: '3', r2: '3b' },
      { lab: '$\\rep3\\otimes\\rep3$', t: 'two quarks: diquarks', r1: '3', r2: '3' },
      { lab: '$\\rep3\\otimes\\rep3\\otimes\\rep3$', t: 'three quarks: baryons, computed as (3⊗3)⊗3', triple: true },
      { lab: '$\\rep8\\otimes\\rep8$', t: 'two gluons', r1: '8', r2: '8' }
    ].forEach(function (pr) {
      K.button({ parent: pRow, label: pr.lab, title: pr.t, onClick: function () {
        stopAll();
        st.triple = !!pr.triple;
        if (pr.triple) { st.r1 = '3'; st.r2 = '3'; } else { st.r1 = pr.r1; st.r2 = pr.r2; }
        rebuild();
      } });
    });

    var gS = K.group(f.panel, 'Steps');
    var sRow = K.el('div', { class: 'vk-btns su3t-steps' }); gS.appendChild(sRow);
    var bShow = K.button({ parent: sRow, label: '1 · Show $R_1,R_2$', title: 'Weights of R1, each carrying a copy of R2', onClick: function () { stopAll(); st.added = false; st.peeled = 0; render(); } });
    var bAdd = K.button({ parent: sRow, label: '2 · Add weights', title: 'Form the multiset of all sums μ1+μ2', onClick: function () { doAdd(); } });
    var bPeel = K.button({ parent: sRow, label: '3 · Peel next', title: 'Remove the irrep whose highest weight is the highest remaining weight', onClick: function () { st.auto = false; doPeel(); } });
    var bAll = K.button({ parent: sRow, label: 'Peel all', title: 'Decompose completely', onClick: function () { doAll(); } });
    K.button({ parent: sRow, label: 'Reset', title: 'Back to step 1', onClick: function () { stopAll(); st.added = false; st.peeled = 0; render(); } });
    var stepHint = K.el('div', { class: 'vk-hint su3t-stephint', 'aria-live': 'polite' });
    gS.appendChild(stepHint);

    var gD = K.group(f.panel, 'Display');
    K.checkbox({ parent: gD, label: 'Multiplicity numbers', value: st.numbers, onChange: function (v) { st.numbers = v; render(); } });

    var ro = K.readout({
      parent: f.panel, rows: [
        { key: '$\\dim R_1\\times\\dim R_2$', id: 'dims' }, { key: 'Distinct weights', id: 'nw' },
        { key: 'Triality $t_1+t_2$ (mod 3)', id: 'tri' }, { key: 'Irreps peeled', id: 'np' },
        { key: 'States remaining', id: 'rem' }, { key: 'Colour singlets', id: 'sing' }
      ]
    });
    K.note(f.panel, 'Exact weights (Freudenthal). The highest remaining weight is always dominant, so it is the highest weight $(p,q)$ of an irreducible summand. $c_R$: one-gluon exchange at lowest order, $V_R(r)=c_R\\,\\alpha_s/r$.');

    /* ---------------------------------------------------------------- model */
    var M = null;
    function irrepData(p, q) { return freudenthal(p, q).map; }
    function sortedList(map) {
      return Object.keys(map).map(function (k) { return { key: k, w: unkey(k), m: map[k] }; })
        .sort(function (a, b) { return height(b.w) - height(a.w); });
    }
    function buildModel() {
      var o1 = optOf(st.r1), o2 = optOf(st.r2);
      var F1 = st.triple ? productMap(irrepData(1, 0), irrepData(1, 0)) : irrepData(o1.p, o1.q);
      var F2 = st.triple ? irrepData(1, 0) : irrepData(o2.p, o2.q);
      var r1 = sortedList(F1), r2 = sortedList(F2);
      var P = {}, arrive = {};
      r1.forEach(function (a, i) {
        r2.forEach(function (b) {
          var k = key(a.w[0] + b.w[0], a.w[1] + b.w[1]), c = a.m * b.m;
          P[k] = (P[k] || 0) + c;
          for (var j = 0; j < c; j++) (arrive[k] = arrive[k] || []).push(i);
        });
      });
      var comps = decompose(P);
      var units = {};
      comps.forEach(function (c, ci) { Object.keys(c.map).forEach(function (k) { for (var j = 0; j < c.map[k]; j++) (units[k] = units[k] || []).push(ci); }); });
      var dim1 = r1.reduce(function (s, x) { return s + x.m; }, 0), dim2 = r2.reduce(function (s, x) { return s + x.m; }, 0);
      var dimP = 0, maxM = 0;
      Object.keys(P).forEach(function (k) { dimP += P[k]; maxM = Math.max(maxM, P[k]); if ((units[k] || []).length !== P[k]) console.error('[su3-tensor] unit bookkeeping mismatch at ' + k); });
      var dimSum = comps.reduce(function (s, c) { return s + c.dim; }, 0);
      var ok = dimP === dim1 * dim2 && dimSum === dimP && comps.every(function (c) { return c.dim === weylDim(c.p, c.q); });
      if (!ok) console.error('[su3-tensor] dimension check failed');
      var t1 = st.triple ? 2 : triality(o1.p, o1.q), t2 = st.triple ? 1 : triality(o2.p, o2.q);
      return {
        F1: F1, F2: F2, r1: r1, r2: r2, P: P, plist: sortedList(P), arrive: arrive, comps: comps, units: units,
        dim1: dim1, dim2: dim2, dimP: dimP, dimSum: dimSum, ok: ok, maxM: maxM, t1: t1, t2: t2,
        hull2: st.triple ? hullVerts(1, 0) : hullVerts(o2.p, o2.q),
        maxM1: r1.reduce(function (s, x) { return Math.max(s, x.m); }, 0)
      };
    }
    function factorTex(which) {
      if (st.triple) return which === 1 ? '(\\rep3\\otimes\\rep3)' : '\\rep3';
      var o = optOf(which === 1 ? st.r1 : st.r2);
      return irrepTex(o.p, o.q);
    }
    function productTex() { return st.triple ? '\\rep3\\otimes\\rep3\\otimes\\rep3' : factorTex(1) + '\\otimes' + factorTex(2); }

    /* ---------------------------------------------------------------- view */
    var V = { W: 0, H: 0, unit: 60, cx: 0, cy: 0, r0: 6, gap: 4, ringW: 1.4 };
    function px(T) { return [V.cx + V.unit * T[0], V.cy - V.unit * T[1]]; }
    function layoutView() {
      var W = Math.max(240, holder.clientWidth), H = Math.round(K.clamp(W * 0.74, 280, 520));
      V.W = W; V.H = H;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      holder.style.height = H + 'px';
      var x0 = -0.8, x1 = 0.8, y0 = -0.8, y1 = 0.8;
      M.plist.concat(M.r1).forEach(function (w) { var T = toT(w.w[0], w.w[1]); x0 = Math.min(x0, T[0]); x1 = Math.max(x1, T[0]); y0 = Math.min(y0, T[1]); y1 = Math.max(y1, T[1]); });
      var m = 0.62;
      x0 -= m; x1 += m; y0 -= m; y1 += m;
      V.unit = Math.min((W - 16) / (x1 - x0), (H - 16) / (y1 - y0), 150);
      V.cx = W / 2 - V.unit * (x0 + x1) / 2;
      V.cy = H / 2 + V.unit * (y0 + y1) / 2;
      V.r0 = K.clamp(V.unit * 0.075, 3.5, 6.5);
      var room = V.unit * 0.45 - V.r0;
      V.gap = M.maxM > 1 ? K.clamp(room / (M.maxM - 1), 1.2, 5.5) : 0;
      V.ringW = V.gap >= 3.2 ? 1.6 : V.gap >= 2 ? 1.15 : 0.85;
    }
    function rUnit(j) { return V.r0 + j * V.gap; }

    /* ---------------------------------------------------------------- drawing */
    var C = K.colors(el);
    function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
    function layerColor(k) { return C.series[k % 8]; }
    function addLabel(html, x, y, cls) {
      var n = K.el('div', { class: cls || 'su3t-lab', html: html });
      n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px';
      labels.appendChild(n);
      return n;
    }
    function hullPath(vs, shift) {
      return vs.map(function (v, j) { var P = px(toT(v[0] + shift[0], v[1] + shift[1])); return (j ? 'L' : 'M') + P[0].toFixed(1) + ',' + P[1].toFixed(1); }).join('') + (vs.length > 2 ? 'Z' : '');
    }
    /** One multiplicity unit j at screen point P: j = 0 is the filled dot, j ≥ 1 are rings. */
    function unitEl(g, P, j, color, layer) {
      var n = j === 0
        ? K.svg('circle', { cx: P[0].toFixed(2), cy: P[1].toFixed(2), r: V.r0, fill: color, stroke: C.surface, 'stroke-width': 1.6 }, g)
        : K.svg('circle', { cx: P[0].toFixed(2), cy: P[1].toFixed(2), r: rUnit(j).toFixed(2), fill: 'none', stroke: color, 'stroke-width': V.ringW }, g);
      if (layer != null) n.setAttribute('data-layer', String(layer));
      return n;
    }

    var anim = null;
    function render(trans) {
      if (!M || !holder.clientWidth) return;
      C = K.colors(el);
      layoutView();
      Object.keys(L).forEach(function (n) { clear(L[n]); });
      labels.innerHTML = '';
      var items = [];
      var W = V.W, H = V.H, o = px([0, 0]);

      // faint lattice (weights of the product's triality class) and axes
      var tri = (M.t1 + M.t2) % 3;
      var xs0 = -V.cx / V.unit, xs1 = (W - V.cx) / V.unit, ys0 = (V.cy - H) / V.unit, ys1 = V.cy / V.unit;
      for (var a = Math.floor(2 * xs0) - 1; a <= Math.ceil(2 * xs1) + 1; a++) {
        var bMin = Math.floor((ys0 * 6 / S3 - a) / 2) - 1, bMax = Math.ceil((ys1 * 6 / S3 - a) / 2) + 1;
        for (var b = bMin; b <= bMax; b++) {
          if (((a - b) % 3 + 3) % 3 !== tri || M.P[key(a, b)]) continue;
          var Pl = px(toT(a, b));
          if (Pl[0] < -3 || Pl[0] > W + 3 || Pl[1] < -3 || Pl[1] > H + 3) continue;
          K.svg('circle', { cx: Pl[0].toFixed(1), cy: Pl[1].toFixed(1), r: 1.2, fill: C.axis }, L.grid);
        }
      }
      K.svg('line', { x1: 0, y1: o[1], x2: W, y2: o[1], stroke: C.grid, 'stroke-width': 1 }, L.grid);
      K.svg('line', { x1: o[0], y1: 0, x2: o[0], y2: H, stroke: C.grid, 'stroke-width': 1 }, L.grid);
      addLabel(K.tex('T^3'), W - 14, o[1] - 11, 'su3t-axis');
      addLabel(K.tex('T^8'), o[0] + 16, 11, 'su3t-axis');

      var showCopies = !st.added || trans === 'add';
      var tAdd = 0;
      if (showCopies) {
        // the weights of R1, each carrying a translated copy of the weight diagram of R2
        var slot = Math.min(0.3, 1.5 / Math.max(1, M.r1.length));
        M.r1.forEach(function (a, i) {
          var g = K.svg('g', null, L.copies);
          K.svg('path', { d: hullPath(M.hull2, a.w), fill: K.alpha(C.series[0], 0.035), stroke: K.alpha(C.series[0], 0.55), 'stroke-width': 1, 'stroke-linejoin': 'round' }, g);
          M.r2.forEach(function (b) {
            var Pc = px(toT(a.w[0] + b.w[0], a.w[1] + b.w[1]));
            K.svg('circle', { cx: Pc[0].toFixed(1), cy: Pc[1].toFixed(1), r: 2.4, fill: C.series[0], opacity: 0.75 }, g);
          });
          var Pa = px(toT(a.w[0], a.w[1]));
          var mk = K.svg('g', null, L.copies);
          for (var j = a.m - 1; j >= 0; j--) unitEl(mk, Pa, j, C.ink, null);
          if (trans === 'add') {
            items.push({ node: g, attr: 'opacity', from: 1, to: 0.12, start: i * slot + 0.1, len: 0.35 });
            items.push({ node: g, attr: 'opacity', from: 0.12, to: 0, start: M.r1.length * slot + 0.45, len: 0.35 });
            items.push({ node: mk, attr: 'opacity', from: 1, to: 0, start: M.r1.length * slot + 0.3, len: 0.45 });
          }
        });
        tAdd = M.r1.length * slot + 0.85;
      }

      // product weights: multiplicity units, coloured by the irrep that claims them once peeled
      var peeled = st.peeled;
      if (st.added) {
        // the weight that carries the dashed 'highest remaining' ring (its multiplicity number moves outside the ring)
        var nk0 = trans === 'peel' ? peeled - 1 : peeled;
        var ringKey = ((peeled < M.comps.length && trans !== 'add') || trans === 'peel') && M.comps[nk0] ? key(M.comps[nk0].p, M.comps[nk0].q) : null;
        var fresh = trans === 'peel' ? peeled - 1 : -1, hiP = fresh >= 0 ? px(toT(M.comps[fresh].p, M.comps[fresh].q)) : null;
        var dmax = 1;
        if (hiP) M.plist.forEach(function (w) { var Pw = px(toT(w.w[0], w.w[1])); dmax = Math.max(dmax, Math.hypot(Pw[0] - hiP[0], Pw[1] - hiP[1])); });
        M.plist.forEach(function (w) {
          var Pw = px(toT(w.w[0], w.w[1])), us = M.units[w.key], arr = M.arrive[w.key];
          var g = K.svg('g', null, L.units);
          for (var j = w.m - 1; j >= 0; j--) {
            var layer = us[j], claimed = layer < peeled;
            var isFresh = layer === fresh;
            var col = claimed && !isFresh ? layerColor(layer) : C.ink2;
            var n = unitEl(g, Pw, j, col, claimed && !isFresh ? layer : 'u');
            if (trans === 'add') { n.setAttribute('opacity', 0); items.push({ node: n, attr: 'opacity', from: 0, to: 1, start: arr[j] * Math.min(0.3, 1.5 / Math.max(1, M.r1.length)) + 0.25, len: 0.3 }); }
            if (isFresh) {
              var n2 = unitEl(g, Pw, j, layerColor(layer), layer);
              n2.setAttribute('opacity', 0);
              var d = Math.hypot(Pw[0] - hiP[0], Pw[1] - hiP[1]);
              items.push({ node: n2, attr: 'opacity', from: 0, to: 1, start: 0.1 + 0.55 * d / dmax, len: 0.3 });
            }
          }
          if (st.numbers && w.m > 1 && !(trans === 'add')) {
            var ro2 = rUnit(w.m - 1);
            if (w.key === ringKey) addLabel(String(w.m), Pw[0] + (ro2 + 13) * 0.94, Pw[1] - (ro2 + 13) * 0.34, 'su3t-num');   // beside the dashed ring, below its caption
            else addLabel(String(w.m), Pw[0] + ro2 * 0.72 + 5, Pw[1] - ro2 * 0.72 - 5, 'su3t-num');
          }
        });
        // outlines of the irreps peeled so far
        for (var k = 0; k < peeled; k++) {
          var c = M.comps[k], vs = hullVerts(c.p, c.q);
          if (vs.length < 2) continue;
          var hp = K.svg('path', { d: hullPath(vs, [0, 0]), fill: 'none', stroke: layerColor(k), 'stroke-width': k === peeled - 1 ? 2 : 1.2, 'stroke-dasharray': k === peeled - 1 ? null : '4 3', 'stroke-linejoin': 'round', opacity: 0.9, 'data-layer': String(k) }, L.hulls);
          if (trans === 'peel' && k === peeled - 1) { hp.setAttribute('opacity', 0); items.push({ node: hp, attr: 'opacity', from: 0, to: 0.9, start: 0.15, len: 0.6 }); }
        }
        // the highest remaining weight: the next irrep starts here
        var showNext = peeled < M.comps.length && trans !== 'add';
        if (trans === 'peel') showNext = true;
        if (showNext) {
          var nk = trans === 'peel' ? peeled - 1 : peeled, nc = M.comps[nk];
          var Pn = px(toT(nc.p, nc.q)), rn = rUnit(M.P[key(nc.p, nc.q)] - 1) + 5;
          var ring = K.svg('circle', { cx: Pn[0], cy: Pn[1], r: rn, fill: 'none', stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, L.marks);
          var lab = addLabel(trans === 'peel' ? 'peeled ' + K.tex(irrepTex(nc.p, nc.q)) : 'highest remaining ' + K.tex('(' + nc.p + ',' + nc.q + ')'), Pn[0], Pn[1] - rn - 12);
          if (trans === 'peel') { items.push({ node: ring, attr: 'opacity', from: 1, to: 0, start: 0.6, len: 0.35 }); }
          lab.style.fontSize = '.74rem';
        }
      }
      svg.removeAttribute('data-focus');
      if (st.focus != null && st.focus < peeled) svg.setAttribute('data-focus', String(st.focus));

      drawEq(); drawLegend(); drawResult(); drawTable(); updatePanel();

      if (trans && items.length && !K.reducedMotion) {
        var dur = 0;
        items.forEach(function (it) { dur = Math.max(dur, it.start + it.len); });
        if (trans === 'add') dur = Math.max(dur, tAdd);
        anim = { t0: performance.now(), dur: dur, items: items, done: null };
        loop.start();
      } else if (trans) {
        render();
      }
    }

    /* ---------------------------------------------------------------- animation (VizKit.loop) */
    var loop = K.loop(holder, function () {
      if (!anim) { loop.stop(); return; }
      var t = (performance.now() - anim.t0) / 1000;
      anim.items.forEach(function (it) {
        var u = K.clamp((t - it.start) / it.len, 0, 1);
        u = u * u * (3 - 2 * u);
        var v = it.from + (it.to - it.from) * u;
        if (it.v !== v) { it.v = v; it.node.setAttribute(it.attr, v.toFixed(3)); }
      });
      if (t >= anim.dur) finishAnim();
    });
    function finishAnim() {
      if (!anim) return;
      var done = anim.done;
      anim = null;
      loop.stop();
      render();
      if (done) done();
    }
    function stopAll() { st.auto = false; if (anim) { anim.done = null; finishAnim(); } }

    function doAdd() {
      stopAll();
      if (st.added && st.peeled === 0) return;
      st.added = true; st.peeled = 0;
      render('add');
    }
    function doPeel(after) {
      if (anim) { anim.done = null; finishAnim(); }
      if (!st.added) { st.added = true; st.peeled = 0; render(); }
      if (st.peeled >= M.comps.length) { st.auto = false; render(); return; }
      st.peeled += 1;
      render('peel');
      if (anim) anim.done = after || null;
      else if (after) after();
    }
    function doAll() {
      stopAll();
      st.auto = true;
      if (!st.added) { st.added = true; st.peeled = 0; render('add'); if (anim) { anim.done = chain; return; } }
      chain();
      function chain() {
        if (!st.auto) return;
        if (st.peeled >= M.comps.length) { st.auto = false; render(); return; }
        doPeel(function () { setTimeout(function () { if (st.auto && !anim) chain(); }, 120); });
      }
    }

    /* ---------------------------------------------------------------- equation bar */
    function miniSvg(map, color, unit, box) {
      var s = K.svg('svg', { width: box[0], height: box[1], viewBox: '0 0 ' + box[0] + ' ' + box[1], 'aria-hidden': 'true' });
      var ks = Object.keys(map), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      ks.forEach(function (k) { var w = unkey(k), T = toT(w[0], w[1]); x0 = Math.min(x0, T[0]); x1 = Math.max(x1, T[0]); y0 = Math.min(y0, T[1]); y1 = Math.max(y1, T[1]); });
      var cx = box[0] / 2 - unit * (x0 + x1) / 2, cy = box[1] / 2 + unit * (y0 + y1) / 2;
      var mm = 1;
      ks.forEach(function (k) { mm = Math.max(mm, map[k]); });
      var r0 = K.clamp(unit * 0.16, 1.6, 2.8), gp = mm > 1 ? K.clamp((unit * 0.46 - r0) / (mm - 1), 0.9, 2.2) : 0;
      ks.forEach(function (k) {
        var w = unkey(k), T = toT(w[0], w[1]), x = cx + unit * T[0], y = cy - unit * T[1];
        for (var j = map[k] - 1; j >= 1; j--) K.svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (r0 + j * gp).toFixed(2), fill: 'none', stroke: color, 'stroke-width': 0.8 }, s);
        K.svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r0, fill: color }, s);
      });
      return s;
    }
    function drawEq() {
      eqBar.innerHTML = '';
      var maps = [M.F1, M.F2].concat(M.comps.map(function (c) { return c.map; }));
      if (st.triple) maps = [irrepData(1, 0)].concat(maps.slice(1));
      var ext = 0.5;
      maps.forEach(function (mp) {
        var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        Object.keys(mp).forEach(function (k) { var w = unkey(k), T = toT(w[0], w[1]); x0 = Math.min(x0, T[0]); x1 = Math.max(x1, T[0]); y0 = Math.min(y0, T[1]); y1 = Math.max(y1, T[1]); });
        ext = Math.max(ext, x1 - x0, (y1 - y0) * 1.1);
      });
      // size the cards so that the whole equation fits on one line when possible
      var nCards = (st.triple ? 3 : 2) + (st.peeled ? st.peeled + (st.peeled < M.comps.length ? 1 : 0) : 1);
      var nOps = nCards - 1;
      var avail = Math.max(200, eqBar.clientWidth || f.stage.clientWidth - 30);
      var bw = Math.floor(K.clamp((avail - 12 - nOps * 24 - nCards * 12) / nCards, 40, 68));
      var box = [bw, Math.round(bw * 0.85)];
      var unit = Math.min((box[0] - 10) / ext, 20);
      function card(map, tex, color, comp) {
        var c = K.el('div', { class: 'su3t-mini' + (comp != null ? ' comp' : '') });
        c.appendChild(miniSvg(map, color, unit, box));
        c.appendChild(K.el('div', { class: 'nm', html: K.tex(tex) }));
        if (comp != null) {
          c.setAttribute('data-k', comp);
          c.addEventListener('mouseenter', function () { setFocus(comp); });
          c.addEventListener('mouseleave', function () { setFocus(null); });
          c.addEventListener('click', function () { setFocus(comp); });
        }
        eqBar.appendChild(c);
        return c;
      }
      function op(tex) { eqBar.appendChild(K.el('div', { class: 'su3t-op', html: K.tex(tex) })); }
      function placeholder(txt) {
        var phb = K.el('div', { class: 'ph', text: txt });
        phb.style.width = (box[0] - 4) + 'px'; phb.style.height = (box[1] - 2) + 'px';
        eqBar.appendChild(K.el('div', { class: 'su3t-mini placeholder' }, [phb, K.el('div', { class: 'nm', html: '&nbsp;' })]));
      }
      var fac = st.triple ? [irrepData(1, 0), irrepData(1, 0), irrepData(1, 0)] : [M.F1, M.F2];
      var facTex = st.triple ? ['\\rep3', '\\rep3', '\\rep3'] : [factorTex(1), factorTex(2)];
      fac.forEach(function (mp, i) { if (i) op('\\otimes'); card(mp, facTex[i], C.ink2, null); });
      op('=');
      if (!st.peeled) {
        placeholder('?');
        return;
      }
      for (var k = 0; k < st.peeled; k++) {
        if (k) op('\\oplus');
        var cc = M.comps[k];
        card(cc.map, irrepTex(cc.p, cc.q), layerColor(k), k);
      }
      if (st.peeled < M.comps.length) { op('\\oplus'); placeholder('…'); }
    }

    function setFocus(k) {
      if (k != null && k >= st.peeled) k = null;
      st.focus = k;
      if (k == null) svg.removeAttribute('data-focus'); else svg.setAttribute('data-focus', String(k));
      Array.prototype.forEach.call(eqBar.querySelectorAll('.su3t-mini.comp'), function (c) { c.classList.toggle('on', String(k) === c.getAttribute('data-k')); });
      Array.prototype.forEach.call(tableBox.querySelectorAll('tr.row'), function (r) { r.classList.toggle('on', String(k) === r.getAttribute('data-k')); });
    }

    /* ---------------------------------------------------------------- legend, result, table */
    function sw(kind, color) {
      var s = K.svg('svg', { width: 22, height: 14, viewBox: '0 0 22 14', 'aria-hidden': 'true' });
      if (kind === 'unit') {
        K.svg('circle', { cx: 11, cy: 7, r: 6, fill: 'none', stroke: color, 'stroke-width': 1.2 }, s);
        K.svg('circle', { cx: 11, cy: 7, r: 3.4, fill: color }, s);
      } else if (kind === 'next') {
        K.svg('circle', { cx: 11, cy: 7, r: 5.8, fill: 'none', stroke: color, 'stroke-width': 1.6, 'stroke-dasharray': '2.6 2' }, s);
      } else if (kind === 'copy') {
        K.svg('path', { d: 'M11,1.5L19,12.5L3,12.5Z', fill: K.alpha(color, 0.06), stroke: K.alpha(color, 0.6) }, s);
        K.svg('circle', { cx: 11, cy: 1.8, r: 1.6, fill: color }, s);
        K.svg('circle', { cx: 3.3, cy: 12.3, r: 1.6, fill: color }, s);
        K.svg('circle', { cx: 18.7, cy: 12.3, r: 1.6, fill: color }, s);
      } else if (kind === 'r1') {
        K.svg('circle', { cx: 11, cy: 7, r: 4.2, fill: color, stroke: C.surface, 'stroke-width': 1.2 }, s);
      }
      return s;
    }
    function drawLegend() {
      legendBox.innerHTML = '';
      var items = [];
      if (!st.added) {
        items.push(['r1', C.ink, 'weights of $R_1$'], ['copy', C.series[0], 'a copy of $R_2$ placed at each of them']);
      } else {
        if (st.peeled < M.comps.length) items.push(['unit', C.ink2, st.peeled ? 'not yet peeled (number of circles = multiplicity)' : 'weight of $R_1\\otimes R_2$ (number of circles = multiplicity)']);
        for (var k = 0; k < st.peeled; k++) items.push(['unit', layerColor(k), '$' + irrepTex(M.comps[k].p, M.comps[k].q) + '$']);
        if (st.peeled < M.comps.length) items.push(['next', C.accent, 'highest remaining weight']);
      }
      items.forEach(function (it) {
        var d = K.el('div', { class: 'su3t-li' });
        d.appendChild(sw(it[0], it[1]));
        d.appendChild(K.el('div', { html: K.rich(it[2]) }));
        legendBox.appendChild(d);
      });
    }
    function drawResult() {
      var lhs = productTex(), n = M.comps.length, k = st.peeled;
      var dims = st.triple ? '3\\times3\\times3' : M.dim1 + '\\times' + M.dim2;
      if (!st.added) {
        resultBox.innerHTML = K.tex(lhs + '=\\;?') + '<span class="sub">' + K.rich('$' + dims + '=' + M.dim1 * M.dim2 + '$ product states. Press <b>Add weights</b>.') + '</span>';
        return;
      }
      var rhs = M.comps.slice(0, k).map(function (c) { return irrepTex(c.p, c.q); }).join('\\oplus');
      if (k < n) {
        var remS = M.dimP - M.comps.slice(0, k).reduce(function (s, c) { return s + c.dim; }, 0);
        resultBox.innerHTML = K.tex(lhs + '=' + (k ? rhs + '\\oplus\\cdots' : '\\;?')) +
          '<span class="sub">' + (k ? remS + ' of ' + M.dimP + ' states still to be accounted for.' : K.rich('$' + dims + '=' + M.dimP + '$ states at ' + M.plist.length + ' distinct weights. Press <b>Peel next</b>.')) + '</span>';
        return;
      }
      var sum = M.comps.map(function (c) { return c.dim; }).join('+');
      resultBox.innerHTML = K.tex(lhs + '=' + rhs) +
        '<span class="sub">' + K.rich('Dimension check: $' + dims + '=' + M.dimP + '=' + sum + '$ ') +
        '<span class="' + (M.ok ? 'su3t-ok' : 'su3t-bad') + '">' + (M.ok ? '✓' : '✗') + '</span></span>';
    }
    function drawTable() {
      tableBox.innerHTML = '';
      if (!st.added || !st.peeled) return;
      var c1 = st.triple ? null : c2(optOf(st.r1).p, optOf(st.r1).q), c2b = st.triple ? null : c2(optOf(st.r2).p, optOf(st.r2).q);
      var cap = st.triple
        ? 'Three-body product: $c_R$ is defined for pairs. In the singlet every quark pair is in the $\\crep3$ ($c=-\\tfrac23$, attractive).'
        : '$c_R=\\tfrac12\\left[C_2(R)-C_2(R_1)-C_2(R_2)\\right]$ with $C_2(R_1)=' + fracTex(c1) + '$, $C_2(R_2)=' + fracTex(c2b) + '$; one-gluon exchange $V_R(r)=c_R\\,\\alpha_s/r$ (lowest order): attractive if $c_R<0$.';
      tableBox.appendChild(K.el('div', { class: 'cap', html: K.rich(cap) }));
      var compact = (tableBox.clientWidth || f.stage.clientWidth) < 560;
      var t = K.el('table', { class: 'vk-table su3t-table' + (compact ? ' compact' : '') });
      var hr = K.el('tr');
      var heads = compact
        ? ['$R$', '$\\dim$', '$C_2(R)$', '$t$', 'singlet', '$c_R$']
        : ['$R$', '$(p,q)$', '$\\dim$', '$C_2(R)$', 'triality', 'singlet?', '$c_R$', 'force'];
      heads.forEach(function (h) {
        if (st.triple && (h === '$c_R$' || h === 'force')) return;
        hr.appendChild(K.el('th', { html: K.rich(h), title: h === '$t$' ? 'triality (p − q) mod 3' : null }));
      });
      t.appendChild(K.el('thead', null, hr));
      var tb = K.el('tbody');
      for (var k = 0; k < st.peeled; k++) {
        var c = M.comps[k], C2 = c2(c.p, c.q);
        var tr = K.el('tr', { class: 'row', 'data-k': k });
        var swc = K.el('span', { class: 'sw' }); swc.style.borderColor = layerColor(k); swc.style.background = layerColor(k);
        var td0 = K.el('td'); td0.appendChild(swc); td0.insertAdjacentHTML('beforeend', K.tex(irrepTex(c.p, c.q)));
        tr.appendChild(td0);
        if (!compact) tr.appendChild(K.el('td', { text: '(' + c.p + ',' + c.q + ')' }));
        tr.appendChild(K.el('td', { text: String(c.dim) }));
        tr.appendChild(K.el('td', { html: K.tex(fracTex(C2)) }));
        tr.appendChild(K.el('td', { text: String(triality(c.p, c.q)) }));
        tr.appendChild(K.el('td', { html: c.p === 0 && c.q === 0 ? '<span class="su3t-ok">yes</span>' : 'no' }));
        if (!st.triple) {
          var cr = fhalf(fsub(fsub(C2, c1), c2b));
          var word = cr[0] < 0 ? '<span class="su3t-attr">' + (compact ? 'attr.' : 'attractive') + '</span>' : cr[0] > 0 ? '<span class="su3t-rep">' + (compact ? 'repul.' : 'repulsive') + '</span>' : '<span class="su3t-zero">none</span>';
          if (compact) tr.appendChild(K.el('td', { html: K.tex(fracTex(cr)) + ' ' + word }));
          else {
            tr.appendChild(K.el('td', { html: K.tex(fracTex(cr)) }));
            tr.appendChild(K.el('td', { html: word }));
          }
        }
        (function (kk) {
          tr.addEventListener('mouseenter', function () { setFocus(kk); });
          tr.addEventListener('mouseleave', function () { setFocus(null); });
          tr.addEventListener('click', function () { setFocus(kk); });
        })(k);
        tb.appendChild(tr);
      }
      t.appendChild(tb);
      tableBox.appendChild(t);
    }
    function updatePanel() {
      seg1.set(st.triple ? null : st.r1, true);
      seg2.set(st.triple ? null : st.r2, true);
      ro.set('dims', st.triple ? K.tex('3\\times3\\times3=27') : K.tex(M.dim1 + '\\times' + M.dim2 + '=' + M.dim1 * M.dim2));
      ro.set('nw', st.added ? String(M.plist.length) : '—');
      ro.set('tri', K.tex(M.t1 + '+' + M.t2 + '\\equiv' + (M.t1 + M.t2) % 3));
      ro.set('np', st.added ? st.peeled + (st.peeled === M.comps.length ? ' (complete)' : '') : '—');
      var rem = M.dimP - M.comps.slice(0, st.peeled).reduce(function (s, c) { return s + c.dim; }, 0);
      ro.set('rem', st.added ? String(rem) : '—');
      var nS = M.comps.filter(function (c) { return c.p === 0 && c.q === 0; }).length;
      var done = st.added && st.peeled === M.comps.length;
      ro.set('sing', done ? (nS ? '<span class="su3t-ok">' + nS + '</span>' : 'none') : (M.t1 + M.t2) % 3 ? 'none (triality ≠ 0)' : '?');
      var n = M.comps.length, k = st.peeled;
      bAdd.disabled = st.added && k === 0;
      bPeel.disabled = k >= n;
      bAll.disabled = st.added && k >= n;
      [bShow, bAdd, bPeel, bAll].forEach(function (b) { b.classList.remove('primary'); });
      (!st.added ? bAdd : k < n ? bPeel : bShow).classList.add('primary');
      var nc = k < n ? M.comps[k] : null, pc = k > 0 ? M.comps[k - 1] : null;
      stepHint.innerHTML = K.rich(!st.added
        ? (st.triple
          ? 'Step 1: computed as $(\\rep3\\otimes\\rep3)\\otimes\\rep3$. The 9 states of $R_1=\\rep3\\otimes\\rep3$ sit at 6 distinct weights (large dots; number of circles = multiplicity), each carrying a copy of $R_2=\\rep3$ (small dots, outlined).'
          : 'Step 1: the weights of $R_1$ (large dots), each carrying a translated copy of the weight diagram of $R_2$ (small dots, outlined).')
        : k === 0
          ? 'Step 2: every weight of the product is a sum $\\mu_1+\\mu_2$; coinciding sums add their multiplicities. Next: peel the irrep that starts at the highest weight $(' + nc.p + ',' + nc.q + ')$.'
          : k < n
            ? 'Removed $' + irrepTex(pc.p, pc.q) + '$. The highest remaining weight $(' + nc.p + ',' + nc.q + ')$ is dominant, so it is the highest weight of the next summand, $' + irrepTex(nc.p, nc.q) + '$.'
            : 'Done: nothing is left. Hover over or tap a summand (or a table row) to highlight its weights.');
    }

    /* ---------------------------------------------------------------- hover */
    svg.addEventListener('pointermove', function (e) {
      if (anim || e.pointerType === 'touch') return;
      var r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var list = st.added ? M.plist : M.r1, best = null, bd = Infinity;
      list.forEach(function (w) { var P = px(toT(w.w[0], w.w[1])), d = Math.hypot(P[0] - x, P[1] - y); if (d < bd) { bd = d; best = w; } });
      if (!best || bd > Math.max(14, V.unit * 0.4)) { tip.hide(); return; }
      var P = px(toT(best.w[0], best.w[1]));
      var html = K.tex('\\mu=(' + best.w[0] + ',' + best.w[1] + ')') + ' Dynkin<br>' + K.tex('(T^3,T^8)=(' + t3Tex(best.w[0]) + ',\\ ' + t8Tex(best.w[0], best.w[1]) + ')');
      if (!st.added) html += '<br>weight of ' + K.tex('R_1') + ', multiplicity ' + best.m + '<br>a copy of ' + K.tex('R_2') + ' is centred here';
      else {
        html += '<br>multiplicity in ' + K.tex(productTex()) + ': <b>' + best.m + '</b>';
        var us = M.units[best.key], cnt = {};
        us.forEach(function (l) { if (l < st.peeled) cnt[l] = (cnt[l] || 0) + 1; });
        Object.keys(cnt).forEach(function (l) { html += '<br>' + K.tex(irrepTex(M.comps[l].p, M.comps[l].q)) + ': ' + cnt[l]; });
        var left = us.filter(function (l) { return l >= st.peeled; }).length;
        if (left && st.peeled) html += '<br>not yet peeled: ' + left;
      }
      tip.show(html, P[0], P[1]);
    });
    svg.addEventListener('pointerleave', function () { tip.hide(); });
    svg.addEventListener('click', function () { if (st.focus != null) setFocus(null); });

    /* ---------------------------------------------------------------- lifecycle */
    function rebuild() {
      M = buildModel();
      st.added = false; st.peeled = 0; st.focus = null;
      render();
    }
    var lastW = 0;
    var rob = window.ResizeObserver ? new ResizeObserver(function () { var w = holder.clientWidth; if (Math.abs(w - lastW) > 1) { lastW = w; if (anim) { anim.done = null; finishAnim(); } else render(); } }) : null;
    if (rob) rob.observe(holder); else window.addEventListener('resize', function () { render(); });
    var offTheme = K.onTheme(function () { render(); });

    M = buildModel();
    if (openAt === 'added' || openAt === 'done') { st.added = true; st.peeled = openAt === 'done' ? M.comps.length : 0; }
    lastW = holder.clientWidth;
    render();

    return {
      destroy: function () { stopAll(); loop.destroy(); offTheme(); if (rob) rob.disconnect(); },
      /** QA hook: the decomposition as computed. */
      state: function () {
        return {
          product: productTex(), dims: [M.dim1, M.dim2], dimP: M.dimP, ok: M.ok, distinct: M.plist.length, maxMult: M.maxM,
          comps: M.comps.map(function (c) { return { pq: [c.p, c.q], dim: c.dim, C2: fracTex(c2(c.p, c.q)) }; }),
          added: st.added, peeled: st.peeled
        };
      }
    };
  });
})();
