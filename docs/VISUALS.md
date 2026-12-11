# Interactive figure specifications

Each figure is one classic-script module `site/assets/js/viz/<id>.js` calling
`VizKit.register('<id>', mount)`. Pages only contain `<figure class="viz" data-viz="<id>">` (optionally
with `data-preset`); core.js lazy-loads the module.

**Each spec below describes what the module actually does** (checked against the code in December
2026): its views, every control with its range and default, the readouts, the notes and the accepted
`data-preset` values. Page writers describe a figure from its spec, and captions must not promise
anything that is not listed here. Whoever changes a module updates its spec in the same change.

Conventions used below: "default" is the state on first load without a preset. On the explorer track
most figures add a one-line hint at the top of the panel ("Hover over …", "Press Play …"); the
controls and the content are identical in both tracks. "Hover" always also means "tap" on touch
screens.

---

## A. Engineering rules (all figures)

* **Toolkit.** Use `site/assets/js/viz-kit.js` (read it fully) and follow the reference module
  `site/assets/js/viz/_example.js`. Build the frame with `VizKit.frame(el, {title, subtitle, layout})`:
  `layout: 'side'` puts controls in a 280 px column on wide screens (stacked under the stage below
  960 px); `'below'` puts them under the stage (`panelCols: true` arranges them in columns). Controls:
  `slider`, `segmented`, `checkbox`, `select`, `button`, `readout`, `legend`, `note`, `tooltip`. Charts:
  `VizKit.chart` (axes, log scales, hairline grid, TeX axis labels). Canvas: `VizKit.canvas` (HiDPI,
  resize-aware). 3D: `VizKit.project` + `VizKit.drag3d` (painter's algorithm: sort faces by depth, far
  first). Math: `VizKit.m3`, `VizKit.vec`, `VizKit.cx` (complex numbers and complex matrices).
* **Self-contained.** One file per figure, no external libraries, no network requests, no
  `import`/`export` (classic script, wrap in the `register` callback; helpers inside the file).
  Two figures may share no global state. Do not modify viz-kit.js, core.js or CSS — if you need a
  toolkit feature, implement it locally in your module (and mention it in your report).
* **Mount contract.** `mount(el, opts)` builds everything inside `el`; `opts.dataset.preset` carries
  `data-preset`; `opts.track` is `'graduate'` or `'explorer'` (you may show an extra hint line for
  `'explorer'`, but controls and content must be identical). Return `{destroy}` if you start timers.
* **Theme.** Read colours only via `VizKit.colors(el)` (categorical `series[0..7]` in fixed
  order, `ink`, `ink2`, `grid`, `axis`, `surface`, `accent`, colour-charge colours `red green blue
  antired antigreen antiblue`). Re-draw on `VizKit.onTheme`. Never hard-code a colour that must
  contrast with the background. Text in charts uses ink colours, never series colours.
* **Marks.** Lines 2 px (round joins); markers ≥ 8 px diameter with a 2 px ring in the surface
  colour; area fills ~10 % opacity; gridlines hairline; a legend whenever ≥ 2 series (plus
  sparing direct labels); hover tooltips on charts (crosshair or nearest point).
  Identity never by colour alone (labels, shapes, dash patterns).
* **Responsive.** Must look right from 360 px (phone) to 1100 px wide. Use the toolkit's resize
  hooks; no fixed pixel widths for stages. Touch works (pointer events).
* **Motion.** Animate only via `VizKit.loop` (auto-pauses off-screen). No autoplay when
  `VizKit.reducedMotion` is true (user-started animations are fine). Animations must be smooth (no
  layout thrash: don't rebuild DOM every frame).
* **Correctness.** Every number shown is computed from the formulas in the spec with values from
  `docs/CONSTANTS.md`. Show units. Say "tree level", "one-loop", "schematic" where applicable
  (in a `note`). No fabricated data points.
* **Labels.** All mathematical labels via TeX (`$…$` in labels, `VizKit.tex`). Use the site macros
  (`\SU`, `\su`, `\rep{8}`, `\GeV` …). A KaTeX error prints to the console and fails QA.
* **Reset.** Provide a "Reset" button whenever the state can drift far from the default.
* **Title + subtitle.** Short, descriptive (what is shown, not a conclusion).
* **Quality bar.** These figures are the showpiece of the site: clean composition, good
  typography, generous spacing, smooth interaction, no overlapping labels, no clipped text.

### QA loop (mandatory)

```
node tools/shot.mjs "dev/viz.html?id=<id>" --out <scratch>/<id>-light.png --width 1100
node tools/shot.mjs "dev/viz.html?id=<id>&theme=dark" --out <scratch>/<id>-dark.png --width 1100
node tools/shot.mjs "dev/viz.html?id=<id>" --out <scratch>/<id>-mobile.png --width 400 --height 1100
node tools/shot.mjs "dev/viz.html?id=<id>" --out <scratch>/<id>-state.png --eval "/* JS that clicks/sets controls */"
```

Look at every PNG (Read tool) and fix what you see. The tool prints console errors — there must
be none. Use `--eval` to exercise each control (e.g. set a slider:
`const s=document.querySelectorAll('input[type=range]')[0]; s.value=0.5; s.dispatchEvent(new Event('input'))`).
Test presets with `&preset=…`. Also run `node tools/check.mjs --allow-placeholders --quiet`
(syntax and `register` check). `<scratch>` is your own scratch folder, never the project folder.

---

## B. Prelude figures

### `lie-exp` — The exponential map (Prelude §3)
Title "The exponential map from a Lie algebra to its group", subtitle $\uu(1)\to\U(1)$ and
$\so(3)\to\SO(3)$; controls below the stage. Segmented **$\U(1)$: the circle | $\SO(3)$: rotations**
(default $\U(1)$). The generators are named $L_i$, with $(L_i)_{jk}=-\epsilon_{ijk}$.
* **$\U(1)$.** The unit circle $\U(1)\subset\C$ and its tangent line at $1$, drawn vertically: the Lie
  algebra $\uu(1)=\ii\R$. The segment $[0,\ii\theta]$ on the tangent line and its image, an arc of length
  $|\theta|$ on the circle, end at $e^{\ii\theta}$. To the right a zoomed-out **ruler** shows the whole
  line $\ii\theta$ for $\theta\in[-5\pi,5\pi]$ (ticks every $\pi/2$, labels every $\pi$; dashed connectors
  mark the window that the tangent line shows). On the ruler: the **kernel** $2\pi\ii\Z$ as diamonds
  (at $0,\pm2\pi,\pm4\pi$), the segment $[0,\ii\theta]$, and **ghost markers** (rings) at
  $\ii(\theta+2\pi k)$ for $0<|k|\le4$ inside the ruler, the two nearest labelled $\ii(\theta\pm2\pi)$: all of
  them map to the same $e^{\ii\theta}$. Legend: segment and arc, ghosts, kernel, zoomed-out line.
  - Controls: slider angle $\theta\in[-3\pi,3\pi]$ (default 1.8). The point $e^{\ii\theta}$ can be dragged
    around the circle ($\theta$ keeps counting turns), and $\ii\theta$ along the tangent line or the ruler.
    "Animate wrap" sweeps $\theta$ from $0$ to $3\pi$ (the button turns into "Stop"); Reset.
  - Readouts: $e^{\ii\theta}$ as $\cos\theta+\ii\sin\theta$ (3 decimals), $\theta\bmod2\pi$, winding number
    (complete turns of the arc, sign = direction, with $\theta/2\pi$), arc length $|\theta|$.
  - Note: $\exp:\ii\theta\mapsto e^{\ii\theta}$ is a homomorphism $(\ii\R,+)\to\U(1)$, onto, locally
    one-to-one, with kernel $2\pi\ii\Z$, so $\U(1)\cong\ii\R/2\pi\ii\Z$; exp is surjective for compact
    connected groups.
* **$\SO(3)$.** Left: the closed ball $|\boldsymbol\omega|\le\pi$ in $\so(3)\cong\R^3$ (wireframe, far
  hemisphere dashed) with the rotation vector. Right: a box with differently coloured faces, rotated by
  $R=\exp(\theta\,\hat n\cdot\boldsymbol L)$ (Rodrigues), with a soft shadow. Both views share one camera:
  drag to rotate, double-click to reset. For $\theta\le\pi$ the point is $\theta\hat n$. For $\theta>\pi$
  the segment runs (faint) to the boundary point $\pi\hat n$ and re-enters, dashed, from $-\pi\hat n$ to
  the representative $(2\pi-\theta)(-\hat n)$. From $\theta=\pi$ on, the boundary points $\pm\pi\hat n$ are
  marked and joined by a dotted bracket labelled "identified" ($\SO(3)\cong\R P^3$).
  - Controls: sliders axis polar angle $\vartheta\in[0,\pi]$ (default 50°), azimuth $\varphi\in[0,2\pi]$
    (default 120°), rotation angle $\theta\in[0,2\pi]$ (default 2.25); axis presets $\hat x$, $\hat y$,
    $\hat z$, $(1,1,1)/\sqrt3$; "Play $\theta:0\to2\pi$" (Pause); Reset; checkbox "Initial orientation
    ($\theta=0$)" (dashed wireframe of the unrotated box, default on).
  - Readouts: $\hat n$; $\theta$ in rad and degrees; "in ball" (the representative, $\theta\hat n$ or
    $(2\pi-\theta)(-\hat n)$, and $|\boldsymbol\omega|$); $R$ (3×3, 3 decimals); $\Tr R=1+2\cos\theta$.
  - Notes: every rotation is $e^{\theta\hat n\cdot\boldsymbol L}$ with $0\le\theta\le\pi$, unique for
    $\theta<\pi$, with $\pm\pi\hat n$ identified. $(\hat n\cdot\boldsymbol L)\mathbf v=\hat n\times\mathbf v$;
    Rodrigues $R=\one+\sin\theta\,N+(1-\cos\theta)N^2$, $N=\hat n\cdot\boldsymbol L$; with the Hermitian
    $J_i=\ii L_i$, $R=e^{-\ii\theta\hat n\cdot\boldsymbol J}$. The loop $\theta:0\to2\pi$ cannot be shrunk:
    $\pi_1(\SO(3))=\Z_2$.
* `data-preset`: `so3` opens the $\SO(3)$ view.

### `commutator` — Group commutator and Lie bracket (Prelude §4)
Title "Group commutator and Lie bracket", subtitle "four rotations $K=g\,h\,g^{-1}h^{-1}$,
$g=e^{\varepsilon X}$, $h=e^{\varepsilon Y}$"; side panel. Generators $L_x,L_y,L_z$ with
$(L_i)_{jk}=-\epsilon_{ijk}$, so $e^{\theta L_z}=R_z(\theta)$ and $[L_x,L_y]=L_z$. $K$ acts on the body in
the order $h^{-1}$, $g^{-1}$, $h$, $g$ (rightmost first).
* Stage, top: a formula strip $K=g\,h\,g^{-1}h^{-1}$ whose four factors light up as they are applied
  ("← applied right to left; applying step $k$ of 4").
* Stage, middle: 3D view (drag to rotate, double-click to reset) of a coloured box with a pin; the pin
  tip leaves a trail of four arcs that almost closes.
* Stage, bottom row: left, **"Path of the marked point, zoomed"**: the path in the tangent plane at the
  starting point $p$, magnified (the factor relative to the 3D view is shown); after step 4 the gap
  $Kp-p\approx\varepsilon^2[X,Y]\,p$ is marked. Right, **"Rotation angle of $K$ vs step angle"**: chart of
  the exact angle $\theta_K(\varepsilon)$ (solid) and the BCH value $\varepsilon^2$ (dashed) for
  $\varepsilon\in[0,1.25]$, the current $\varepsilon$ marked; hover shows both values and the relative
  error; a click on the chart sets $\varepsilon$.
* Controls: segmented generators $(X,Y)=(L_x,L_y)$ (default) $|\,(L_y,L_z)\,|\,(L_z,L_x)$; slider step angle
  $\varepsilon\in[0.05,1.2]$ rad (default 0.5); buttons "Step $k$: …" (applies the next of the four
  rotations; after a cycle "Step 1 again" or "Next cycle"), Play/Pause (all four), Reset; checkbox
  "Repeat cycles (accumulate $K^n$)" (default off).
* Readouts: *Exact, from the matrices*: axis of $K$, angle of $K$ (rad and degrees). *BCH
  prediction*: $e^{\varepsilon^2[X,Y]}$ = rotation by $\varepsilon^2$ about the third axis; relative error of
  $\varepsilon^2$ (%); **axis tilt** of $K$ from the third axis (degrees). *Animation*: cycles completed,
  net rotation of the body.
* Note: $\log K=\varepsilon^2[X,Y]+\tfrac12\varepsilon^3[X+Y,[X,Y]]+O(\varepsilon^4)$; closed form
  $\cos\tfrac{\theta_K}2=1-2\sin^4\tfrac\varepsilon2$, so $\theta_K=\varepsilon^2(1-\varepsilon^2/12+\dots)$, while the
  axis tilts by $\arctan(\sqrt2\tan\tfrac\varepsilon2)\approx\varepsilon/\sqrt2$: the angle error is second
  order, the axis error first order.
* No `data-preset`.

### `su2-ladder` — Spin-j representations and tensor products (Prelude §5)
Title "Spin-$j$ representations of $\su(2)$", subtitle "weights, ladder operators and the
decomposition of $j_1\otimes j_2$"; side panel. Segmented **Irrep | Tensor product** (default Irrep).
All numbers are exact (surds such as $\sqrt{15}$, fractions); units $\hbar=1$; Condon–Shortley phases.
* **Irrep.** Slider spin $j\in\{0,\tfrac12,\dots,4\}$ (default $\tfrac32$). The weights $m=-j,\dots,j$ as
  dots on a line; $J_+$ arrows above and $J_-$ arrows below, labelled with
  $\langle m\pm1|J_\pm|m\rangle=\sqrt{j(j+1)-m(m\pm1)}$; the highest weight $|j,j\rangle$ highlighted; the dead
  ends $J_+|j,j\rangle=0$ and $J_-|j,-j\rangle=0$ drawn as ghost "zero vector" marks. Click a dot to select a
  state (default $m=\tfrac12$). Buttons "Apply $J_+$", "Apply $J_-$" (animated step of the selected
  state, with a line stating the result) and "Highest weight".
  - Readouts: selected state $|j,m\rangle$, $m$, $J_3$ eigenvalue, $\langle m{+}1|J_+|m\rangle$,
    $\langle m{-}1|J_-|m\rangle$ (exact, with a decimal; "(top)"/"(bottom)" at the ends), $\dim V_j=2j+1$,
    $\vec J^{\,2}=j(j+1)$.
  - For every $j$ a line states that $[J_3,J_\pm]=\pm J_\pm$, $[J_+,J_-]=2J_3$ and $\vec J^{\,2}=j(j+1)\one$ were
    checked numerically for the $(2j+1)\times(2j+1)$ matrices (✓ with the maximal deviation). For
    $j\le\tfrac32$ the matrices $J_3$ and $J_+$ are shown in the basis $|j,j\rangle,\dots,|j,-j\rangle$; for larger
    $j$ a note describes their pattern instead.
  - Note: $J_\pm=J_1\pm\ii J_2$, the commutation relations, and the matrix-element formula (which itself
    gives 0 at the ends of the ladder).
* **Tensor product.** Sliders $j_1,j_2\in\{0,\tfrac12,\dots,3\}$ (default $\tfrac12,\tfrac12$). The product
  basis $|m_1\rangle\otimes|m_2\rangle$ is drawn as a diamond whose horizontal coordinate is $M=m_1+m_2$;
  below it the multiset of weights $M$ is stacked into columns (height = multiplicity). "Peel next"
  removes the irrep generated by the highest remaining weight (colour-coded layer, categorical slots in
  order); "Peel all"; Reset.
  - Result line: $j_1\otimes j_2=J_{\max}\oplus\dots\oplus|j_1-j_2|$ in **descending** order, unpeeled
    summands shown as "?". The default gives $\tfrac12\otimes\tfrac12=1\oplus0$. For $j_1=j_2$ every peeled
    summand carries a tag **S** or **A** (symmetric or antisymmetric under exchange of the factors: S if
    $2j_1-J$ is even), e.g. $\tfrac12\otimes\tfrac12=1_{\rm S}\oplus0_{\rm A}$; a note explains the rule.
    Dimension check $(2j_1+1)(2j_2+1)=\sum(2J+1)$, marked "✓ complete" when everything is peeled.
  - **Clebsch–Gordan expansion:** click a coloured dot of a peeled layer to expand that state $|J,M\rangle$
    in the product basis with exact Clebsch–Gordan coefficients
    $\langle j_1m_1;j_2m_2|JM\rangle$ (Condon–Shortley phases); the contributing product states are
    highlighted in the diamond. Before a click a hint invites it.
  - Readouts: $\dim(V_{j_1}\otimes V_{j_2})$, irreps peeled ($k$ of $n$), weights left.
  - Note: weights add, $J_3=J_3^{(1)}\otimes\one+\one\otimes J_3^{(2)}$; each peeling step takes a vector of
    the highest remaining weight orthogonal to the irreps already removed, which $J_+$ annihilates, and
    $J_-$ generates the irrep with $J=M$; result $j_1\otimes j_2=\bigoplus_{J=|j_1-j_2|}^{j_1+j_2}J$.
* `data-preset`: `tensor` opens the tensor-product view.

### `gauge-bundle` — Sections, gauge transformations and holonomy on a U(1) bundle (Prelude §7)
Title "Holonomy on a $\U(1)$ bundle over the circle", subtitle "sections, connections, horizontal
lifts and gauge transformations"; side panel. Base $S^1\ni x$, fibre $\U(1)$; site conventions
$D_x=\partial_x-\ii A$, $\psi\to e^{\ii\alpha}\psi$, $A\to A+\partial_x\alpha$.
* Stage, from top to bottom: (1) the total space as a shaded **torus** (drag to rotate, double-click to
  reset; the camera follows the base point so that the fibre over $x_0$ is seen obliquely at the front
  left; curve parts behind the torus are dashed); (2) legend; (3) the **unrolled strip**
  $[0,2\pi)\times[-\pi,\pi)$ with opposite edges identified (horizontal drag moves $x_0$); (4) a chart of
  $A(x)$ over the base (shaded area $=\oint A\,\dd x$; dashed: the $\partial_x\alpha$ that "Apply" will add;
  $x_0$ marked); (5) notes.
* Elements drawn: the **section** $\psi(x)=e^{\ii\varphi(x)}$; the **horizontal lift** of $\psi(x_0)$,
  $\theta(x)=\varphi(x_0)+\int_{x_0}^{x}A$ (solution of $D_x\psi=0$), once around the circle; the
  **holonomy gap** on the fibre over the **movable base point $x_0$**, the arc between the start and the
  end of the lift, of angle $\Phi\bmod2\pi$; optionally the horizontal directions (slope $A$), the lifts through
  8 points of the fibre, and the base circle with its projection.
* Controls:
  - *Connection*: segmented flat $A=0$ | constant | bump (default bump); slider flux
    $\Phi=\oint A\,\dd x$ at $\alpha=0$, in $[-2\pi,2\pi]$ in steps of $0.01\pi$, so that $\pm2\pi$ (trivial
    holonomy) is reachable (default $0.6\pi$; disabled for the flat connection).
  - *Horizontal lift*: slider base point $x_0\in[0,2\pi)$ in steps of 1° (default 0).
  - *Gauge transformation* $\alpha(x)=kx+a\sin(x+\varphi_0)$: segmented winding $k\in\{-2,-1,0,1,2\}$
    (default 1), sliders amplitude $a\in[-1.5,1.5]$ (default 0.8) and phase $\varphi_0\in[0,2\pi]$ (steps of
    $\pi/36$, default 0); buttons "Apply gauge transformation" (animated; transformations accumulate),
    "Undo all" (back to $\alpha=0$), Reset.
  - *Show* (checkboxes): section (on), horizontal lift + gap (on), lifts through 8 points of the fibre
    (off), horizontal directions (on), base circle $S^1$ and projection (on).
* Readouts. *Gauge invariant*: holonomy $e^{\ii\Phi}$ (as a complex number); $\Phi\bmod2\pi$, shown as the
  **principal value in $(-\pi,\pi]$** (degrees and multiples of $\pi$); $\varphi'-A$ at $x_0$; after a
  transformation a line "Last transformation: $\oint A$ changed by …, $e^{\ii\Phi}$ by … ✓ invariant".
  *Gauge dependent*: $\oint A\,\dd x$ ($=\Phi+2\pi k_{\rm tot}$), winding of $\psi$, $\varphi(x_0)$, $A(x_0)$.
* Notes: the holonomy is gauge invariant, the section, $A$ and $\oint A$ are not; $\varphi'-A$ is
  invariant; on a one-dimensional base every connection is flat and its only invariant content is the
  holonomy. Large transformations ($k\ne0$, $\pi_1(\U(1))=\Z$) are animated by inserting the $2\pi k$
  twist as a narrow kink opposite $x_0$ and spreading it out, so every frame is a genuine gauge
  transformation and the gap angle never changes (the gap turns rigidly by $\alpha(x_0)$ along the fibre).
* `data-preset`: `flat`, `const` (or `constant`) choose the connection; default bump.

---

## C. Chapter I — Electroweak

### `fermi-unitarity` — Fermi theory vs W exchange (EW §3)
Title "Fermi theory vs $W$ exchange", subtitle "$\nu_\mu e^-\to\mu^-\nu_e$ at tree level, and the $J=0$
unitarity bound"; side panel. Log–log chart over $\sqrt s\in[1\GeV,5\TeV]$, fermion masses neglected,
$G_F=1.1663785\times10^{-5}\GeV^{-2}$, $1\GeV^{-2}=3.894\times10^8\,$pb.
* **Plot switch** (segmented "Plot"): **cross-section $\sigma$** (default; pb, $10^{-3}$–$10^8$):
  $\sigma_F=G_F^2s/\pi$, $\sigma_W=\dfrac{G_F^2m_W^2}{\pi}\dfrac{s}{s+m_W^2}$, and the $J=0$ bound $2\pi/s$
  (dashed; region above shaded "excluded for a pure $J=0$ amplitude") | **partial wave $|a_0|$**
  ($10^{-7}$–$10^2$): $a_0^F=\sqrt2G_Fs/4\pi$, $a_0^W=\tfrac{g^2}{16\pi}\ln(1+s/m_W^2)$, bound $\tfrac12$
  (region "excluded: $|\mathrm{Re}\,a_0|>\tfrac12$").
* Marks: the crossing of the Fermi curve with the bound at $\sqrt{s_*}=(\sqrt2\pi/G_F)^{1/2}\approx617\GeV$;
  the line $\sqrt s=m_W$ (where $\sigma_W=\sigma_F/2$); the plateau label $G_F^2m_W^2/\pi$. Hover: crosshair with
  the three values (horizontal finger drags move it).
* **Lab-frame top axis** (checkbox, default off): $E_\nu=s/2m_e$ in GeV with the electron at rest.
* Controls: slider $m_W\in[20,300]\GeV$ (default 80.36), with $G_F$ fixed so that $g$ changes; buttons
  "Measured $m_W$" (80.36 GeV) and Reset.
* Readouts: $\sqrt{s_*}$; $\sigma_F(s_*)=\sqrt2G_F$ (pb); $E_\nu$ at $s_*$ (lab); $g=\sqrt{8G_F/\sqrt2}\,m_W$;
  $\sigma_W(\infty)=G_F^2m_W^2/\pi$; "$\sigma_W=2\pi/s$ at $\sqrt s$" (≈ 4.74 TeV at the measured $m_W$);
  "$a_0^W=\tfrac12$ at $\sqrt s$" (≈ $5\times10^{14}\GeV$). A boxed verdict, recomputed for the current $m_W$,
  explains that $\sigma_W$ crossing the dashed line is **not** a unitarity violation: the line bounds only
  a pure $J=0$ amplitude, and the $J=0$ wave of $W$ exchange is ≈ 0.07 there (for very large $m_W$, i.e.
  strong coupling, it states where $a_0^W$ itself exceeds $\tfrac12$).
* Note under the chart: tree level, masses neglected, the constants, and the same explanation.
* `data-preset`: `a0` opens the $|a_0|$ plot, `lab` switches on the lab axis.

### `su2-double-cover` — SU(2) → SO(3) and the 4π rotation (EW §4)
Title "$\SU(2)\to\SO(3)$ and the $4\pi$ rotation", subtitle "spin-½ rotation
$U(\theta)=e^{-\ii\theta\,\hat n\cdot\boldsymbol\sigma/2}$ and the rotation $R(\theta)$ it induces"; controls
below the stage. Everything is computed from the Pauli matrices:
$U(\theta)=\cos\tfrac\theta2\one-\ii\sin\tfrac\theta2\,\hat n\cdot\boldsymbol\sigma$,
$R_{ij}=\tfrac12\Tr(\sigma_iU\sigma_jU^\dagger)$. Lap 1 ($0\le\theta\le2\pi$) is drawn solid, lap 2
($2\pi\le\theta\le4\pi$) dashed, in all panels.
* Panel **A**: a 3D body rotated by $R(\theta)$ (drag to rotate the view); a body-fixed corner leaves a
  trail; it returns after $2\pi$.
* Panel **B**: $U(\theta)\in\SU(2)\cong S^3$ in the plane $(a_0,\,\boldsymbol a\cdot\hat n)=(\cos\tfrac\theta2,-\sin\tfrac\theta2)$
  ($U=a_0\one+\ii\boldsymbol a\cdot\boldsymbol\sigma$), with $\pm\one$ marked: $U$ (dot) and $-U$ (ring), both
  preimages of the current rotation. At $\theta=2\pi$ the point is at $-\one$.
* Panel **C**: phase dial of $\langle\uparrow_{\hat n}|U|\uparrow_{\hat n}\rangle=e^{-\ii\theta/2}$; the dashed hand
  is $\langle\downarrow_{\hat n}|U|\downarrow_{\hat n}\rangle=e^{+\ii\theta/2}$.
* Strip chart "Characters": $\Tr R=1+2\cos\theta$ (period $2\pi$) and $\Tr U=2\cos\tfrac\theta2$ (period
  $4\pi$) for $\theta\in[0,4\pi]$; drag along it to scrub $\theta$.
* Controls: segmented rotation axis $\hat z$ (default) | $\hat x$ | $(1,1,1)/\sqrt3$; slider
  $\theta\in[0,4\pi]$ (default 0; when approached it snaps to multiples of $2\pi$, and lightly to multiples
  of $\pi/12$); buttons Play (pauses for 1.5 s at $2\pi$), "$\theta=2\pi$", "$\theta=4\pi$", Reset.
* Matrices: $U(\theta)$ (2×2 complex, 3 decimals) and $R(\theta)$ (3×3; its columns are the body axes).
  Checks: $\Tr U$, $\Tr R$, $\langle\uparrow|U|\uparrow\rangle$, "$R[-U]$ vs $R[U]$", "trace formula vs
  Rodrigues". A box states "**$R(2\pi)=\one$ but $U(2\pi)=-\one$** — only after two turns $U(4\pi)=+\one$",
  verified numerically for the chosen axis. Legend: lap 1, lap 2, $\Tr R$, $\Tr U$. Note: the kernel of
  $\SU(2)\to\SO(3)$ is $\{\pm\one\}$, so $\SO(3)\cong\SU(2)/\Z_2$; at $2\pi$ both spinor components flip sign.
* `data-preset`: `x`, `111` (or `diag`, `d`) choose the axis; `2pi` starts at $\theta=2\pi$.

### `isospin-hypercharge` — Electroweak quantum numbers (EW §6)
Title "Electroweak quantum numbers", subtitle "weak isospin $T^3$ and hypercharge $Y$ of one generation;
diagonals: constant $Q=T^3+Y$"; side panel. Chart in the $(T^3,Y)$ plane, $T^3\in[-1.2,1.2]$,
$Y\in[-1.2,1.2]$, with faint labelled diagonals of constant $Q\in\{-1,-\tfrac23,-\tfrac13,0,\tfrac13,\tfrac23,1\}$.
Quantum numbers are stored exactly ($2T^3$ and $6Y$ as integers).
* Points: $u_L,d_L$ ($Y=\tfrac16$), $\nu_L,e_L$ ($-\tfrac12$), $u_R$ ($\tfrac23$), $d_R$ ($-\tfrac13$), $e_R$
  ($-1$). Shapes: leptons circles, quarks squares, Higgs diamonds, gauge bosons stars; filled = left-handed,
  open = right-handed; $\nu_R$ a dashed ring. Doublets are joined by a double-headed arrow ("$\SU(2)$
  doublet"); the quark doublet's arrow carries the label "$W^\pm$ shifts $T^3$ by $\pm1$" (omitted on narrow
  screens).
* Controls: segmented generation 1st | 2nd | 3rd (renames the points); *Show* checkboxes (all off by
  default): antiparticles (conjugate fields: all charges and the chirality flip, e.g. $u^c$ is left-handed
  in $(\crep3,\rep1)_{-2/3}$), Higgs doublet $\Phi=(\phi^+,\phi^0)$ at $Y=\tfrac12$, gauge bosons ($W^\pm$ at
  $T^3=\pm1$, $Y=0$; $W^3$, $B$ at the origin), right-handed $\nu_R$ (not in the SM, $Y=0$); segmented
  hypercharge convention $Q=T^3+Y$ (default) | $Q=T^3+Y/2$ (every $Y$ doubled; the points and the $Q$
  lines stay where they are, only the axis labels change); buttons "All SM fields" (antiparticles, Higgs
  and gauge bosons; $\nu_R$ stays off) and Reset.
* Hover shows a tooltip, and an info box in the panel repeats it: name, $(\SU(3),\SU(2))_Y$, $T^3$, $Y$, $Q$,
  chirality. A click pins the selection. Legend of the marker shapes.
* Note: doublets carry a common $Y$, singlets have $T^3=0$; conjugation flips $T^3$, $Y$, $Q$ and the
  chirality; all three generations carry identical quantum numbers.
* `data-preset`: `all`, `higgs`, `bosons`, `anti` switch on the corresponding fields; `half` selects
  $Q=T^3+Y/2$.

### `anomaly-checker` — Gauge anomaly cancellation (EW §7)
Title "Gauge anomaly cancellation in one generation", subtitle "exact arithmetic with the hypercharges
$Y$ ($Q=T^3+Y$)"; side panel. One generation of Weyl fermions $Q_L\,(N_c,\rep2)_{Y_Q}$, $u_R$, $d_R$,
$L_L$, $e_R$; right-handed fields enter with a minus sign. All arithmetic is with exact fractions.
* Inputs: sliders $Y_Q,Y_u,Y_d,Y_L,Y_e\in[-2,2]$ in steps of $1/36$ (exact fraction display; "≈" marks a
  value set by a button that is not a multiple of $1/36$); segmented number of colours $N_c\in\{1,\dots,7\}$;
  checkboxes "include quarks $Q_L,u_R,d_R$", "include leptons $L_L,e_R$".
* Six rows, each with the exact value, a centred bar of stacked contributions (one colour per multiplet,
  right = positive, left = negative, Σ = total, each row on its own scale) and a status **with text**:
  - $\SU(N_c)^2\U(1)_Y$: $2Y_Q-Y_u-Y_d$; $\SU(2)^2\U(1)_Y$: $N_cY_Q+Y_L$ (the common factor
    $T(\rep{N_c})=T(\rep2)=\tfrac12$ dropped);
  - $\U(1)_Y^3$: $2N_cY_Q^3-N_cY_u^3-N_cY_d^3+2Y_L^3-Y_e^3$; grav$^2\U(1)_Y$: $2N_cY_Q-N_cY_u-N_cY_d+2Y_L-Y_e$;
  - $\SU(N_c)^3$: structural, $2-1-1=0$ in units of the anomaly of one fundamental;
  - Witten $\SU(2)$: the number of doublets ($N_c+1$ with both sectors included) must be even.
  Status texts: "✓ cancels", "✓ trivially" ($\SU(2)$ has no cubic invariant, for $N_c=2$), "n/a" (no colour
  group for $N_c=1$), "✗ anomalous"; Witten "✓ even" / "✗ odd". A verdict line: "✓ All gauge anomalies
  cancel" or "✗ $n$ of 6 conditions violated — the gauge theory would be inconsistent".
* Buttons: "Standard Model"; "Solve from $Y_Q$" (the unique non-trivial solution $Y_L=-N_cY_Q$,
  $Y_e=-2N_cY_Q$, $\{Y_u,Y_d\}=Y_Q(1\pm N_c)$; refused with a message if a value would leave $[-2,2]$);
  **"Yukawa-fixed $Y_Q$"** (sets $Y_Q=1/(2N_c)$, required by the Yukawa couplings to the Higgs, and solves);
  "Random" (multiples of $1/6$); "Remove leptons" (SM values without leptons). A message line reports what
  each button did.
* Stage table "Electric charges $Q=T^3+Y$ implied by the inputs": left-handed and right-handed charges of
  each field and whether the Yukawa term is allowed (✓ allowed / ✗ forbidden). A note gives the
  Yukawa-fixed normalisation $Y_Q=\tfrac1{2N_c}$, $Q_u=\tfrac12+\tfrac1{2N_c}$, $Q_d$ for the current $N_c$; a
  second note explains the counting and that Witten's anomaly is global.
* `data-preset`: `no-leptons`; `nc5` (or `yukawa-nc5`) sets $N_c=5$ with the Yukawa-fixed solution.

### `weinberg-mixing` — The Weinberg rotation (EW §9)
Title "The Weinberg rotation", subtitle "fields in the plane of couplings to $(W^3,B)$; rotated axes $A$,
$Z$"; side panel. Tree level, $v=246.22\GeV$ fixed; isotropic scale, so the rotation is a genuine
rotation on screen.
* Plot: horizontal axis "coupling to $W^3$: $gT^3$", vertical "coupling to $B$: $g'Y$". The one-generation
  fields $\nu_L,e_L,u_L,d_L,e_R,u_R,d_R$ at $(gT^3,g'Y)$ (filled = left-handed, ring = right-handed;
  circle = lepton, square = quark). The rotated orthonormal axes $\hat A=(\sin\theta_W,\cos\theta_W)$ (photon)
  and $\hat Z=(\cos\theta_W,-\sin\theta_W)$ through the origin, with the angle arcs $\theta_W$ (between $W^3$
  and $Z$ and between $B$ and $A$) and a charge ruler along $A$ (ticks at $eQ$, $Q=k/3$). Dashed
  projections onto $\hat A$ land at $eQ$; optional dotted projections onto $\hat Z$ give
  $(g/\cos\theta_W)(T^3-\sin^2\theta_WQ)$. Hover highlights a field.
* Controls: sliders $g\in[0.2,1.0]$ and $g'\in[0.05,0.8]$ (default the on-shell tree-level values
  $g=2m_W/v=0.6528$, $g'=0.3500$, computed unrounded so that $m_W$ and $m_Z$ come out exactly); buttons
  "Measured (tree level)" (on-shell), **"$\overline{\rm MS}$ at $m_Z$"** ($g=0.6518$, $g'=0.3575$, from
  $1/\hat\alpha=127.93$ and $\hat s^2=0.23122$), "$g'\to0$" (down to the slider minimum 0.05), all
  animated; *Show*: "projections onto $Z$" (off), "Higgs doublet $(\phi^+,\phi^0)$" (off; with a hint that
  $\phi^0$ lies on the $Z$ axis, so its projection onto $A$ is $eQ=0$ and the photon stays massless).
* Readouts: $\theta_W=\arctan(g'/g)$ (degrees), $\sin^2\theta_W$, $e=g\sin\theta_W$, $1/\alpha=4\pi/e^2$,
  $m_W=gv/2$, $m_Z=\sqrt{g^2+g'^2}\,v/2$, $m_W/m_Z=\cos\theta_W$, $m_\gamma=0$; the rotation
  $\begin{pmatrix}Z\\A\end{pmatrix}=\begin{pmatrix}c&-s\\s&c\end{pmatrix}\begin{pmatrix}W^3\\B\end{pmatrix}$ with numbers. A
  table lists every field: $(\SU(3),\SU(2))_Y$, $T^3$, $Y$, $Q$, $gT^3$, $g'Y$, the projection onto $A$
  ($eQ$) and onto $Z$.
* Note: tree level; the on-shell couplings give $1/\alpha\approx132$, neither $137.036$ nor $127.93$
  (radiative corrections); the $\overline{\rm MS}$ couplings reproduce $1/\hat\alpha=127.93$ and
  $\hat s^2=0.2312$ but give $m_W\approx80.24\GeV$, $m_Z\approx91.52\GeV$ in the tree-level formulas.
* `data-preset`: `msbar` starts at the $\overline{\rm MS}$ couplings; `z` (or `projections`) shows the
  $Z$ projections; `higgs` shows the Higgs doublet.

### `z-couplings` — Z couplings vs the weak mixing angle (EW §10)
Title "$Z$ couplings and the weak mixing angle", subtitle "tree level, as functions of
$\sin^2\theta_W$"; side panel. Chart over $x=\sin^2\theta_W\in[0,0.5]$ for $\nu$, $e$, $u$, $d$ (four
categorical colours, direct labels).
* Segmented "Show": **$g_V,g_A$** (default; units of $g/(2\cos\theta_W)$, $g_A=T^3$ dashed) | **$g_L,g_R$**
  (units of $g/\cos\theta_W$, $g_R$ dashed) | **$A_f$** (the asymmetry parameter
  $A_f=2g_Vg_A/(g_V^2+g_A^2)$, one curve per fermion). The zero of $g_V^e=-\tfrac12+2\sin^2\theta_W$ at
  $\tfrac14$ is annotated.
* Marker: a vertical line, draggable across the chart or set by the slider $\sin^2\theta_W\in[0,0.5]$
  (default 0.23122); preset buttons **$\overline{\rm MS}$ 0.23122**, **eff. 0.23148**, **on-shell 0.2234**,
  **$\tfrac14$** ($g_V^e$ vanishes), **$\tfrac38$** (the $\SU(5)$ value at unification). A small triangle on
  the horizontal axis marks the measured $\sin^2\theta^{\rm lept}_{\rm eff}=0.23148$. Hover reads values.
* Table at the marker, one row per fermion: $T^3$, $Q$, $g_L$, $g_R$, $g_V$, $g_A$,
  $\Gamma(Z\to f\bar f)=N_c\Gamma_0(g_V^2+g_A^2)(1+\delta_{\rm QCD})$ [MeV], $A_f$; $\Gamma_0=G_Fm_Z^3/(6\sqrt2\pi)$,
  $\delta_{\rm QCD}=\alpha_s/\pi$ for quarks.
* Readouts: $\Gamma_0$, $\Gamma_{\rm had}=2\Gamma_u+3\Gamma_d$, $\Gamma_{\rm inv}=3\Gamma_{\nu\bar\nu}$, $\Gamma_Z$
  (3 $\nu$, 3 $\ell$, 5 $q$), $R_\ell=\Gamma_{\rm had}/\Gamma_{\ell\ell}$.
* Note: tree level with $m_Z=91.1879\GeV$, $\alpha_s=0.1180$; measured $\Gamma_Z=2.4955\GeV$,
  $R_\ell=20.767$; the triangle is the measured effective angle.
* `data-preset`: `lr` (or `gl-gr`) opens the $g_L,g_R$ view; `asym` (or `a`) the $A_f$ view.

### `z-lineshape` — The Z resonance and the number of neutrinos (EW §11)
Title "The $Z$ resonance in $e^+e^-\to$ hadrons", subtitle "Born-level line shape for different numbers
of light neutrinos"; side panel. Born-level Breit–Wigner with $s$-dependent width,
$\sigma(s)=\sigma^0\,\dfrac{s\,\Gamma_Z^2}{(s-m_Z^2)^2+s^2\Gamma_Z^2/m_Z^2}$,
$\sigma^0=\dfrac{12\pi}{m_Z^2}\dfrac{\Gamma_{ee}\Gamma_{\rm had}}{\Gamma_Z^2}$, tree-level widths
($\hat s^2=0.23122$, $\alpha_s=0.1180$, five quark flavours), $\Gamma_Z=\Gamma_{\rm had}+3\Gamma_{\ell\ell}+N_\nu\Gamma_{\nu\bar\nu}$
(Γ_Z ≈ 2.485 GeV and σ⁰ ≈ 41.4 nb for $N_\nu=3$).
* Main chart: $\sigma$ [nb, 0–60] vs $\sqrt s\in[86,96]\GeV$. Curves $N_\nu=2,3,4$ (checkboxes, all on;
  $N_\nu=3$ "Standard Model", emphasised with a light area fill). The measured pole values: a dotted line
  at $m_Z=91.1879\GeV$, the point $\sigma^0_{\rm had}=41.480\pm0.033\,$nb (error bar smaller than the
  marker), and a **half-maximum bar**: a bracket of width $\Gamma_Z=2.4955\GeV$ centred on $m_Z$ at half the
  peak height. Hover: crosshair with the value of every visible curve.
* **$N_\nu$ continuous**: a checkbox (default off) adds a dashed curve for a non-integer $N_\nu$, set by
  the slider "$N_\nu$ (continuous)" $\in[1,5]$ (default 3; moving the slider switches the curve on).
* **Inset** "The fit idea: peak height $\sigma^0_{\rm had}$ versus $N_\nu$": chart of the Born-level
  $\sigma^0(N_\nu)$ for $N_\nu\in[1,5]$ with the measured value, showing where they meet.
* Panel table per visible curve: $N_\nu$, $\Gamma_Z$ [GeV], $\Gamma_{\rm inv}$ [MeV], $\sigma^0$ [nb].
  Readouts: $\Gamma_{\nu\bar\nu}$ per neutrino, $\Gamma_{\ell\ell}$ per lepton, $\Gamma_{\rm had}$ (5 quarks), "Born
  $N_\nu$ from $\sigma^0_{\rm had}$" (≈ 2.99).
* Note: Born level, no QED initial-state radiation (ISR lowers the observed peak to ≈ 30 nb and shifts it
  by ~0.1 GeV); the inset only illustrates the fit idea; the LEP analysis gave $N_\nu=2.9840\pm0.0082$,
  revised to $2.9963\pm0.0074$ after the 2019–2020 luminosity corrections.
* `data-preset`: `fit` (or `continuous`) switches on the continuous curve.

---

## D. Chapter II — Strong force

### `eightfold-way` — Flavour SU(3) multiplets (QCD §2)
Title "The Eightfold Way: flavour $\SU(3)$ multiplets", subtitle "Weight diagrams in the $(I_3,\,Y_h)$
plane and the mass spectrum"; controls below the stage. Masses: PDG 2026 (CONSTANTS.md).
* Segmented **Octet $\tfrac12^+$** (default) | **Decuplet $\tfrac32^+$** | **Mesons $0^-$**. Left: the weight
  diagram, $I_3$ horizontal and $Y_h=B+S$ vertical, with vertical distances shrunk by $\tfrac{\sqrt3}2$
  ($T_8=\tfrac{\sqrt3}2Y_h$) so that the hexagonal Weyl symmetry is visible. The octet centre holds
  $\Sigma^0$ and $\Lambda$ (two rings); the meson centre holds $\pi^0$, $\eta$ and, with the singlet shown,
  $\eta'$. Right: the **mass spectrum**, one level per isospin multiplet grouped by strangeness (each
  charge state at its own mass).
* *Show* checkboxes: lines of constant $Q=I_3+\tfrac12Y_h$ (on), quark triangle $\rep3$ ($u,d,s$; off),
  singlet $\eta'$ (nonet $\rep8\oplus\rep1$; on), mass spectrum (on).
* Hover a particle or a level: quark content, mass, $I$, $I_3$, $S$, $Q$ (and a short remark, e.g. for
  $\Sigma^0$/$\Lambda$ the isospin of the $ud$ pair).
* *Mass relation* readouts, for the current multiplet (isospin-averaged masses): octet
  $\tfrac12(m_N+m_\Xi)=1128.60$, $\tfrac14(3m_\Lambda+m_\Sigma)=1135.05\MeV$ and the difference (0.57 %);
  decuplet spacings $m_{\Sigma^*}-m_\Delta=152.6$, $m_{\Xi^*}-m_{\Sigma^*}=148.8$, $m_\Omega-m_{\Xi^*}=139.1\MeV$
  (the last after the reveal), predicted $m_{\Omega^-}$ (equal spacing, 1682 MeV) and measured; mesons
  $m_{\eta_8}=\sqrt{(4m_K^2-m_\pi^2)/3}$ against the measured $m_\eta$ and the difference in %.
* **Decuplet game:** the $\Omega^-$ slot starts as "?" at the equal-spacing prediction; the button
  "Reveal $\Omega^-$" (toggle) shows $1672.45\MeV$, $S=-3$, discovered 1964 at Brookhaven. Reset.
* Note: $\Delta(1232)$ is a broad resonance (Breit–Wigner mass); $Y_h$ is hadronic, not weak, hypercharge.
* `data-preset`: `octet`, `decuplet`, `mesons`; `omega` (or `revealed`) opens the decuplet with the
  $\Omega^-$ revealed.

### `gell-mann` — The Lie algebra su(3) (QCD §4)
Title "Gell-Mann matrices and the Lie algebra $\su(3)$", subtitle "generators $t_a=\lambda_a/2$; pick two to
(anti)commute"; side panel. Everything is computed with complex 3×3 arithmetic; exact forms
(fractions, $\sqrt3$) are recognised from the floating-point results.
* Stage: a grid of the eight Gell-Mann matrices (3×3 cards; entries $0$, $\pm1$, $\pm\ii$, $1/\sqrt3$ and
  $-2/\sqrt3$, rendered in TeX; badges mark $A$ and $B$). Click a card to make it $A$ or $B$ (default
  $A=\lambda_1$, $B=\lambda_2$). Two result boxes: the commutator $[t_a,t_b]=\ii f_{abc}t_c$ with
  $f_{abc}=\Tr([\lambda_a,\lambda_b]\lambda_c)/(4\ii)$, and the anticommutator
  $\{\lambda_a,\lambda_b\}=\tfrac43\delta_{ab}\one+2d_{abc}\lambda_c$ with $d_{abc}=\Tr(\{\lambda_a,\lambda_b\}\lambda_c)/4$,
  each listing the non-zero coefficients (residuals checked). Below, the table of non-zero structure
  constants, switchable **$f_{abc}$ | $d_{abc}$**, as chips (a click selects that pair); the selected pair is
  highlighted. Exact $f$ values: $f_{123}=1$; $f_{147}=f_{246}=f_{257}=f_{345}=\tfrac12$;
  $f_{156}=f_{367}=-\tfrac12$; $f_{458}=f_{678}=\tfrac{\sqrt3}2$.
* Panel. *Selection*: segmented "next click sets $A$" | "sets $B$"; buttons "Swap $A\leftrightarrow B$" and
  Reset; readouts pair $(a,b)$ and $\Tr(\lambda_a\lambda_b)$. *Highlight a subalgebra*: segmented none |
  **Cartan** ($\lambda_3,\lambda_8$) | **$I$** ($\tfrac12\lambda_1,\tfrac12\lambda_2,\tfrac12\lambda_3$; rows 1, 2) |
  **$U$** ($\tfrac12\lambda_6,\tfrac12\lambda_7,\tfrac14(\sqrt3\lambda_8-\lambda_3)$; rows 2, 3) | **$V$**
  ($\tfrac12\lambda_4,\tfrac12\lambda_5,\tfrac14(\lambda_3+\sqrt3\lambda_8)$; rows 1, 3) | **$\so(3)$** (spanned by
  $\lambda_7,-\lambda_5,\lambda_2$, the imaginary antisymmetric matrices; it acts irreducibly on all of $\C^3$,
  the $\ii X_k$ being the real rotation generators of $\R^3$), each with a closure check computed
  numerically. *Checks (computed)*: Hermitian and traceless; $\Tr(\lambda_a\lambda_b)=2\delta_{ab}$;
  $f_{abc}$ against the exact table; Jacobi identity; $\sum_at_at_a=\tfrac43\one$.
* `data-preset`: a subalgebra (`cartan`, `ispin`, `uspin`, `vspin`, `so3`) or a pair `a,b` (e.g. `4,5`).

### `su3-weights` — Weight diagrams of SU(3) irreps (QCD §5)
Title "Weight diagrams of $\SU(3)$ irreps", subtitle "the $(T^3,T^8)$ plane; concentric circles count
multiplicity"; side panel. Weights and multiplicities are computed exactly (Freudenthal's recursion),
cross-checked against the shell rule and Weyl's formula $\dim(p,q)=\tfrac12(p+1)(q+1)(p+q+2)$.
$\omega_1=(\tfrac12,\tfrac{\sqrt3}6)$, $\omega_2=(0,\tfrac{\sqrt3}3)$, weight $=a\omega_1+b\omega_2$ for Dynkin
coordinates $(a,b)$; simple roots $\alpha_1=(1,0)$, $\alpha_2=(-\tfrac12,\tfrac{\sqrt3}2)$.
* Irrep: preset buttons $\rep1,\rep3,\crep3,\rep6,\crep6,\rep8,\rep{10},\crep{10},\rep{27}$ and steppers
  $p,q\in\{0,\dots,6\}$ (default $(1,1)=\rep8$), with the irrep's name. Readouts: dimension (✓ against Weyl's
  formula), $C_2=(p^2+q^2+pq+3p+3q)/3$ (normalised to $C_2(\rep3)=\tfrac43$), triality $(p-q)\bmod3$,
  distinct weights, maximal multiplicity.
* Diagram: each weight a dot, multiplicity as concentric rings. Tap a weight to select it: the six roots
  $(\pm1,0)$, $(\pm\tfrac12,\pm\tfrac{\sqrt3}2)$ are drawn as ladder moves $I_\pm,U_\pm,V_\pm$ from it, and a bar
  under the diagram describes it.
* *Show* checkboxes: ladder moves (on), simple roots $\alpha_1,\alpha_2$ (on), Weyl chambers and mirrors
  (on; the dominant chamber shaded, the highest weight marked), multiplicity shells (off), multiplicity
  numbers (off), colour labels for $\rep3$, $\crep3$, $\rep8$ (off): quarks $r,g,b$ at the $\rep3$ weights
  ($r=\omega_1$), antiquarks $\bar r,\bar g,\bar b$, the six charged gluons $r\bar g$, … at the roots and
  the two neutral ones, $\tfrac1{\sqrt2}(r\bar r-g\bar g)$ and $\tfrac1{\sqrt6}(r\bar r+g\bar g-2b\bar b)$, at
  the centre.
* *Weyl group $W\cong S_3$*: buttons $s_{\alpha_1}$, $s_{\alpha_2}$, $s_{\alpha_1+\alpha_2}$ (animated
  reflections; the diagram maps onto itself) and Reset ($w=e$); readouts Weyl element $w$, image $w\Lambda$
  (Dynkin), and the permutation of the colours $r,g,b$.
* `data-preset`: `1`, `3`, `3b`, `6`, `6b`, `8`, `10`, `10b`, `27`, a pair `p,q` (e.g. `2,1`), or `quarks`,
  `antiquarks`, `gluons` (which also switch the colour labels on).

### `su3-tensor` — Tensor products and colour singlets (QCD §6)
Title "Tensor products of $\SU(3)$ irreps", subtitle "add the weights, then peel off irreducible
pieces"; side panel. Exact weights (Freudenthal); the highest remaining weight (maximal height) is
always dominant and is the highest weight $(p,q)$ of a summand, whose full weight system is subtracted.
* Factors: segmented $R_1$ and $R_2$ from $\{\rep1,\rep3,\crep3,\rep6,\crep6,\rep8,\rep{10}\}$ (default
  $\rep3\otimes\crep3$). Preset buttons $\rep3\otimes\crep3$ (mesons), $\rep3\otimes\rep3$ (diquarks),
  $\rep3\otimes\rep3\otimes\rep3$ (baryons, computed as $(\rep3\otimes\rep3)\otimes\rep3$), $\rep8\otimes\rep8$
  (two gluons).
* Steps (buttons): "1 · Show $R_1,R_2$" (the weights of $R_1$, each carrying a copy of $R_2$) → "2 · Add
  weights" (the multiset $\{\mu_1+\mu_2\}$, multiplicities as rings and numbers) → "3 · Peel next" (removes
  the irrep of the highest remaining weight, colour-coded layer) → "Peel all"; Reset. A hint states the
  current step; checkbox "Multiplicity numbers" (on).
* Result: an equation bar, e.g. $\rep3\otimes\crep3=\rep8\oplus\rep1$, $\rep3\otimes\rep3=\rep6\oplus\crep3$,
  $\rep8\otimes\rep8=\rep{27}\oplus\rep{10}\oplus\crep{10}\oplus\rep8\oplus\rep8\oplus\rep1$,
  $\rep3\otimes\rep3\otimes\rep3=\rep{10}\oplus\rep8\oplus\rep8\oplus\rep1$, with the dimension check. A table per
  peeled irrep $R$: $(p,q)$, $\dim$, $C_2(R)$, triality, colour singlet?, and for two-body products the
  one-gluon-exchange factor $c_R=\tfrac12[C_2(R)-C_2(R_1)-C_2(R_2)]$ with "attractive"/"repulsive"
  (e.g. $q\bar q$: singlet $-\tfrac43$, octet $+\tfrac16$; $qq$: $\crep3$ $-\tfrac23$, $\rep6$ $+\tfrac13$).
  For the three-quark product the $c_R$ columns are omitted and a note says that $c_R$ is defined for
  pairs and that in the singlet every quark pair is in the $\crep3$ ($c=-\tfrac23$, attractive). Narrow
  screens show a compact table.
* Readouts: $\dim R_1\times\dim R_2$, distinct weights, triality $t_1+t_2\pmod3$, irreps peeled, states
  remaining, colour singlets. Note: $V_R(r)=c_R\,\alpha_s/r$ at lowest order.
* `data-preset`: `3x3b`, `3x3`, `8x8`, `3x3x3`, or any `AxB` with $A,B$ in `1, 3, 3b, 6, 6b, 8, 10`;
  append `:added` or `:done` to open at a later step (e.g. `8x8:done`).

### `running-coupling` — Asymptotic freedom (QCD §8)
Title "Running couplings: asymptotic freedom versus screening", subtitle "Renormalisation-group flow
of $\alpha_s$, $\alpha$ and a general $\SU(N_c)$ coupling"; side panel. Segmented **QCD | QED | Gauge
theory explorer** (default QCD).
* **QCD:** $\alpha_s(Q)$ for $Q\in[1,10^4]\GeV$ (log $x$), integrated (RK4 in $\ln Q^2$) from
  $\alpha_s(m_Z)$ with $\dfrac{\dd\alpha_s}{\dd\ln Q^2}=-\dfrac{\beta_0}{4\pi}\alpha_s^2-\dfrac{\beta_1}{16\pi^2}\alpha_s^3$,
  $\beta_0=11-\tfrac23n_f$, $\beta_1=102-\tfrac{38}3n_f$; $n_f=3,4,5,6$ switching at
  $m_c(m_c)=1.2729$, $m_b(m_b)=4.186$ and $m_t=172.60\GeV$ with continuous ("illustrative") matching,
  thresholds dashed with $n_f$ labels.
  - Controls: slider $\alpha_s(m_Z)\in[0.110,0.125]$ (step 0.0005, default 0.1180); segmented loop order
    1-loop | 2-loop (default 2-loop); checkboxes "Compare with the other loop order" (dashed, on) and
    "World average $0.1180\pm0.0009$" (band, on). Hover reads values.
  - Markers with values at $m_\tau$, $m_b$, $m_Z$ and $1\TeV$; **on narrow charts (inner width below
    470 px) only the $m_\tau$ and $m_Z$ markers are labelled**.
  - Readouts: $\beta_0,\beta_1$ ($n_f=5$), one-loop $\Lambda^{(5)}=m_Z\,e^{-2\pi/(\beta_0\alpha_s(m_Z))}$
    (≈ 88 MeV), $\alpha_s$ at $m_\tau$, $m_b$, $m_Z$ and $1\TeV$. Note: the $\overline{\rm MS}$ value at higher
    order is $213\pm8\MeV$ (FLAG 2024): $\Lambda$ depends on scheme and loop order.
* **QED:** $1/\alpha(Q)$ at leading log from $1/\alpha(0)=137.036$ for $Q\in[10^{-3},10^4]\GeV$, each
  charged fermion switched on at its mass (quarks with $N_c=3$; $u,d,s$ with an effective mass of
  0.3 GeV); the full on-shell value at $m_Z$ marked as a diamond. Readouts: $1/\alpha(0)$, $1/\alpha(m_Z)$
  (leading log), $\alpha(m_Z)$, shifts from leptons and from quarks, formal Landau pole. Note: leading log,
  illustrative; full results on-shell $1/\alpha\approx128.9$, $\overline{\rm MS}$ $1/\hat\alpha=127.93$;
  charge is screened.
* **Gauge theory explorer:** sliders $N_c\in\{2,\dots,6\}$ (default 3) and $n_f\in\{0,\dots,20\}$
  (default 6); loop order (default 1-loop here). The coupling runs from a fixed $\alpha(\mu_0)=0.118$ at
  $\mu_0=m_Z$, with the QCD-like reference $N_c=3$, $n_f=5$ dashed; a badge says whether the theory is
  asymptotically free ($n_f<\tfrac{11}2N_c$, i.e. 16.5 for $N_c=3$); below the chart a map of the
  $(N_c,n_f)$ plane. Readouts: $\beta_0=\tfrac{11}3N_c-\tfrac23n_f$, the bound $\tfrac{11}2N_c$, the one-loop
  pole ($\Lambda$ or a Landau pole), $\beta_1$, and at two loops the infrared fixed point $\alpha_*$
  where it exists.
* Reset button. `data-preset`: `qcd`, `qed`, `explorer`.

### `confinement` — Flux tubes and the Cornell potential (QCD §9)
Title "Confinement: flux tubes and the Cornell potential", subtitle "Field lines between a static quark
and antiquark, and the energy of the pair"; controls below the stage.
* Left: a static quark (colour $r$) and antiquark ($\bar r$) at separation $r$. Segmented **Electric
  dipole (QED-like) | Colour flux tube (QCD)** (default flux tube; switching morphs one set of lines into
  the other). Dipole: field lines of two opposite charges, computed as streamlines. Tube: streamlines of
  the same pair confined to a strip about 0.5 fm wide (schematic planar model of the dual Meissner
  effect): a uniform tube at large $r$, a compact bag at small $r$. Beyond the string-breaking distance
  $r_b$ the tube pinches and snaps and a light $q'\bar q'$ pair appears: two mesons (animated,
  schematic). Button "Pull apart" (Pause) animates $r$ upwards.
* Right: chart of $V(r)=-\tfrac43\dfrac{\alpha_s\hbar c}{r}+\sigma r$ with the Coulomb part alone dashed, the
  flat broken-string branch beyond $r_b$ dotted, and the current $r$ marked.
* Controls: sliders separation $r\in[0.05,2.0]\,$fm (default 0.9), string breaking at
  $r_b\in[0.6,2.0]\,$fm (default 1.25, with the note "lattice QCD: $r_b\approx1.22\,$fm (light quarks),
  1.29 fm (strange) at $m_\pi\approx280\MeV$"), $\alpha_s\in[0.1,0.5]$ (default 0.3), $\sqrt\sigma\in[0.35,0.50]\GeV$
  (default 0.44); Reset.
* Readouts: potential (Coulomb or Cornell), $V(r)$ [GeV], $F=\dd V/\dd r$ [GeV/fm], $F$ in newtons and in
  tonnes-force, state (dipole field, Coulombic core, flux tube, two mesons); string tension $\sigma$ in
  GeV/fm, newtons and tonnes-force; $r_0$ of this Cornell potential ($r_0^2F(r_0)=1.65$; about 0.50 fm
  for the defaults) and $r_0$ from lattice QCD, $0.472(5)\,$fm. The note attributes it precisely: FLAG 2024's
  summary of three-flavour determinations, quoted in its $\alpha_s$ section; FLAG's $N_f=2+1$ scale-setting
  average, $0.4701(36)\,$fm, is quoted beside it (CONSTANTS.md, QCD table).
* Note: Cornell potential (phenomenological); flux-tube shape and string breaking schematic;
  $\hbar c=0.1973\,$GeV fm, $1\,$GeV/fm $=1.602\times10^5\,$N.
* `data-preset`: `dipole` (or `qed`) starts in the dipole view; `broken` starts at $r=1.6\,$fm.

The chiral preset of `mexican-hat` (QCD §10) is described with the figure in section E.

---

## E. Chapter III — Higgs

### `mexican-hat` — Spontaneous symmetry breaking (Higgs §2; preset `chiral` in QCD §10)
Title "Spontaneous symmetry breaking: the Mexican-hat potential" (chiral preset: "Chiral symmetry
breaking: the tilted Mexican hat"), subtitle $V(\phi)=-\mu^2|\phi|^2+\lambda|\phi|^4-\epsilon\,\mathrm{Re}\,\phi$;
side panel. $\phi=(\phi_1+\ii\phi_2)/\sqrt2$, dimensionless units, tree level.
* Stage: the shaded 3D surface of $V$ over the complex $\phi$-plane (drag to rotate), cut at a level rim.
  A ball (the vacuum, a homogeneous field configuration) obeys
  $\ddot{\boldsymbol\phi}=-\nabla V-\gamma\dot{\boldsymbol\phi}$ and leaves a trail; arrows mark the radial and the
  angular mode. Optional 2D cross-section of $V$ along the real axis ($\sigma$ axis for the chiral preset).
* Controls. *Potential*: sliders $\mu^2\in[-1,1]$ (default 1; labelled "symmetric phase" for $\mu^2<0$,
  "critical point" at 0, "broken phase" for $\mu^2>0$), $\lambda\in[0.2,2]$ (default 0.25), tilt
  $\epsilon\in[0,0.3]$ (default 0; 0.08 for the chiral preset; "explicit breaking" when non-zero). *The
  vacuum (ball)*: buttons "Kick radially ($h$)" / "Kick radially ($\sigma$)", "Kick along the valley" /
  "Kick along the valley ($\pi$)" (free rolling for $\epsilon=0$, oscillation about the tilted minimum
  otherwise), "Drop from the top" (ball almost at $\phi=0$, at rest), Reset; slider damping
  $\gamma\in[0,0.3]$ (default 0.06); checkboxes "Show trail" (on) and "Cross-section along the real axis"
  (off).
* Readouts (computed numerically): vacuum $|\langle\phi\rangle|$, analytic $v/\sqrt2=\sqrt{\mu^2/2\lambda}$
  (labelled "untilted" when $\epsilon>0$), radial mass² ($m_h^2$ or $m_\sigma^2$; $=2\mu^2$ for $\epsilon=0$),
  mass² along the valley ($m_G^2$ or $m_\pi^2$; 0 for $\epsilon=0$), the analytic values for comparison
  ($2\mu^2$ and 0, or $\epsilon/(2|\langle\phi\rangle|)$ with tilt), and the mass ratio ($\infty$ without tilt;
  8.64 for the chiral defaults). Masses² are the eigenvalues of
  $\partial^2V/\partial\phi_i\partial\phi_j$ at the minimum = squared angular frequencies of small oscillations.
* Notes. Default: global $\U(1)$; the flat direction is a massless Goldstone boson, eaten if the symmetry is
  gauged; a tilt makes it a light pseudo-Goldstone. Chiral: quark masses tilt the hat ($\epsilon\propto m_q$),
  the vacuum becomes unique and the pion a pseudo-Goldstone boson with $m_\pi^2=\epsilon/(2|\langle\phi\rangle|)\propto m_q$
  (the analogue of the GMOR relation); schematic, one pion direction drawn (two-flavour QCD has three).
* Labels by preset: default/`higgs`: axes $\mathrm{Re}\,\phi$, $\mathrm{Im}\,\phi$, modes "Higgs mode $h$" and
  "Goldstone mode" ("pseudo-Goldstone mode" with tilt); `chiral`: axes $\sigma$, $\pi$, modes "$\sigma$ mode"
  and "pion (Goldstone)" / "pion (pseudo-Goldstone)".

### `meissner` — The photon mass inside a superconductor (Higgs §4)
Title "Screening and the range of a force"; side panel. Segmented tabs **Meissner effect** (default) |
**Range of a force**; the subtitle follows the tab.
* **Meissner effect** (subtitle "Meissner effect: the photon acquires a mass inside a superconductor"):
  a superconducting half-space $x>0$ in an applied field $B_0$ parallel to the surface; field lines drawn
  with equal flux between neighbours, so their density is $\propto B(x)=B_0e^{-x/\lambda_L}$. Segmented
  **Superconductor | Normal metal**: the normal metal lets the field through; switching to the
  superconductor expels the flux, the lines streaming out through the surface. Chart of $B(x)/B_0$
  below, on the same $x$ scale ($-80$ to $320\,$nm).
  - Controls: buttons Al ≈ 16, Pb ≈ 37, Nb ≈ 39 (default), YBCO ≈ 150 nm ("typical low-temperature
    values"); slider London depth $\lambda_L\in[10,500]\,$nm (logarithmic); checkbox "Logarithmic $B$ axis"
    (off); Reset.
  - Readouts: $\lambda_L$; photon mass $m_\gamma^{\rm eff}=\hbar c/\lambda_L$ in eV ($\hbar c=197.327\,$eV nm);
    $m_\gamma^{\rm eff}/m_e$; $m_\gamma^{\rm eff}/m_W$; $B(\lambda_L)/B_0$.
  - Notes: London theory, $\nabla^2\mathbf B=\mathbf B/\lambda_L^2$ is the static field equation of a photon of
    mass $\hbar/(\lambda_Lc)$; the $\lambda_L$ are typical values that depend on temperature, purity and
    orientation; $m_W=80.36\GeV$.
* **Range of a force** (subtitle "A mediator of mass $m$ gives a force of range $\hbar c/mc^2$"): log–log
  chart of $V(r)\propto e^{-mr}/r$ against the Coulomb $1/r$ for $r\in[10^{-4},10]\,$fm, with a marker at
  $\hbar c/m_W=2.46\times10^{-3}\,$fm.
  - Controls: slider mass $m\in[0.02,1000]\GeV$ (logarithmic, default $m_W$); buttons $\pi^\pm$, $W$, $Z$, $h$.
  - Readouts: $m$, range $\hbar c/m$ (fm), range in metres, $e^{-mr}$ at $r=1\,$fm and at $r=10^{-3}\,$fm.
  - Notes: Yukawa potential, Coulomb-like for $r\ll1/m$ and cut off beyond $1/m$; the marker is the range of
    the weak force; $\hbar c=0.197327\,$GeV fm.
* No `data-preset`.

### `dof-counting` — Degrees of freedom are conserved (Higgs §5)
Title "Counting degrees of freedom across the Higgs mechanism", subtitle "one token per physical degree
of freedom (unitary gauge)"; side panel. Tokens: ● transverse polarisation of a vector (helicity ±1),
◆ longitudinal polarisation, ■ real scalar component (Goldstone or Higgs $h$, distinguished by colour
and label).
* Segmented model: **Abelian Higgs** ($\U(1)\to1$) | **Standard Model** (default;
  $\SU(2)\times\U(1)_Y\to\U(1)_{\rm em}$) | **$\SU(2)$ + real triplet** (Georgi–Glashow, $\SU(2)\to\U(1)$).
* Slider "Breaking" from symmetric (0) to broken (1), with three stages named on the slider: "vev
  forms…" (the scalar multiplet splits into Goldstone directions and the radial mode $h$; names change),
  "Goldstones eaten…" (each Goldstone travels into the vector boson that eats it; massive cards grow from
  2 to 3 slots), "longitudinal…" (the square turns into a diamond). Buttons "Break the symmetry" (plays the
  animation) and Reset.
* Counts: Abelian $A_\mu$ (2) + complex $\phi$ (2) = 4 → massive $A_\mu$ (3) + $h$ (1) = 4. SM
  $W^{1,2,3},B$ (4×2) + $\Phi$ (4) = 12 → $W^\pm,Z$ (3×3) + $\gamma$ (2) + $h$ (1) = 12. Real triplet
  $3\times2+3=9$ → $W^\pm$ (2×3) + $\gamma$ (2) + $h$ (1) = 9.
* Readouts: gauge group $G$, unbroken $H$, $\dim G$, $\dim H$, broken generators, $\dim G-\dim H$ = eaten,
  vacuum manifold $G/H$ ($S^1$, $S^3$, $S^2$), degrees of freedom.
* Notes: a massless spin-1 particle has two helicities, a massive one three polarisations; each broken
  generator supplies one Goldstone direction (tangent to $G/H$) that becomes a longitudinal polarisation; a
  model-specific note says which fields the relabelled cards really are; in $R_\xi$ gauges the would-be
  Goldstones remain as unphysical fields with mass² $\xi m_V^2$; SM masses at tree level.
* No `data-preset`.

### `ew-mass-matrix` — Gauge-boson masses from the Higgs vacuum (Higgs §6)
Title "Gauge-boson masses from the Higgs vacuum", subtitle "mass² matrix of $(W^1,W^2,W^3,B)$, tree level";
side panel.
* Stage: the 4×4 mass² matrix as a heat-map grid with values,
  $\diag(g^2v^2/4,\,g^2v^2/4)\oplus\tfrac{v^2}4\begin{pmatrix}g^2&-gg'\\-gg'&g'^2\end{pmatrix}$ (generalised to
  $m_W^2=g^2S$ and neutral block $b\begin{pmatrix}g^2&-gg'\\-gg'&g'^2\end{pmatrix}$ when an extra multiplet is
  present), shown in the basis rotated by $\varphi$ in the neutral block; its eigenvalues $m_W^2$ (twice),
  $m_Z^2$, $0$ and eigenvectors, computed numerically (cyclic Jacobi); the neutral block's quadratic form as a
  degenerate ellipse (a pair of lines) with principal axes $Z$, $A$ at angle $\theta_W$; the **ρ-parameter
  chart** with the measured band $\rho_0=1.00031\pm0.00019$ (PDG 2024).
* Controls. *Couplings*: sliders $g\in[0.1,1.2]$ (default 0.6528), $g'\in[0,1.0]$ (default 0.3500),
  $v\in[0,300]\GeV$ (default 246.22); buttons "Measured (tree level)" and "$g'\to0$" (custodial limit:
  $Z=W^3$, $A=B$). *Neutral basis rotation*: slider angle $\varphi\in[0°,90°]$ (default 0); buttons
  "Diagonalise (Jacobi)" (animates $\varphi$ to $\theta_W$, where the matrix becomes diagonal) and "Back to
  $(W^3,B)$". *Extra scalar multiplet*: select none (Standard Model) | real triplet ($T=1$, $Y=0$) |
  complex triplet ($T=1$, $Y=1$) | second doublet ($T=Y=\tfrac12$) | septet ($T=3$, $Y=2$); slider its
  neutral vev $V\in[0,30]\GeV$ (default 5 GeV, disabled while "none" is selected); segmented $\rho$ axis
  ±0.4 % | ±6 %. "Reset everything".
* Masses with the extra multiplet: $m_W^2=g^2\sum_ic_i[T_i(T_i+1)-Y_i^2]V_i^2$,
  $m_Z^2=\tfrac{g^2}{\cos^2\theta_W}\sum_i2Y_i^2V_i^2$ ($c=1$ complex, $\tfrac12$ real; SM doublet $V=v/\sqrt2$),
  $\rho=m_W^2/(m_Z^2\cos^2\theta_W)$. Doublets and the septet satisfy $T(T+1)=3Y^2$ and keep $\rho=1$.
* Readouts: $\theta_W=\arctan(g'/g)$, $\sin^2\theta_W$, $m_W$, $m_Z$, $m_\gamma$, $\rho$ (tree level),
  $(\rho-\rho_0)/\sigma$, the largest $V$ allowed at 2σ.
* `data-preset`: `rho` (or `real-triplet`), `complex-triplet`, `septet` select the extra multiplet;
  `custodial` sets $g'=0$; `diagonal` opens in the diagonal basis.

### `yukawa-masses` — Fermion masses and Yukawa couplings (Higgs §7)
Title "Fermion masses and Yukawa couplings", subtitle "$m_f=y_f\,v/\sqrt2$ at tree level"; side panel.
Masses from CONSTANTS.md: lepton pole masses; quark $\overline{\rm MS}$ masses ($u,d,s$ at 2 GeV; $c,b$ at
their own mass); top: direct-measurement average; neutrinos: KATRIN $m_\nu<0.45\eV$.
* Segmented view: **By generation** (default) | **Coupling $\propto$ mass**.
  - *By generation*: log axis; $x$ = generation 1–3 with a lane per family (up-type quarks circles,
    down-type quarks squares, charged leptons diamonds, neutrinos as upper-bound arrows); reference lines
    for $m_W=gv/2$, $m_Z$, $m_H=\sqrt{2\lambda}\,v$ (with $g,g',\lambda$ fixed by the measured masses at
    $v_0=246.22\GeV$). Segmented vertical axis **Mass $m_f$** (default) | **Yukawa $y_f=\sqrt2m_f/v$** (one axis
    at a time; at $v=v_0$ the switch only relabels the axis).
  - *Coupling $\propto$ mass*: log–log, $x$ = mass, $y$ = coupling to $h$ in reduced units ($m_f/v$ for
    fermions, $m_V/v$ for $W$, $Z$): every SM particle lies on $y=x/v$.
* Controls: slider $v\in[50,500]\GeV$ (default 246.22) with the Yukawas held fixed, so all masses scale
  together; buttons Reset ($v_0$), $v_0/2$, $2v_0$. Hover: $m_f$ and $y_f$.
* Readouts: $v/v_0$, $m_t=y_tv/\sqrt2$, $m_e=y_ev/\sqrt2$, $m_W$, $m_Z$, $m_H$; $y_t$, $y_e$, $y_t/y_e=m_t/m_e$.
* Note on the mass definitions.
* `data-preset`: `coupling` opens the coupling view, `yukawa` the Yukawa axis.

### `higgs-decays` — How the Higgs boson decays (Higgs §8)
Title "How the Higgs boson decays", subtitle "SM branching ratios at $m_H=125.1\GeV$"; side panel.
Horizontal bars of the YR4 branching ratios at $m_H=125.1\GeV$ (CONSTANTS.md): $b\bar b$, $WW^*$, $gg$,
$\tau\tau$, $c\bar c$, $ZZ^*$, $\gamma\gamma$, $Z\gamma$, $\mu\mu$, with a secondary top axis for the partial width
$\Gamma_i=\mathrm{BR}_i\times4.10\MeV$.
* Controls: segmented scale Linear (default) | Logarithmic (animated transition); segmented order
  By BR (default) | By mechanism; checkbox "Highlight the discovery channels $\gamma\gamma$ and
  $ZZ^*\to4\ell$" (on; "rare but clean").
* Hover a bar: BR, partial width, and the mechanism (tree-level Yukawa coupling, off-shell $W$/$Z$, or
  loop-induced via the top quark and the $W$).
* Readouts: total width $\Gamma_H=4.10\MeV$ (SM), lifetime $\tau_H=\hbar/\Gamma_H\approx1.6\times10^{-22}\,$s,
  decay length $c\tau_H$ (fm), $\Gamma_H/m_H$, measured $\Gamma_H=3.0^{+1.5}_{-0.7}\MeV$ (off-shell method), sum of
  the listed BRs.
* Note: SM predictions of the LHC Higgs Cross Section Working Group (YR4), theory uncertainties not shown;
  the measured width (PDG 2026 average) assumes equal on- and off-shell couplings.
* No `data-preset`.

### `ww-unitarity` — Longitudinal WW scattering needs the Higgs (Higgs §9)
Title "Longitudinal $WW$ scattering and the Higgs boson", subtitle "$J=0$ partial wave of
$W^+_LW^-_L\to Z_LZ_L$, tree level"; side panel. Goldstone-boson equivalence theorem (gauge couplings
neglected, valid for $\sqrt s\gg m_W$), $a_0=\mathcal M/16\pi$, $v=246.22\GeV$:
no Higgs $a_0=s/(16\pi v^2)$; with Higgs $a_0=-\dfrac{m_H^2}{16\pi v^2}\,\dfrac{s}{s-m_H^2+\ii m_H\Gamma_H}$.
* Chart over $\sqrt s\in[0.1,3]\TeV$, segmented **Log–log axes** (default) | **Linear axes**. Curves: "no
  Higgs" (checkbox, on); with Higgs **$|\mathrm{Re}\,a_0|$ solid** (the quantity the bound constrains) and
  **$|a_0|$ dashed** (checkbox "With Higgs, also $|a_0|$ (dashed)", on; near the pole it is dominated by
  $\mathrm{Im}\,a_0$, and at $\sqrt s=m_H$, $a_0$ is purely imaginary, so a peak in $|a_0|$ is no violation);
  the bound $|\mathrm{Re}\,a_0|=\tfrac12$ (long dashes); the $s\to\infty$ limit $m_H^2/16\pi v^2$ (dotted). The
  region $\sqrt s<2m_Z$, where the process is kinematically closed, is shaded (formula only); the narrow
  pole of a light Higgs lies there and is annotated as off scale. Hover reads values.
* Width: $\Gamma_H=4.1\MeV+S\cdot3m_H^3/(32\pi v^2)$, where the second term is $\Gamma(H\to WW,ZZ)$ in the same
  approximation and $S$ is a **smoothstep between $2m_W$ and $2m_Z$** (top-quark decays neglected).
* Controls: slider $m_H\in[0.1,1.5]\TeV$ (default 125.1 GeV); buttons 125.1 GeV, **700 GeV**, 1 TeV, 1.4 TeV.
* Readouts. *Energy scales*: no Higgs, $a_0=\tfrac12$ at $\sqrt{8\pi}\,v\approx1.23\TeV$; with Higgs, $s\to\infty$:
  $|a_0|\to m_H^2/16\pi v^2$; $\Gamma_H$ used. *Unitarity at this Higgs mass*: **"$|\mathrm{Re}\,a_0|>\tfrac12$
  (above $2m_Z$)"** (where, if anywhere; it happens only for $m_H\gtrsim0.92\TeV$), single channel
  $s\to\infty$: $m_H<\sqrt{8\pi}\,v$, coupled channels (Lee–Quigg–Thacker) $m_H\lesssim1.0\TeV$
  ($m_H^2\le8\pi\sqrt2/3G_F$), and **"$a_0$ at the pole $\sqrt s=m_H$"**.
* Legend under the chart; **the long note sits under the legend** (full stage width), not in the panel.
* No `data-preset`.

---

## Toolkit notes (learned while building the figures)

* `VizKit.project`: **pitch < 0 looks down** onto the xy-plane; pitch > 0 views the scene from below.
  `drag3d` adds to pitch when dragging downward and sets `touch-action: none` on its target.
* **Touch and scrolling.** main.css gives stage canvases and SVGs `touch-action: pan-y`, so a phone can
  still scroll the page across a figure, but `.vk-stage svg.vk-chart { touch-action: auto }` for charts
  made by `VizKit.chart`. A chart that is scrubbed sideways (crosshair or marker drag) therefore sets an
  inline `pan-y` itself (fermi-unitarity, z-couplings, z-lineshape, weinberg-mixing, running-coupling,
  confinement, the strips of gauge-bundle and su2-double-cover, the ρ chart of ew-mass-matrix,
  anomaly-checker); surfaces that only take taps use `manipulation` (isospin-hypercharge, eightfold-way,
  su2-ladder, su3-weights, su3-tensor); 3D orbit canvases and handles that need vertical drags use `none`
  (lie-exp, commutator, gauge-bundle's torus, and every `drag3d` target such as mexican-hat and panel A of
  su2-double-cover).
* TeX is safe in `VizKit.legend` items and in `.vk-group-title` labels (KaTeX is excluded from the
  uppercase transform). `.vk-stage svg { width: 100% }` still applies to every SVG in the stage: give small
  inline icons an explicit inline width and height.
* `VizKit.loop(...)` returns `{start, stop, destroy}`; call `destroy()` from the module's `destroy`.
* On touch screens `pointerleave` fires right after a tap; do not hide tooltips on it for `pointerType === 'touch'`.
* Do not draw before the container has a width: guard `width <= 0` in resize handlers (lazy mounting can
  report a zero-width box for one frame).
