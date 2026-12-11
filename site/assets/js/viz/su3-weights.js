/* su3-weights — Weight diagrams of SU(3) irreps (Strong force, §5).
 *
 * Everything shown is computed exactly in the browser:
 *   - weights and multiplicities of the irrep with highest weight p ω1 + q ω2 by Freudenthal's
 *     recursion (integer arithmetic: inner products scaled by 6),
 *   - cross-checked against the shell rule and Weyl's dimension formula
 *     dim(p,q) = (p+1)(q+1)(p+q+2)/2 (the readout shows ✓/✗ and a failure is logged).
 * Conventions (docs/VISUALS.md): (T3,T8) plane, ω1 = (1/2, √3/6), ω2 = (0, √3/3),
 * α1 = (1,0), α2 = (−1/2, √3/2); weight = a ω1 + b ω2 for Dynkin coordinates (a,b).
 */
(function () {
  'use strict';

  /* ================================================================ exact SU(3) core */
  /* core-begin */
  var S3 = Math.sqrt(3);
  var POS = [[2, -1], [-1, 2], [1, 1]];       // α1, α2, α1+α2 in Dynkin coordinates
  var POS_RC = [[1, 0], [0, 1], [1, 1]];      // the same in simple-root coordinates
  function key(a, b) { return a + ',' + b; }
  function unkey(k) { var s = k.split(','); return [+s[0], +s[1]]; }
  /** (x,y) scaled by 6: x^T [[2,1],[1,2]] y  (roots have length 1 in the (T3,T8) plane). */
  function ip6(x, y) { return 2 * x[0] * y[0] + x[0] * y[1] + x[1] * y[0] + 2 * x[1] * y[1]; }
  function weylDim(p, q) { return (p + 1) * (q + 1) * (p + q + 2) / 2; }
  function toT(a, b) { return [a / 2, (a + 2 * b) * S3 / 6]; }

  /** Freudenthal: m(μ)[(Λ+ρ)²−(μ+ρ)²] = 2 Σ_{α>0} Σ_{k≥1} m(μ+kα)(μ+kα,α). Exact integers. */
  function freudenthal(p, q) {
    var LR = [p + 1, q + 1], nLR = ip6(LR, LR), top = p + q;
    var byDepth = {}, list = [];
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
        if (val) { byDepth[m + ',' + n] = val; list.push({ a: mu[0], b: mu[1], m: val, depth: [m, n] }); }
      }
    }
    var map = {}, dim = 0;
    list.forEach(function (w) { map[key(w.a, w.b)] = w.m; dim += w.m; });
    return { list: list, map: map, dim: dim };
  }

  // Weyl group on Dynkin coordinates (column vectors), as integer matrices
  var E = [[1, 0], [0, 1]];
  var SM = { 1: [[-1, 0], [1, 1]], 2: [[1, 1], [0, -1]], 3: [[0, -1], [-1, 0]] };
  function mapply(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]]; }
  function mmul(A, B) { return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]; }
  function orbit(a, b) {
    var seen = {}, res = [];
    [E, SM[1], SM[2], mmul(SM[1], SM[2]), mmul(SM[2], SM[1]), SM[3]].forEach(function (M) {
      var v = mapply(M, [a, b]), k = key(v[0], v[1]);
      if (!seen[k]) { seen[k] = 1; res.push(v); }
    });
    return res;
  }
  /** Vertices of the convex hull of the Weyl orbit, counter-clockwise in the (T3,T8) plane. */
  function hullVerts(a, b) {
    var vs = orbit(a, b);
    vs.sort(function (u, v) { var tu = toT(u[0], u[1]), tv = toT(v[0], v[1]); return Math.atan2(tu[1], tu[0]) - Math.atan2(tv[1], tv[0]); });
    return vs;
  }
  /** Lattice points on the boundary of that hull. */
  function shellPoints(a, b) {
    var vs = hullVerts(a, b);
    if (vs.length === 1) return [vs[0]];
    var pts = [];
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i], w = vs[(i + 1) % vs.length], d = [w[0] - v[0], w[1] - v[1]], dt = toT(d[0], d[1]);
      var n = Math.round(Math.hypot(dt[0], dt[1]));
      for (var j = 0; j < n; j++) pts.push([v[0] + j * d[0] / n, v[1] + j * d[1] / n]);
    }
    return pts;
  }
  /** Shell rule: hexagonal shells (p−k,q−k), k ≤ min(p,q), carry multiplicity k+1; then triangles keep min(p,q)+1. */
  function shells(p, q) {
    var lo = Math.min(p, q), d = Math.abs(p - q), res = [];
    for (var k = 0; k <= lo; k++) res.push({ a: p - k, b: q - k, m: k + 1 });
    for (var j = 1; d - 3 * j >= 0; j++) res.push(p >= q ? { a: d - 3 * j, b: 0, m: lo + 1 } : { a: 0, b: d - 3 * j, m: lo + 1 });
    return res;
  }
  function shellRule(p, q) {
    var map = {}, clash = false;
    shells(p, q).forEach(function (s) {
      shellPoints(s.a, s.b).forEach(function (v) { var k = key(v[0], v[1]); if (map[k]) clash = true; map[k] = s.m; });
    });
    return clash ? null : map;
  }
  function sameMap(A, B) {
    if (!A || !B) return false;
    var ka = Object.keys(A), kb = Object.keys(B);
    return ka.length === kb.length && ka.every(function (k) { return A[k] === B[k]; });
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  /* core-end */

  /* ============================================================== TeX helpers */
  function fracTex(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    if (d < 0) { n = -n; d = -d; }
    var s = n < 0 ? '-' : '';
    n = Math.abs(n);
    return d === 1 ? s + n : s + '\\tfrac{' + n + '}{' + d + '}';
  }
  function sqrt3Tex(n, d) {            // (n/d)·√3
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    var s = n < 0 ? '-' : '';
    n = Math.abs(n);
    var num = (n === 1 ? '' : n) + '\\sqrt3';
    return d === 1 ? s + num : s + '\\tfrac{' + num + '}{' + d + '}';
  }
  function t3Tex(a) { return fracTex(a, 2); }
  function t8Tex(a, b) { return sqrt3Tex(a + 2 * b, 6); }
  function c2Tex(p, q) { return fracTex(p * p + q * q + p * q + 3 * p + 3 * q, 3); }
  function irrepTex(p, q) {
    var d = weylDim(p, q), prime = (p === 4 && q === 0) || (p === 0 && q === 4) ? "'" : '';
    return (p < q ? '\\crep{' + d + '}' : '\\rep{' + d + '}') + prime;
  }
  var DESCR = {
    '0,0': 'trivial (singlet)', '1,0': 'fundamental: quarks', '0,1': 'antifundamental: antiquarks',
    '1,1': 'adjoint: gluons', '2,0': 'sextet', '0,2': 'antisextet', '3,0': 'decuplet', '0,3': 'antidecuplet', '2,2': '27-plet'
  };
  var WNAME = [
    { M: E, tex: 'e' }, { M: SM[1], tex: 's_1' }, { M: SM[2], tex: 's_2' },
    { M: mmul(SM[1], SM[2]), tex: 's_1s_2' }, { M: mmul(SM[2], SM[1]), tex: 's_2s_1' }, { M: SM[3], tex: 's_1s_2s_1' }
  ];
  function sameM(A, B) { return A[0][0] === B[0][0] && A[0][1] === B[0][1] && A[1][0] === B[1][0] && A[1][1] === B[1][1]; }
  function wTex(M) { for (var i = 0; i < WNAME.length; i++) if (sameM(WNAME[i].M, M)) return WNAME[i].tex; return '?'; }
  // the three colours as weights of the 3 (Dynkin): r = ω1, g = ω1 − α1, b = g − α2
  var QW = [[1, 0], [-1, 1], [0, -1]], QN = ['r', 'g', 'b'];
  function colourPerm(M) {
    var img = QW.map(function (v) { var u = mapply(M, v); for (var j = 0; j < 3; j++) if (QW[j][0] === u[0] && QW[j][1] === u[1]) return j; return -1; });
    var seen = [false, false, false], cycles = [];
    for (var i = 0; i < 3; i++) {
      if (seen[i]) continue;
      var c = [], j = i;
      while (!seen[j]) { seen[j] = true; c.push(QN[j]); j = img[j]; }
      if (c.length > 1) cycles.push('(' + c.join('\\,') + ')');
    }
    return cycles.length ? cycles.join('') : '\\mathrm{id}';
  }

  /* ============================================================== colour labels */
  var COLOUR = {
    '1,0': { '1,0': { tex: 'r', c: ['red'] }, '-1,1': { tex: 'g', c: ['green'] }, '0,-1': { tex: 'b', c: ['blue'] } },
    '0,1': { '-1,0': { tex: '\\bar r', c: ['antired'] }, '1,-1': { tex: '\\bar g', c: ['antigreen'] }, '0,1': { tex: '\\bar b', c: ['antiblue'] } },
    '1,1': {
      '2,-1': { tex: 'r\\bar g', c: ['red', 'antigreen'] }, '-2,1': { tex: 'g\\bar r', c: ['green', 'antired'] },
      '-1,2': { tex: 'g\\bar b', c: ['green', 'antiblue'] }, '1,-2': { tex: 'b\\bar g', c: ['blue', 'antigreen'] },
      '1,1': { tex: 'r\\bar b', c: ['red', 'antiblue'] }, '-1,-1': { tex: 'b\\bar r', c: ['blue', 'antired'] },
      '0,0': { tex: null, c: ['neutral'] }
    }
  };
  // the two neutral gluons (λ3- and λ8-like colour states) at the centre of the octet
  var CENTRE_TEX = ['\\tfrac{1}{\\sqrt2}(r\\bar r-g\\bar g)', '\\tfrac{1}{\\sqrt6}(r\\bar r+g\\bar g-2b\\bar b)'];

  /* ============================================================== local CSS */
  function injectCss() {
    if (document.getElementById('vk-css-su3-weights')) return;
    var s = document.createElement('style');
    s.id = 'vk-css-su3-weights';
    s.textContent = [
      '.su3w-holder{position:relative;width:100%;}',
      '.vk-stage svg.su3w-svg{display:block;width:100%;touch-action:manipulation;-webkit-user-select:none;user-select:none;cursor:pointer;}',
      '.su3w-holder .vk-label-layer>.su3w-lab{font-size:.8rem;line-height:1;padding:1px 3px;border-radius:4px;background:color-mix(in srgb,var(--chart-surface) 78%,transparent);}',
      '.su3w-holder .vk-label-layer>.su3w-lab.dim{color:var(--chart-ink-2);}',
      '.su3w-holder .vk-label-layer>.su3w-lab.small{font-size:.7rem;}',
      '.su3w-holder .vk-label-layer>.su3w-num{font-size:.66rem;font-weight:700;color:var(--chart-ink);line-height:1;}',
      // dense diagrams: the number sits on the marker, on a small surface-coloured disc
      '.su3w-holder .vk-label-layer>.su3w-num.dense{font-size:.58rem;min-width:1.4em;height:1.4em;display:grid;place-items:center;border-radius:50%;background:var(--chart-surface);box-shadow:0 0 0 1px color-mix(in srgb,var(--series-1) 60%,transparent);}',
      '.su3w-holder .vk-label-layer>.su3w-axis{color:var(--chart-ink-2);font-size:.8rem;}',
      '.su3w-holder .vk-label-layer>.su3w-centre{font-size:.7rem;line-height:1.25;text-align:center;white-space:nowrap;color:var(--chart-ink-2);padding:2px 4px;border-radius:5px;background:color-mix(in srgb,var(--chart-surface) 85%,transparent);}',
      '.su3w-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:6px 6px 2px;font-size:.78rem;color:var(--chart-ink-2);}',
      '.su3w-li{display:flex;align-items:center;gap:6px;white-space:nowrap;}',
      '.su3w-li > svg{flex:none;display:block;width:22px;height:14px;}',  // direct child only: KaTeX draws \\sqrt with an inner <svg>
      '.su3w-li .katex{font-size:1em;}',
      '.su3w-hint{margin:0 4px 6px;}',
      '.su3w-steppers{display:flex;flex-wrap:wrap;gap:8px 18px;}',
      '.su3w-stepper{display:inline-flex;align-items:center;gap:6px;}',
      '.su3w-stepper .lab{min-width:1.1em;color:var(--chart-ink);font-weight:600;}',
      '.su3w-stepper .vk-btn{width:30px;height:30px;padding:0;font-size:1rem;line-height:1;display:inline-grid;place-items:center;}',
      '.su3w-stepper .vk-btn:disabled{opacity:.35;cursor:default;border-color:var(--rule-strong);color:var(--chart-ink);}',
      '.su3w-stepper .val{min-width:1.4em;text-align:center;font-variant-numeric:tabular-nums;font-weight:700;font-size:.95rem;}',
      '.su3w-presets .vk-seg button{min-width:2.4em;padding:5px 7px;}',
      '.su3w-weyl .vk-btn{padding:6px 10px;}',
      '.su3w-ok{color:var(--series-6);font-weight:700;}',
      '.su3w-name{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px;padding:2px 0 0;}',
      '.su3w-name .big{font-size:1.45rem;line-height:1.15;color:var(--chart-ink);}',
      '.su3w-name .big .katex{font-size:1em;}',
      '.su3w-name .d{color:var(--chart-ink-2);font-size:.8rem;}',
      '.su3w-bad{color:var(--series-8);font-weight:700;}',
      '.su3w-check.disabled{opacity:.45;}',
      '.su3w-check.disabled input{cursor:not-allowed;}',
      // selected-weight bar under the diagram
      '.su3w-sel{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;margin:6px 6px 4px;padding:7px 10px;border:1px solid var(--rule);border-radius:9px;font-size:.8rem;color:var(--chart-ink);background:color-mix(in srgb,var(--chart-surface) 92%,var(--bg-sunk));}',
      '.su3w-sel .t{font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;font-weight:700;color:var(--chart-ink-2);}',
      '.su3w-sel .t .katex{text-transform:none;letter-spacing:normal;}',
      '.su3w-sel .it{white-space:nowrap;}',
      '.su3w-sel .k{color:var(--chart-ink-2);margin-right:5px;}',
      '.su3w-sel .katex{font-size:1em;}',
      '.su3w-legend .su3w-li.wide{white-space:normal;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ============================================================== figure */
  VizKit.register('su3-weights', function (el, opts) {
    var K = VizKit;
    injectCss();
    var f = K.frame(el, {
      title: 'Weight diagrams of $\\SU(3)$ irreps',
      subtitle: 'the $(T^3,T^8)$ plane; concentric circles count multiplicity',
      layout: 'side'
    });

    var PRESETS = [
      { v: '1', p: 0, q: 0 }, { v: '3', p: 1, q: 0 }, { v: '3b', p: 0, q: 1 }, { v: '6', p: 2, q: 0 }, { v: '6b', p: 0, q: 2 },
      { v: '8', p: 1, q: 1 }, { v: '10', p: 3, q: 0 }, { v: '10b', p: 0, q: 3 }, { v: '27', p: 2, q: 2 }
    ];
    var st = {
      p: 1, q: 1, roots: true, simple: true, chamber: true, shells: false, numbers: false, colour: false,
      sel: null, w: E
    };
    // data-preset: '8', '3b', '27', '2,1', 'quarks', 'antiquarks', 'gluons' (the last three switch colour labels on)
    (function applyPreset(ps) {
      if (!ps) return;
      ps = String(ps).trim().toLowerCase().replace('bar', 'b');
      var named = { quarks: '3', antiquarks: '3b', gluons: '8' };
      if (named[ps]) { st.colour = true; ps = named[ps]; }
      var hit = PRESETS.filter(function (o) { return o.v === ps; })[0];
      if (hit) { st.p = hit.p; st.q = hit.q; return; }
      var m = ps.match(/^\(?\s*(\d)\s*,\s*(\d)\s*\)?$/);
      if (m) { st.p = Math.min(6, +m[1]); st.q = Math.min(6, +m[2]); }
    })(opts.dataset && opts.dataset.preset);

    /* ---------------------------------------------------------------- stage */
    var hintEl = opts.track === 'explorer' ? K.el('div', { class: 'vk-hint su3w-hint', html: K.rich('Each dot is a <b>weight</b>: the pair of eigenvalues $(T^3,T^8)$ carried by the states it stands for; the number of concentric circles counts how many independent states share it. Tap a dot to see where the ladder operators move it.') }) : null;
    if (hintEl) f.stage.appendChild(hintEl);
    var holder = K.el('div', { class: 'su3w-holder' });
    f.stage.appendChild(holder);
    var svg = K.svg('svg', { class: 'su3w-svg', role: 'img', 'aria-label': 'Weight diagram' }, holder);
    var L = {};
    ['lattice', 'chamber', 'axes', 'shells', 'ghost', 'arrows', 'weights', 'simple', 'marks'].forEach(function (n) { L[n] = K.svg('g', null, svg); });
    var labels = K.el('div', { class: 'vk-label-layer' });
    holder.appendChild(labels);
    var tip = K.tooltip(holder);
    // the selected weight is described right under the diagram (on phones the panel is far below)
    var selBar = K.el('div', { class: 'su3w-sel', 'aria-live': 'polite' });
    f.stage.appendChild(selBar);
    var legendBox = K.el('div', { class: 'su3w-legend' });
    f.stage.appendChild(legendBox);

    /* ---------------------------------------------------------------- panel */
    var gIr = K.group(f.panel, 'Irreducible representation');
    var presetWrap = K.el('div', { class: 'su3w-presets' });
    gIr.appendChild(presetWrap);
    var seg = K.segmented({
      parent: presetWrap, ariaLabel: 'Preset irreps', value: null,
      options: PRESETS.map(function (o) { return { value: o.v, label: '$' + irrepTex(o.p, o.q) + '$', title: '(p,q) = (' + o.p + ',' + o.q + ')' }; }),
      onChange: function (v) { var o = PRESETS.filter(function (x) { return x.v === v; })[0]; if (o) setIrrep(o.p, o.q); }
    });
    var stepRow = K.el('div', { class: 'su3w-steppers' });
    gIr.appendChild(stepRow);
    var stepP = stepper(stepRow, '$p$', function () { return st.p; }, function (v) { setIrrep(v, st.q); });
    var stepQ = stepper(stepRow, '$q$', function () { return st.q; }, function (v) { setIrrep(st.p, v); });
    var nameEl = K.el('div', { class: 'su3w-name', 'aria-live': 'polite' });
    gIr.appendChild(nameEl);
    var ro = K.readout({
      parent: gIr, rows: [
        { key: 'Dimension', id: 'dim' }, { key: 'Casimir $C_2$', id: 'c2' }, { key: 'Triality $(p-q)\\bmod 3$', id: 'tri' },
        { key: 'Distinct weights', id: 'nw' }, { key: 'Max. multiplicity', id: 'mm' }
      ]
    });

    var gShow = K.group(f.panel, 'Show');
    var cbRoots = K.checkbox({ parent: gShow, label: 'Ladder moves $I_\\pm,U_\\pm,V_\\pm$', value: st.roots, onChange: function (v) { st.roots = v; render(); } });
    var cbSimple = K.checkbox({ parent: gShow, label: 'Simple roots $\\alpha_1,\\alpha_2$', value: st.simple, onChange: function (v) { st.simple = v; render(); } });
    var cbChamber = K.checkbox({ parent: gShow, label: 'Weyl chambers and mirrors', value: st.chamber, onChange: function (v) { st.chamber = v; render(); } });
    var cbShells = K.checkbox({ parent: gShow, label: 'Multiplicity shells', value: st.shells, onChange: function (v) { st.shells = v; render(); } });
    var cbNumbers = K.checkbox({ parent: gShow, label: 'Multiplicity numbers', value: st.numbers, onChange: function (v) { st.numbers = v; render(); } });
    var cbColour = K.checkbox({ parent: gShow, label: 'Colour labels ($\\rep3$, $\\crep3$, $\\rep8$)', value: st.colour, onChange: function (v) { st.colour = v; render(); syncControls(); } });
    cbColour.el.classList.add('su3w-check');

    var gW = K.group(f.panel, 'Weyl group $W\\cong S_3$');
    var wBtns = K.el('div', { class: 'vk-btns su3w-weyl' });
    gW.appendChild(wBtns);
    K.button({ parent: wBtns, label: '$s_{\\alpha_1}$', title: 'Reflect in the mirror orthogonal to α1', onClick: function () { reflect(1); } });
    K.button({ parent: wBtns, label: '$s_{\\alpha_2}$', title: 'Reflect in the mirror orthogonal to α2', onClick: function () { reflect(2); } });
    K.button({ parent: wBtns, label: '$s_{\\alpha_1+\\alpha_2}$', title: 'Reflect in the mirror orthogonal to α1+α2', onClick: function () { reflect(3); } });
    K.button({ parent: wBtns, label: 'Reset', title: 'Back to w = e', onClick: function () { finishAnim(); st.w = E; render(); } });
    var roW = K.readout({ parent: gW, rows: [{ key: 'Weyl element $w$', id: 'w' }, { key: 'image $w\\Lambda$ (Dynkin)', id: 'wl' }, { key: 'on colours $r,g,b$', id: 'perm' }] });
    var wHint = K.el('div', { class: 'vk-hint' });
    gW.appendChild(wHint);

    K.note(f.panel,'Weights and multiplicities are computed exactly (Freudenthal’s recursion) and checked against the shell rule and Weyl’s formula $\\dim=\\tfrac12(p+1)(q+1)(p+q+2)$. $C_2$ is normalised so that $C_2(\\rep3)=\\tfrac43$.');

    function stepper(parent, label, get, set) {
      var wrap = K.el('div', { class: 'su3w-stepper' });
      var lab = K.el('span', { class: 'lab', html: K.rich(label) });
      var minus = K.el('button', { type: 'button', class: 'vk-btn', 'aria-label': 'decrease ' + label.replace(/\$/g, ''), text: '−' });
      var val = K.el('span', { class: 'val' });
      var plus = K.el('button', { type: 'button', class: 'vk-btn', 'aria-label': 'increase ' + label.replace(/\$/g, ''), text: '+' });
      minus.addEventListener('click', function () { if (get() > 0) set(get() - 1); });
      plus.addEventListener('click', function () { if (get() < 6) set(get() + 1); });
      [lab, minus, val, plus].forEach(function (n) { wrap.appendChild(n); });
      parent.appendChild(wrap);
      return { sync: function () { var v = get(); val.textContent = v; minus.disabled = v <= 0; plus.disabled = v >= 6; } };
    }

    /* ---------------------------------------------------------------- model */
    var R = null;               // current irrep data
    function buildIrrep(p, q) {
      var F = freudenthal(p, q), shellMap = shellRule(p, q), dimW = weylDim(p, q);
      var okShell = sameMap(F.map, shellMap), okDim = F.dim === dimW;
      if (!okShell || !okDim) console.error('[su3-weights] consistency check failed for (' + p + ',' + q + ')');
      var maxM = 0;
      F.list.forEach(function (w) { w.key = key(w.a, w.b); w.T = toT(w.a, w.b); maxM = Math.max(maxM, w.m); });
      return { p: p, q: q, list: F.list, map: F.map, dim: F.dim, dimW: dimW, okShell: okShell, okDim: okDim, maxM: maxM };
    }
    function colourMode() { return st.colour && !!COLOUR[key(st.p, st.q)]; }

    function setIrrep(p, q) {
      finishAnim();
      st.p = K.clamp(p, 0, 6); st.q = K.clamp(q, 0, 6);
      st.w = E; st.sel = key(st.p, st.q);
      R = buildIrrep(st.p, st.q);
      syncControls();
      render(true);
    }
    function syncControls() {
      var hit = PRESETS.filter(function (o) { return o.p === st.p && o.q === st.q; })[0];
      seg.set(hit ? hit.v : null, true);
      stepP.sync(); stepQ.sync();
      var avail = !!COLOUR[key(st.p, st.q)];
      cbColour.input.disabled = !avail;
      cbColour.el.classList.toggle('disabled', !avail);
      cbColour.el.title = avail ? '' : 'Available for the 3, 3̄ and 8';
    }

    /* ---------------------------------------------------------------- view */
    var V = { W: 0, H: 0, unit: 60, cx: 0, cy: 0, r0: 6, gap: 4, rOut: [] };
    function px(T) { return [V.cx + V.unit * T[0], V.cy - V.unit * T[1]]; }
    function layoutView() {
      var W = Math.max(240, holder.clientWidth);
      var H = Math.round(K.clamp(W * 0.88, 300, 620));
      V.W = W; V.H = H;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      holder.style.height = H + 'px';
      // union of: the weights plus one root length (ladder arrows and labels may point outward),
      // and the circle carrying the simple roots plus room for their labels
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      R.list.forEach(function (w) { x0 = Math.min(x0, w.T[0]); x1 = Math.max(x1, w.T[0]); y0 = Math.min(y0, w.T[1]); y1 = Math.max(y1, w.T[1]); });
      var m = 1.0, rc = 1.3;
      x0 = Math.min(x0 - m, -rc); x1 = Math.max(x1 + m, rc); y0 = Math.min(y0 - m, -rc); y1 = Math.max(y1 + m, rc);
      var pad = 10;
      V.unit = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0), 135);
      V.cx = W / 2 - V.unit * (x0 + x1) / 2;
      V.cy = H / 2 + V.unit * (y0 + y1) / 2;
      // marker geometry: dot + (m−1) rings must fit inside ~0.46 of the nearest-neighbour distance (1 unit)
      V.r0 = K.clamp(V.unit * 0.085, 3.5, 7);
      var room = V.unit * 0.45 - V.r0;
      V.gap = R.maxM > 1 ? K.clamp(room / (R.maxM - 1), 1.2, 5.5) : 0;
      V.ringW = V.gap >= 3 ? 1.5 : V.gap >= 2 ? 1.1 : 0.8;
    }
    function rOuter(m) { return V.r0 + (m - 1) * V.gap; }
    /** Free space (px) between a screen point and the nearest weight marker or placed obstacle. */
    var obstacles = [];
    function clearance(x, y) {
      var c = Infinity;
      R.list.forEach(function (w) { var P = px(w.T); c = Math.min(c, Math.hypot(P[0] - x, P[1] - y) - rOuter(w.m)); });
      obstacles.forEach(function (o) { c = Math.min(c, Math.hypot(o.x - x, o.y - y) - o.r); });
      return c;
    }
    function obstacle(x, y, r) { obstacles.push({ x: x, y: y, r: r }); }
    var segs = [];              // drawn arrows, for exact box tests
    function obstacleLine(a, b, r) { segs.push([a, b]); for (var t = 0; t <= 1.0001; t += 0.2) obstacle(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r); }
    /** Liang–Barsky: does the segment a→b meet the box [x0,x1]×[y0,y1]? */
    function segHitsBox(a, b, x0, y0, x1, y1) {
      var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1];
      var p = [-dx, dx, -dy, dy], q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
      for (var i = 0; i < 4; i++) {
        if (p[i] === 0) { if (q[i] < 0) return false; continue; }
        var r = q[i] / p[i];
        if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
      return true;
    }
    /** Is a w×h box centred at (x,y), grown by pad, inside the view and clear of markers, labels and arrows? */
    function boxFree(x, y, w, h, pad) {
      var x0 = x - w / 2 - pad, x1 = x + w / 2 + pad, y0 = y - h / 2 - pad, y1 = y + h / 2 + pad;
      if (x0 < 0 || x1 > V.W || y0 < 0 || y1 > V.H) return false;
      function meets(cx, cy, r) { return Math.hypot(cx - K.clamp(cx, x0, x1), cy - K.clamp(cy, y0, y1)) < r; }
      for (var i = 0; i < R.list.length; i++) { var P = px(R.list[i].T); if (meets(P[0], P[1], rOuter(R.list[i].m) + 1)) return false; }
      for (i = 0; i < obstacles.length; i++) if (meets(obstacles[i].x, obstacles[i].y, obstacles[i].r)) return false;
      for (i = 0; i < segs.length; i++) if (segHitsBox(segs[i][0], segs[i][1], x0, y0, x1, y1)) return false;
      return true;
    }
    /** Candidate spots beside the segment a→b: fractions × both sides; side +1 is preferred. */
    function bestBeside(a, b, fracs, off, pref) {
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, best = null;
      fracs.forEach(function (fr, fi) {
        [1, -1].forEach(function (sd) {
          var x = a[0] + dx * fr + sd * pref * (-dy / len) * off, y = a[1] + dy * fr + sd * pref * (dx / len) * off;
          var sc = Math.min(clearance(x, y), 16) - fi * 0.8 - (sd < 0 ? 1.2 : 0);
          if (!best || sc > best.sc) best = { sc: sc, x: x, y: y };
        });
      });
      return best;
    }
    /** Label directions around a marker: between the six root directions, preferring 'outward'. */
    var LDIRS = [30, 90, 150, 210, 270, 330].map(function (d) { return d * Math.PI / 180; });
    function labelDirs(T, n) {
      var rad = (Math.abs(T[0]) + Math.abs(T[1]) > 1e-9) ? Math.atan2(T[1], T[0]) : Math.PI / 2;
      return LDIRS.map(function (t) { return { t: t, s: Math.cos(t - rad) + 0.001 * Math.sin(t) }; })
        .sort(function (a, b) { return b.s - a.s; }).slice(0, n)
        .map(function (c) { return [Math.cos(c.t), Math.sin(c.t)]; });
    }

    /* ---------------------------------------------------------------- drawing helpers */
    var C = K.colors(el);
    function line(g, a, b, style) {
      return K.svg('line', Object.assign({ x1: a[0].toFixed(2), y1: a[1].toFixed(2), x2: b[0].toFixed(2), y2: b[1].toFixed(2) }, style), g);
    }
    /** Arrow from screen point a to b (head at b). */
    function arrow(g, a, b, color, width, dashed, head, opacity) {
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 2) return;
      var ux = dx / len, uy = dy / len, hl = head || 8, hw = hl * 0.55;
      var base = [b[0] - ux * hl, b[1] - uy * hl];
      var grp = K.svg('g', { opacity: opacity == null ? 1 : opacity }, g);
      line(grp, a, [b[0] - ux * hl * 0.6, b[1] - uy * hl * 0.6], { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dashed ? '4 3.5' : null });
      K.svg('path', { d: 'M' + b[0].toFixed(2) + ',' + b[1].toFixed(2) + 'L' + (base[0] - uy * hw).toFixed(2) + ',' + (base[1] + ux * hw).toFixed(2) + 'L' + (base[0] + uy * hw).toFixed(2) + ',' + (base[1] - ux * hw).toFixed(2) + 'Z', fill: color, stroke: 'none' }, grp);
      return grp;
    }
    function addLabel(tex, x, y, cls, extraStyle) {
      var n = K.el('div', { class: 'su3w-lab' + (cls ? ' ' + cls : ''), html: tex == null ? '' : K.tex(tex) });
      n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px';
      if (extraStyle) Object.assign(n.style, extraStyle);
      labels.appendChild(n);
      return n;
    }
    function colourOf(name) { return name === 'neutral' ? C.ink2 : C[name]; }

    /* ---------------------------------------------------------------- render */
    var movers = [];            // {g, home:[a,b], labelNode, labelOff}
    var centreInLegend = false; // the neutral-gluon names did not fit beside the centre
    function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
    function render(fresh) {
      if (!R || !holder.clientWidth) return;
      C = K.colors(el);
      layoutView();
      Object.keys(L).forEach(function (n) { clear(L[n]); });
      labels.innerHTML = '';
      movers = [];
      obstacles = [];
      segs = [];
      centreInLegend = false;
      var W = V.W, H = V.H, U = V.unit, o = px([0, 0]);
      var pendingRootLabels = [];
      var far = 4 * Math.hypot(W, H) / U;
      // with less than ~46 px between neighbouring weights a number beside a marker would collide with its neighbours
      var dense = U < 46;

      // lattice coset of this triality (faint)
      var tri = ((st.p - st.q) % 3 + 3) % 3;
      var xs0 = (0 - V.cx) / U, xs1 = (W - V.cx) / U, ys0 = (V.cy - H) / U, ys1 = V.cy / U;
      for (var a = Math.floor(2 * xs0) - 1; a <= Math.ceil(2 * xs1) + 1; a++) {
        var bMin = Math.floor((ys0 * 6 / S3 - a) / 2) - 1, bMax = Math.ceil((ys1 * 6 / S3 - a) / 2) + 1;
        for (var b = bMin; b <= bMax; b++) {
          if ((((a - b) % 3) + 3) % 3 !== tri) continue;
          if (R.map[key(a, b)]) continue;
          var P = px(toT(a, b));
          if (P[0] < -4 || P[0] > W + 4 || P[1] < -4 || P[1] > H + 4) continue;
          K.svg('circle', { cx: P[0].toFixed(1), cy: P[1].toFixed(1), r: 1.3, fill: C.axis }, L.lattice);
        }
      }

      // Weyl chambers: dominant chamber shaded, three mirror lines dashed
      if (st.chamber) {
        var d30 = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
        var A1 = px([far * d30[0], far * d30[1]]), A2 = px([0, far]);
        K.svg('path', { d: 'M' + o[0] + ',' + o[1] + 'L' + A1[0] + ',' + A1[1] + 'L' + A2[0] + ',' + A2[1] + 'Z', fill: K.alpha(C.accent, C.dark ? 0.085 : 0.055), stroke: 'none' }, L.chamber);
        [90, 30, 150].forEach(function (deg, i) {
          var t = deg * Math.PI / 180, u = [Math.cos(t), Math.sin(t)];
          var active = anim && anim.s === i + 1;
          var ln = line(L.chamber, px([-far * u[0], -far * u[1]]), px([far * u[0], far * u[1]]), {
            stroke: active ? C.accent : C.axis, 'stroke-width': active ? 1.8 : 1, 'stroke-dasharray': active ? null : '5 5'
          });
          ln.setAttribute('data-mirror', String(i + 1));
        });
      }

      // axes
      line(L.axes, [0, o[1]], [W, o[1]], { stroke: C.axis, 'stroke-width': 1 });
      line(L.axes, [o[0], 0], [o[0], H], { stroke: C.axis, 'stroke-width': 1 });
      arrow(L.axes, [W - 30, o[1]], [W - 4, o[1]], C.axis, 1, false, 7);
      arrow(L.axes, [o[0], 30], [o[0], 4], C.axis, 1, false, 7);
      var ax1 = addLabel('T^3', W - 14, o[1] + 14, 'su3w-axis');
      var ax2 = addLabel('T^8', o[0] + 18, 12, 'su3w-axis');
      ax1.style.background = ax2.style.background = 'transparent';

      // outer boundary (always) and inner shells (optional)
      var sh = shells(st.p, st.q);
      sh.forEach(function (s, i) {
        if (i > 0 && !st.shells) return;
        var vs = hullVerts(s.a, s.b);
        if (vs.length < 2) return;
        var d = vs.map(function (v, j) { var P2 = px(toT(v[0], v[1])); return (j ? 'L' : 'M') + P2[0].toFixed(1) + ',' + P2[1].toFixed(1); }).join('') + 'Z';
        K.svg('path', {
          d: d, fill: i === 0 ? K.alpha(C.series[0], C.dark ? 0.07 : 0.05) : 'none', stroke: i === 0 ? K.alpha(C.series[0], 0.55) : K.alpha(C.ink2, 0.75),
          'stroke-width': i === 0 ? 1.2 : 1, 'stroke-dasharray': i === 0 ? null : '3 3', 'stroke-linejoin': 'round'
        }, L.shells);
      });

      // simple roots
      if (st.simple) {
        [[2, -1], [-1, 2]].forEach(function (al, i) {
          var T = toT(al[0], al[1]), tipP = px(T), occupied = R.map[key(al[0], al[1])];
          var dx = tipP[0] - o[0], dy = tipP[1] - o[1], len = Math.hypot(dx, dy);
          var cut = occupied ? rOuter(R.map[key(al[0], al[1])]) + 3 : 0;
          var start = R.map['0,0'] ? rOuter(R.map['0,0']) + 2 : 0;
          var a0 = [o[0] + dx / len * start, o[1] + dy / len * start];
          var b0 = [tipP[0] - dx / len * cut, tipP[1] - dy / len * cut];
          arrow(L.simple, a0, b0, C.surface, 5, false, 11, 0.9);
          arrow(L.simple, a0, b0, C.ink, 2, false, 9, 0.9);
          obstacleLine(a0, b0, 4);
          // label placed after the ladder labels, where it overlaps the least (side opposite to ladder labels preferred)
          pendingRootLabels.push({ a: a0, b: b0, tex: '\\alpha_' + (i + 1) });
        });
      }

      // weights (movers) + ghost copy
      var cm = colourMode(), cdata = cm ? COLOUR[key(st.p, st.q)] : null;
      R.list.forEach(function (w) {
        var disp = mapply(st.w, [w.a, w.b]);
        var P3 = px(toT(disp[0], disp[1]));
        drawMarker(L.ghost, P3, w.m, null, 0.35);
        var g = K.svg('g', { transform: 'translate(' + P3[0].toFixed(2) + ',' + P3[1].toFixed(2) + ')' }, L.weights);
        var cinfo = cdata ? cdata[w.key] : null;
        drawMarker(g, [0, 0], w.m, cinfo ? cinfo.c : null, 1);
        if (w.a === st.p && w.b === st.q && (anim || !sameM(st.w, E))) {
          // tracked image of the highest weight: small diamond on top of its marker
          var s = Math.max(3.2, V.r0 * 0.62);
          K.svg('path', { d: 'M0,' + (-s) + 'L' + s + ',0L0,' + s + 'L' + (-s) + ',0Z', fill: C.accent, stroke: C.surface, 'stroke-width': 1.2 }, g);
        }
        var mv = { g: g, home: [w.a, w.b], m: w.m, labelNode: null };
        if (cinfo && cinfo.tex) {
          var off = rOuter(w.m) + 13;      // clears the selection halo (radius rOuter + 4)
          mv.labelDir = labelDirs(toT(disp[0], disp[1]), 1)[0];
          mv.labelOff = off;
          mv.labelNode = addLabel(cinfo.tex, P3[0] + mv.labelDir[0] * off, P3[1] - mv.labelDir[1] * off);
          obstacle(P3[0] + mv.labelDir[0] * off, P3[1] - mv.labelDir[1] * off, cinfo.tex.length > 2 ? 12 : 9);
        }
        if (st.numbers && w.m > 1) {
          var nn = K.el('div', { class: 'su3w-num' + (dense ? ' dense' : ''), text: String(w.m) });
          var ro2 = rOuter(w.m), nOff = dense ? [0, 0] : [ro2 * 0.75 + 5, -ro2 * 0.75 - 5];
          nn.style.left = (P3[0] + nOff[0]).toFixed(1) + 'px'; nn.style.top = (P3[1] + nOff[1]).toFixed(1) + 'px';
          labels.appendChild(nn);
          mv.numNode = nn; mv.numOff = nOff;
          if (!dense) obstacle(P3[0] + nOff[0], P3[1] + nOff[1], 7);   // root labels keep clear of the numbers
        }
        movers.push(mv);
      });
      L.ghost.setAttribute('opacity', anim ? 1 : 0);

      // highest weight Λ (static: the dominant position)
      var PL = px(toT(st.p, st.q)), rl = rOuter(R.map[key(st.p, st.q)]) + 5;
      K.svg('circle', { cx: PL[0], cy: PL[1], r: rl, fill: 'none', stroke: C.accent, 'stroke-width': 1.8, 'stroke-dasharray': '3.5 2.5' }, L.marks);
      if (!(st.p === 0 && st.q === 0)) {
        var dirL = labelDirs(toT(st.p, st.q), 2)[cm ? 1 : 0];
        addLabel('\\Lambda', PL[0] + dirL[0] * (rl + 10), PL[1] - dirL[1] * (rl + 10));
        obstacle(PL[0] + dirL[0] * (rl + 10), PL[1] - dirL[1] * (rl + 10), 9);
      } else {
        addLabel('\\Lambda=0', PL[0] + rl + 22, PL[1] - rl - 6);
      }

      // selected weight: halo + ladder arrows
      var sel = st.sel && R.map[st.sel] ? unkey(st.sel) : null;
      if (sel) {
        var PS = px(toT(sel[0], sel[1])), rs = rOuter(R.map[st.sel]);
        K.svg('circle', { cx: PS[0], cy: PS[1], r: rs + 4, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 }, L.marks);
        if (st.roots) drawLadders(sel, PS, rs);
      }
      L.arrows.setAttribute('opacity', anim ? 0.12 : 1);
      // in a dense diagram with numbers on, every spot near the origin carries a number: no room for α labels
      if (!(dense && st.numbers)) pendingRootLabels.forEach(function (pl) {
        var bs = bestBeside(pl.a, pl.b, [0.5, 0.64, 0.36, 0.78], 13, -1);
        addLabel(pl.tex, bs.x, bs.y, 'dim');
        obstacle(bs.x, bs.y, 9);
      });

      // colour octet: name the two neutral gluons beside the centre if there is a free spot below or above it
      // (placed last, so it avoids arrows and labels); otherwise they are named in the legend
      if (cm && st.p === 1 && st.q === 1) {
        var Pc = px([0, 0]), rc = rOuter(R.map['0,0']);
        var cl = K.el('div', { class: 'su3w-centre', html: K.tex(CENTRE_TEX[0]) + '<br>' + K.tex(CENTRE_TEX[1]) });
        labels.appendChild(cl);
        var bw = cl.offsetWidth, bh = cl.offsetHeight;
        var spot = [[Pc[0], Pc[1] + rc + 9 + bh / 2], [Pc[0], Pc[1] - rc - 9 - bh / 2]].filter(function (c) { return boxFree(c[0], c[1], bw, bh, 2); })[0];
        if (spot) { cl.style.left = spot[0].toFixed(1) + 'px'; cl.style.top = spot[1].toFixed(1) + 'px'; }
        else { labels.removeChild(cl); centreInLegend = true; }
      }

      drawLegend();
      updateReadouts();
      if (fresh && !K.reducedMotion) {
        L.weights.style.transition = 'none'; L.weights.style.opacity = '0';
        requestAnimationFrame(function () { L.weights.style.transition = 'opacity .28s ease'; L.weights.style.opacity = '1'; });
      }
    }

    function inv(M) { var d = M[0][0] * M[1][1] - M[0][1] * M[1][0]; return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]]; }

    function drawMarker(g, P, m, cols, opacity) {
      var grp = K.svg('g', { opacity: opacity }, g);
      var fillMain = C.series[0];
      for (var k = m; k >= 2; k--) {
        K.svg('circle', { cx: P[0], cy: P[1], r: (V.r0 + (k - 1) * V.gap).toFixed(2), fill: 'none', stroke: cols ? C.ink2 : fillMain, 'stroke-width': V.ringW }, grp);
      }
      if (cols && cols.length === 2) {
        var r = V.r0;
        K.svg('circle', { cx: P[0], cy: P[1], r: r + 1, fill: C.surface, stroke: 'none' }, grp);
        K.svg('path', { d: 'M' + P[0] + ',' + (P[1] - r) + 'A' + r + ',' + r + ' 0 0 0 ' + P[0] + ',' + (P[1] + r) + 'Z', fill: colourOf(cols[0]) }, grp);
        K.svg('path', { d: 'M' + P[0] + ',' + (P[1] - r) + 'A' + r + ',' + r + ' 0 0 1 ' + P[0] + ',' + (P[1] + r) + 'Z', fill: colourOf(cols[1]) }, grp);
        K.svg('circle', { cx: P[0], cy: P[1], r: r, fill: 'none', stroke: C.surface, 'stroke-width': 1.5 }, grp);
      } else {
        K.svg('circle', { cx: P[0], cy: P[1], r: V.r0, fill: cols ? colourOf(cols[0]) : fillMain, stroke: C.surface, 'stroke-width': 2 }, grp);
      }
      return grp;
    }

    var LADDER = [
      { al: [2, -1], tex: 'I_+' }, { al: [-2, 1], tex: 'I_-' },
      { al: [-1, 2], tex: 'U_+' }, { al: [1, -2], tex: 'U_-' },
      { al: [1, 1], tex: 'V_+' }, { al: [-1, -1], tex: 'V_-' }
    ];
    function drawLadders(sel, PS, rs) {
      var showLab = V.unit >= 40, lsegs = [];
      LADDER.forEach(function (Ld) {
        var tgt = [sel[0] + Ld.al[0], sel[1] + Ld.al[1]], tk = key(tgt[0], tgt[1]);
        var live = !!R.map[tk];
        var PT = px(toT(tgt[0], tgt[1])), dx = PT[0] - PS[0], dy = PT[1] - PS[1], len = Math.hypot(dx, dy);
        var ux = dx / len, uy = dy / len;
        var a = [PS[0] + ux * (rs + 6), PS[1] + uy * (rs + 6)];
        var endCut = live ? rOuter(R.map[tk]) + 4 : len * 0.12;
        var b = [PT[0] - ux * endCut, PT[1] - uy * endCut];
        arrow(L.arrows, a, b, live ? C.accent : C.ink2, live ? 2 : 1.4, !live, 8, live ? 1 : 0.6);
        obstacleLine(a, b, 3);
        lsegs.push({ a: a, b: b, live: live, tex: Ld.tex });
      });
      if (!showLab) return;
      lsegs.forEach(function (sg) {
        var bs = bestBeside(sg.a, sg.b, [0.55, 0.72, 0.4], 11, 1);
        var n = addLabel(sg.tex, bs.x, bs.y, sg.live ? 'small' : 'small dim');
        // during a Weyl reflection the arrows fade to 0.12; their labels follow, so the travelling colour labels stay readable
        n.style.opacity = anim ? '.15' : sg.live ? '' : '.75';
        obstacle(bs.x, bs.y, 9);
      });
    }

    /** Local legend with drawn swatches (marker shapes that the toolkit legend cannot draw). */
    function swatch(kind) {
      var s = K.svg('svg', { width: 22, height: 14, viewBox: '0 0 22 14', 'aria-hidden': 'true' });
      if (kind === 'weight' || kind === 'neutral') {
        var cw = kind === 'weight' ? C.series[0] : C.ink2;
        K.svg('circle', { cx: 11, cy: 7, r: 5.8, fill: 'none', stroke: cw, 'stroke-width': 1.3 }, s);
        K.svg('circle', { cx: 11, cy: 7, r: 3.4, fill: cw, stroke: C.surface, 'stroke-width': 1 }, s);
      } else if (kind === 'hw') {
        K.svg('circle', { cx: 11, cy: 7, r: 5.6, fill: 'none', stroke: C.accent, 'stroke-width': 1.6, 'stroke-dasharray': '2.6 2' }, s);
        K.svg('circle', { cx: 11, cy: 7, r: 2.8, fill: C.series[0] }, s);
      } else if (kind === 'move' || kind === 'kill') {
        var col = kind === 'move' ? C.accent : C.ink2;
        K.svg('line', { x1: 2, y1: 7, x2: 15, y2: 7, stroke: col, 'stroke-width': kind === 'move' ? 2 : 1.4, 'stroke-dasharray': kind === 'move' ? null : '3 2.5' }, s);
        K.svg('path', { d: 'M20,7L14,3.6L14,10.4Z', fill: col }, s);
      } else if (kind === 'root') {
        K.svg('line', { x1: 2, y1: 7, x2: 15, y2: 7, stroke: C.ink, 'stroke-width': 2 }, s);
        K.svg('path', { d: 'M20,7L14,3.6L14,10.4Z', fill: C.ink }, s);
      } else if (kind === 'chamber') {
        K.svg('path', { d: 'M3,12L19,12L19,2Z', fill: K.alpha(C.accent, C.dark ? 0.22 : 0.16), stroke: C.axis, 'stroke-dasharray': '3 2' }, s);
      } else if (kind === 'diamond') {
        K.svg('path', { d: 'M11,2L16,7L11,12L6,7Z', fill: C.accent, stroke: C.surface }, s);
      } else if (kind === 'shell') {
        K.svg('path', { d: 'M5,2L17,2L21,7L17,12L5,12L1,7Z', fill: 'none', stroke: C.ink2, 'stroke-dasharray': '2.5 2' }, s);
      }
      return s;
    }
    function drawLegend() {
      legendBox.innerHTML = '';
      var items = [['weight', 'weight (number of circles = multiplicity)'], ['hw', 'highest weight $\\Lambda$']];
      if (st.roots) items.push(['move', 'ladder move, $E_\\alpha\\ne0$'], ['kill', 'annihilated, $E_\\alpha=0$']);
      if (st.simple) items.push(['root', 'simple roots']);
      if (st.chamber) items.push(['chamber', 'dominant chamber, mirrors']);
      if (st.shells) items.push(['shell', 'shells']);
      if (anim || !sameM(st.w, E)) items.push(['diamond', 'image $w\\Lambda$']);
      if (centreInLegend) items.push(['neutral', 'centre: neutral gluons $' + CENTRE_TEX[0] + '$ and $' + CENTRE_TEX[1] + '$', 'wide']);
      items.forEach(function (it) {
        var d = K.el('div', { class: 'su3w-li' + (it[2] ? ' ' + it[2] : '') });
        d.appendChild(swatch(it[0]));
        d.appendChild(K.el('div', { html: K.rich(it[1]) }));
        legendBox.appendChild(d);
      });
    }
    /** μ = aω1 + bω2 as TeX. */
    function muTex(a, b) {
      if (!a && !b) return '0';
      return (a ? (a === 1 ? '' : a === -1 ? '-' : a) + '\\omega_1' : '') + (b ? (b > 0 && a ? '+' : '') + (b === 1 ? '' : b === -1 ? '-' : b) + '\\omega_2' : '');
    }
    /** Colour state at a displayed weight (colour mode only): the labels travel with the Weyl element. */
    function stateAt(a, b) {
      var cm = colourMode() ? COLOUR[key(st.p, st.q)] : null;
      if (!cm) return null;
      var home = mapply(inv(st.w), [a, b]), ci = cm[key(home[0], home[1])];
      return ci ? (ci.tex ? K.tex(ci.tex) : 'two neutral gluons') : null;
    }

    function updateReadouts() {
      var p = st.p, q = st.q, d = DESCR[key(p, q)];
      nameEl.innerHTML = '<span class="big">' + K.tex(irrepTex(p, q)) + '</span><span class="d">' + K.tex('(p,q)=(' + p + ',' + q + ')') + (d ? ' · ' + d : '') + '</span>';
      var okAll = R.okDim && R.okShell;
      ro.set('dim', R.dim + ' <span class="' + (okAll ? 'su3w-ok' : 'su3w-bad') + '" title="Sum of Freudenthal multiplicities = ' + R.dim + '; Weyl formula (p+1)(q+1)(p+q+2)/2 = ' + R.dimW + '; shell rule ' + (R.okShell ? 'agrees' : 'DISAGREES') + '">' + (okAll ? '✓ checked' : '✗ mismatch') + '</span>');
      ro.set('c2', K.tex(c2Tex(p, q)));
      ro.set('tri', String(((p - q) % 3 + 3) % 3));
      ro.set('nw', String(R.list.length));
      ro.set('mm', String(R.maxM));
      var sel = st.sel && R.map[st.sel] ? unkey(st.sel) : null;
      if (sel) {
        var wd = R.list.filter(function (w) { return w.key === st.sel; })[0], stt = stateAt(sel[0], sel[1]);
        var items = [
          ['', K.tex('\\mu=' + muTex(sel[0], sel[1])) + ' <span class="k" style="margin:0 0 0 4px">(Dynkin ' + intStr(sel[0]) + ', ' + intStr(sel[1]) + ')</span>'],
          ['', K.tex('(T^3,T^8)=(' + t3Tex(sel[0]) + ',\\ ' + t8Tex(sel[0], sel[1]) + ')')],
          ['multiplicity', String(R.map[st.sel])],
          ['', K.tex('\\Lambda-\\mu=' + depthTex(wd.depth))]
        ];
        if (stt) items.push(['state', stt]);
        selBar.innerHTML = '<span class="t">Selected weight</span>' + items.map(function (it) {
          return '<span class="it">' + (it[0] ? '<span class="k">' + it[0] + '</span>' : '') + it[1] + '</span>';
        }).join('');
      } else selBar.innerHTML = '<span class="t">Selected weight</span><span class="it k">tap a dot</span>';
      roW.set('w', K.tex(wTex(st.w)));
      var wl = mapply(st.w, [p, q]);
      roW.set('wl', '(' + intStr(wl[0]) + ', ' + intStr(wl[1]) + ')');
      roW.set('perm', K.tex(colourPerm(st.w)));
      var isE = sameM(st.w, E);
      wHint.innerHTML = K.rich(isE
        ? 'Each reflection maps the diagram onto itself, multiplicities included.'
        : (colourMode() ? 'Labels travel with the states: $w$ permutes the colours. ' : 'The diamond marks where $w$ sends $\\Lambda$. ') + 'The diagram as a whole is unchanged.');
    }
    /** Integer with a typographic minus. */
    function intStr(n) { return n < 0 ? '\u2212' + (-n) : String(n); }
    function depthTex(mn) {
      if (!mn[0] && !mn[1]) return '0';
      var t = [];
      if (mn[0]) t.push((mn[0] === 1 ? '' : mn[0]) + '\\alpha_1');
      if (mn[1]) t.push((mn[1] === 1 ? '' : mn[1]) + '\\alpha_2');
      return t.join('+');
    }

    /* ---------------------------------------------------------------- Weyl reflections (animated) */
    var anim = null;
    var NORM = { 1: [1, 0], 2: [-0.5, S3 / 2], 3: [0.5, S3 / 2] };
    var loop = K.loop(holder, function () {
      if (!anim) { loop.stop(); return; }
      anim.t = Math.min(1, (performance.now() - anim.t0) / anim.dur);
      positionMovers();
      if (anim.t >= 1) finishAnim();
    });
    function reflect(s) {
      finishAnim();
      if (!R) return;
      anim = { s: s, t: 0, t0: performance.now(), dur: 1050 };
      render();                      // draws the ghost + highlighted mirror
      loop.start();
    }
    function finishAnim() {
      if (!anim) return;
      var s = anim.s;
      anim = null;
      loop.stop();
      st.w = mmul(SM[s], st.w);
      render();
    }
    function positionMovers() {
      var n = NORM[anim.s], c = Math.cos(Math.PI * anim.t), e = (1 - c) / 2;
      movers.forEach(function (mv) {
        var d = mapply(st.w, mv.home), T = toT(d[0], d[1]);
        var dp = T[0] * n[0] + T[1] * n[1];
        var Tt = [T[0] - dp * n[0] + c * dp * n[0], T[1] - dp * n[1] + c * dp * n[1]];
        var P = px(Tt);
        mv.g.setAttribute('transform', 'translate(' + P[0].toFixed(2) + ',' + P[1].toFixed(2) + ')');
        if (mv.labelNode) {
          var df = labelDirs([T[0] - 2 * dp * n[0], T[1] - 2 * dp * n[1]], 1)[0];
          var dir = [K.lerp(mv.labelDir[0], df[0], e), K.lerp(mv.labelDir[1], df[1], e)], dl = Math.hypot(dir[0], dir[1]) || 1;
          mv.labelNode.style.left = (P[0] + dir[0] / dl * mv.labelOff).toFixed(1) + 'px';
          mv.labelNode.style.top = (P[1] - dir[1] / dl * mv.labelOff).toFixed(1) + 'px';
        }
        if (mv.numNode) { mv.numNode.style.left = (P[0] + mv.numOff[0]).toFixed(1) + 'px'; mv.numNode.style.top = (P[1] + mv.numOff[1]).toFixed(1) + 'px'; }
      });
    }

    /* ---------------------------------------------------------------- pointer */
    function hit(e) {
      var r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = Infinity;
      R.list.forEach(function (w) {
        var P = px(w.T), d = Math.hypot(P[0] - x, P[1] - y);
        if (d < bd) { bd = d; best = w; }
      });
      if (best && bd <= Math.max(rOuter(best.m) + 6, 12, V.unit * 0.42)) return { w: best, x: x, y: y };
      return null;
    }
    svg.addEventListener('pointermove', function (e) {
      if (anim || e.pointerType === 'touch') return;
      var h = hit(e);
      if (!h) { tip.hide(); return; }
      var w = h.w, P = px(w.T), stt = stateAt(w.a, w.b);
      var html = '<b>' + K.tex('\\mu=' + muTex(w.a, w.b)) + '</b>' +
        '<br>' + K.tex('(T^3,T^8)=(' + t3Tex(w.a) + ',\\ ' + t8Tex(w.a, w.b) + ')') +
        '<br>multiplicity ' + w.m +
        '<br>' + K.tex('\\Lambda-\\mu=' + depthTex(w.depth));
      if (stt) html += '<br>state: ' + stt;
      tip.show(html, P[0], P[1]);
    });
    svg.addEventListener('pointerleave', function () { tip.hide(); });
    svg.addEventListener('click', function (e) {
      if (anim) return;
      var h = hit(e);
      if (!h) return;
      st.sel = h.w.key;
      render();
    });

    /* ---------------------------------------------------------------- lifecycle */
    var lastW = 0;
    var ro2 = window.ResizeObserver ? new ResizeObserver(function () {
      var w = holder.clientWidth;
      if (Math.abs(w - lastW) > 1) { lastW = w; render(); }
    }) : null;
    if (ro2) ro2.observe(holder); else window.addEventListener('resize', function () { render(); });
    var offTheme = K.onTheme(function () { render(); });

    R = buildIrrep(st.p, st.q);
    st.sel = key(st.p, st.q);
    syncControls();
    lastW = holder.clientWidth;
    render();

    return {
      destroy: function () { anim = null; loop.destroy(); offTheme(); if (ro2) ro2.disconnect(); },
      /** QA hooks: exact data of the current irrep; client coordinates of a weight. */
      pxOf: function (a, b) { var r = svg.getBoundingClientRect(), P = px(toT(a, b)); return { x: r.left + P[0], y: r.top + P[1] }; },
      state: function () {
        return { p: st.p, q: st.q, dim: R.dim, weylDim: R.dimW, shellRuleAgrees: R.okShell, weights: R.list.length, maxMult: R.maxM, w: wTex(st.w) };
      }
    };
  });
})();
