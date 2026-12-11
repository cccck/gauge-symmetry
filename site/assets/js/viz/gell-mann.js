/* gell-mann — The Lie algebra su(3) (Strong force, §4).
 *
 * The eight Gell-Mann matrices λ_a (t_a = λ_a/2). Everything shown is computed from the matrices
 * in the browser with complex 3×3 arithmetic:
 *   f_abc = Tr([λ_a,λ_b] λ_c)/(4i),   d_abc = Tr({λ_a,λ_b} λ_c)/4,
 *   [t_a,t_b] = i f_abc t_c,   {λ_a,λ_b} = (4/3) δ_ab 1 + 2 d_abc λ_c   (residuals checked),
 * the closure of the Cartan subalgebra and of the I-, U-, V-spin su(2) subalgebras, Tr(λ_a λ_b) = 2δ_ab,
 * the Jacobi identity and Σ_a t_a t_a = (4/3)·1. Exact forms (fractions, √3) are recognised from the
 * floating-point values; the f-table is compared with the exact values quoted in the text.
 */
(function () {
  'use strict';

  /* ================================================================ core */
  /* core-begin */
  var S3 = Math.sqrt(3), R3 = 1 / S3;
  function c(re, im) { return [re, im || 0]; }
  var Z = c(0), P1 = c(1), N1 = c(-1), PI = c(0, 1), NI = c(0, -1);
  var LAM = [
    [[Z, P1, Z], [P1, Z, Z], [Z, Z, Z]],
    [[Z, NI, Z], [PI, Z, Z], [Z, Z, Z]],
    [[P1, Z, Z], [Z, N1, Z], [Z, Z, Z]],
    [[Z, Z, P1], [Z, Z, Z], [P1, Z, Z]],
    [[Z, Z, NI], [Z, Z, Z], [PI, Z, Z]],
    [[Z, Z, Z], [Z, Z, P1], [Z, P1, Z]],
    [[Z, Z, Z], [Z, Z, NI], [Z, PI, Z]],
    [[c(R3), Z, Z], [Z, c(R3), Z], [Z, Z, c(-2 * R3)]]
  ];
  function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function mmul(A, B) {
    var R = [];
    for (var i = 0; i < 3; i++) { R.push([]); for (var j = 0; j < 3; j++) { var s = [0, 0]; for (var k = 0; k < 3; k++) { var t = cmul(A[i][k], B[k][j]); s[0] += t[0]; s[1] += t[1]; } R[i].push(s); } }
    return R;
  }
  function mlin(A, B, a, b) {   // a·A + b·B with complex scalars a, b
    return A.map(function (r, i) { return r.map(function (z, j) { var u = cmul(a, z), v = cmul(b, B[i][j]); return [u[0] + v[0], u[1] + v[1]]; }); });
  }
  function msc(A, s) { return A.map(function (r) { return r.map(function (z) { return cmul(s, z); }); }); }
  function mzero() { return [[Z, Z, Z], [Z, Z, Z], [Z, Z, Z]]; }
  function mid() { return [[P1, Z, Z], [Z, P1, Z], [Z, Z, P1]]; }
  function tr(A) { return [A[0][0][0] + A[1][1][0] + A[2][2][0], A[0][0][1] + A[1][1][1] + A[2][2][1]]; }
  function comm(A, B) { return mlin(mmul(A, B), mmul(B, A), P1, N1); }
  function acomm(A, B) { return mlin(mmul(A, B), mmul(B, A), P1, P1); }
  function maxAbs(A) { var m = 0; A.forEach(function (r) { r.forEach(function (z) { m = Math.max(m, Math.hypot(z[0], z[1])); }); }); return m; }
  function dagger(A) { return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return [A[j][i][0], -A[j][i][1]]; }); }); }
  var T = LAM.map(function (L) { return msc(L, c(0.5)); });

  // structure constants from traces; also keep the parts that must vanish
  var F = [], D = [], imagResidual = 0;
  for (var a = 0; a < 8; a++) {
    F.push([]); D.push([]);
    for (var b = 0; b < 8; b++) {
      F[a].push([]); D[a].push([]);
      var Cm = comm(LAM[a], LAM[b]), Am = acomm(LAM[a], LAM[b]);
      for (var k = 0; k < 8; k++) {
        var t1 = tr(mmul(Cm, LAM[k])), t2 = tr(mmul(Am, LAM[k]));
        F[a][b].push(t1[1] / 4);             // Tr(...)/(4i): real part = Im Tr / 4
        D[a][b].push(t2[0] / 4);
        imagResidual = Math.max(imagResidual, Math.abs(t1[0] / 4), Math.abs(t2[1] / 4));
      }
    }
  }
  // exact values quoted in the text (a<b<c); every other independent f_abc vanishes
  var F_EXACT = { '123': 1, '147': 0.5, '246': 0.5, '257': 0.5, '345': 0.5, '156': -0.5, '367': -0.5, '458': S3 / 2, '678': S3 / 2 };
  /* core-end */

  /* ============================================================== exact-form recognition → TeX */
  function rat(x, maxDen) {
    for (var d = 1; d <= maxDen; d++) { var n = Math.round(x * d); if (Math.abs(x * d - n) < 1e-9) return [n, d]; }
    return null;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function red(n, d) { var g = gcd(n, d); return [n / g, d / g]; }
  /** TeX for a real number of the form q, q·√3 (q rational). Falls back to 4 decimals. */
  function xTex(x) {
    if (Math.abs(x) < 1e-12) return '0';
    var sg = x < 0 ? '-' : '', ax = Math.abs(x);
    var r = rat(ax, 12);
    if (r) { r = red(r[0], r[1]); return sg + (r[1] === 1 ? r[0] : '\\tfrac{' + r[0] + '}{' + r[1] + '}'); }
    var s = rat(ax / S3, 12), t = rat(ax * S3, 12);           // ax = (n/d)√3  or  ax = n/(d√3)
    if (s) s = red(s[0], s[1]);
    if (t) t = red(t[0], t[1]);
    if (s && (!t || s[0] + s[1] <= t[0] + t[1])) {
      var num = (s[0] === 1 ? '' : s[0]) + '\\sqrt3';
      return sg + (s[1] === 1 ? num : '\\tfrac{' + num + '}{' + s[1] + '}');
    }
    if (t) return sg + '\\tfrac{' + t[0] + '}{' + (t[1] === 1 ? '' : t[1]) + '\\sqrt3}';
    return (+x.toFixed(4)).toString();
  }
  function zTex(z) {
    var re = Math.abs(z[0]) < 1e-12 ? 0 : z[0], im = Math.abs(z[1]) < 1e-12 ? 0 : z[1];
    if (!re && !im) return '0';
    var imT = '';
    if (im) {
      var at = xTex(Math.abs(im));
      imT = (at === '1' ? '' : at) + '\\mathrm i';
    }
    if (!re) return (im < 0 ? '-' : '') + imT;
    return xTex(re) + (im ? (im < 0 ? '-' : '+') + imT : '');
  }
  function matTex(A) {
    return '\\begin{pmatrix}' + A.map(function (r) { return r.map(zTex).join('&'); }).join('\\\\') + '\\end{pmatrix}';
  }
  /** Linear combination Σ coef_k X_k as TeX, e.g. "\tfrac12\,t_3+\tfrac{\sqrt3}{2}\,t_8". */
  function combTex(terms, sym) {
    var out = '';
    terms.forEach(function (tm, i) {
      var v = tm[0], ax = xTex(Math.abs(v));
      out += (v < 0 ? '-' : i ? '+' : '') + (ax === '1' ? '' : ax + '\\,') + sym + '_' + tm[1];
    });
    return out;
  }
  function numStr(v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(4); }
  function resStr(r) { return r === 0 ? '0' : r.toExponential(0).replace('e-', '×10<sup>−').replace(/$/, '</sup>'); }

  /* ============================================================== subalgebras */
  var BLOCK = { ispin: [0, 1], uspin: [1, 2], vspin: [0, 2] };
  var SUB = {
    cartan: { label: 'Cartan', full: [2, 7], part: [] },
    ispin: { label: '$I$-spin', full: [0, 1, 2], part: [], gens: [[[0.5, 0]], [[0.5, 1]], [[0.5, 2]]], gtex: ['\\tfrac12\\lambda_1', '\\tfrac12\\lambda_2', '\\tfrac12\\lambda_3'], acts: 'Acts on rows/columns 1, 2 (flavour: $u,d$).' },
    uspin: { label: '$U$-spin', full: [5, 6], part: [2, 7], gens: [[[0.5, 5]], [[0.5, 6]], [[S3 / 4, 7], [-0.25, 2]]], gtex: ['\\tfrac12\\lambda_6', '\\tfrac12\\lambda_7', '\\tfrac14(\\sqrt3\\lambda_8-\\lambda_3)'], acts: 'Acts on rows/columns 2, 3 (flavour: $d,s$).' },
    vspin: { label: '$V$-spin', full: [3, 4], part: [2, 7], gens: [[[0.5, 3]], [[0.5, 4]], [[0.25, 2], [S3 / 4, 7]]], gtex: ['\\tfrac12\\lambda_4', '\\tfrac12\\lambda_5', '\\tfrac14(\\lambda_3+\\sqrt3\\lambda_8)'], acts: 'Acts on rows/columns 1, 3 (flavour: $u,s$).' },
    so3: { label: '$\\so(3)$', full: [1, 4, 6], part: [], gens: [[[1, 6]], [[-1, 4]], [[1, 1]]], gtex: ['\\lambda_7', '-\\lambda_5', '\\lambda_2'], acts: 'It acts irreducibly on all of $\\C^3$: the $\\mathrm iX_k$ are the real antisymmetric matrices, the rotations of $\\R^3$.' }
  };
  // the diagonal generators of the three su(2) subalgebras, as coefficient vectors in the basis t_1..t_8
  var CARTAN_NAMED = [
    { tex: 'I_3', v: [0, 0, 1, 0, 0, 0, 0, 0] },
    { tex: 'U_3', v: [0, 0, -0.5, 0, 0, 0, 0, S3 / 2] },
    { tex: 'V_3', v: [0, 0, 0.5, 0, 0, 0, 0, S3 / 2] }
  ];
  function genMat(spec) {
    var M = mzero();
    spec.forEach(function (tm) { M = mlin(M, LAM[tm[1]], P1, c(tm[0])); });
    return M;
  }

  /* ============================================================== local CSS */
  function injectCss() {
    if (document.getElementById('vk-css-gell-mann')) return;
    var s = document.createElement('style');
    s.id = 'vk-css-gell-mann';
    s.textContent = [
      '.gm-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:2px 2px 6px;}',
      '.gm-grid.two{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '.gm-card{position:relative;display:block;width:100%;text-align:left;font:inherit;color:var(--chart-ink);background:var(--chart-surface);border:1px solid var(--rule);border-radius:11px;padding:7px 8px 9px;cursor:pointer;transition:opacity .2s,border-color .15s,box-shadow .15s;}',
      '.gm-card:hover{border-color:var(--rule-strong);}',
      '.gm-card:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}',
      '.gm-card.selA{border-color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--accent);}',
      '.gm-card.selB{border-color:var(--series-1);box-shadow:inset 0 0 0 1.5px var(--series-1);}',
      '.gm-card.selA.selB{box-shadow:inset 0 0 0 1.5px var(--accent),0 0 0 2px var(--series-1);}',
      '.gm-card.dim{opacity:.34;}',
      '.gm-card.dim.selA,.gm-card.dim.selB{opacity:.66;}',
      '.gm-card.part{border-style:dashed;border-color:var(--chart-ink-2);}',
      '.gm-head{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:22px;margin-bottom:5px;}',
      '.gm-name{font-size:1.02rem;line-height:1;}',
      '.gm-name .katex{font-size:1.05em;}',
      '.gm-badges{display:flex;gap:3px;}',
      '.gm-badge{font-size:.66rem;font-weight:800;line-height:1;padding:3px 6px;border-radius:999px;color:#fff;background:var(--accent);}',
      ':root[data-theme="dark"] .gm-badge{color:#10131a;}',
      '.gm-badge.b{background:var(--series-1);}',
      '.gm-tag{font-size:.6rem;letter-spacing:.06em;text-transform:uppercase;font-weight:700;color:var(--chart-ink-2);}',
      '.gm-mat{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:2px 9px;}',
      '.gm-mat::before,.gm-mat::after{content:"";position:absolute;top:1px;bottom:1px;width:6px;border:1.5px solid var(--chart-ink-2);}',
      '.gm-mat::before{left:1px;border-right:0;border-radius:8px 0 0 8px;}',
      '.gm-mat::after{right:1px;border-left:0;border-radius:0 8px 8px 0;}',
      // entry tints: one definition for the cells and the key; dark mode needs stronger tints to stay distinguishable
      '.gm-grid,.gm-key{--gm-re:color-mix(in srgb,var(--series-1) 12%,transparent);--gm-im:color-mix(in srgb,var(--series-7) 16%,transparent);}',
      ':root[data-theme="dark"] .gm-grid,:root[data-theme="dark"] .gm-key{--gm-re:color-mix(in srgb,var(--series-1) 27%,transparent);--gm-im:color-mix(in srgb,var(--series-7) 34%,transparent);}',
      '.gm-cell{display:grid;place-items:center;height:30px;border-radius:5px;font-size:.84rem;}',
      '.gm-cell .katex{font-size:1em;}',
      '.gm-cell.z{color:var(--chart-ink-2);opacity:.42;}',
      '.gm-cell.re{background:var(--gm-re);}',
      '.gm-cell.im{background:var(--gm-im);}',
      '.gm-cell.blk{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 75%,transparent);}',
      '.gm-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.74rem;color:var(--chart-ink-2);margin:2px 4px 12px;}',
      '.gm-key > span{display:inline-flex;align-items:center;gap:6px;}',
      '.gm-key i{display:inline-block;width:14px;height:12px;border-radius:3px;}',
      '.gm-key i.re{background:var(--gm-re);}',
      '.gm-key i.im{background:var(--gm-im);}',
      '.gm-key i.blk{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 75%,transparent);}',
      '.gm-res{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 2px 12px;}',
      '.gm-res.one{grid-template-columns:minmax(0,1fr);}',
      '.gm-box{border:1px solid var(--rule);border-radius:11px;padding:9px 11px 10px;background:color-mix(in srgb,var(--chart-surface) 92%,var(--bg-sunk));min-width:0;}',
      '.gm-box h4{margin:0 0 2px;font-size:.68rem;letter-spacing:.1em;text-transform:uppercase;color:var(--chart-ink-2);font-weight:750;}',
      '.gm-box .gen{font-size:.76rem;color:var(--chart-ink-2);margin-bottom:6px;line-height:1.5;}',
      '.gm-box .gen .katex{font-size:1em;}',
      '.gm-box .eq{overflow-x:auto;overflow-y:hidden;padding:4px 0 2px;font-size:.95rem;line-height:1.5;}',
      '.gm-box .eq .katex{font-size:1em;}',
      '.gm-box .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;}',
      '.gm-chip{display:inline-flex;align-items:center;gap:5px;font-size:.78rem;padding:2px 8px;border-radius:999px;border:1px solid var(--rule-strong);background:var(--chart-surface);color:var(--chart-ink);white-space:nowrap;}',
      '.gm-chip .katex{font-size:1em;}',
      '.gm-chip .n{color:var(--chart-ink-2);font-variant-numeric:tabular-nums;font-size:.92em;}',
      '.gm-box .res{font-size:.72rem;color:var(--chart-ink-2);margin-top:6px;}',
      '.gm-ok{color:var(--series-6);font-weight:700;}',
      '.gm-bad{color:var(--series-8);font-weight:700;}',
      '.gm-tab{margin:0 2px 4px;}',
      '.gm-tabhead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin-bottom:7px;}',
      '.gm-tabhead .t{font-size:.8rem;color:var(--chart-ink-2);}',
      '.gm-tabhead .t .katex{font-size:1em;}',
      '.gm-tabchips{display:flex;flex-wrap:wrap;gap:6px;}',
      'button.gm-chip{cursor:pointer;font:inherit;font-size:.8rem;padding:3px 10px;}',
      'button.gm-chip:hover{border-color:var(--accent);}',
      'button.gm-chip.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--chart-surface));box-shadow:inset 0 0 0 1px var(--accent);font-weight:650;}',
      'button.gm-chip.off{opacity:.55;}',
      '.gm-hint{margin:0 4px 8px;}',
      '.gm-close{font-size:.8rem;line-height:1.55;color:var(--chart-ink);}',
      '.gm-close .katex{font-size:1em;}',
      '.gm-close .row{display:flex;justify-content:space-between;gap:8px;}',
      '.gm-close .muted{color:var(--chart-ink-2);}',
      '.gm-subseg .vk-seg button{padding:5px 8px;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ============================================================== figure */
  VizKit.register('gell-mann', function (el, opts) {
    var K = VizKit;
    injectCss();
    var f = K.frame(el, {
      title: 'Gell-Mann matrices and the Lie algebra $\\su(3)$',
      subtitle: 'generators $t_a=\\lambda_a/2$; pick two to (anti)commute',
      layout: 'side'
    });
    var st = { A: 0, B: 1, next: 'A', sub: 'none', table: 'f' };
    (function applyPreset(ps) {
      if (!ps) return;
      ps = String(ps).trim().toLowerCase().replace(/[\s-]/g, '');
      if (SUB[ps] || ps === 'cartan') { st.sub = ps; return; }
      var m = ps.match(/^(\d),(\d)$/);
      if (m && +m[1] >= 1 && +m[1] <= 8 && +m[2] >= 1 && +m[2] <= 8) { st.A = +m[1] - 1; st.B = +m[2] - 1; }
    })(opts.dataset && opts.dataset.preset);

    /* ---------------------------------------------------------------- stage */
    if (opts.track === 'explorer') {
      f.stage.appendChild(K.el('div', { class: 'vk-hint gm-hint', html: K.rich('Click a matrix to make it $A$, then another to make it $B$. Their commutator is computed below and expanded in the basis $t_1,\\dots,t_8$ as $\\mathrm i f_{abc}\\,t_c$: the real numbers $f_{abc}$ are the <b>structure constants</b>, which fix the whole algebra.') }));
    }
    var grid = K.el('div', { class: 'gm-grid', role: 'group', 'aria-label': 'Gell-Mann matrices' });
    f.stage.appendChild(grid);
    var cards = LAM.map(function (L, a) {
      var card = K.el('button', { type: 'button', class: 'gm-card', 'aria-label': 'lambda ' + (a + 1) });
      var head = K.el('div', { class: 'gm-head' });
      head.appendChild(K.el('div', { class: 'gm-name', html: K.tex('\\lambda_' + (a + 1)) }));
      var badges = K.el('div', { class: 'gm-badges' });
      head.appendChild(badges);
      card.appendChild(head);
      var mat = K.el('div', { class: 'gm-mat' });
      var cells = [];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        var z = L[i][j], isZ = !z[0] && !z[1];
        var cell = K.el('div', { class: 'gm-cell' + (isZ ? ' z' : z[1] ? ' im' : ' re'), html: K.tex(zTex(z)) });
        mat.appendChild(cell);
        cells.push(cell);
      }
      card.appendChild(mat);
      card.addEventListener('click', function () { pick(a); });
      grid.appendChild(card);
      return { el: card, badges: badges, cells: cells };
    });
    var key = K.el('div', { class: 'gm-key' });
    f.stage.appendChild(key);
    var res = K.el('div', { class: 'gm-res' });
    f.stage.appendChild(res);
    var boxC = K.el('div', { class: 'gm-box', 'aria-live': 'polite' });
    var boxA = K.el('div', { class: 'gm-box', 'aria-live': 'polite' });
    res.appendChild(boxC); res.appendChild(boxA);
    var tab = K.el('div', { class: 'gm-tab' });
    f.stage.appendChild(tab);
    var tabHead = K.el('div', { class: 'gm-tabhead' });
    var tabTitle = K.el('div', { class: 't' });
    tabHead.appendChild(tabTitle);
    tab.appendChild(tabHead);
    var tabSeg = K.segmented({
      parent: tabHead, ariaLabel: 'Table', value: st.table,
      options: [{ value: 'f', label: '$f_{abc}$' }, { value: 'd', label: '$d_{abc}$' }],
      onChange: function (v) { st.table = v; drawTable(); }
    });
    var tabChips = K.el('div', { class: 'gm-tabchips' });
    tab.appendChild(tabChips);

    /* ---------------------------------------------------------------- panel */
    var gSel = K.group(f.panel, 'Selection');
    var nextSeg = K.segmented({
      parent: gSel, label: null, ariaLabel: 'Next click sets', value: st.next,
      options: [{ value: 'A', label: 'next click sets $A$' }, { value: 'B', label: 'sets $B$' }],
      onChange: function (v) { st.next = v; }
    });
    var selBtns = K.el('div', { class: 'vk-btns' });
    gSel.appendChild(selBtns);
    K.button({ parent: selBtns, label: 'Swap $A\\leftrightarrow B$', onClick: function () { var t = st.A; st.A = st.B; st.B = t; update(); } });
    K.button({ parent: selBtns, label: 'Reset', onClick: function () { st.A = 0; st.B = 1; st.next = 'A'; st.sub = 'none'; subSeg.set('none', true); nextSeg.set('A', true); update(); } });
    var roSel = K.readout({ parent: gSel, rows: [{ key: 'pair $(a,b)$', id: 'ab' }, { key: '$\\Tr(\\lambda_a\\lambda_b)$', id: 'tr' }] });

    var gSub = K.group(f.panel, 'Highlight a subalgebra');
    var subWrap = K.el('div', { class: 'gm-subseg' });
    gSub.appendChild(subWrap);
    var subSeg = K.segmented({
      parent: subWrap, ariaLabel: 'Subalgebra', value: st.sub,
      options: [{ value: 'none', label: 'none' }, { value: 'cartan', label: 'Cartan' }, { value: 'ispin', label: '$I$' }, { value: 'uspin', label: '$U$' }, { value: 'vspin', label: '$V$' }, { value: 'so3', label: '$\\so(3)$' }],
      onChange: function (v) { st.sub = v; update(); }
    });
    var closeBox = K.el('div', { class: 'gm-close', 'aria-live': 'polite' });
    gSub.appendChild(closeBox);

    var gChk = K.group(f.panel, 'Checks (computed)');
    var roChk = K.readout({
      parent: gChk, rows: [
        { key: 'Hermitian, traceless', id: 'herm' }, { key: '$\\Tr(\\lambda_a\\lambda_b)=2\\delta_{ab}$', id: 'ortho' },
        { key: '$f_{abc}$ vs exact table', id: 'fex' }, { key: 'Jacobi identity', id: 'jac' }, { key: '$\\sum_a t_at_a=\\tfrac43\\one$', id: 'cas' }
      ]
    });
    K.note(f.panel, 'All numbers come from complex $3\\times3$ matrix arithmetic in your browser; exact forms such as $\\tfrac{\\sqrt3}{2}$ are recognised from the floating-point results.');

    /* ---------------------------------------------------------------- global checks (once) */
    var CHK = (function () {
      var herm = 0, trace = 0, ortho = 0, fdev = 0, jac = 0, anti = 0, symd = 0;
      for (var a = 0; a < 8; a++) {
        herm = Math.max(herm, maxAbs(mlin(LAM[a], dagger(LAM[a]), P1, N1)));
        trace = Math.max(trace, Math.hypot(tr(LAM[a])[0], tr(LAM[a])[1]));
        for (var b = 0; b < 8; b++) {
          var t2 = tr(mmul(LAM[a], LAM[b]));
          ortho = Math.max(ortho, Math.abs(t2[0] - (a === b ? 2 : 0)), Math.abs(t2[1]));
          for (var k = 0; k < 8; k++) {
            anti = Math.max(anti, Math.abs(F[a][b][k] + F[b][a][k]), Math.abs(F[a][b][k] - F[b][k][a]));
            symd = Math.max(symd, Math.abs(D[a][b][k] - D[b][a][k]), Math.abs(D[a][b][k] - D[b][k][a]));
          }
        }
      }
      for (a = 0; a < 8; a++) for (var b2 = a + 1; b2 < 8; b2++) for (var c2 = b2 + 1; c2 < 8; c2++) {
        var kk = '' + (a + 1) + (b2 + 1) + (c2 + 1);
        fdev = Math.max(fdev, Math.abs(F[a][b2][c2] - (F_EXACT[kk] || 0)));
      }
      for (a = 0; a < 8; a++) for (var b3 = 0; b3 < 8; b3++) for (var c3 = 0; c3 < 8; c3++) for (var e = 0; e < 8; e++) {
        var sum = 0;
        for (var x = 0; x < 8; x++) sum += F[a][b3][x] * F[x][c3][e] + F[b3][c3][x] * F[x][a][e] + F[c3][a][x] * F[x][b3][e];
        jac = Math.max(jac, Math.abs(sum));
      }
      var cas = mzero();
      T.forEach(function (t) { cas = mlin(cas, mmul(t, t), P1, P1); });
      var casDev = maxAbs(mlin(cas, mid(), P1, c(-4 / 3)));
      return { herm: Math.max(herm, trace), ortho: ortho, fdev: Math.max(fdev, anti), symd: symd, jac: jac, cas: casDev, imag: imagResidual };
    })();
    function okSpan(dev) { var ok = dev < 1e-12; return '<span class="' + (ok ? 'gm-ok' : 'gm-bad') + '" title="max deviation ' + dev.toExponential(2) + '">' + (ok ? '✓' : '✗') + '</span> ' + '<span style="color:var(--chart-ink-2);font-size:.9em">' + (dev === 0 ? 'exact' : dev.toExponential(0).replace('-', '−')) + '</span>'; }
    roChk.set('herm', okSpan(CHK.herm));
    roChk.set('ortho', okSpan(CHK.ortho));
    roChk.set('fex', okSpan(Math.max(CHK.fdev, CHK.imag)));
    roChk.set('jac', okSpan(CHK.jac));
    roChk.set('cas', okSpan(CHK.cas));
    if ([CHK.herm, CHK.ortho, CHK.fdev, CHK.imag, CHK.jac, CHK.cas, CHK.symd].some(function (v) { return v > 1e-12; })) console.error('[gell-mann] algebra check failed', CHK);

    /* ---------------------------------------------------------------- interaction */
    function pick(a) {
      if (st.next === 'A') { st.A = a; st.next = 'B'; } else { st.B = a; st.next = 'A'; }
      nextSeg.set(st.next, true);
      update();
    }

    /* ---------------------------------------------------------------- rendering */
    function update() {
      var sub = st.sub !== 'none' ? (st.sub === 'cartan' ? SUB.cartan : SUB[st.sub]) : null;
      var blk = BLOCK[st.sub] || null;
      cards.forEach(function (cd, a) {
        cd.el.classList.toggle('selA', a === st.A);
        cd.el.classList.toggle('selB', a === st.B);
        var inFull = sub && sub.full.indexOf(a) >= 0, inPart = sub && sub.part.indexOf(a) >= 0;
        cd.el.classList.toggle('dim', !!sub && !inFull && !inPart);
        cd.el.classList.toggle('part', !!inPart);
        cd.badges.innerHTML = (a === st.A ? '<span class="gm-badge">A</span>' : '') + (a === st.B ? '<span class="gm-badge b">B</span>' : '') + (inPart ? '<span class="gm-tag">part</span>' : '');
        cd.cells.forEach(function (cell, idx) {
          var i = Math.floor(idx / 3), j = idx % 3, on = false;
          if (sub && (inFull || inPart)) {
            if (st.sub === 'cartan') on = i === j;
            else if (blk) on = blk.indexOf(i) >= 0 && blk.indexOf(j) >= 0;
          }
          cell.classList.toggle('blk', on);
        });
        cd.el.setAttribute('aria-pressed', String(a === st.A || a === st.B));
      });
      drawKey(sub);
      drawResults();
      drawTable();
      drawClosure();
      var a = st.A, b = st.B, t2 = tr(mmul(LAM[a], LAM[b]));
      roSel.set('ab', '(' + (a + 1) + ', ' + (b + 1) + ')');
      var ok = Math.abs(t2[0] - (a === b ? 2 : 0)) < 1e-12 && Math.abs(t2[1]) < 1e-12;
      roSel.set('tr', K.tex(zTex(t2)) + ' <span style="color:var(--chart-ink-2)">(' + K.tex('2\\delta_{' + (a + 1) + (b + 1) + '}') + ')</span> <span class="' + (ok ? 'gm-ok' : 'gm-bad') + '">' + (ok ? '✓' : '✗') + '</span>');
    }
    /** Key under the grid; swatch colours come from the same CSS variables as the cells (theme-safe). */
    function drawKey(sub) {
      key.innerHTML = '';
      function item(cls, txt) {
        var s = K.el('span');
        s.appendChild(K.el('i', { class: cls }));
        s.appendChild(K.el('span', { html: K.rich(txt) }));
        key.appendChild(s);
      }
      item('re', 'real entry');
      item('im', 'imaginary entry');
      // so(3) acts on all of C^3, so there is no block to outline
      if (sub && st.sub !== 'so3') item('blk', st.sub === 'cartan' ? 'diagonal (Cartan)' : 'block acted on by the subalgebra');
    }
    function drawResults() {
      var a = st.A, b = st.B, A1 = a + 1, B1 = b + 1;
      res.classList.toggle('one', f.stage.clientWidth < 600);
      // commutator of t's, expanded in the basis
      var Ct = comm(T[a], T[b]);
      var terms = [];
      for (var k = 0; k < 8; k++) if (Math.abs(F[a][b][k]) > 1e-12) terms.push([F[a][b][k], k + 1, k]);
      var recon = mzero();
      terms.forEach(function (tm) { recon = mlin(recon, T[tm[2]], P1, c(0, tm[0])); });
      var resid = maxAbs(mlin(Ct, recon, P1, N1));
      var rhs;
      if (!terms.length) rhs = '0';
      else if (terms.length === 1) {
        var v = terms[0][0], ax = xTex(Math.abs(v));
        rhs = (v < 0 ? '-' : '') + '\\mathrm i\\,' + (ax === '1' ? '' : ax + '\\,') + 't_' + terms[0][1];
      } else rhs = '\\mathrm i\\left(' + combTex(terms, 't') + '\\right)';
      // name the result when it is ±i times the diagonal generator I_3, U_3 or V_3 of an su(2) subalgebra
      var linesC = [matTex(Ct), rhs];
      CARTAN_NAMED.forEach(function (nm) {
        [1, -1].forEach(function (sg) {
          var dev = 0;
          for (var k2 = 0; k2 < 8; k2++) dev = Math.max(dev, Math.abs(F[a][b][k2] - sg * nm.v[k2]));
          if (terms.length && dev < 1e-12) linesC.push((sg < 0 ? '-' : '') + '\\mathrm i\\,' + nm.tex);
        });
      });
      var chipsC = terms.map(function (tm) {
        return '<span class="gm-chip">' + K.tex('f_{' + A1 + B1 + tm[1] + '}=' + xTex(tm[0])) + '<span class="n">' + numStr(tm[0]) + '</span></span>';
      }).join('');
      var noneC = a === b ? 'all $f_{' + A1 + B1 + 'c}=0$: every element commutes with itself' : 'all $f_{' + A1 + B1 + 'c}=0$: the two commute';
      boxC.innerHTML = '<h4>Commutator</h4>' +
        '<div class="gen">' + K.rich('$[t_a,t_b]=\\mathrm i f_{abc}\\,t_c$, $\\;f_{abc}=\\Tr([\\lambda_a,\\lambda_b]\\lambda_c)/(4\\mathrm i)$') + '</div>' +
        '<div class="eq">' + K.tex('\\begin{aligned}[t_{' + A1 + '},t_{' + B1 + '}]&=' + linesC.join('\\\\&=') + '\\end{aligned}') + '</div>' +
        '<div class="chips">' + (chipsC || '<span class="gm-chip"><span>' + K.rich(noneC) + '</span></span>') + '</div>' +
        '<div class="res">' + K.rich('residual $\\max|[t_a,t_b]-\\mathrm if_{abc}t_c|$: ') + resStr(resid) + ' <span class="' + (resid < 1e-12 ? 'gm-ok' : 'gm-bad') + '">' + (resid < 1e-12 ? '✓' : '✗') + '</span></div>';

      // anticommutator of λ's
      var Al = acomm(LAM[a], LAM[b]);
      var dterms = [];
      for (k = 0; k < 8; k++) if (Math.abs(D[a][b][k]) > 1e-12) dterms.push([D[a][b][k], k + 1, k]);
      var reconA = a === b ? msc(mid(), c(4 / 3)) : mzero();
      dterms.forEach(function (tm) { reconA = mlin(reconA, LAM[tm[2]], P1, c(2 * tm[0])); });
      var residA = maxAbs(mlin(Al, reconA, P1, N1));
      var parts = [];
      if (a === b) parts.push('\\tfrac43\\one');
      var lin = dterms.map(function (tm) { return [2 * tm[0], tm[1]]; });
      var rhsA = parts.join('') + (lin.length ? (parts.length && lin[0][0] > 0 ? '+' : '') + combTex(lin, '\\lambda') : '');
      if (!rhsA) rhsA = '0';
      var chipsA = dterms.map(function (tm) {
        return '<span class="gm-chip">' + K.tex('d_{' + A1 + B1 + tm[1] + '}=' + xTex(tm[0])) + '<span class="n">' + numStr(tm[0]) + '</span></span>';
      }).join('');
      boxA.innerHTML = '<h4>Anticommutator</h4>' +
        '<div class="gen">' + K.rich('$\\{\\lambda_a,\\lambda_b\\}=\\tfrac43\\delta_{ab}\\one+2d_{abc}\\lambda_c$, $\\;d_{abc}=\\Tr(\\{\\lambda_a,\\lambda_b\\}\\lambda_c)/4$') + '</div>' +
        '<div class="eq">' + K.tex('\\begin{aligned}\\{\\lambda_{' + A1 + '},\\lambda_{' + B1 + '}\\}&=' + matTex(Al) + '\\\\&=' + rhsA + '\\end{aligned}') + '</div>' +
        '<div class="chips">' + (chipsA || '<span class="gm-chip"><span>' + K.rich('all $d_{' + A1 + B1 + 'c}=0$') + '</span></span>') + '</div>' +
        '<div class="res">' + K.rich('residual $\\max|\\{\\lambda_a,\\lambda_b\\}-\\tfrac43\\delta_{ab}\\one-2d_{abc}\\lambda_c|$: ') + resStr(residA) + ' <span class="' + (residA < 1e-12 ? 'gm-ok' : 'gm-bad') + '">' + (residA < 1e-12 ? '✓' : '✗') + '</span></div>';
    }
    var F_LIST = [], D_LIST = [];
    (function () {
      for (var a = 0; a < 8; a++) for (var b = a + 1; b < 8; b++) for (var k = b + 1; k < 8; k++) if (Math.abs(F[a][b][k]) > 1e-12) F_LIST.push([a, b, k, F[a][b][k]]);
      for (a = 0; a < 8; a++) for (b = a; b < 8; b++) for (k = b; k < 8; k++) if (Math.abs(D[a][b][k]) > 1e-12) D_LIST.push([a, b, k, D[a][b][k]]);
    })();
    function contains(idx, a, b) {
      var rest = idx.slice(), i = rest.indexOf(a);
      if (i < 0) return false;
      rest.splice(i, 1);
      return rest.indexOf(b) >= 0;
    }
    function drawTable() {
      var isF = st.table === 'f', list = isF ? F_LIST : D_LIST;
      tabTitle.innerHTML = K.rich(isF
        ? 'All nonzero $f_{abc}$ ($a<b<c$; totally antisymmetric). Highlighted: the ones entering $[t_{' + (st.A + 1) + '},t_{' + (st.B + 1) + '}]$.'
        : 'All nonzero $d_{abc}$ ($a\\le b\\le c$; totally symmetric). Highlighted: the ones entering $\\{\\lambda_{' + (st.A + 1) + '},\\lambda_{' + (st.B + 1) + '}\\}$.');
      tabChips.innerHTML = '';
      list.forEach(function (e) {
        var idx = [e[0], e[1], e[2]], on = isF ? (st.A !== st.B && contains(idx, st.A, st.B)) : contains(idx, st.A, st.B);
        var sym = isF ? 'f' : 'd';
        var b = K.el('button', { type: 'button', class: 'gm-chip' + (on ? ' on' : ''), title: 'Select A = λ' + (e[0] + 1) + ', B = λ' + (e[1] + 1), html: K.tex(sym + '_{' + (e[0] + 1) + (e[1] + 1) + (e[2] + 1) + '}=' + xTex(e[3])) });
        b.addEventListener('click', function () { st.A = e[0]; st.B = e[1]; st.next = 'A'; nextSeg.set('A', true); update(); });
        tabChips.appendChild(b);
      });
    }
    function drawClosure() {
      if (st.sub === 'none') { closeBox.innerHTML = '<span class="muted">' + K.rich('Choose a subalgebra to see its generators and a numerical check that they close under $[\\cdot,\\cdot]$.') + '</span>'; return; }
      if (st.sub === 'cartan') {
        var cm = maxAbs(comm(LAM[2], LAM[7]));
        closeBox.innerHTML = K.rich('$\\h=\\mathrm{span}(\\lambda_3,\\lambda_8)$: the diagonal generators. ') +
          '<div class="row"><span>' + K.tex('[\\lambda_3,\\lambda_8]=0') + '</span><span>' + resStr(cm) + ' <span class="' + (cm < 1e-12 ? 'gm-ok' : 'gm-bad') + '">' + (cm < 1e-12 ? '✓' : '✗') + '</span></span></div>' +
          '<span class="muted">' + K.rich('Maximal abelian, so $\\rank\\su(3)=2$. On any representation the joint eigenvalues of $T^3=\\lambda_3/2$ and $T^8=\\lambda_8/2$ are its weights.') + '</span>';
        return;
      }
      var S = SUB[st.sub], X = S.gens.map(genMat);
      var pairs = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], html = '';
      html += K.rich('$X_1=' + S.gtex[0] + '$, $X_2=' + S.gtex[1] + '$, $X_3=' + S.gtex[2] + '$') + '<br>';
      pairs.forEach(function (pr) {
        var r = maxAbs(mlin(comm(X[pr[0]], X[pr[1]]), X[pr[2]], P1, c(0, -1)));
        html += '<div class="row"><span>' + K.tex('[X_' + (pr[0] + 1) + ',X_' + (pr[1] + 1) + ']=\\mathrm iX_' + (pr[2] + 1)) + '</span><span>' + resStr(r) + ' <span class="' + (r < 1e-12 ? 'gm-ok' : 'gm-bad') + '">' + (r < 1e-12 ? '✓' : '✗') + '</span></span></div>';
      });
      var cas = mzero();
      X.forEach(function (x) { cas = mlin(cas, mmul(x, x), P1, P1); });
      var diag = [cas[0][0][0], cas[1][1][0], cas[2][2][0]], offd = Math.max(Math.abs(cas[0][1][0]), Math.abs(cas[0][2][0]), Math.abs(cas[1][2][0]), Math.abs(cas[0][1][1]), Math.abs(cas[0][2][1]), Math.abs(cas[1][2][1]));
      var casT = offd < 1e-12 ? '\\diag(' + diag.map(xTex).join(',') + ')' : '\\text{(non-diagonal)}';
      var content = st.sub === 'so3' ? '$\\rep3$ is the spin-1 irrep, $j(j+1)=2$' : '$\\rep3=\\rep2\\oplus\\rep1$, a doublet and a singlet';
      html += '<span class="muted">' + K.rich('Casimir $\\textstyle\\sum X_i^2=' + casT + '$: ' + content + '. ' + S.acts) + '</span>';
      closeBox.innerHTML = html;
    }

    /* ---------------------------------------------------------------- responsive grid + theme */
    function layoutGrid() {
      var w = f.stage.clientWidth;
      grid.classList.toggle('two', w < 520);
      res.classList.toggle('one', w < 600);
    }
    var rob = window.ResizeObserver ? new ResizeObserver(layoutGrid) : null;
    if (rob) rob.observe(f.stage); else window.addEventListener('resize', layoutGrid);
    // all colours are CSS variables, so a theme switch needs no redraw

    subSeg.set(st.sub, true);
    layoutGrid();
    update();
    return {
      destroy: function () { if (rob) rob.disconnect(); else window.removeEventListener('resize', layoutGrid); },
      /** QA hook: computed structure constants and checks. */
      state: function () {
        return {
          A: st.A + 1, B: st.B + 1, sub: st.sub, checks: CHK,
          f: F_LIST.map(function (e) { return '' + (e[0] + 1) + (e[1] + 1) + (e[2] + 1) + ':' + xTex(e[3]); }),
          d: D_LIST.map(function (e) { return '' + (e[0] + 1) + (e[1] + 1) + (e[2] + 1) + ':' + xTex(e[3]); })
        };
      }
    };
  });
})();
