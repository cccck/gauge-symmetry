# Authoring guide

This guide is the contract for everyone who writes prose for the site. Read it completely before
writing. The structure of every chapter is fixed by `tools/content-plan.mjs`; the conventions and
numbers below are fixed for the whole site. `node tools/check.mjs` enforces most of it.

---

## 1. The two tracks

Both tracks cover **the same content, in the same order, with the same sections (same ids and
titles) and the same interactive figures**. Only the prose differs. A reader can switch track in
the middle of a section and land in the same section of the other track.

### Graduate track (`site/graduate/`)

*Reader:* an advanced graduate student of mathematical physics. Knows QFT at the level of a first
graduate course (Peskin–Schroeder level: Lagrangians, Feynman rules, renormalisation in outline),
differential geometry (manifolds, forms, bundles at least by name), linear algebra and basic group
theory. You may omit explanations of these basics.

*Style:* dense, precise, structural; "lecture notes by a strong mathematical physicist". State
definitions and results carefully (with hypotheses), then explain what they mean physically.
Prefer the invariant/geometric viewpoint (principal bundles, connections, representations,
root systems) and connect it to the physicist's component notation. Give derivations in compact
form; put longer proofs and proof sketches in `<details class="proof">`. Highlight subtleties a
mathematician would ask about (global vs local structure, real/pseudoreal/complex representations,
Elitzur's theorem, scheme dependence, the status of confinement as an unproven statement…).
Include 2–4 exercises per chapter with solutions in `<details class="solution">`.

*Margin notes:* for non-trivial terms beyond the standard graduate curriculum (Freudenthal's formula,
Hopf fibration, Chern classes, Witten's global anomaly, BRST, R_ξ gauges, Weyl chambers…) and
for physical background a mathematician may lack. As many as the text needs, with no fixed quota;
they must not collide with each other or with figures (`node tools/smoke.mjs` reports collisions).

*Length:* indicative only; depth is preferred over brevity. The graduate chapters currently run
about 13,700–17,100 words each, as counted by `node tools/check.mjs` (all text in the `<article>`,
including formula sources, captions, notes and references).

### Explorer track (`site/explorer/`)

*Reader:* a keen-minded person who is **not** fully familiar with the basics of modern mathematics
and physics: comfortable with high-school algebra, functions, a little calculus, vectors; has heard of
matrices and complex numbers but may need reminders; knows what electrons, photons and nuclei are,
and popular-level quantum ideas. They want the *real* mathematics, explained.

*Style:* still very mathematical — the same equations appear — but every step is unpacked.
Introduce each concept as: **motivation → intuition → precise statement → worked example →
recap**. Show explicit matrices and do calculations line by line (e.g. compute `[σ₁, σ₂]` entry by
entry; expand `|D_μΦ|²` term by term). Use analogies, but flag them as analogies and say where
they fail (no "cosmic molasses" without a caveat). Keep the narrative thread visible: start each
section with one or two sentences on *why we need this now*, end each section with a
`callout summary` ("Key points"). Use `callout tryit` to send the reader to the figures with
concrete things to try. 1–3 exercises per chapter are welcome (with solutions).

*Margin notes:* **many** — every non-trivial term from mathematics or physics gets a short margin
note the first time it matters (group, matrix exponential, Hermitian, eigenvalue, Lagrangian,
spinor, chirality, propagator, cross-section, renormalisation, …). As many as needed (often 3–6 per
section), provided they do not collide (`node tools/smoke.mjs` reports collisions).
Also use glossary popovers (`.gloss`) liberally for terms that recur.

*Length:* indicative only; depth is preferred over brevity. The explorer chapters currently run
about 24,600–28,000 words each (same `check.mjs` count).

### Both tracks

* Factual, current, and honest about uncertainty. Never invent numbers, dates, citations or
  quotations. Use the reference values in §6 and the bibliography in §8. If you are not sure of
  a detail, phrase it qualitatively or leave it out.
* Same key equations in both tracks (the explorer track adds intermediate steps).
* Same figures; captions differ (see §4).
* British spelling throughout ("colour", "flavour", "renormalisation"), as in the site chrome.

**What "same content" means.** Every h3-level topic, every result (theorem, proposition or key
formula), every physical claim, number and historical fact, and every figure appears in both tracks,
each at its own level: the graduate track may state a result tersely or prove it in full; the
explorer track states the same result with more explanation, possibly with a derivation sketch or
intuition instead of a full proof. A graduate-only advanced side topic may go into an explorer
`<details class="deeper">` box, so that the main reading flow does not swell. Purely pedagogical
explorer material (basics, analogies, notes on elementary terms) needs no graduate counterpart, but
explorer-only physics (results, topics, numbers, history) should appear in the graduate track at least
briefly.

**Track consistency.** The tracks must not contradict each other: the same numbers, the same signs,
the same conventions and the same names for the same objects. The only exception is a page that
explicitly introduces a simplified notation and says so.

---

## 2. What you may edit

You edit **only your own page** (e.g. `site/explorer/strong.html`). Never edit shared files
(`assets/css`, `assets/js`, other pages, `tools/`). If you think something shared is missing,
say so in your final report.

In your page:

* Replace every `<!-- WRITE:… -->` placeholder with content and **delete every
  `<!-- BRIEF … -->` comment** once the section is written. The brief lists what the section must
  cover; cover all of it, in an order that reads well, and add depth beyond it.
* Do **not** change: `<section class="sec" id="…">` ids or order, the `<h2>` titles, anything
  between `<!-- BEGIN:x -->` and `<!-- END:x -->` markers, the `<head>`, `<body>` attributes.
* Figures: keep each `<figure class="viz" data-viz="…" id="fig-…">` (and any `data-preset`)
  exactly; you may **move** a figure to the best position *within its section*, and you must write
  its `<figcaption>`.
* Add `<h3 id="…">` subsections freely. Subsection ids must start with the section id
  (`ew-mixing-masses`, `qcd-su3-cartan`, …) and be unique on the page.
* Fill the two intro cards: "Before you start" (prerequisites; for the explorer track phrase it
  as reassurance + what helps) and "In this chapter" (learning goals) — each a `<ul>`.
* Fill the references list (`<li id="ref-…">`), and cite with `<a class="cite" href="#ref-…"></a>`
  (the number is filled in automatically). Typically 20–40 references per chapter.
  The number is the entry's position in the list, so keep the list in order of first citation
  (uncited further reading last), one `<li>` per line; `npm run refs:sort` reorders it and
  `npm run check` fails if it is out of order.

---

## 3. Components (see `site/dev/components.html` for rendered examples)

| Purpose | Markup |
|---|---|
| Margin note (aside) | `<aside class="note math"><span class="note-kind">Mathematics</span><span class="note-title">Cartan subalgebra</span>Text with $math$…</aside>` — kinds: `math`, `physics`, `history` (or no kind class). **Place it immediately before the paragraph it annotates.** ≤ 120 words. On wide screens it floats in the right margin; on phones it becomes an inline box. Never put an aside inside a `<p>`, list or callout. |
| Numbered equation | `<div class="eq" id="eq-ew-mass-w">$$ m_W = \tfrac12 g v $$</div>` — numbered (section.k) automatically. Give an id only if you reference it. |
| Key (boxed) equation | `<div class="eq key" id="eq-…">$$…$$</div>` — use sparingly, for the chapter's key results (most chapters have 5–8). |
| Unnumbered display | `$$ … $$` inside or after a `<p>`. |
| Reference to equation / figure / section / numbered box | `<a class="eqref" href="#eq-…"></a>`, `<a class="figref" href="#fig-…"></a>`, `<a class="secref" href="#…"></a>`, `<a class="ref" href="#…"></a>` (any numbered callout with an id) — an empty link is filled with the **full** label: “§3.2”, “Figure 4”, “(2.3)”, “Proposition 7.3”. So never write the word in front of it (“Figure <a class=figref>” renders “Figure Figure 4”; “Sections <a class=secref>” renders “Sections §5”); `check.mjs` rejects this. Links to other pages keep their authored text. |
| Definition, theorem, proposition, lemma, corollary, example, exercise (numbered) | `<div class="callout definition" id="def-…"><p class="callout-title">Lie algebra</p><p>…</p></div>` — the title is just the *name*; the kind and number are added automatically. Title is optional. |
| Remark, caution (common pitfall), history, intuition, tryit, summary (unnumbered) | `<div class="callout caution"><p>…</p></div>` (optional `<p class="callout-title">name</p>`). |
| Proof / derivation | `<details class="proof"><summary>Proof</summary><p>…</p></details>` |
| Optional deep dive | `<details class="deeper"><summary>Going deeper: …</summary>…</details>` |
| Exercise solution | inside an exercise callout: `<details class="solution"><summary>Solution</summary>…</details>` |
| Glossary popover | `<span class="gloss" data-term="cartan-subalgebra">Cartan subalgebra</span>` — keys are listed in `tools/glossary-keys.mjs`; use only those keys. |
| Defining occurrence | `<dfn>gauge field</dfn>` |
| Table | `<div class="table-wrap"><table class="data"><caption>…</caption><thead>…</thead><tbody>…</tbody></table></div>`; numeric cells `class="num"`. |
| Quote | `<blockquote>…<cite>— Author, source</cite></blockquote>` (only genuine, verifiable quotations) |
| Cross-chapter link | `<a href="higgs.html#higgs-doublet">Chapter III, §5</a>` (same track folder); glossary: `<a href="../glossary.html#term-root">root</a>`; conventions: `<a href="../conventions.html">conventions</a>` |

Lists, `<strong>`, `<em>` work as usual. Do not add inline `style=` attributes or new classes.

---

## 4. Figures and captions

Every interactive figure is specified in `docs/VISUALS.md` (read the spec for each figure on your
page — it says exactly what the figure shows and which controls it has). Captions must describe
*only* what the spec promises.

* Graduate captions: 40–110 words (count each formula as one word); what is plotted, the formula
  behind it, one or two pointed things to try or notice.
* Explorer captions: 70–170 words (each formula counts as one word); what you are looking at, how
  to use **every** control of the figure, what to notice. In the explorer track additionally add a
  `callout tryit` near the figure with 2–4 concrete experiments ("Set … to … and watch …").
* Refer to figures in the text with `<a class="figref" href="#fig-…"></a>`.

---

## 5. Mathematics (KaTeX)

* Inline `$…$`, display `$$…$$` (or `\(…\)`, `\[…\]`). KaTeX 0.19 (see katex.org/docs/supported).
* **HTML escaping inside math:** write `<` as `&lt;` and `>` as `&gt;` (e.g. `$a &lt; b$`),
  and `&` in aligned environments as `&amp;`. A bare `<` followed by a letter breaks the page.
* Never write a literal dollar sign in prose (write "USD").
* Display formulas never wrap: one wider than its box scrolls sideways. The text column is about 600–680 px
  wide (less inside callouts and details), so split long displays into `aligned`/`gathered` rows;
  `node tools/smoke.mjs` lists every display that overflows at desktop width. On phones some scrolling is expected.
* **Line breaks next to inline maths.** core.js glues an inline formula to the characters touching it:
  the punctuation or word ending that directly follows it (`,` `.` `)` `’s` `-dependent` …) and an
  opening bracket or quote directly before it, so no line starts with that punctuation. Long
  multi-part formulas keep KaTeX's own break points; display maths and figures are not touched.
  Authors need no workarounds: do not move punctuation inside `$…$` just to prevent a break, and do
  not add non-breaking characters or wrapper markup for it. (If a long formula followed by punctuation
  still leaves a line starting with that punctuation, prefer splitting the formula in the prose, e.g.
  "$A=B$, which equals $C$,".) A citation number is likewise kept on the line of the word before it
  (core.js turns the space before `<a class="cite">` into a no-break space), so write a plain space.
* No `\tag`, `\label`, `\eqref`, `\begin{equation}` / `\begin{align}`: use `.eq` divs and
  `\begin{aligned}…\end{aligned}` inside `$$…$$`. `\begin{pmatrix}`, `cases`, `array`, `\underbrace`,
  `\overbrace`, `\boxed`, `\xrightarrow`, `\cancel` are fine. Use `\boldsymbol`, not `\bm`.
* Site macros (`assets/js/macros.js`): `\SU \U \SO \Or \GL \SL \Sp` (roman group names),
  `\su \so \uu \gl \slg \g \h \kk` (fraktur algebras), `\R \C \Z \Q`, `\Tr \tr \Ad \ad \Lie \End
  \Hom \Aut \diag \sgn \rank`, `\Pexp`, `\one` (identity 𝟙), `\slashed{D}`, `\Lag` (𝓛), `\dd`
  (roman d), `\ii` (roman i), `\ee`, `\vev{…}`, `\abs{…}`, `\norm{…}`, `\half`, `\hc`,
  `\sw \cw \thw`, units `\GeV \MeV \TeV \keV \eV \fm \nb \pb` (include a thin space), `\rep{3}`
  (bold irrep) and `\crep{3}` (conjugate irrep, bold with bar).
* Notation: matrices for representations in bold (`\rep{8}`), conjugates `\crep{3}`; Lie algebras
  in fraktur (`\su(3)`); groups roman (`\SU(3)`); `\ii` is optional — be consistent per page.
* Run `node tools/check.mjs --page <track>/<file>.html --allow-placeholders` often: it compiles
  every formula with the same macros and reports the exact failing TeX.

---

## 6. Conventions and reference values (use these everywhere)

**Units and metric.** Natural units $\hbar=c=1$; energies in GeV; $\hbar c = 0.1973\ \mathrm{GeV\,fm}$.
Metric $\eta=\mathrm{diag}(+1,-1,-1,-1)$. Summation over repeated indices. $\gamma^5 =
\ii\gamma^0\gamma^1\gamma^2\gamma^3$, $P_{L}=\tfrac12(1-\gamma^5)$, $P_R=\tfrac12(1+\gamma^5)$,
$\psi_{L,R}=P_{L,R}\psi$.

**Generators.** Physicists' convention: $U=\exp(\ii\alpha^aT^a)$ with Hermitian $T^a$ and
$[T^a,T^b]=\ii f^{abc}T^c$ (mathematicians use anti-Hermitian $X=\ii\alpha^aT^a$; mention both).
Normalisation $\Tr(T^aT^b)=\tfrac12\delta^{ab}$ in the fundamental. $\SU(2)$: $T^a=\sigma^a/2$,
$f^{abc}=\epsilon^{abc}$, $\epsilon^{123}=+1$. $\SU(3)$: $t^a=\lambda^a/2$ (Gell-Mann matrices);
$C_F=4/3$, $C_A=3$, $T_F=\tfrac12$.

**Gauge fields.** $D_\mu=\partial_\mu-\ii gA^a_\mu T^a$; $A_\mu\to UA_\mu U^{-1}-\tfrac{\ii}{g}(\partial_\mu U)U^{-1}$;
$F_{\mu\nu}=\partial_\mu A_\nu-\partial_\nu A_\mu-\ii g[A_\mu,A_\nu]$, i.e.
$F^a_{\mu\nu}=\partial_\mu A^a_\nu-\partial_\nu A^a_\mu+gf^{abc}A^b_\mu A^c_\nu$; $[D_\mu,D_\nu]=-\ii gF_{\mu\nu}$;
$\Lag_{\rm YM}=-\tfrac14F^a_{\mu\nu}F^{a\mu\nu}=-\tfrac12\Tr F_{\mu\nu}F^{\mu\nu}$.
QED: $D_\mu=\partial_\mu-\ii qA_\mu$ with $q=Qe$, $e>0$, electron $Q=-1$; $\psi\to e^{\ii q\alpha}\psi$, $A_\mu\to A_\mu+\partial_\mu\alpha$.
Names used in both tracks: the magnetic charge of a monopole is $g_m$ (its total flux $\int_{S^2}F$ in
Heaviside–Lorentz units; Dirac: $qg_m\in2\pi\Z$, minimal value $g_{\min}=2\pi/e$); the flux through a loop,
a solenoid or a superconducting ring is $\Phi_B$.

**Gauge group.** $G_{\rm SM}:=\SU(3)_c\times\SU(2)_L\times\U(1)_Y$ always denotes the product. The group
that acts faithfully on the Standard-Model fields is the quotient $G_{\rm SM}/\Z_6$ (the $\Z_6$ is
generated by $\zeta=(e^{2\pi\ii/3}\one_3,\,-\one_2,\,e^{2\pi\ii Y})$, which acts trivially on every field with
the hypercharges below; the pages call this element $\zeta$, since $\xi$ is the $R_\xi$ gauge parameter); write it as $G_{\rm SM}/\Z_6$. Do not write $\tilde G$, and do not call the
quotient $G_{\rm SM}$.

**Gluon field.** Potential $A^a_\mu$ and field strength $G^a_{\mu\nu}$, as in Chapter II and in the QCD
line below. In Chapter I, where $A_\mu$ is the photon, the gluon potential may be written $G^a_\mu$,
but only if the text says once that Chapter II writes $A^a_\mu$.

**Electroweak.** $D_\mu=\partial_\mu-\ii gW^a_\mu T^a-\ii g'YB_\mu$, **$Q=T^3+Y$**. One generation
(left-handed doublets, right-handed singlets):

| field | $(\SU(3),\SU(2))_Y$ | $T^3$ | $Y$ | $Q$ |
|---|---|---|---|---|
| $Q_L=(u_L,d_L)$ | $(\rep3,\rep2)_{1/6}$ | $\pm\tfrac12$ | $\tfrac16$ | $\tfrac23,-\tfrac13$ |
| $u_R$ | $(\rep3,\rep1)_{2/3}$ | 0 | $\tfrac23$ | $\tfrac23$ |
| $d_R$ | $(\rep3,\rep1)_{-1/3}$ | 0 | $-\tfrac13$ | $-\tfrac13$ |
| $L_L=(\nu_L,e_L)$ | $(\rep1,\rep2)_{-1/2}$ | $\pm\tfrac12$ | $-\tfrac12$ | $0,-1$ |
| $e_R$ | $(\rep1,\rep1)_{-1}$ | 0 | $-1$ | $-1$ |
| $\Phi=(\phi^+,\phi^0)$ | $(\rep1,\rep2)_{1/2}$ | $\pm\tfrac12$ | $\tfrac12$ | $1,0$ |

As left-handed Weyl fields: $Q\,(\rep3,\rep2)_{1/6}$, $u^c\,(\crep3,\rep1)_{-2/3}$, $d^c\,(\crep3,\rep1)_{1/3}$,
$L\,(\rep1,\rep2)_{-1/2}$, $e^c\,(\rep1,\rep1)_{1}$. (Many books use $Q=T^3+Y/2$ with doubled $Y$;
point this out once.)

$W^\pm=(W^1\mp\ii W^2)/\sqrt2$; $Z=\cos\theta_W W^3-\sin\theta_W B$; $A=\sin\theta_W W^3+\cos\theta_W B$;
$\tan\theta_W=g'/g$; $e=g\sin\theta_W=g'\cos\theta_W$; $T^\pm=T^1\pm\ii T^2$.
$D_\mu=\partial_\mu-\ii\tfrac{g}{\sqrt2}(W^+_\mu T^++W^-_\mu T^-)-\ii\tfrac{g}{\cos\theta_W}Z_\mu(T^3-\sin^2\theta_W Q)-\ii eA_\mu Q$.
$\Lag_{CC}=\tfrac{g}{\sqrt2}(W^+_\mu J^{\mu+}+\hc)$, $J^{\mu+}=\bar\nu_L\gamma^\mu e_L+\bar u_L\gamma^\mu V_{\rm CKM}d_L$;
$\Lag_{NC}=eA_\mu J^\mu_{\rm em}+\tfrac{g}{\cos\theta_W}Z_\mu(J^\mu_3-\sin^2\theta_W J^\mu_{\rm em})$.
$Z$ couplings $\tfrac{g}{\cos\theta_W}\bar f\gamma^\mu(g_LP_L+g_RP_R)f$, $g_L=T^3-Q\sin^2\theta_W$,
$g_R=-Q\sin^2\theta_W$, $g_V=T^3-2Q\sin^2\theta_W$, $g_A=T^3$ (so $\tfrac{g}{2\cos\theta_W}\bar f\gamma^\mu(g_V-g_A\gamma^5)f$).
$G_F/\sqrt2=g^2/(8m_W^2)=1/(2v^2)$.
$Z$ partial widths: $\Gamma_{\ell\ell}$ per charged-lepton flavour, $\Gamma_{\nu\bar\nu}$ per neutrino, $\Gamma_{\rm had}$, $\Gamma_{\rm inv}$;
$R_\ell=\Gamma_{\rm had}/\Gamma_{\ell\ell}$.

**Higgs.** $\Phi=(\phi^+,\phi^0)^T$, $V=-\mu^2\Phi^\dagger\Phi+\lambda(\Phi^\dagger\Phi)^2$, $v=\sqrt{\mu^2/\lambda}$,
$\langle\Phi\rangle=(0,v/\sqrt2)^T$, unitary gauge $\Phi=(0,(v+h)/\sqrt2)^T$; $m_W=\tfrac12gv$,
$m_Z=\tfrac12\sqrt{g^2+g'^2}\,v$, $m_H^2=2\lambda v^2=2\mu^2$; $\Lag_Y=-y_d\bar Q_L\Phi d_R-y_u\bar Q_L\tilde\Phi u_R-y_e\bar L_L\Phi e_R+\hc$,
$\tilde\Phi=\ii\sigma^2\Phi^*$, $m_f=y_fv/\sqrt2$.

**QCD.** $\Lag=-\tfrac14G^a_{\mu\nu}G^{a\mu\nu}+\sum_f\bar q_f(\ii\slashed{D}-m_f)q_f$, $D_\mu=\partial_\mu-\ii g_st^aA^a_\mu$,
$\alpha_s=g_s^2/4\pi$; $\beta(g_s)=\mu\,\dd g_s/\dd\mu=-\beta_0g_s^3/(16\pi^2)+\dots$, $\beta_0=\tfrac{11}{3}C_A-\tfrac43T_Fn_f=11-\tfrac23n_f$;
$\alpha_s(Q^2)=\alpha_s(\mu^2)/[1+\tfrac{\beta_0\alpha_s(\mu^2)}{4\pi}\ln(Q^2/\mu^2)]=4\pi/[\beta_0\ln(Q^2/\Lambda^2)]$.
$\SU(3)$ weights use $(T^3,T^8)$ with $T^8=\lambda^8/2$: quark weights $(\tfrac12,\tfrac{1}{2\sqrt3}),(-\tfrac12,\tfrac{1}{2\sqrt3}),(0,-\tfrac1{\sqrt3})$.
Hadronic hypercharge $Y_h=B+S$ with $Q=I_3+Y_h/2$ (state clearly that this is *not* weak hypercharge).

**Reference values** — see `docs/CONSTANTS.md` (the single source for every number you quote).

---

## 7. Accuracy checklist (things that are often stated wrongly)

* The Higgs does **not** give "all mass". About 90 % of the proton mass is QCD dynamics: the energy
  of the gluon field and the kinetic energy of quarks and gluons. The $u$, $d$, $s$ quark masses
  contribute roughly 10 % through the nucleon sigma terms, and the valence-quark masses alone add up
  to only about 1 %. Never write "99 % is QCD dynamics" without that qualification, and never call
  the full quark-mass share "a few per cent" (numbers: `docs/CONSTANTS.md`, "Proton mass budget").
  Neutrino masses need physics beyond the minimal SM.
* "The most general renormalisable gauge-invariant Lagrangian": the SM Lagrangian is that for its
  gauge group and fields *apart from θ-terms*. The QCD θ is physical (Chapter II); the $\SU(2)$ and
  $\U(1)$ θ-terms have no physical effect in the SM.
* Isospin history: Heisenberg (1932) introduced the formalism and Cassen and Condon (1936)
  established charge independence; the name "isotopic spin" is *usually credited to* Wigner (1937).
  Keep "usually credited to" unless you have checked the primary source.
* $\SU(2)_L\times\U(1)_Y$ is not a simple group: "unification" means one gauge theory with a mixing
  angle, not a single coupling. $\theta_W$ is not predicted by the SM.
* $\sin^2\theta_W$ is scheme dependent: on-shell $1-m_W^2/m_Z^2\approx0.223$ vs $\overline{\rm MS}$ $\hat s^2(m_Z)\approx0.2313$ vs effective leptonic $\approx0.2315$.
* Local gauge symmetries cannot break spontaneously (Elitzur); say "the Higgs vacuum expectation value" and explain the gauge-fixed language. In the graduate track discuss this properly.
* Confinement is supported overwhelmingly by lattice QCD and experiment but is not proven; the Yang–Mills mass gap is a Clay problem.
* Gluons: 8, not 9; colour singlet $(r\bar r+g\bar g+b\bar b)/\sqrt3$ is not a gluon.
* Asymptotic freedom (Gross–Wilczek, Politzer 1973) — not "quarks are free at short distance" in an absolute sense; the coupling becomes small logarithmically.
* Goldstone bosons are massless only for exact global symmetries; pions are pseudo-Goldstones.
* The weak force is short-ranged because $m_W,m_Z\neq0$ (range $\sim1/m_W\approx2.5\times10^{-3}\,$fm), not because the coupling is small; at $\sqrt s\gg m_W$ the weak and electromagnetic couplings are comparable.
* Parity violation: charged currents couple only to left-handed fermions (right-handed antifermions); the $Z$ couples to both chiralities with different strengths.
* Historical attributions and years: use the bibliography; Salam's 1968 contribution was a Nobel Symposium proceedings; Glashow 1961 proposed SU(2)×U(1) without the Higgs mechanism; Weinberg 1967 and Salam 1968 added spontaneous breaking.

---

## 8. Bibliography

Use entries from `docs/BIBLIOGRAPHY.md` verbatim where possible. Add a new reference only after
verifying every bibliographic detail (authors, title, journal, volume, page, year) on its arXiv,
INSPIRE or DOI page, and report it so that it can be added to the bibliography.

---

## 9. Workflow for page writers

1. Read this guide, `docs/VISUALS.md` (your chapter's figures), `docs/CONSTANTS.md`,
   `docs/BIBLIOGRAPHY.md`, `tools/content-plan.mjs` (your chapter) and `site/dev/components.html`
   (component markup).
2. Look at the skeleton of your page. Plan subsections (h3) for every section.
3. Write section by section, replacing the placeholders with `Edit` (one or a few sections per
   edit; never try to write the whole page in one tool call).
4. After each section or two: `node tools/check.mjs --page <track>/<file>.html --allow-placeholders --quiet`.
5. At the end, run without `--allow-placeholders`; it must report no errors for your page.
   Optionally render a section to check layout:
   `node tools/shot.mjs "<track>/<file>.html" --selector "#<section-id>" --out <your-scratch-folder>/x.png --scroll`
   and look at the PNG. Run `node tools/smoke.mjs --only <track>/<file>.html --report <your-scratch-folder>/smoke.json`
   (also with `--width 390`) for console errors, overflowing displays and margin-note collisions.
   Never write reports or screenshots into the project folder.
