/*
 * Glossary data for the whole site (classic script, no modules).
 *
 *   window.GLOSSARY = { key: { term, cat, short, long? } }
 *
 * - Keys, display terms and categories mirror tools/glossary-keys.mjs exactly.
 * - `short` (<= 60 words) is shown in the in-text popovers and on glossary.html;
 *   `long` (<= 150 words, optional) is shown only on glossary.html.
 * - HTML is allowed (inline tags only: the strings are wrapped in <p> on glossary.html).
 * - Mathematics is written as $...$ with the site macros of assets/js/macros.js.
 *   Every string is a String.raw template (R`...`), so TeX backslashes are written once.
 *   Inside math use \lt, \le, \gt (never a raw "<" or "&lt;": tools/check.mjs feeds these
 *   strings to KaTeX without HTML decoding). Never put an opening brace directly after a
 *   dollar sign (template substitution), and avoid backticks.
 * - Conventions follow docs/AUTHORING.md section 6 (metric +---, Hermitian generators with
 *   [T^a,T^b] = i f^{abc} T^c, Tr(T^a T^b) = delta^{ab}/2, D = d - i g A, Q = T^3 + Y);
 *   numbers come from docs/CONSTANTS.md.
 */
(function () {
  'use strict';
  var R = String.raw;
  var LIE = 'Groups & Lie theory';
  var REP = 'Representation theory';
  var GEO = 'Geometry & topology';
  var FT = 'Field theory';
  var EW = 'Electroweak interaction';
  var QCD = 'Strong interaction';
  var HIG = 'Symmetry breaking & the Higgs';
  var EXP = 'Experiment & units';

  window.GLOSSARY = {

    /* ------------------------------------------------------------ Groups & Lie theory */

    'group': { term: 'Group', cat: LIE,
      short: R`A set $G$ with an associative product, an identity element $e$ and an inverse $g^{-1}$ for every element. The symmetries of a physical system form a group: composing two symmetries gives a symmetry, and every symmetry can be undone. Examples: rotations $\SO(3)$, phases $\U(1)$, the Standard Model gauge group $\SU(3)\times\SU(2)\times\U(1)$.`,
      long: R`Formally a group is a set $G$ with a map $G\times G\to G$, $(g,h)\mapsto gh$, with $(gh)k=g(hk)$, $eg=ge=g$ and $gg^{-1}=g^{-1}g=e$. Groups may be finite (the cyclic group $\Z_n$, the permutation group $S_3$), discrete and infinite ($\Z$ under addition) or continuous (Lie groups such as $\U(1)$ and $\SU(2)$). Quantum mechanics realises a symmetry group through a <em>representation</em> on the space of states, and particles are classified by the representations in which they transform. The Standard Model is built on the gauge group $G_{\rm SM}=\SU(3)_c\times\SU(2)_L\times\U(1)_Y$: its representation content decides which interactions are possible, and the subgroup left unbroken by the Higgs vacuum, $\SU(3)_c\times\U(1)_{\rm em}$, decides which gauge bosons stay massless.` },

    'abelian': { term: 'Abelian group', cat: LIE,
      short: R`A group in which the order of multiplication never matters: $gh=hg$ for all $g,h$ (after N. H. Abel). $\U(1)$, the group of phases $e^{\ii\alpha}$, is abelian, which is why the photon carries no charge of its own and has no direct self-coupling; $\SU(2)$ and $\SU(3)$ are non-abelian, so $W$ bosons and gluons interact with one another.` },

    'subgroup': { term: 'Subgroup', cat: LIE,
      short: R`A subset $H\subseteq G$ that is itself a group under the same product: it contains $e$ and is closed under products and inverses. Examples: rotations about one fixed axis form $\SO(2)\subset\SO(3)$; the electromagnetic $\U(1)_{\rm em}$ is a subgroup of $\SU(2)_L\times\U(1)_Y$.` },

    'normal-subgroup': { term: 'Normal subgroup', cat: LIE,
      short: R`A subgroup $N\subseteq G$ invariant under conjugation, $gNg^{-1}=N$ for all $g\in G$. Exactly then the cosets $gN$ form a group, the quotient $G/N$. Kernels of homomorphisms and the centre are normal. A connected non-abelian Lie group is called simple if its only connected normal subgroups are $\{e\}$ and itself; discrete ones such as $\{\pm\one\}\subset\SU(2)$ are allowed.` },

    'quotient-group': { term: 'Quotient group', cat: LIE,
      short: R`For a normal subgroup $N\subseteq G$, the set $G/N$ of cosets $gN$ with product $(gN)(hN)=ghN$: elements of $G$ are identified when they differ by an element of $N$. Examples: $\SO(3)\cong\SU(2)/\{\pm\one\}$; the group acting faithfully on the Standard Model fields is $G_{\rm SM}/\Z_6$, the quotient of the gauge group $G_{\rm SM}=\SU(3)\times\SU(2)\times\U(1)$ by a central $\Z_6$.` },

    'homomorphism': { term: 'Homomorphism', cat: LIE,
      short: R`A structure-preserving map between groups, $\varphi(gh)=\varphi(g)\varphi(h)$; it automatically sends $e$ to $e$ and inverses to inverses. A representation is a homomorphism into a group of invertible matrices; the 2:1 map $\SU(2)\to\SO(3)$ is a homomorphism with kernel $\{\pm\one\}$. Lie-algebra homomorphisms are linear maps preserving brackets.` },

    'isomorphism': { term: 'Isomorphism', cat: LIE,
      short: R`A bijective homomorphism; isomorphic groups, $G\cong H$, are the same group with relabelled elements. Example: $\U(1)\cong\SO(2)$ via $e^{\ii\theta}\mapsto$ (rotation by $\theta$). Lie algebras can be isomorphic, $\su(2)\cong\so(3)$, while their groups are not: $\SU(2)$ is the double cover of $\SO(3)$.` },

    'kernel': { term: 'Kernel', cat: LIE,
      short: R`For a homomorphism $\varphi:G\to H$, the subgroup $\ker\varphi=\{g\in G:\varphi(g)=e\}$ of elements mapped to the identity. It is always normal, and $\varphi(G)\cong G/\ker\varphi$ (first isomorphism theorem). For $\SU(2)\to\SO(3)$ the kernel is $\{\pm\one\}$, so $\SO(3)\cong\SU(2)/\Z_2$.` },

    'center': { term: 'Centre of a group', cat: LIE,
      short: R`The elements that commute with every element, $Z(G)=\{z\in G:zg=gz\ \forall g\in G\}$. For $\SU(N)$ it consists of the $N$ scalar matrices $e^{2\pi\ii k/N}\one$, so $Z(\SU(N))\cong\Z_N$. The centre $\Z_3$ of colour $\SU(3)$ underlies triality and the Polyakov-loop criterion for confinement.` },

    'group-action': { term: 'Group action', cat: LIE,
      short: R`A rule by which group elements move the points of a set $X$: a map $G\times X\to X$, $(g,x)\mapsto g\cdot x$, with $e\cdot x=x$ and $g\cdot(h\cdot x)=(gh)\cdot x$. Rotations act on a sphere; a representation is a linear action on a vector space; the electroweak gauge group acts on the values of the Higgs field.` },

    'orbit': { term: 'Orbit', cat: LIE,
      short: R`The set $G\cdot x=\{g\cdot x:g\in G\}$ of all points reachable from $x$ by the group action; distinct orbits are disjoint and together fill the space. Rotations of $\R^3$ have spheres as orbits. The Higgs vacuum manifold is a single orbit of $\SU(2)\times\U(1)$, the 3-sphere $\Phi^\dagger\Phi=v^2/2$.` },

    'stabilizer': { term: 'Stabiliser (isotropy subgroup)', cat: LIE,
      short: R`The subgroup $G_x=\{g:g\cdot x=x\}$ of elements that leave a point fixed. Orbit–stabiliser theorem: the orbit is $G\cdot x\cong G/G_x$, and points of one orbit have conjugate stabilisers. For the Higgs vacuum the stabiliser in $\SU(2)_L\times\U(1)_Y$ is $\U(1)_{\rm em}$ — the unbroken symmetry.` },

    'coset-space': { term: 'Coset space G/H', cat: LIE,
      short: R`The set $G/H$ of left cosets $gH=\{gh:h\in H\}$ of a subgroup $H$; for a closed subgroup of a Lie group it is a manifold of dimension $\dim G-\dim H$. If $G$ acts transitively on a space with stabiliser $H$, that space is $G/H$. Vacuum manifolds are coset spaces, and in relativistic theories $\dim(G/H)$ counts Goldstone bosons.`,
      long: R`$G/H$ is a group only when $H$ is normal; in general it is a <em>homogeneous space</em> on which $G$ acts by left multiplication. Examples: $\SO(3)/\SO(2)\cong S^2$, the possible magnetisation directions of a ferromagnet; $\SU(2)/\U(1)\cong S^2$ (the Hopf fibration); $(\SU(2)_L\times\SU(2)_R)/\SU(2)_V\cong S^3$, the vacua of two-flavour chiral symmetry breaking, whose three directions are the pions; and $(\SU(2)_L\times\U(1)_Y)/\U(1)_{\rm em}\cong S^3$, the Higgs vacuum manifold. The tangent space at the identity coset is $\g/\h$, spanned by the broken generators. In a Lorentz-invariant theory Goldstone’s theorem assigns one massless boson to each of these directions when $G$ is a global symmetry (non-relativistic systems can have fewer: the ferromagnet has a single magnon for two broken generators); when $G$ is gauged they are absorbed by gauge bosons (the Higgs mechanism).` },

    'direct-product': { term: 'Direct product', cat: LIE,
      short: R`The group $G\times H$ of pairs $(g,h)$ with componentwise product $(g,h)(g',h')=(gg',hh')$; the two factors commute with each other. The Standard Model gauge group $G_{\rm SM}=\SU(3)\times\SU(2)\times\U(1)$ is a direct product, with an independent coupling for each factor, and its Lie algebra is the direct sum; the group acting faithfully on the fields is the quotient $G_{\rm SM}/\Z_6$.` },

    'lie-group': { term: 'Lie group', cat: LIE,
      short: R`A group that is also a smooth manifold, with smooth multiplication and inversion: a continuous family of symmetries, like rotations through any angle. Examples: $\U(1)$, $\SU(2)$, $\SU(3)$, the Lorentz group. Its infinitesimal transformations form its Lie algebra, which captures the group’s local structure.`,
      long: R`Near the identity a Lie group is described by its Lie algebra $\g=T_eG$ through the exponential map; globally, groups with the same Lie algebra can differ — $\SU(2)$ and $\SO(3)$ share $\su(2)\cong\so(3)$ but differ in topology and in their representations. Every connected Lie group is a quotient $\tilde G/K$ of its simply connected universal cover by a discrete central subgroup. Every closed subgroup of a Lie group is a Lie group (Cartan’s closed-subgroup theorem), so stabilisers and unbroken subgroups are automatically Lie groups. Every compact connected Lie group is a product of a torus $\U(1)^k$ and compact simple groups, divided by a finite central subgroup. A gauge theory attaches an independent copy of a compact Lie group to every point of spacetime.` },

    'matrix-lie-group': { term: 'Matrix Lie group', cat: LIE,
      short: R`A closed subgroup of $\GL(n,\C)$, the invertible complex $n\times n$ matrices — for example $\U(n)$, $\SU(n)$, $\SO(n)$ or $\SL(2,\C)$. Its Lie algebra is $\{X:e^{tX}\in G\text{ for all }t\in\R\}$ with the commutator $[X,Y]=XY-YX$ as bracket. All finite-dimensional Lie groups on this site are matrix Lie groups.` },

    'unitary-group': { term: 'Unitary group U(n)', cat: LIE,
      short: R`The group of complex $n\times n$ matrices with $U^\dagger U=\one$; they preserve the inner product of $\C^n$, i.e. lengths of and angles between quantum states. Its dimension is $n^2$ and its Lie algebra $\uu(n)$ consists of the matrices $\ii H$ with $H$ Hermitian. $\U(1)$, the circle of phases $e^{\ii\alpha}$, is the gauge group of electromagnetism.` },

    'special-unitary-group': { term: 'Special unitary group SU(n)', cat: LIE,
      short: R`The unitary $n\times n$ matrices with determinant $1$: a compact, simply connected Lie group of dimension $n^2-1$, whose Lie algebra $\su(n)$ is generated by traceless Hermitian matrices (physicists’ convention). $\SU(2)$ is the group of weak isospin (three $W$ fields), $\SU(3)$ the group of colour (eight gluons).`,
      long: R`$\SU(n)$ has rank $n-1$ and centre $\Z_n$ (the matrices $e^{2\pi\ii k/n}\one$), and $\U(n)\cong(\SU(n)\times\U(1))/\Z_n$. In the Cartan–Killing classification $\su(n)$ is $A_{n-1}$. The group $\SU(2)=\{a_0\one+\ii\,\boldsymbol a\cdot\boldsymbol\sigma:\ a_0^2+\abs{\boldsymbol a}^2=1\}$ is the 3-sphere (the unit quaternions) and double-covers $\SO(3)$. The defining representation $\rep n$ is pseudoreal for $n=2$ and complex for $n\ge3$; the adjoint has dimension $n^2-1$. With $\Tr(T^aT^b)=\tfrac12\delta^{ab}$ the quadratic Casimirs are $C_F=(n^2-1)/(2n)$ in the fundamental and $C_A=n$ in the adjoint. “Special” means $\det U=1$, which removes the overall phase; in the Lie algebra it removes the trace.` },

    'orthogonal-group': { term: 'Orthogonal groups O(n), SO(n)', cat: LIE,
      short: R`$\Or(n)$: the real $n\times n$ matrices with $R^TR=\one$, i.e. the linear maps preserving lengths in $\R^n$ (rotations and reflections). $\SO(n)$: those with $\det R=+1$, the rotations. Both have dimension $n(n-1)/2$. $\SO(3)$, the rotation group of space, has $\pi_1=\Z_2$ and is double-covered by $\SU(2)$.` },

    'lorentz-group': { term: 'Lorentz group', cat: LIE,
      short: R`The linear maps $\Lambda$ of spacetime that preserve the metric, $\Lambda^T\eta\Lambda=\eta$ with $\eta=\diag(1,-1,-1,-1)$: the group $\Or(1,3)$ of rotations, boosts and reflections. Its identity component $\SO^+(1,3)$ is double-covered by $\SL(2,\C)$, whose representations $(j_L,j_R)$ classify fields: scalars $(0,0)$, Weyl spinors $(\tfrac12,0)$ and $(0,\tfrac12)$, vectors $(\tfrac12,\tfrac12)$.`,
      long: R`With rotation generators $J_i$ and boost generators $K_i$, the combinations $\tfrac12(J_i\pm\ii K_i)$ each satisfy the $\su(2)$ relations and commute with each other, so the complexified Lie algebra is $\slg(2,\C)\oplus\slg(2,\C)$ and finite-dimensional representations are labelled by two spins $(j_L,j_R)$, of dimension $(2j_L+1)(2j_R+1)$. Parity exchanges the two labels, which is why a parity-violating theory can treat left- and right-handed Weyl fields differently. Its identity component and the double cover $\SL(2,\C)$ are connected, non-compact and simple, so neither has a non-trivial finite-dimensional unitary representation; the unitary representations that describe particles are infinite-dimensional representations of the Poincaré group (Wigner), labelled by mass and spin or helicity. Which of $(\tfrac12,0)$ and $(0,\tfrac12)$ is called left-handed is a convention.` },

    'one-parameter-subgroup': { term: 'One-parameter subgroup', cat: LIE,
      short: R`A smooth homomorphism $\gamma:\R\to G$, so that $\gamma(s+t)=\gamma(s)\gamma(t)$ — a uniform motion through the group, such as rotation by angle $t$ about a fixed axis. Every one-parameter subgroup is $\gamma(t)=\exp(tX)$ for a unique $X=\dot\gamma(0)$ in the Lie algebra: this is how generators produce finite transformations.` },

    'exponential-map': { term: 'Exponential map', cat: LIE,
      short: R`The map $\exp:\g\to G$ sending $X$ to $\gamma_X(1)$, where $\gamma_X$ is the unique one-parameter subgroup with $\dot\gamma_X(0)=X$; for matrix groups it is the matrix exponential. It is a diffeomorphism near $0$ and onto for compact connected groups: every $U\in\SU(2)$ equals $\exp(\ii\theta\,\hat n\cdot\boldsymbol\sigma/2)$ for some angle $\theta$ and unit vector $\hat n$.`,
      long: R`Physicists write group elements as $U=\exp(\ii\alpha^aT^a)$ with Hermitian $T^a$; mathematicians write $\exp X$ with $X=\ii\alpha^aT^a$ anti-Hermitian — the same map. Globally $\exp$ is not injective: $e^{2\pi\ii}=1$ in $\U(1)$, and in $\SU(2)$, $\exp(\ii\theta\,\hat n\cdot\boldsymbol\sigma/2)=\cos\tfrac\theta2\,\one+\ii\sin\tfrac\theta2\,\hat n\cdot\boldsymbol\sigma$ equals $-\one$ at $\theta=2\pi$ and returns to $\one$ only at $\theta=4\pi$. For non-compact groups it need not be onto: $\diag(-2,-\tfrac12)\in\SL(2,\R)$ is not an exponential. Since $e^Xe^Y\ne e^{X+Y}$ in general, products are governed by the Baker–Campbell–Hausdorff formula, which involves only brackets — the reason the Lie algebra determines the group locally.` },

    'matrix-exponential': { term: 'Matrix exponential', cat: LIE,
      short: R`For a square matrix, $e^X=\sum_{k\ge0}X^k/k!=\one+X+\tfrac12X^2+\dots$, a series that always converges. It turns generators into finite transformations, e.g. $e^{\ii\theta\sigma^3/2}=\diag(e^{\ii\theta/2},e^{-\ii\theta/2})$. Useful facts: $\det e^X=e^{\Tr X}$, $(e^X)^{-1}=e^{-X}$, and $e^Xe^Y=e^{X+Y}$ whenever $XY=YX$ (not in general).` },

    'lie-algebra': { term: 'Lie algebra', cat: LIE,
      short: R`A vector space $\g$ with a bilinear, antisymmetric bracket $[X,Y]$ obeying the Jacobi identity. The Lie algebra of a Lie group is its tangent space at the identity — the infinitesimal transformations — with the commutator as bracket. Gauge fields take values in it: one field component per basis element (generator).`,
      long: R`For a matrix Lie group, $\Lie(G)=\{X:e^{tX}\in G\ \forall t\in\R\}$; e.g. $\su(n)=\{X\in\gl(n,\C):X^\dagger=-X,\ \Tr X=0\}$, or, in the physicists’ Hermitian convention, $X=\ii T$ with $T^\dagger=T$ and $\Tr T=0$. The bracket records non-commutativity to second order: $e^{\epsilon X}e^{\epsilon Y}e^{-\epsilon X}e^{-\epsilon Y}=\one+\epsilon^2[X,Y]+O(\epsilon^3)$. By Lie’s third theorem every finite-dimensional real Lie algebra is the Lie algebra of a unique simply connected Lie group, so local questions about groups reduce to linear algebra. The Standard Model algebra is $\su(3)\oplus\su(2)\oplus\uu(1)$, of dimension $8+3+1=12$ — the number of gauge bosons (8 gluons, $W^{1,2,3}$ and $B$).` },

    'lie-bracket': { term: 'Lie bracket', cat: LIE,
      short: R`The product $[X,Y]$ of a Lie algebra: bilinear, antisymmetric, $[X,Y]=-[Y,X]$, and obeying the Jacobi identity. For matrices it is the commutator $XY-YX$; for vector fields, the commutator of the corresponding derivations. It measures, to second order, how far two infinitesimal transformations fail to commute.` },

    'commutator': { term: 'Commutator', cat: LIE,
      short: R`For matrices or operators, $[A,B]=AB-BA$; it vanishes exactly when $A$ and $B$ commute. For Pauli matrices $[\sigma^1,\sigma^2]=2\ii\sigma^3$. The group commutator $ghg^{-1}h^{-1}$ is related: for $g=e^{\epsilon X}$ and $h=e^{\epsilon Y}$ it equals $\one+\epsilon^2[X,Y]+O(\epsilon^3)$.` },

    'anticommutator': { term: 'Anticommutator', cat: LIE,
      short: R`$\{A,B\}=AB+BA$. It appears in the Clifford algebra of the Dirac matrices, $\{\gamma^\mu,\gamma^\nu\}=2\eta^{\mu\nu}\one$, in the canonical relations of fermion fields, in $\{\sigma^a,\sigma^b\}=2\delta^{ab}\one$, and in the symmetric $d$-symbols of $\su(3)$: $\{\lambda^a,\lambda^b\}=\tfrac43\delta^{ab}\one+2d^{abc}\lambda^c$.` },

    'structure-constants': { term: 'Structure constants', cat: LIE,
      short: R`The numbers $f^{abc}$ defined by $[T^a,T^b]=\ii f^{abc}T^c$ in a basis of generators; they encode the whole Lie algebra. For $\su(2)$ with $T^a=\sigma^a/2$, $f^{abc}=\epsilon^{abc}$; for $\su(3)$, e.g. $f^{123}=1$ and $f^{458}=\sqrt3/2$. With $\Tr(T^aT^b)=\tfrac12\delta^{ab}$ they are real and totally antisymmetric.`,
      long: R`They can be extracted as $f^{abc}=-2\ii\Tr([T^a,T^b]T^c)$ and transform as a tensor under changes of basis; abelian algebras have $f=0$. The adjoint representation is given by the matrices $(T^a_{\rm adj})_{bc}=-\ii f^{abc}$, and $f^{acd}f^{bcd}=C_A\delta^{ab}$. The Jacobi identity becomes $f^{abd}f^{dce}+f^{bcd}f^{dae}+f^{cad}f^{dbe}=0$. In a gauge theory the structure constants fix the self-interactions of the gauge bosons: the term $gf^{abc}A^b_\mu A^c_\nu$ in the field strength produces cubic and quartic vertices — three- and four-gluon vertices in QCD, $WW\gamma$ and $WWZ$ in the electroweak theory. Mathematicians, using anti-Hermitian generators $X_a=-\ii T^a$, write $[X_a,X_b]=f^{abc}X_c$ with the same real numbers.` },

    'jacobi-identity': { term: 'Jacobi identity', cat: LIE,
      short: R`$[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0$ for all $X,Y,Z$ — automatically true for matrix commutators. Equivalently, $\ad_X=[X,\cdot\,]$ is a derivation of the bracket, which makes $X\mapsto\ad_X$ a representation (the adjoint). For a Lie algebra it plays the role that associativity plays for a group.` },

    'bch-formula': { term: 'Baker–Campbell–Hausdorff formula', cat: LIE,
      short: R`Expresses $\log(e^Xe^Y)$ through iterated brackets only: $e^Xe^Y=\exp\big(X+Y+\tfrac12[X,Y]+\tfrac1{12}[X,[X,Y]]-\tfrac1{12}[Y,[X,Y]]+\dots\big)$ for small $X,Y$. Consequently the Lie bracket determines the group multiplication near the identity — which is why the Lie algebra captures the local structure of a Lie group.` },

    'generator': { term: 'Generator', cat: LIE,
      short: R`A basis element of the Lie algebra, from which finite transformations are obtained by exponentiation. Physicists use Hermitian generators $T^a$ with $U=\exp(\ii\alpha^aT^a)$; mathematicians use the anti-Hermitian $X=\ii\alpha^aT^a$. A gauge theory has one gauge field per generator: 8 gluons for $\SU(3)$, $W^{1,2,3}$ for $\SU(2)$, $B$ for $\U(1)_Y$.`,
      long: R`Hermitian generators are natural in quantum mechanics: by Noether’s theorem the conserved charges represent the generators on the Hilbert space, and their eigenvalues are measurable quantum numbers. $J_3$ generates rotations about the $z$-axis and measures the angular momentum about that axis; the electric charge $Q=T^3+Y$ generates $\U(1)_{\rm em}$. This site normalises $\Tr(T^aT^b)=\tfrac12\delta^{ab}$ in the fundamental representation, so $T^a=\sigma^a/2$ for $\SU(2)$ and $t^a=\lambda^a/2$ for $\SU(3)$, with $[T^a,T^b]=\ii f^{abc}T^c$. Complex combinations such as $T^\pm=T^1\pm\ii T^2$ belong to the complexified algebra and act as ladder operators. Rescaling a $\U(1)$ generator can be compensated by rescaling its coupling, so only products such as $g'Y$ are meaningful.` },

    'killing-form': { term: 'Killing form', cat: LIE,
      short: R`The symmetric bilinear form $B(X,Y)=\Tr(\ad_X\ad_Y)$ on a Lie algebra. It is invariant, $B([Z,X],Y)+B(X,[Z,Y])=0$; by Cartan’s criterion it is non-degenerate exactly for semisimple algebras, and it is negative definite for compact semisimple ones. For $\su(N)$, $B(X,Y)=2N\Tr(XY)$.`,
      long: R`In the physicists’ basis $\Tr(T^a_{\rm adj}T^b_{\rm adj})=f^{acd}f^{bcd}=C_A\delta^{ab}$, so up to sign and normalisation the Killing form is the trace form of the Yang–Mills Lagrangian $-\tfrac12\Tr F_{\mu\nu}F^{\mu\nu}$. On a simple Lie algebra every invariant symmetric bilinear form is a multiple of the Killing form, so a simple gauge group has exactly one coupling constant. A $\uu(1)$ factor has vanishing Killing form and its invariant metric can be normalised freely, which is why $g'$ — and the normalisation of hypercharge — is an independent parameter. Positive-definite invariant inner products, needed for positive Yang–Mills energy, exist exactly on Lie algebras of compact groups. The Killing form also identifies $\h$ with $\h^*$, turning roots and weights into vectors with lengths and angles.` },

    'simple-lie-algebra': { term: 'Simple Lie algebra', cat: LIE,
      short: R`A non-abelian Lie algebra with no ideals (subspaces mapped into themselves by brackets with everything) other than $0$ and itself, so it cannot be split into smaller invariant pieces. The compact simple Lie algebras are classified (Cartan–Killing): $\su(n)$, $\so(n)$ ($n=3$ or $n\ge5$), $\mathfrak{sp}(n)$ and five exceptional ones. A simple gauge group has a single coupling.`,
      long: R`In the Killing–Cartan notation the classical families are $A_n=\su(n+1)$ ($n\ge1$), $B_n=\so(2n+1)$ ($n\ge2$), $C_n=\mathfrak{sp}(n)$ ($n\ge3$) and $D_n=\so(2n)$ ($n\ge4$; smaller $n$ repeat earlier cases or are not simple), joined by the exceptional $E_6$, $E_7$, $E_8$, $F_4$, $G_2$. $\su(2)=A_1$ and $\su(3)=A_2$ are simple; $\uu(1)$ is abelian and by convention not simple; $\su(2)\oplus\uu(1)$ is neither simple nor semisimple. This is the precise sense in which electroweak “unification” is partial: there are two couplings $g$ and $g'$, and the Weinberg angle $\tan\theta_W=g'/g$ is a free parameter. Grand unified theories embed the Standard Model algebra in a simple one such as $\su(5)$ or $\so(10)$, which fixes the ratio of the couplings at the unification scale and predicts $\sin^2\theta_W=\tfrac38$ there.` },

    'semisimple': { term: 'Semisimple Lie algebra', cat: LIE,
      short: R`A Lie algebra that is a direct sum of simple ones, e.g. $\su(3)\oplus\su(2)$; equivalently (Cartan’s criterion) one with a non-degenerate Killing form, or one with no non-zero abelian ideals. The Standard Model algebra $\su(3)\oplus\su(2)\oplus\uu(1)$ is not semisimple because of its $\uu(1)$ factor; it is reductive (semisimple plus abelian).` },

    'compact-group': { term: 'Compact group', cat: LIE,
      short: R`A topological group that is compact as a space (for matrix groups: closed and bounded), like $\U(n)$, $\SU(n)$ and $\SO(n)$. Compact groups carry a finite invariant (Haar) measure, so their finite-dimensional representations can be made unitary and split into irreducibles. Gauge algebras must be compact for the Yang–Mills energy to be positive; the Lorentz group is non-compact.` },

    'simply-connected': { term: 'Simply connected space', cat: LIE,
      short: R`A path-connected space in which every closed loop can be continuously shrunk to a point: $\pi_1=0$. $\SU(2)\cong S^3$ and $\SU(3)$ are simply connected; $\U(1)\cong S^1$ (with $\pi_1=\Z$) and $\SO(3)$ (with $\pi_1=\Z_2$) are not. For each Lie algebra there is exactly one simply connected Lie group, up to isomorphism.` },

    'double-cover': { term: 'Double cover', cat: LIE,
      short: R`A 2-to-1 covering map. The map $\SU(2)\to\SO(3)$, $U\mapsto R$ with $R_{ij}=\tfrac12\Tr(\sigma^iU\sigma^jU^\dagger)$, has kernel $\{\pm\one\}$: a rotation by $2\pi$ acts as $-\one$ on spinors, and only a rotation by $4\pi$ returns them to $\one$. Likewise $\SL(2,\C)\to\SO^+(1,3)$ — the origin of half-integer spin.` },

    'universal-cover': { term: 'Universal cover', cat: LIE,
      short: R`The simply connected covering group $\tilde G$ of a connected Lie group $G$; then $G\cong\tilde G/K$ with $K$ a discrete central subgroup isomorphic to $\pi_1(G)$. Examples: $\SU(2)$ covers $\SO(3)$ ($K=\Z_2$) and $\R$ covers $\U(1)$ ($K=\Z$). All connected groups with a given Lie algebra are quotients of the same universal cover.` },

    'hermitian': { term: 'Hermitian matrix', cat: LIE,
      short: R`A complex square matrix equal to its conjugate transpose, $H^\dagger=H$, i.e. $H_{ij}=\overline{H_{ji}}$. Hermitian matrices have real eigenvalues and an orthonormal basis of eigenvectors, which is why quantum observables are Hermitian. Physicists’ generators are Hermitian, and then $e^{\ii\alpha H}$ is unitary for real $\alpha$.` },

    'unitary-matrix': { term: 'Unitary matrix', cat: LIE,
      short: R`A complex square matrix with $U^\dagger U=UU^\dagger=\one$. It preserves inner products, hence probabilities in quantum mechanics; its eigenvalues lie on the unit circle and $\abs{\det U}=1$. Every unitary matrix can be written as $U=e^{\ii H}$ with $H$ Hermitian.` },

    'trace': { term: 'Trace', cat: LIE,
      short: R`The sum of the diagonal entries, $\Tr A=\sum_iA_{ii}$, which equals the sum of the eigenvalues. It is cyclic, $\Tr(AB)=\Tr(BA)$, hence unchanged by $A\to UAU^{-1}$ — this makes $\Tr F_{\mu\nu}F^{\mu\nu}$ gauge invariant. Generators are normalised by $\Tr(T^aT^b)=\tfrac12\delta^{ab}$, and elements of $\su(n)$ are traceless.` },

    'determinant': { term: 'Determinant', cat: LIE,
      short: R`The number $\det A$, which for a real matrix is the factor by which it scales (oriented) volumes; $\det(AB)=\det A\,\det B$ and $\det A$ is the product of the eigenvalues, so $A$ is invertible exactly when $\det A\ne0$. “Special” groups such as $\SU(n)$ and $\SO(n)$ require $\det=1$; since $\det e^X=e^{\Tr X}$, their Lie algebras consist of traceless matrices.` },

    'eigenvalue': { term: 'Eigenvalue and eigenvector', cat: LIE,
      short: R`If $Av=\lambda v$ for a non-zero vector $v$, then $v$ is an eigenvector of $A$ and $\lambda$ its eigenvalue: $A$ merely rescales $v$. In quantum mechanics the possible outcomes of measuring an observable are the eigenvalues of its Hermitian operator; charges such as $T^3$ or $Q$ of a particle are eigenvalues of generators.` },

    'pauli-matrices': { term: 'Pauli matrices', cat: LIE,
      short: R`$\sigma^1=\begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}$, $\sigma^2=\begin{pmatrix}0 & -\ii\\ \ii & 0\end{pmatrix}$, $\sigma^3=\begin{pmatrix}1 & 0\\ 0 & -1\end{pmatrix}$: Hermitian and traceless, with $\sigma^a\sigma^b=\delta^{ab}\one+\ii\epsilon^{abc}\sigma^c$. The matrices $T^a=\sigma^a/2$ generate $\su(2)$ in the doublet representation — for spin, nuclear isospin and weak isospin alike.` },

    'gell-mann-matrices': { term: 'Gell-Mann matrices', cat: LIE,
      short: R`Eight traceless Hermitian $3\times3$ matrices $\lambda^1,\dots,\lambda^8$ generalising the Pauli matrices; $t^a=\lambda^a/2$ generate $\su(3)$ with $\Tr(t^at^b)=\tfrac12\delta^{ab}$. $\lambda^{1,2,3}$ contain the Pauli matrices in the upper-left block; $\lambda^3=\diag(1,-1,0)$ and $\lambda^8=\tfrac1{\sqrt3}\diag(1,1,-2)$ are diagonal and span the Cartan subalgebra.`,
      long: R`$\lambda^4,\lambda^5$ place $\sigma^1,\sigma^2$ in the $(1,3)$ block and $\lambda^6,\lambda^7$ in the $(2,3)$ block, giving three $\su(2)$ subalgebras (isospin, $V$-spin and $U$-spin in flavour language). They satisfy $\lambda^a\lambda^b=\tfrac23\delta^{ab}\one+(d^{abc}+\ii f^{abc})\lambda^c$, i.e. $[t^a,t^b]=\ii f^{abc}t^c$ and $\{\lambda^a,\lambda^b\}=\tfrac43\delta^{ab}\one+2d^{abc}\lambda^c$. The non-zero structure constants are, up to total antisymmetry, $f^{123}=1$; $f^{147}=f^{246}=f^{257}=f^{345}=\tfrac12$; $f^{156}=f^{367}=-\tfrac12$; $f^{458}=f^{678}=\tfrac{\sqrt3}2$. Gell-Mann introduced them for flavour $\SU(3)$ (1961–62); in QCD the same matrices act on the colour index of quark fields.` },

    'quaternions': { term: 'Quaternions', cat: LIE,
      short: R`The number system $\mathbb H$ of expressions $a+b\,\mathbf i+c\,\mathbf j+d\,\mathbf k$ with $\mathbf i^2=\mathbf j^2=\mathbf k^2=\mathbf i\mathbf j\mathbf k=-1$ (W. R. Hamilton, 1843); multiplication is not commutative. Unit quaternions form the 3-sphere and a group isomorphic to $\SU(2)$, via $\mathbf i,\mathbf j,\mathbf k\mapsto-\ii\sigma^1,-\ii\sigma^2,-\ii\sigma^3$ — hence $\SU(2)\cong S^3$.` },

    'levi-civita': { term: 'Levi-Civita symbol', cat: LIE,
      short: R`$\epsilon^{abc}$ equals $+1$ for even permutations of $(1,2,3)$, $-1$ for odd ones and $0$ if an index repeats, so $\epsilon^{123}=+1$. It gives cross products, $(\boldsymbol u\times\boldsymbol v)^a=\epsilon^{abc}u^bv^c$, and the structure constants of $\su(2)$. The four-index $\epsilon^{\mu\nu\rho\sigma}$ defines dual field strengths; books differ on the sign of $\epsilon^{0123}$.` },

    /* ---------------------------------------------------------- Representation theory */

    'representation': { term: 'Representation', cat: REP,
      short: R`A homomorphism $\rho:G\to\GL(V)$: each group element acts as an invertible matrix on a vector space $V$, with $\rho(gh)=\rho(g)\rho(h)$. Fields of a given type are vectors in a representation of the symmetry group. For a Lie algebra, a representation is a linear map with $\rho([X,Y])=[\rho(X),\rho(Y)]$.`,
      long: R`One group can act in many ways: $\SU(2)_L$ acts on doublets (left-handed quarks and leptons, the Higgs field), on the triplet of $W$ fields (the adjoint) and trivially on singlets (right-handed fermions). Two representations are equivalent if $\rho'(g)=S\rho(g)S^{-1}$ for one fixed invertible $S$. Quantum mechanics needs unitary representations on the Hilbert space — projective ones are allowed, which is how spin-½ enters for rotations. For a compact group every finite-dimensional representation is unitary for a suitable inner product and is a direct sum of irreducible ones. The particle content of the Standard Model is a choice of representations of $\SU(3)\times\SU(2)\times\U(1)$: the label $(\rep3,\rep2)_{1/6}$ means colour triplet, weak doublet, hypercharge $\tfrac16$. Differentiating a group representation gives a Lie-algebra representation.` },

    'irreducible-representation': { term: 'Irreducible representation (irrep)', cat: REP,
      short: R`A representation with no invariant subspaces other than $\{0\}$ and the whole space, so it cannot be decomposed further. Irreps are the elementary building blocks — for compact groups every finite-dimensional representation is a direct sum of irreps — and elementary particles are classified by them: spin, weak isospin, colour.`,
      long: R`The irreps of $\SU(2)$ are labelled by a spin $j=0,\tfrac12,1,\dots$ and have dimension $2j+1$. Those of $\SU(3)$ are labelled by Dynkin labels $(p,q)$ and have dimension $\tfrac12(p+1)(q+1)(p+q+2)$: $\rep1,\rep3,\crep3,\rep6,\crep6,\rep8,\rep{10},\dots$ Those of $\U(1)$ are one-dimensional, $e^{\ii\alpha}\mapsto e^{\ii n\alpha}$ with integer $n$ — the origin of charge quantisation for a compact $\U(1)$. Highest-weight theory classifies the irreps of compact Lie groups, and Schur’s lemma makes Casimir operators act on them as numbers. In Wigner’s classification one-particle states form irreps of the Poincaré group, labelled by mass and spin; internal quantum numbers label irreps of the internal symmetry groups.` },

    'fundamental-representation': { term: 'Fundamental (defining) representation', cat: REP,
      short: R`The representation by the very matrices that define the group: $\SU(N)$ acting on $\C^N$ by matrix multiplication, denoted $\rep N$. Quarks are in the $\rep3$ of colour $\SU(3)$; left-handed fermion doublets and the Higgs field are in the $\rep2$ of $\SU(2)$. (Mathematicians sometimes reserve “fundamental” for the irreps whose highest weights are fundamental weights.)` },

    'adjoint-representation': { term: 'Adjoint representation', cat: REP,
      short: R`The action of a group on its own Lie algebra, $\Ad_gX=gXg^{-1}$, with infinitesimal form $\ad_XY=[X,Y]$; its dimension equals that of the group. In a basis, $(T^a_{\rm adj})_{bc}=-\ii f^{abc}$. Gauge bosons transform in the adjoint: the $\rep8$ of $\SU(3)$ (gluons) and the triplet of $\SU(2)$ ($W^{1,2,3}$).`,
      long: R`For $\su(2)$ the adjoint is the spin-1 triplet — vectors of $\R^3$ rotated by $\SO(3)$, which is why $\SO(3)=\SU(2)/\Z_2$ is the image of the adjoint map. For $\su(3)$ it is the octet, whose weights are the six roots and two zero weights (the two Cartan generators). The adjoint is a real representation, and the centre acts trivially on it (triality 0). Its quadratic Casimir $C_A=N$ for $\SU(N)$ measures how strongly the gauge bosons couple to each other and enters the beta function through the term $\tfrac{11}{3}C_A$. The gauge potential transforms in the adjoint up to an inhomogeneous term, $A_\mu\to UA_\mu U^{-1}-\tfrac{\ii}{g}(\partial_\mu U)U^{-1}$, while the field strength transforms homogeneously, $F_{\mu\nu}\to UF_{\mu\nu}U^{-1}$.` },

    'conjugate-representation': { term: 'Conjugate representation', cat: REP,
      short: R`Given $\rho$, the representation $\bar\rho(g)=\overline{\rho(g)}$ by complex-conjugate matrices; its generators are $-(T^a)^*$ and its weights are the negatives of those of $\rho$. Antiparticles transform in the conjugate of their particles’ representation: antiquarks in $\crep3$. For $\SU(2)$, $\crep2\cong\rep2$ (pseudoreal); for $\SU(3)$, $\crep3\not\cong\rep3$ (complex).` },

    'singlet': { term: 'Singlet', cat: REP,
      short: R`The one-dimensional trivial representation: every group element acts as $1$, so a singlet does not transform at all. Right-handed fermions are $\SU(2)_L$ singlets; hadrons are colour singlets; the antisymmetric spin state $(\uparrow\downarrow-\downarrow\uparrow)/\sqrt2$ is the singlet in $\tfrac12\otimes\tfrac12$. Every term of a gauge-invariant Lagrangian is a singlet.` },

    'doublet': { term: 'Doublet', cat: REP,
      short: R`A two-dimensional irreducible representation, above all the spin-½ representation $\rep2$ of $\SU(2)$, with $T^a=\sigma^a/2$ and $T^3=\pm\tfrac12$. Examples: $(u_L,d_L)$, $(\nu_L,e_L)$ and the Higgs field $(\phi^+,\phi^0)$ under weak isospin; the proton and neutron under nuclear isospin.` },

    'triplet': { term: 'Triplet', cat: REP,
      short: R`A three-dimensional irrep. For $\SU(2)$ it is spin 1, with $T^3=1,0,-1$: the adjoint, carried by $W^1,W^2,W^3$, and the symmetric states of two spin-½ particles. For $\SU(3)$ there are two inequivalent triplets, $\rep3$ (quarks) and $\crep3$ (antiquarks).` },

    'octet': { term: 'Octet', cat: REP,
      short: R`The eight-dimensional adjoint representation $\rep8$ of $\SU(3)$, with Dynkin labels $(1,1)$. Gluons form a colour octet; under flavour $\SU(3)$ the lightest baryons ($N,\Lambda,\Sigma,\Xi$) and the pseudoscalar mesons ($\pi,K,\eta$) form octets — Gell-Mann’s Eightfold Way. It appears in $\rep3\otimes\crep3=\rep8\oplus\rep1$.` },

    'tensor-product': { term: 'Tensor product of representations', cat: REP,
      short: R`If $G$ acts on $V$ and $W$, it acts on $V\otimes W$ by $g(v\otimes w)=gv\otimes gw$; generators act as $T\otimes\one+\one\otimes T$, so weights (charges) add. Tensor products describe composite systems: $\tfrac12\otimes\tfrac12=0\oplus1$, $\rep3\otimes\crep3=\rep8\oplus\rep1$, $\rep3\otimes\rep3\otimes\rep3=\rep{10}\oplus\rep8\oplus\rep8\oplus\rep1$.`,
      long: R`Decomposing tensor products into irreps (the Clebsch–Gordan series) is the central computation of representation theory in physics; dimensions and characters multiply. A Lagrangian term built from several fields is gauge invariant only if the tensor product of their representations contains a singlet and the term selects it. The Yukawa term $\bar Q_L\Phi d_R$ works because $\crep3\otimes\rep3\ni\rep1$ for colour, $\crep2\otimes\rep2\ni\rep1$ for $\SU(2)$, and the hypercharges add up to $-\tfrac16+\tfrac12-\tfrac13=0$. Likewise hadrons are the colour singlets contained in products of $\rep3$s and $\crep3$s. With the direct sum as addition, the tensor product makes the isomorphism classes of representations a semiring; admitting formal differences gives the representation ring $R(G)$.` },

    'direct-sum': { term: 'Direct sum', cat: REP,
      short: R`$V\oplus W$ is the space of pairs $(v,w)$, on which a group acts block-diagonally, $(\rho\oplus\sigma)(g)=\begin{pmatrix}\rho(g) & 0\\ 0 & \sigma(g)\end{pmatrix}$. Every finite-dimensional representation of a compact group is a direct sum of irreps. Lie algebras can be added too: the Standard Model’s is $\su(3)\oplus\su(2)\oplus\uu(1)$.` },

    'schurs-lemma': { term: 'Schur’s lemma', cat: REP,
      short: R`A linear map between two irreducible representations that commutes with the group action is either zero or an isomorphism; over $\C$, a map commuting with an irrep is a multiple of the identity. Consequences: Casimir operators act as numbers on irreps, and symmetry-allowed couplings between multiplets are fixed up to overall constants.` },

    'casimir': { term: 'Casimir operator', cat: REP,
      short: R`An operator built from generators that commutes with all of them, such as the quadratic Casimir $C_2=T^aT^a$. By Schur’s lemma it is a number on each irrep: $j(j+1)$ for spin $j$ of $\SU(2)$; $C_F=\tfrac43$ on the quark triplet and $C_A=3$ on the gluon octet of $\SU(3)$. Casimirs set colour factors and beta-function coefficients.`,
      long: R`For $\SU(N)$ with $\Tr(T^aT^b)=\tfrac12\delta^{ab}$: $C_F=(N^2-1)/(2N)$ in the fundamental and $C_A=N$ in the adjoint; for the $\SU(3)$ irrep with Dynkin labels $(p,q)$, $C_2=\tfrac13(p^2+q^2+pq+3p+3q)$. The Dynkin index $T(R)$, defined by $\Tr_R(T^aT^b)=T(R)\delta^{ab}$, satisfies $T(R)\dim G=C_2(R)\dim R$; in the fundamental $T_F=\tfrac12$. Physical roles: one-gluon exchange in a colour-singlet quark–antiquark pair gives the potential $-C_F\alpha_s/r$; the one-loop QCD coefficient is $\beta_0=\tfrac{11}{3}C_A-\tfrac43T_Fn_f$; for rotations the Casimir $\boldsymbol J^2$ is the total angular momentum. Higher Casimirs exist too (a cubic one for $\su(3)$); a semisimple algebra has as many independent Casimirs as its rank. Named after Hendrik Casimir.` },

    'cartan-subalgebra': { term: 'Cartan subalgebra', cat: REP,
      short: R`A maximal set of commuting, simultaneously diagonalisable generators. For $\su(2)$ it is spanned by $T^3$; for $\su(3)$ by $T^3$ and $T^8$. The simultaneous eigenvalues of these generators on a state are its weights — the charges that can be measured together.`,
      long: R`For a compact Lie algebra a Cartan subalgebra is a maximal abelian subalgebra $\h$, the Lie algebra of a maximal torus. All of them are conjugate under the group, so the choice is a convention — physicists take the diagonal generators. Its dimension is the rank. In the complexification $\h$ acts diagonalisably in the adjoint representation, which produces the root decomposition $\g_\C=\h_\C\oplus\bigoplus_\alpha\g_\alpha$. In the electroweak theory the Cartan subalgebra of $\su(2)\oplus\uu(1)$ is spanned by $T^3$ and $Y$: the photon’s generator $Q=T^3+Y$ is a line in it, and the $Z$ couples to $T^3-\sin^2\theta_W\,Q$. In QCD the two Cartan generators correspond to the two gluons with zero colour charges (zero weight), such as $(r\bar r-g\bar g)/\sqrt2$; they are members of the octet, not colour singlets.` },

    'rank': { term: 'Rank of a Lie algebra', cat: REP,
      short: R`The dimension of a Cartan subalgebra: the largest number of mutually commuting generators, i.e. of charges measurable simultaneously. $\rank\su(n)=n-1$: $\su(2)$ has rank 1 ($T^3$), $\su(3)$ rank 2 ($T^3,T^8$), and the Standard Model algebra rank $2+1+1=4$. Weight diagrams of a rank-$r$ algebra live in $\R^r$.` },

    'weight': { term: 'Weight', cat: REP,
      short: R`The list $\mu=(\mu_1,\dots,\mu_r)$ of eigenvalues of the Cartan generators $H_i$ on a common eigenvector, $H_i\lvert\mu\rangle=\mu_i\lvert\mu\rangle$. Weights are the additive charges of a state: $T^3=\pm\tfrac12$ in an $\SU(2)$ doublet; in the $(T^3,T^8)$ basis the three quark colours have weights $(\pm\tfrac12,\tfrac1{2\sqrt3})$ and $(0,-\tfrac1{\sqrt3})$.`,
      long: R`Intrinsically a weight is a linear form $\mu\in\h^*$ with $H\lvert\mu\rangle=\mu(H)\lvert\mu\rangle$ for all $H\in\h$. The weights of a representation, counted with multiplicity, determine it up to equivalence. They add under tensor products and change sign under conjugation, and the weights of an irrep differ from one another by sums of roots. Weights of finite-dimensional representations lie on the weight lattice, spanned by the fundamental weights $\omega_i$, defined by $2(\omega_i,\alpha_j)/(\alpha_j,\alpha_j)=\delta_{ij}$. In physics every additive conserved charge — electric charge, $T^3$, hypercharge, the colour charges — is a weight; the electric charge of a state is its weight evaluated on the generator $Q$.` },

    'highest-weight': { term: 'Highest weight', cat: REP,
      short: R`The largest weight $\Lambda$ of an irrep in a chosen ordering; its state is annihilated by all raising operators. Theorem of the highest weight: the finite-dimensional irreps of a compact semisimple Lie algebra correspond one-to-one to dominant integral weights. For $\su(2)$, $\Lambda=j$; for $\su(3)$, $\Lambda=p\,\omega_1+q\,\omega_2$.`,
      long: R`The irrep is generated from the highest-weight vector $\lvert\Lambda\rangle$ by repeated lowering. For $\su(2)$: $J_+\lvert j,j\rangle=0$ and $\lvert j,m\rangle\propto J_-^{\,j-m}\lvert j,j\rangle$ for $m=j,j-1,\dots,-j$. The highest weight determines everything: the dimension (Weyl’s dimension formula; for $\su(3)$, $\tfrac12(p+1)(q+1)(p+q+2)$), the quadratic Casimir $C_2=(\Lambda,\Lambda+2\delta)$ with $\delta$ half the sum of the positive roots (in the normalisation $\Tr(T^aT^b)=\tfrac12\delta^{ab}$), and the character. Tensor products are decomposed by “peeling off” highest weights: the highest weight of $V\otimes W$ is $\Lambda_V+\Lambda_W$, which gives the largest irrep in the product, and one repeats with what remains. Physicists name $\SU(3)$ irreps by their dimension ($\rep3,\rep8,\rep{10}$), mathematicians by $(p,q)$.` },

    'weight-diagram': { term: 'Weight diagram', cat: REP,
      short: R`A plot of all weights of a representation as points in $\R^r$ ($r$ = rank), with multiplicities. For $\SU(2)$, spin $j$ gives $2j+1$ evenly spaced points $m=-j,\dots,j$; $\SU(3)$ gives planar patterns: a triangle for $\rep3$, a hexagon with a doubly occupied centre for $\rep8$, a large triangle for $\rep{10}$. Roots connect the points.` },

    'root': { term: 'Root', cat: REP,
      short: R`A non-zero weight of the adjoint representation: $\alpha$ with $[H_i,E_\alpha]=\alpha_iE_\alpha$ for every Cartan generator $H_i$. The root vectors $E_\alpha$ are ladder operators that shift weights by $\alpha$. $\su(2)$ has roots $\pm1$; $\su(3)$ has six, $(\pm1,0)$ and $(\pm\tfrac12,\pm\tfrac{\sqrt3}2)$, at the corners of a regular hexagon.`,
      long: R`The complexified Lie algebra decomposes as $\h_\C\oplus\bigoplus_{\alpha\in\Phi}\g_\alpha$, each root space $\g_\alpha$ being one-dimensional. The roots form a <em>root system</em>: a finite spanning set, closed under the reflections $s_\alpha$, with $2(\alpha,\beta)/(\alpha,\alpha)\in\Z$; root systems are classified by Dynkin diagrams. A generic half-space divides them into positive and negative roots, and the simple roots form a basis. Physically, roots are the charges carried by the gauge bosons themselves: $W^\pm$ carry $T^3=\pm1$, the roots of $\su(2)$; the six off-diagonal gluons ($r\bar g$, $g\bar b$, $r\bar b$ and their conjugates) carry the six roots of $\su(3)$, while the two Cartan gluons carry zero weight. That gauge bosons carry charge is the hallmark of a non-abelian theory.` },

    'simple-root': { term: 'Simple root', cat: REP,
      short: R`A positive root that cannot be written as the sum of two positive roots. Simple roots form a basis of the space spanned by the roots, and every root is an integer combination of them with coefficients all $\ge0$ or all $\le0$. For $\su(3)$ this site uses $\alpha_1=(1,0)$ and $\alpha_2=(-\tfrac12,\tfrac{\sqrt3}2)$, at $120^\circ$ to each other.` },

    'ladder-operators': { term: 'Ladder (raising and lowering) operators', cat: REP,
      short: R`Combinations of generators that raise or lower weights. For $\su(2)$, $J_\pm=J_1\pm\ii J_2$ obey $[J_3,J_\pm]=\pm J_\pm$ and $[J_+,J_-]=2J_3$, so they change $m$ by $\pm1$. In general the root vectors $E_\alpha$ shift weights by roots. In the electroweak theory $T^\pm=T^1\pm\ii T^2$ accompany $W^\pm$ and turn $e_L$ into $\nu_L$ and back.` },

    'cartan-matrix': { term: 'Cartan matrix', cat: REP,
      short: R`The integer matrix $A_{ij}=2(\alpha_i,\alpha_j)/(\alpha_j,\alpha_j)$ built from the simple roots (some books use the transpose). Its diagonal entries are $2$, the others $0$, $-1$, $-2$ or $-3$, and it determines the Lie algebra up to isomorphism (Serre’s theorem). For $\su(3)$: $A=\begin{pmatrix}2 & -1\\ -1 & 2\end{pmatrix}$.` },

    'dynkin-diagram': { term: 'Dynkin diagram', cat: REP,
      short: R`A graph encoding the Cartan matrix: one node per simple root, nodes joined by $A_{ij}A_{ji}$ lines (0 to 3), with an arrow towards the shorter root when lengths differ. Connected diagrams classify the simple Lie algebras: $A_n,B_n,C_n,D_n,E_6,E_7,E_8,F_4,G_2$. $\su(2)$ is $A_1$ (one node); $\su(3)$ is $A_2$ (two nodes joined by one line).` },

    'dynkin-labels': { term: 'Dynkin labels', cat: REP,
      short: R`The coordinates of a weight in the basis of fundamental weights, $a_i=2(\Lambda,\alpha_i)/(\alpha_i,\alpha_i)$ — integers for weights of representations. Irreps are labelled by the Dynkin labels of their highest weight: $(2j)$ for spin $j$ of $\SU(2)$; $(p,q)$ for $\SU(3)$, with $\rep3=(1,0)$, $\crep3=(0,1)$, $\rep8=(1,1)$, $\rep{10}=(3,0)$ and $\dim=\tfrac12(p+1)(q+1)(p+q+2)$.` },

    'weyl-group': { term: 'Weyl group', cat: REP,
      short: R`The finite group generated by the reflections $s_\alpha(\mu)=\mu-\frac{2(\mu,\alpha)}{(\alpha,\alpha)}\alpha$ in the hyperplanes orthogonal to the roots. It permutes the weights of every representation, preserving multiplicities — the symmetry of weight diagrams. For $\su(2)$ it is $\Z_2$ ($m\to-m$); for $\su(3)$ it is $S_3$, of order 6, permuting the three colours.`,
      long: R`For a compact connected group $W=N(T)/T$, the normaliser of a maximal torus modulo the torus: Weyl reflections are realised by group elements, which is why weights related by $W$ are physically equivalent — which colour is called “red” is a convention. The reflecting hyperplanes cut weight space into Weyl chambers; the closed dominant chamber contains exactly one weight of each Weyl orbit, and the highest weight of an irrep lies there. Weyl’s character formula writes characters as alternating sums over $W$: $\chi_\Lambda=\sum_{w\in W}\varepsilon(w)e^{w(\Lambda+\delta)}\big/\sum_{w\in W}\varepsilon(w)e^{w\delta}$, with $\varepsilon(w)=\det w=\pm1$ and $\delta$ half the sum of the positive roots. For $\SU(N)$, $W\cong S_N$ permutes the entries of diagonal matrices.` },

    'clebsch-gordan': { term: 'Clebsch–Gordan decomposition', cat: REP,
      short: R`The decomposition of a tensor product of irreps into a direct sum of irreps, together with the coefficients relating the two bases. For $\SU(2)$: $j_1\otimes j_2=\bigoplus_{j=\abs{j_1-j_2}}^{j_1+j_2}j$, e.g. $\tfrac12\otimes\tfrac12=0\oplus1$. For $\SU(3)$: $\rep3\otimes\rep3=\rep6\oplus\crep3$ and $\rep8\otimes\rep8=\rep{27}\oplus\rep{10}\oplus\crep{10}\oplus\rep8\oplus\rep8\oplus\rep1$.` },

    'young-tableau': { term: 'Young tableau', cat: REP,
      short: R`A diagram of left-justified rows of boxes of non-increasing length (strictly, a Young diagram) encoding an $\SU(N)$ irrep through the symmetry of tensor indices: rows symmetrised, columns antisymmetrised. For $\SU(3)$, rows of lengths $\ell_1\ge\ell_2$ give $(p,q)=(\ell_1-\ell_2,\ell_2)$: one box is $\rep3$, a column of two is $\crep3$. Products follow the Littlewood–Richardson rule.` },

    'triality': { term: 'Triality', cat: REP,
      short: R`For an $\SU(3)$ irrep with Dynkin labels $(p,q)$, the number $(p-q)\bmod3$; it records how the centre acts: $e^{2\pi\ii/3}\one$ acts as $e^{2\pi\ii(p-q)/3}$. Quarks have triality 1, antiquarks 2, gluons 0. A colour singlet needs total triality 0: quarks minus antiquarks must be a multiple of 3 ($q\bar q$, $qqq$, $qq\bar q\bar q$, …).` },

    'pseudoreal': { term: 'Pseudoreal representation', cat: REP,
      short: R`A representation equivalent to its complex conjugate only through an antisymmetric matrix, so no basis makes it real. The $\SU(2)$ doublet is pseudoreal: $\sigma^2U^*\sigma^2=U$ for every $U\in\SU(2)$. Hence $\tilde\Phi=\ii\sigma^2\Phi^*$ is again an $\SU(2)$ doublet (with hypercharge $-\tfrac12$), which lets the Higgs field give mass to up-type quarks too.`,
      long: R`Irreps of compact groups fall into three classes (Frobenius–Schur). <em>Real</em>: an invariant symmetric bilinear form exists — the adjoint, the vector of $\SO(n)$. <em>Pseudoreal</em> (quaternionic): an invariant antisymmetric form exists — the half-integer-spin irreps of $\SU(2)$, the fundamental of $\mathfrak{sp}(n)$. <em>Complex</em>: not equivalent to the conjugate — the $\rep3$ of $\SU(3)$. The Frobenius–Schur indicator $\int_G\chi(g^2)\,\dd g$ equals $+1$, $-1$ or $0$ respectively. For the doublet the invariant form is $\epsilon_{ij}$, giving the singlet $\epsilon_{ij}\psi^i\chi^j$ in $\rep2\otimes\rep2$. Physics: Weyl fermions in a real representation always admit gauge-invariant mass terms, so a chiral gauge theory needs a representation that is not real — complex, or containing some pseudoreal irrep an odd number of times; the Standard Model’s matter content is complex. An odd number of pseudoreal $\SU(2)$ doublets would suffer from Witten’s global anomaly.` },

    'character': { term: 'Character of a representation', cat: REP,
      short: R`The function $\chi_\rho(g)=\Tr\rho(g)$. It is constant on conjugacy classes, $\chi_{\rho\oplus\sigma}=\chi_\rho+\chi_\sigma$ and $\chi_{\rho\otimes\sigma}=\chi_\rho\chi_\sigma$; for compact groups the characters of irreps are orthonormal, so characters identify representations. For spin $j$ of $\SU(2)$ at rotation angle $\theta$: $\chi_j(\theta)=\sin\big((j+\tfrac12)\theta\big)/\sin(\theta/2)$.` },

    /* ------------------------------------------------------------ Geometry & topology */

    'manifold': { term: 'Manifold', cat: GEO,
      short: R`A space that looks locally like $\R^n$ — it can be covered by overlapping coordinate charts related by smooth maps — but may be curved or twisted globally. Examples: spacetime, the sphere $S^2$, the group $\SU(2)\cong S^3$, the circle $\U(1)$. Lie groups, vacuum manifolds and the base spaces of gauge bundles are manifolds.` },

    'tangent-space': { term: 'Tangent space', cat: GEO,
      short: R`At a point $p$ of a manifold $M$, the vector space $T_pM$ of velocity vectors $\dot\gamma(0)$ of curves through $p$ — equivalently, of directional derivatives at $p$. It has the same dimension as $M$. The Lie algebra of a Lie group is its tangent space at the identity, $\g=T_eG$.` },

    'differential-form': { term: 'Differential form', cat: GEO,
      short: R`An antisymmetric tensor field that can be integrated over curves, surfaces or volumes: a $k$-form is $\omega=\tfrac1{k!}\omega_{\mu_1\dots\mu_k}\dd x^{\mu_1}\wedge\dots\wedge\dd x^{\mu_k}$. The gauge potential is a 1-form $A=A_\mu\dd x^\mu$ and the field strength a 2-form $F=\tfrac12F_{\mu\nu}\dd x^\mu\wedge\dd x^\nu$; in electromagnetism $F=\dd A$, and $\dd F=0$ is half of Maxwell’s equations.` },

    'fiber-bundle': { term: 'Fibre bundle', cat: GEO,
      short: R`A space $E$ with a projection $\pi:E\to M$ onto a base manifold such that each fibre $\pi^{-1}(x)$ is a copy of a fixed space $F$ and $E$ looks locally like $M\times F$, though it may be twisted globally — like a Möbius strip over a circle. Gauge fields and charged matter fields live on bundles over spacetime.`,
      long: R`The twisting is encoded in transition functions $g_{ij}:U_i\cap U_j\to G$ on overlaps of coordinate patches, obeying $g_{ij}g_{jk}=g_{ik}$; $G$ is the structure group, and the trivial bundle is $M\times F$. Examples: the Möbius strip (fibre an interval, structure group $\Z_2$); the Hopf fibration $S^3\to S^2$ (fibre $S^1$); the tangent bundle of $S^2$, non-trivial by the hairy-ball theorem. Over the contractible spacetime $\R^4$ every bundle is trivial, so topology enters through boundary conditions, compactification ($S^4$ for instantons) or excised regions (the sphere around a magnetic monopole). Wu and Yang’s dictionary (1975): gauge potential = connection, field strength = curvature, phase factor = parallel transport, and the “gauge type” of a theory = a principal bundle.` },

    'principal-bundle': { term: 'Principal bundle', cat: GEO,
      short: R`A fibre bundle $P\to M$ whose fibres are copies of a Lie group $G$, with $G$ acting on $P$ from the right, freely and transitively on each fibre. A local section is a choice of gauge, and changing it is a gauge transformation. In gauge theory the gauge field is a connection on a principal $G$-bundle over spacetime.`,
      long: R`Concretely, $P$ is specified by an open cover $\{U_i\}$ of $M$ and transition functions $g_{ij}:U_i\cap U_j\to G$ with $g_{ij}g_{jk}=g_{ik}$. A connection is a $\g$-valued 1-form $\omega$ on $P$, equivariant under $G$ and reproducing the generators on vertical vectors; pulled back along a local section it becomes the gauge potential, $-\ii gA_\mu\dd x^\mu$ in our conventions. Matter fields are sections of associated vector bundles $P\times_GV$, and the group of gauge transformations is the group of bundle automorphisms that cover the identity on $M$. Non-trivial bundles carry physics: $\U(1)$ bundles over $S^2$ are classified by the first Chern number $c_1\in\Z$ (Dirac monopoles and charge quantisation), $\SU(2)$ bundles over $S^4$ by $c_2\in\Z$ (instantons).` },

    'associated-bundle': { term: 'Associated vector bundle', cat: GEO,
      short: R`The vector bundle $P\times_GV=(P\times V)/G$ built from a principal $G$-bundle $P$ and a representation $\rho:G\to\GL(V)$; its fibres are copies of $V$, glued by the matrices $\rho(g_{ij})$. Matter fields are sections of associated bundles: a quark field of one with fibre $\C^3$ (the colour $\rep3$), the Higgs field of one with fibre $\C^2$.` },

    'section': { term: 'Section of a bundle', cat: GEO,
      short: R`A map $s:M\to E$ that picks one point in each fibre, $\pi\circ s=\mathrm{id}_M$ — the geometric meaning of a field. Sections of associated vector bundles are matter fields; a local section of a principal bundle is a choice of gauge. A principal bundle admits a global section exactly when it is trivial.` },

    'connection': { term: 'Connection', cat: GEO,
      short: R`A rule for comparing fibres at neighbouring points, needed to differentiate and parallel-transport fields independently of local gauge choices. Locally it is a Lie-algebra-valued 1-form: the gauge potential $A_\mu=A^a_\mu T^a$ in the covariant derivative $D_\mu=\partial_\mu-\ii gA_\mu$. Gauge fields are connections; field strengths are their curvatures.`,
      long: R`On a principal $G$-bundle $P$ a connection is a $G$-invariant choice of “horizontal” subspaces complementary to the fibre directions, equivalently a $\g$-valued 1-form $\omega$ with $R_g^*\omega=\Ad_{g^{-1}}\omega$ that reproduces the generators on vertical vectors. Local potentials on overlapping patches differ by gauge transformations, $A\to UAU^{-1}-\tfrac{\ii}{g}(\dd U)U^{-1}$. The difference of two connections is a 1-form with values in the adjoint bundle, so connections form an affine space; the gauge group acts on it, and physically distinct configurations are points of the quotient. The curvature $\Omega=\dd\omega+\tfrac12[\omega\wedge\omega]$ is the field strength, and the traces of its holonomies are the Wilson loops. The identification of gauge potentials with connections, known to some physicists since the 1960s and made widely familiar by Wu and Yang (1975), underlies the geometric picture of gauge theory used in the Prelude.` },

    'covariant-derivative': { term: 'Covariant derivative', cat: GEO,
      short: R`A derivative of a charged field that transforms like the field itself: if $\psi\to U(x)\psi$ then $D_\mu\psi\to U(x)D_\mu\psi$. On this site $D_\mu=\partial_\mu-\ii gA^a_\mu T^a$ (in QED, $\partial_\mu-\ii qA_\mu$). Replacing $\partial_\mu$ by $D_\mu$ makes a Lagrangian gauge invariant and dictates how matter couples to gauge bosons.`,
      long: R`In the electroweak theory $D_\mu=\partial_\mu-\ii gW^a_\mu T^a-\ii g'YB_\mu$, with $T^a$ and $Y$ taken in the representation of the field it acts on: for the lepton doublet $D_\mu L=(\partial_\mu-\ii gW^a_\mu\sigma^a/2+\tfrac{\ii}{2}g'B_\mu)L$, for the right-handed electron $D_\mu e_R=(\partial_\mu+\ii g'B_\mu)e_R$. Its commutator is the curvature, $[D_\mu,D_\nu]=-\ii gF_{\mu\nu}$. Geometrically it is the covariant derivative that a connection induces on an associated vector bundle, $\nabla=\dd+\rho_*(\omega)$. “Minimal coupling” — replacing $\partial_\mu$ by $D_\mu$ — fixes every gauge interaction of matter in terms of one coupling per simple or $\U(1)$ factor and the representation of the field, which is why gauge theories are so predictive.` },

    'parallel-transport': { term: 'Parallel transport', cat: GEO,
      short: R`Moving a field value along a curve while keeping it covariantly constant, $\dot x^\mu D_\mu\psi=0$. In a gauge theory transport along a path $C$ multiplies by the Wilson line $\Pexp\big(\ii g\int_CA_\mu\dd x^\mu\big)$. Around a closed loop the result may differ from the starting value — holonomy, the signature of curvature or of non-trivial topology.` },

    'holonomy': { term: 'Holonomy', cat: GEO,
      short: R`The group element produced by parallel transport around a closed loop, $\Pexp\big(\ii g\oint_CA\big)$. Gauge transformations conjugate it, so its trace is gauge invariant. Non-trivial holonomy reveals curvature enclosed by the loop or global topology — e.g. the Aharonov–Bohm phase $q\Phi_B$ (with $\hbar=1$) around a solenoid of flux $\Phi_B$, even where the field itself vanishes.` },

    'wilson-line': { term: 'Wilson line and Wilson loop', cat: GEO,
      short: R`The Wilson line $W(C)=\Pexp\big(\ii g\int_CA_\mu\dd x^\mu\big)$ is the parallel transporter along a path $C$; for a closed loop its trace, the Wilson loop $\Tr W(C)$, is gauge invariant. In pure Yang–Mills theory (no light quarks) an area law, $\langle W\rangle\sim e^{-\sigma\cdot\mathrm{Area}}$ for large loops, signals confinement; in real QCD string breaking eventually gives a perimeter law although quarks stay confined.`,
      long: R`For a path from $x$ to $y$, $W(C)\to U(y)\,W(C)\,U(x)^{-1}$, so $\bar\psi(y)W(C)\psi(x)$ is gauge invariant. For a rectangular $R\times T$ loop with $T\to\infty$, $\langle\Tr W\rangle\sim e^{-V(R)T}$, where $V(R)$ is the energy of a static quark–antiquark pair at separation $R$: the area law means a linear potential $V(R)\approx\sigma R$. With light dynamical quarks the flux tube breaks near $R\approx1.2\fm$ and $V(R)$ flattens, so the fundamental Wilson loop is no longer an order parameter; confinement then means that only colour singlets appear in the spectrum. Wilson (1974) built lattice gauge theory from such objects, with link variables $U_{x,\mu}\approx e^{\ii agA_\mu(x)}$ and the plaquette — the smallest Wilson loop — as the action density. The traces of all Wilson loops determine a connection up to gauge equivalence. In electromagnetism the Wilson loop is the Aharonov–Bohm phase factor.` },

    'curvature': { term: 'Curvature (field strength)', cat: GEO,
      short: R`The failure of parallel transport around small loops to return to the identity. For a connection $A$ it is the $\g$-valued 2-form $F=\dd A-\ii g\,A\wedge A$, in components $F_{\mu\nu}=\partial_\mu A_\nu-\partial_\nu A_\mu-\ii g[A_\mu,A_\nu]=\tfrac{\ii}{g}[D_\mu,D_\nu]$. Physically: electric and magnetic fields in QED, gluon field strengths in QCD.`,
      long: R`Around a small parallelogram spanned by $\delta a$ and $\delta b$ the holonomy is $\one+\ii gF_{\mu\nu}\delta a^\mu\delta b^\nu+\dots$: curvature is holonomy per unit area. Unlike the potential it transforms homogeneously, $F\to UFU^{-1}$ — invariant in the abelian case, merely covariant in the non-abelian case, so that only expressions such as $\Tr F_{\mu\nu}F^{\mu\nu}$ are gauge invariant. It satisfies the Bianchi identity $DF=0$. In the mathematicians’ conventions, with connection form $\omega=-\ii gA$, the curvature is $\Omega=\dd\omega+\omega\wedge\omega=-\ii gF$. Invariant polynomials in the curvature represent characteristic classes (Chern classes); their integrals are topological invariants of the bundle.` },

    'bianchi-identity': { term: 'Bianchi identity', cat: GEO,
      short: R`The identity $D_\lambda F_{\mu\nu}+D_\mu F_{\nu\lambda}+D_\nu F_{\lambda\mu}=0$, in forms $DF\equiv\dd F-\ii g(A\wedge F-F\wedge A)=0$, satisfied by every curvature; it follows from the Jacobi identity for covariant derivatives. In electromagnetism it is the pair of homogeneous Maxwell equations, $\nabla\cdot\boldsymbol B=0$ and Faraday’s law.` },

    'path-ordering': { term: 'Path ordering', cat: GEO,
      short: R`The prescription $\mathcal P$ that orders non-commuting matrices along a path, later points to the left: $\Pexp\big(\ii g\int_CA\big)=\lim_{N\to\infty}e^{\ii gA(x_N)\cdot\Delta x_N}\cdots e^{\ii gA(x_1)\cdot\Delta x_1}$. It is needed because non-abelian potentials at different points need not commute; the result solves the parallel-transport equation.` },

    'homotopy-group': { term: 'Homotopy group', cat: GEO,
      short: R`$\pi_n(X)$ classifies maps from the $n$-sphere into $X$ up to continuous deformation. $\pi_1$, the fundamental group, classifies loops: $\pi_1(\U(1))=\Z$ (the winding number), $\pi_1(\SO(3))=\Z_2$, $\pi_1(\SU(n))=0$. Further, $\pi_3(\SU(2))=\Z$ labels instantons and $\pi_4(\SU(2))=\Z_2$ underlies Witten’s anomaly; vortices and monopoles are classified similarly.` },

    'chern-class': { term: 'Chern class', cat: GEO,
      short: R`Characteristic classes of complex vector bundles, represented by polynomials in the curvature; their integrals (Chern numbers) are integer topological invariants. For a $\U(1)$ bundle on a sphere around a magnetic monopole, $c_1=\frac{q}{2\pi}\int_{S^2}F$ is an integer — Dirac’s charge quantisation. For $\SU(N)$ bundles over compactified Euclidean 4-space, $\frac{g^2}{8\pi^2}\int\Tr F\wedge F$ is (up to sign) the second Chern number: the instanton number.` },

    'hopf-fibration': { term: 'Hopf fibration', cat: GEO,
      short: R`The map $S^3\to S^2$ whose fibres are circles, exhibiting the 3-sphere as a non-trivial circle bundle over the 2-sphere. Viewing $S^3$ as the unit spinors $\psi\in\C^2$, it sends $\psi$ to its spin direction $\psi^\dagger\boldsymbol\sigma\psi$ on the Bloch sphere; the overall phase is the fibre. It is the Dirac-monopole bundle ($c_1=\pm1$) and generates $\pi_3(S^2)=\Z$.` },

    /* ------------------------------------------------------------------- Field theory */

    'natural-units': { term: 'Natural units', cat: FT,
      short: R`Units with $\hbar=c=1$, so that energy, mass, momentum, inverse length and inverse time share one unit, usually the GeV. Conversions use $\hbar c=0.1973\GeV\,\mathrm{fm}$, e.g. $1\GeV^{-1}\approx0.197\fm$. Charges are in Heaviside–Lorentz units, so the fine-structure constant is $\alpha=e^2/4\pi\approx1/137$.` },

    'metric-signature': { term: 'Metric signature', cat: FT,
      short: R`The sign pattern of the spacetime metric. This site uses the “mostly minus” metric $\eta=\diag(+1,-1,-1,-1)$, so a particle of mass $m$ has $p^2=E^2-\abs{\boldsymbol p}^2=m^2\gt0$. Many relativists and some field-theory texts (Weinberg, Srednicki) use $(-,+,+,+)$; then the signs of $p^2$, of Lagrangian terms and of propagators change.` },

    'field': { term: 'Field', cat: FT,
      short: R`A quantity defined at every point of spacetime — a number, vector, spinor or matrix-valued function $\phi(x)$. In quantum field theory fields become operators and particles are their quantised excitations: photons of the electromagnetic field, electrons of the Dirac field. Fields are classified by how they transform under the Lorentz and gauge groups.` },

    'lagrangian': { term: 'Lagrangian (density)', cat: FT,
      short: R`The function $\Lag(\phi,\partial_\mu\phi)$ whose spacetime integral is the action, $S=\int\dd^4x\,\Lag$; it encodes a field theory’s dynamics and interactions, and symmetries are easiest to impose on it. Example: the Dirac Lagrangian $\bar\psi(\ii\gamma^\mu\partial_\mu-m)\psi$. The Standard Model is defined by its Lagrangian together with its fields and their representations.`,
      long: R`It is the field-theory analogue of $L=T-V$: a local, Lorentz-invariant, real function of the fields and their first derivatives, required to be gauge invariant up to total derivatives. Terms are organised by mass dimension (in four dimensions $[\phi]=[A_\mu]=1$, $[\psi]=\tfrac32$ and $[\Lag]=4$); renormalisability allows only operators of dimension at most four. Schematically, the Standard Model Lagrangian is $-\tfrac14\sum F^a_{\mu\nu}F^{a\mu\nu}+\sum\bar\psi\,\ii\slashed D\psi+(D_\mu\Phi)^\dagger(D^\mu\Phi)-V(\Phi)+\Lag_{\rm Yukawa}$, plus the QCD $\theta$-term and, for quantisation, gauge-fixing and ghost terms. Symmetry fixes each piece up to a few constants: the gauge couplings, the Higgs parameters $\mu^2$ and $\lambda$, and the Yukawa matrices.` },

    'action': { term: 'Action', cat: FT,
      short: R`The integral $S=\int\dd^4x\,\Lag$ of the Lagrangian density over spacetime. Classical field configurations make $S$ stationary, which yields the Euler–Lagrange equations; in quantum theory every configuration contributes to the path integral with the weight $e^{\ii S/\hbar}$. In natural units $S$ is dimensionless.` },

    'euler-lagrange': { term: 'Euler–Lagrange equations', cat: FT,
      short: R`The field equations obtained from $\delta S=0$: $\partial_\mu\frac{\partial\Lag}{\partial(\partial_\mu\phi)}-\frac{\partial\Lag}{\partial\phi}=0$, one for each field. They give the Klein–Gordon equation for scalars, the Dirac equation for spinors, and Maxwell’s or the Yang–Mills equations for gauge fields.` },

    'noether-theorem': { term: 'Noether’s theorem', cat: FT,
      short: R`Every continuous symmetry of the action gives a conserved current: if $\phi\to\phi+\epsilon\,\Delta\phi$ changes $\Lag$ by at most a total derivative, then $\partial_\mu J^\mu=0$ on solutions and the charge $Q=\int\dd^3x\,J^0$ is constant in time. Time translations give energy, rotations angular momentum, phase rotations electric charge (Emmy Noether, 1918).`,
      long: R`Explicitly, if $\delta\Lag=\epsilon\,\partial_\mu K^\mu$, then $J^\mu=\frac{\partial\Lag}{\partial(\partial_\mu\phi)}\Delta\phi-K^\mu$. For a Dirac field and $\psi\to e^{\ii\alpha}\psi$ one finds $J^\mu\propto\bar\psi\gamma^\mu\psi$, the fermion-number current; a non-abelian global symmetry gives one current $J^{a\mu}$ per generator. In quantum theory the charges generate the symmetry on the Hilbert space, and currents obey Ward identities. Local (gauge) symmetries are subtler: Noether’s second theorem says they imply identities among the field equations — Gauss’s law becomes a constraint — rather than new conserved quantities, and the conserved electric charge belongs to the global part of the gauge group. A spontaneously broken symmetry still has a conserved current, but its charge does not annihilate the vacuum.` },

    'conserved-current': { term: 'Conserved current', cat: FT,
      short: R`A four-vector field $J^\mu=(\rho,\boldsymbol J)$ obeying the continuity equation $\partial_\mu J^\mu=0$, so that the charge $Q=\int\dd^3x\,J^0$ is constant in time: whatever leaves a region flows out through its boundary. Gauge fields couple to such currents, e.g. the photon to $J^\mu_{\rm em}=\sum_fQ_f\bar f\gamma^\mu f$.` },

    'global-symmetry': { term: 'Global symmetry', cat: FT,
      short: R`A transformation applied identically at every spacetime point (parameters independent of $x$) that leaves the action invariant, such as $\psi\to e^{\ii\alpha}\psi$ with constant $\alpha$. Continuous global symmetries give conserved charges (Noether) unless anomalous and, if spontaneously broken, massless Goldstone bosons. Examples: baryon number (conserved perturbatively; the electroweak anomaly violates it, leaving $B-L$); the approximate flavour and chiral symmetries of QCD.` },

    'gauge-symmetry': { term: 'Gauge (local) symmetry', cat: FT,
      short: R`Invariance under transformations whose parameters vary from point to point, $\psi(x)\to U(x)\psi(x)$. It requires gauge fields and covariant derivatives and dictates their interactions. Strictly it is a redundancy of the description rather than a symmetry of the physics: gauge-related configurations represent the same state, and only gauge-invariant quantities are observable.`,
      long: R`Global and gauge symmetries differ sharply. A global symmetry acts on physical states, yields selection rules and can break spontaneously, producing Goldstone bosons. Gauge transformations act trivially on the physical Hilbert space (Gauss’s law) and cannot break spontaneously (Elitzur’s theorem); the “breaking” of a gauge symmetry is a statement in a fixed gauge, whose invariant content is the Higgs mechanism — massive vector bosons and no Goldstone bosons. The gauge principle, promoting a global symmetry to a local one, accounts for the structure of the strong, weak and electromagnetic interactions (though not for the Yukawa and Higgs self-couplings); for the Standard Model the gauge group is $\SU(3)_c\times\SU(2)_L\times\U(1)_Y$. Transformations that do not tend to the identity at infinity, such as constant ones, remain physical: electric charge, for instance, is measured by the electric flux through a sphere at infinity.` },

    'gauge-transformation': { term: 'Gauge transformation', cat: FT,
      short: R`A local change of the internal frame: $\psi\to U(x)\psi$ and $A_\mu\to UA_\mu U^{-1}-\tfrac{\ii}{g}(\partial_\mu U)U^{-1}$ with $U(x)\in G$. In QED, with $U=e^{\ii q\alpha(x)}$: $\psi\to e^{\ii q\alpha}\psi$ and $A_\mu\to A_\mu+\partial_\mu\alpha$. Geometrically it is a change of local trivialisation, or a vertical automorphism, of the bundle.` },

    'gauge-field': { term: 'Gauge field', cat: FT,
      short: R`The field $A_\mu=A^a_\mu T^a$ that makes a local symmetry possible, with one component $A^a_\mu$ per generator; mathematically a connection. Its quanta are the gauge bosons, and its dynamics follow from the field strength. In the Standard Model: the gluon fields $A^a_\mu$ ($a=1,\dots,8$), $W^a_\mu$ ($a=1,2,3$) and $B_\mu$.` },

    'gauge-boson': { term: 'Gauge boson', cat: FT,
      short: R`A spin-1 particle that is the quantum of a gauge field and mediates the corresponding force: the photon (electromagnetism), the $W^\pm$ and $Z$ (weak force) and eight gluons (strong force). Unbroken gauge symmetry keeps gauge bosons massless; the $W$ and $Z$ acquire masses of $80.36$ and $91.19\GeV$ through the Higgs mechanism.` },

    'field-strength': { term: 'Field strength tensor', cat: FT,
      short: R`The gauge-covariant curvature of a gauge field: $F^a_{\mu\nu}=\partial_\mu A^a_\nu-\partial_\nu A^a_\mu+gf^{abc}A^b_\mu A^c_\nu$, i.e. $F_{\mu\nu}=\tfrac{\ii}{g}[D_\mu,D_\nu]$. In QED ($f^{abc}=0$) its components are the electric and magnetic fields. The quadratic term, absent in the abelian case, makes non-abelian gauge bosons interact with each other.` },

    'yang-mills': { term: 'Yang–Mills theory', cat: FT,
      short: R`A gauge theory with a non-abelian compact gauge group, introduced by Yang and Mills (1954) for $\SU(2)$. Its Lagrangian $\Lag=-\tfrac14F^a_{\mu\nu}F^{a\mu\nu}=-\tfrac12\Tr F_{\mu\nu}F^{\mu\nu}$ contains cubic and quartic self-interactions of the gauge bosons. QCD and the electroweak theory are Yang–Mills theories coupled to matter.`,
      long: R`The field equations $D_\mu F^{\mu\nu}\propto J^\nu$ are non-linear even without matter, because the gauge field carries charge. In form language the action is proportional to $\int\Tr F\wedge\star F$, which in Euclidean signature is the squared $L^2$-norm of the curvature. Milestones: Pauli’s objection that the quanta seemed to have to be massless; renormalisability, also with spontaneous symmetry breaking (’t Hooft; ’t Hooft and Veltman, 1971–72); asymptotic freedom (Gross and Wilczek; Politzer, 1973); instantons (1975). Pure Yang–Mills theory is believed to have a mass gap and to confine, as lattice simulations show, but a rigorous construction of four-dimensional quantum Yang–Mills theory with a mass gap is one of the Clay Millennium Prize problems.` },

    'spinor': { term: 'Spinor', cat: FT,
      short: R`An object that transforms under the double cover of the rotation or Lorentz group ($\SU(2)$ or $\SL(2,\C)$) in a way that does not reduce to ordinary vectors: a rotation by $2\pi$ multiplies it by $-1$. Electrons, quarks and neutrinos are described by spinor fields — two-component Weyl spinors or four-component Dirac spinors.` },

    'dirac-equation': { term: 'Dirac equation', cat: FT,
      short: R`The relativistic wave equation for spin-½ particles (Dirac, 1928), $(\ii\gamma^\mu\partial_\mu-m)\psi=0$, with $4\times4$ matrices obeying $\{\gamma^\mu,\gamma^\nu\}=2\eta^{\mu\nu}\one$. It implies $E^2=\abs{\boldsymbol p}^2+m^2$ and accounts for spin and the magnetic moment $g=2$; its negative-energy solutions led Dirac to predict the positron (1931), found by Anderson in 1932. Coupled to gauge fields it reads $(\ii\slashed D-m)\psi=0$.` },

    'weyl-spinor': { term: 'Weyl spinor', cat: FT,
      short: R`A two-component spinor transforming in one of the two inequivalent irreps $(\tfrac12,0)$ (left-handed) or $(0,\tfrac12)$ (right-handed) of $\SL(2,\C)$. A Dirac spinor is a pair of Weyl spinors, $\psi=\psi_L+\psi_R$ with $\psi_{L,R}=P_{L,R}\psi$. The Standard Model is a theory of Weyl fermions whose gauge charges depend on chirality.`,
      long: R`In the chiral basis $\gamma^\mu=\begin{pmatrix}0 & \sigma^\mu\\ \bar\sigma^\mu & 0\end{pmatrix}$ with $\sigma^\mu=(\one,\boldsymbol\sigma)$, $\bar\sigma^\mu=(\one,-\boldsymbol\sigma)$ and $\gamma^5=\diag(-\one,\one)$, a Dirac spinor is $(\psi_L,\psi_R)^T$, and massless Weyl fields obey $\ii\bar\sigma^\mu\partial_\mu\psi_L=0$ and $\ii\sigma^\mu\partial_\mu\psi_R=0$. The conjugate of a right-handed field is left-handed, so every Standard Model fermion can be written as a left-handed Weyl field: per generation $Q\,(\rep3,\rep2)_{1/6}$, $u^c\,(\crep3,\rep1)_{-2/3}$, $d^c\,(\crep3,\rep1)_{1/3}$, $L\,(\rep1,\rep2)_{-1/2}$, $e^c\,(\rep1,\rep1)_1$. A Dirac mass pairs a left-handed field with a right-handed one; a Majorana mass pairs a Weyl field with itself, so it needs a symmetric invariant bilinear form, i.e. a real representation of the gauge group (a gluino, or a fermion triplet with $Y=0$). Every Standard Model fermion sits in a complex representation and so cannot have one; a right-handed neutrino, a complete gauge singlet, can (and the mass violates lepton number).` },

    'chirality': { term: 'Chirality', cat: FT,
      short: R`The eigenvalue of $\gamma^5$ on a spinor: $\psi_L=P_L\psi$ with $P_L=\tfrac12(1-\gamma^5)$ has chirality $-1$, $\psi_R=P_R\psi$ with $P_R=\tfrac12(1+\gamma^5)$ has $+1$. Chirality is Lorentz invariant; for massless particles it coincides with the sign of the helicity (reversed for antiparticles). The weak force is chiral: only left-handed fermions feel $\SU(2)_L$.`,
      long: R`Chirality labels the Lorentz representation of a field, $(\tfrac12,0)$ or $(0,\tfrac12)$; helicity is the projection of spin on momentum and depends on the frame for massive particles. For $E\gg m$ the two agree up to corrections of order $m/E$: a left-chiral massive fermion is mostly of negative helicity, with a small positive-helicity admixture. This is why $\pi^+\to e^+\nu_e$ is strongly suppressed relative to $\pi^+\to\mu^+\nu_\mu$ despite its larger phase space. Mass terms $m(\bar\psi_L\psi_R+\bar\psi_R\psi_L)$ couple the two chiralities, so in a chiral gauge theory such as the electroweak theory they are forbidden by gauge invariance and must come from Yukawa couplings to the Higgs field. The charged-current vertex $\bar\nu\gamma^\mu(1-\gamma^5)e$ projects onto left-handed fields: the V−A structure.` },

    'helicity': { term: 'Helicity', cat: FT,
      short: R`The projection of a particle’s spin on its direction of motion, $h=\boldsymbol S\cdot\hat{\boldsymbol p}$: $\pm\tfrac12$ for spin-½ particles, $\pm1$ for photons. For massive particles it depends on the frame (one can overtake the particle); for massless ones it is Lorentz invariant and its sign equals the chirality, reversed for antiparticles: neutrinos from weak interactions have negative helicity, antineutrinos positive.` },

    'parity': { term: 'Parity', cat: FT,
      short: R`The spatial reflection $P:(t,\boldsymbol x)\mapsto(t,-\boldsymbol x)$. It reverses momenta but not spins, so it flips helicity and exchanges left- and right-handed fields. Electromagnetism and QCD conserve parity; the weak interaction violates it maximally (Lee and Yang, 1956; Wu et al., 1957): only left-handed fermions couple to the $W^\pm$.` },

    'propagator': { term: 'Propagator', cat: FT,
      short: R`The amplitude for a particle to travel between two spacetime points; in momentum space, the inverse of the quadratic part of the Lagrangian, e.g. $\frac{\ii}{p^2-m^2+\ii\epsilon}$ for a scalar. In Feynman diagrams it is an internal line. Exchanging a particle of mass $m$ produces a force of range $\sim1/m$: $1/m_W\approx2.5\times10^{-3}\fm$ for the weak force.` },

    'feynman-diagram': { term: 'Feynman diagram', cat: FT,
      short: R`A picture standing for one term in the perturbative expansion of a scattering amplitude: lines are propagating particles (propagators) and vertices are interactions read off from the Lagrangian, each carrying a coupling constant. Diagrams with closed loops encode quantum corrections. They are bookkeeping for perturbation theory, not literal particle trajectories.` },

    'coupling-constant': { term: 'Coupling constant', cat: FT,
      short: R`A parameter setting the strength of an interaction: $e$ in QED ($\alpha=e^2/4\pi\approx1/137$), $g$ and $g'$ for $\SU(2)\times\U(1)$, $g_s$ for QCD ($\alpha_s=g_s^2/4\pi$, with $\alpha_s(m_Z)=0.118$). In quantum field theory couplings depend on the energy scale at which they are defined — they “run”.` },

    'renormalization': { term: 'Renormalisation', cat: FT,
      short: R`The procedure that absorbs the divergences of loop corrections into redefinitions of finitely many parameters (masses, couplings, field normalisations), so that predictions are expressed through measured quantities. It introduces a scale $\mu$ and a scheme such as $\overline{\rm MS}$; physical predictions do not depend on them, but quoted couplings do.`,
      long: R`In Wilson’s view, integrating out short-distance fluctuations changes the effective couplings at longer distances, and the renormalisation group describes this flow. In QED vacuum polarisation screens charge, so $\alpha^{-1}$ falls from $137.036$ at zero momentum transfer to about $128$ at $m_Z$; in QCD gluons anti-screen colour, so $\alpha_s$ decreases at high energy (asymptotic freedom). In a renormalisable theory finitely many counterterms suffice to all orders; non-renormalisable theories, such as Fermi’s, remain predictive as effective theories below their cutoff. ’t Hooft and Veltman (1971–72) proved spontaneously broken gauge theories renormalisable, which made the electroweak theory a consistent quantum theory. Scheme dependence is real and sometimes large: $\sin^2\theta_W$ is $0.2234$ on shell but $0.23122$ in $\overline{\rm MS}$ at $m_Z$.` },

    'renormalizable': { term: 'Renormalisable theory', cat: FT,
      short: R`A quantum field theory whose divergences can all be absorbed into finitely many parameters already present in its Lagrangian; in four dimensions this requires couplings of non-negative mass dimension, i.e. operators of dimension at most four. The Standard Model is renormalisable (’t Hooft and Veltman, 1971–72); Fermi’s theory, with $G_F$ of mass dimension $-2$, is not.` },

    'beta-function': { term: 'Beta function', cat: FT,
      short: R`The rate at which a coupling changes with the renormalisation scale, $\beta(g)=\mu\,\dd g/\dd\mu$. QED has $\beta\gt0$: its coupling grows with energy. QCD has $\beta(g_s)=-\beta_0g_s^3/16\pi^2+\dots$ with $\beta_0=11-\tfrac23n_f$, positive for $n_f\le16$ quark flavours, so $g_s$ decreases at high energy: asymptotic freedom.`,
      long: R`For a gauge group with Dirac fermions and complex scalars in representations $R_f$ and $R_s$, the one-loop coefficient is $\beta_0=\tfrac{11}{3}C_A-\tfrac43\sum_fT(R_f)-\tfrac13\sum_sT(R_s)$: gauge self-interactions drive the coupling down, matter drives it up. In terms of $\alpha=g^2/4\pi$, $\mu\,\dd\alpha/\dd\mu=-\beta_0\alpha^2/2\pi$, solved by $\alpha(Q^2)=\alpha(\mu^2)/\big[1+\frac{\beta_0\alpha(\mu^2)}{4\pi}\ln(Q^2/\mu^2)\big]$. For QED with one fermion of unit charge, $\beta(e)=+e^3/12\pi^2$. The first two coefficients are the same in all mass-independent schemes; for QCD the two-loop coefficient is $\beta_1=102-\tfrac{38}{3}n_f$. The sign of $\beta_0$ separates asymptotically free theories (QCD, $\SU(2)_L$) from couplings that grow at high energy ($\U(1)_Y$, QED).` },

    'running-coupling': { term: 'Running coupling', cat: FT,
      short: R`The effective strength of an interaction as a function of the energy or momentum transfer $Q$ at which it is probed, governed by the beta function. The electromagnetic coupling grows: $\alpha^{-1}$ falls from $137.036$ at $Q\to0$ to about $128$ at $m_Z$. The strong coupling weakens: of order one at hadronic scales, $\alpha_s(m_Z)=0.1180$.` },

    'anomaly': { term: 'Anomaly', cat: FT,
      short: R`A symmetry of the classical action that is broken by quantum effects — the fermion path-integral measure is not invariant — typically visible in triangle diagrams. Anomalies of global symmetries are physical (they give $\pi^0\to\gamma\gamma$ and the heavy $\eta'$); anomalies of gauge symmetries would make the theory inconsistent and must cancel, as they do in every Standard Model generation.`,
      long: R`For left-handed Weyl fermions with generators $T^a$ (right-handed fields enter through their left-handed conjugates) the gauge anomaly is proportional to $A^{abc}=\Tr\big[T^a\{T^b,T^c\}\big]$, summed over all fermions. With $Q=T^3+Y$ a generation consists of $Q\,(\rep3,\rep2)_{1/6}$, $u^c\,(\crep3,\rep1)_{-2/3}$, $d^c\,(\crep3,\rep1)_{1/3}$, $L\,(\rep1,\rep2)_{-1/2}$ and $e^c\,(\rep1,\rep1)_1$, and the conditions read: $\sum Y^3=0$; $\sum Y=0$ (mixed gravitational); $\sum Y=0$ over doublets ($\SU(2)^2\U(1)$) and over triplets ($\SU(3)^2\U(1)$); $\SU(3)^3$ cancels between $\rep3$ and $\crep3$. Cancellation needs quarks and leptons together and, with these hypercharges, three colours. Witten’s global $\SU(2)$ anomaly requires an even number of doublets: $3+1=4$ per generation. The anomaly was discovered by Adler and by Bell and Jackiw (1969).` },

    'unitarity': { term: 'Unitarity', cat: FT,
      short: R`The requirement that the S-matrix be unitary, $S^\dagger S=\one$: probabilities add up to one. It bounds each partial-wave amplitude, $\abs{{\rm Re}\,a_J}\le\tfrac12$. Amplitudes that grow with energy must therefore fail somewhere: Fermi theory near $\sqrt s\approx617\GeV$, $W_LW_L$ scattering without a Higgs boson near $1.2\TeV$ — pointers to the $W$ and to the Higgs.` },

    'partial-wave': { term: 'Partial-wave amplitude', cat: FT,
      short: R`The component $a_J(s)$ of a scattering amplitude with definite total angular momentum $J$: $\mathcal M(s,\theta)=16\pi\sum_J(2J+1)\,a_J(s)\,P_J(\cos\theta)$. Unitarity requires $\abs{a_J}\le1$ and $\abs{{\rm Re}\,a_J}\le\tfrac12$; an amplitude growing with energy breaks these bounds at some energy, which estimates where new physics must appear.` },

    'cross-section': { term: 'Cross-section', cat: FT,
      short: R`The effective target area $\sigma$ that quantifies how likely a scattering process is: event rate $=\sigma\times$ luminosity. It is measured in barns, $1\,\mathrm b=10^{-28}\,\mathrm m^2$; in natural units $1\GeV^{-2}\approx0.389\,\mathrm{mb}$. Example: at the $Z$ peak the hadronic pole cross-section, corrected for initial-state photon radiation, is $41.5\nb$; the measured peak, which includes that radiation, is about $30\nb$.` },

    'decay-width': { term: 'Decay width', cat: FT,
      short: R`The total decay rate $\Gamma$ of an unstable particle, expressed as an energy: the lifetime is $\tau=\hbar/\Gamma$, and $\Gamma$ is also the width of the resonance peak. It is the sum of the partial widths $\Gamma_i$ of the individual channels. Examples: $\Gamma_Z=2.4955\GeV$, $\Gamma_W\approx2.1\GeV$, while the Standard Model Higgs is narrow, $\Gamma_H\approx4.1\MeV$.` },

    'branching-ratio': { term: 'Branching ratio', cat: FT,
      short: R`The fraction of decays of a particle into a given final state, $\mathrm{BR}_i=\Gamma_i/\Gamma$; the branching ratios of all channels add up to one. For a $125.1\GeV$ Standard Model Higgs boson about 58 % of decays go to $b\bar b$, 21.5 % to $WW^*$ and only 0.23 % to $\gamma\gamma$ — the clean channel of its discovery.` },

    'breit-wigner': { term: 'Breit–Wigner resonance', cat: FT,
      short: R`The resonance peak of a cross-section near the mass $M$ of an unstable particle of width $\Gamma$: $\sigma(s)\propto1/\big[(s-M^2)^2+M^2\Gamma^2\big]$ in relativistic form (numerator factors depend on the process). Its full width at half maximum in $\sqrt s$ is about $\Gamma$. The $Z$ lineshape measured at LEP is the textbook example.` },

    'effective-field-theory': { term: 'Effective field theory', cat: FT,
      short: R`A description valid below an energy scale $\Lambda$ that keeps only the light degrees of freedom; heavier physics appears through higher-dimension operators suppressed by powers of $1/\Lambda$. Fermi’s four-fermion theory is the low-energy effective theory of $W$ exchange, with $G_F/\sqrt2=g^2/8m_W^2$; chiral perturbation theory describes pions.`,
      long: R`In Wilson’s picture the Lagrangian is organised by operator dimension, $\Lag=\Lag_{d\le4}+\sum_ic_i\,\mathcal O_i/\Lambda^{d_i-4}$. Such theories are non-renormalisable but predictive order by order in $E/\Lambda$, and they signal their own breakdown — Fermi theory, for instance, violates unitarity at a few hundred GeV, which pointed to the $W$. The Standard Model itself is widely regarded as an effective theory: its lowest-dimension extension, the dimension-5 Weinberg operator $(L\Phi)(L\Phi)/\Lambda$, gives Majorana neutrino masses of order $v^2/\Lambda$, and dimension-6 operators parametrise possible new physics at the LHC (the “SMEFT”). Matching (fixing the $c_i$ from a more complete theory) and running (renormalisation-group evolution between scales) are the two basic operations.` },

    'ghosts': { term: 'Faddeev–Popov ghosts', cat: FT,
      short: R`Unphysical anticommuting scalar fields $c^a,\bar c^a$ that appear when a non-abelian gauge theory is quantised in a covariant gauge: they represent the Faddeev–Popov determinant of the gauge fixing. They occur only inside loops and cancel the contributions of unphysical gauge-boson polarisations; BRST symmetry organises this cancellation.` },

    'gauge-fixing': { term: 'Gauge fixing', cat: FT,
      short: R`Choosing one representative in each class of gauge-equivalent field configurations — e.g. Lorenz gauge $\partial^\mu A_\mu=0$, Coulomb gauge or unitary gauge — so that propagators and the path integral are defined. Physical results do not depend on the choice. In non-abelian theories it introduces Faddeev–Popov ghosts, and a smooth global gauge choice may not exist (the Gribov ambiguity).` },

    'polarization': { term: 'Polarisation of a vector boson', cat: FT,
      short: R`The spin state of a vector particle, described by a polarisation vector $\epsilon^\mu$ with $p\cdot\epsilon=0$. A massless gauge boson has two transverse polarisations (helicity $\pm1$); a massive one also has a longitudinal polarisation, $\epsilon_L^\mu\approx p^\mu/m$ at high energy, supplied in the Higgs mechanism by an eaten Goldstone boson.` },

    'degrees-of-freedom': { term: 'Degrees of freedom', cat: FT,
      short: R`The number of independent physical field modes or polarisation states: 2 for a massless vector, 3 for a massive one, 1 for a real scalar, 4 for the complex Higgs doublet. The Higgs mechanism conserves the count: $(W^{1,2,3},B;\Phi)\to(W^\pm,Z;\gamma;h)$ gives $4\times2+4=12=3\times3+2+1$.` },

    /* -------------------------------------------------------- Electroweak interaction */

    'weak-isospin': { term: 'Weak isospin', cat: EW,
      short: R`The $\SU(2)_L$ quantum numbers of the electroweak theory: left-handed fermions form doublets with $T^3=\pm\tfrac12$ ($+\tfrac12$ for $\nu_L$ and $u_L$, $-\tfrac12$ for $e_L$ and $d_L$), right-handed fermions are singlets. The $W$ fields couple to it with strength $g$; together with hypercharge it gives the electric charge, $Q=T^3+Y$.`,
      long: R`Weak isospin has the same algebra $\su(2)$ as spin and nuclear isospin, but it is an exact gauge symmetry of the Lagrangian: $W^1_\mu,W^2_\mu,W^3_\mu$ couple to $T^1,T^2,T^3$ with a single coupling $g$, which explains the universality of the weak interaction — the same $G_F$ in muon decay and in β-decay, up to CKM factors. The combinations $W^\pm$ go with the ladder operators $T^\pm$ (charged currents), while $W^3$ mixes with $B$ into the $Z$ and the photon. The symmetry is hidden by the Higgs vacuum, whose non-zero component has $T^3=-\tfrac12$ and $Y=\tfrac12$, hence $Q=0$. Do not confuse it with nuclear isospin, an approximate global symmetry that rotates $u$ into $d$ quarks of both chiralities.` },

    'weak-hypercharge': { term: 'Weak hypercharge', cat: EW,
      short: R`The $\U(1)_Y$ charge of the electroweak theory, defined here by $Q=T^3+Y$: $Y=\tfrac16$ for $Q_L$, $\tfrac23$ for $u_R$, $-\tfrac13$ for $d_R$, $-\tfrac12$ for $L_L$, $-1$ for $e_R$ and $\tfrac12$ for the Higgs doublet. Many books use $Q=T^3+Y/2$, which doubles every $Y$. Unrelated to the hadronic hypercharge $B+S$.`,
      long: R`The field $B_\mu$ couples to $Y$ through $-\ii g'YB_\mu$ in the covariant derivative, and within each $\SU(2)$ multiplet $Y$ is the average electric charge. The gauge group alone does not fix the values: if every generation carries the same hypercharges, anomaly cancellation, together with the Yukawa couplings, fixes them, which explains why the proton and electron charges are exactly opposite. All Standard Model hypercharges are multiples of $\tfrac16$ correlated with colour and weak isospin, so the element $(e^{2\pi\ii/3}\one,-\one,e^{2\pi\ii Y})$ of $G_{\rm SM}=\SU(3)\times\SU(2)\times\U(1)$ acts trivially on every field, and the group that acts faithfully is $G_{\rm SM}/\Z_6$. In $\SU(5)$ grand unification the correctly normalised generator is $\sqrt{3/5}\,Y$. When a book uses $Q=T^3+Y/2$, halve its values to compare.` },

    'isospin': { term: 'Isospin (nuclear)', cat: EW,
      short: R`The approximate $\SU(2)$ flavour symmetry of the strong interaction that treats the proton and neutron — or the $u$ and $d$ quarks — as a doublet with $I_3=\pm\tfrac12$ (Heisenberg, 1932). It holds because $m_d-m_u$ is tiny compared with hadronic scales; quark masses and electromagnetism break it slightly. A global symmetry, distinct from gauged weak isospin despite the shared algebra.` },

    'weinberg-angle': { term: 'Weinberg (weak mixing) angle', cat: EW,
      short: R`The angle $\theta_W$ that rotates $(W^3,B)$ into the $Z$ and the photon: $Z=\cos\theta_WW^3-\sin\theta_WB$, $A=\sin\theta_WW^3+\cos\theta_WB$, with $\tan\theta_W=g'/g$ and $e=g\sin\theta_W$. At tree level $m_W=m_Z\cos\theta_W$. It is scheme dependent and not predicted by the Standard Model: $\sin^2\hat\theta_W(m_Z)=0.23122$ ($\overline{\rm MS}$).`,
      long: R`Common definitions: on-shell $s_W^2\equiv1-m_W^2/m_Z^2=0.2234$; $\overline{\rm MS}$ $\hat s^2(m_Z)=0.23122$; effective leptonic $\sin^2\theta^{\rm lept}_{\rm eff}=0.23148$, from asymmetries at the $Z$ pole. They differ by radiative corrections, not by experimental error. Geometrically, in the plane of the canonically normalised neutral fields $(W^3,B)$ the photon is the unit vector at angle $\theta_W$ from the $B$ axis and the $Z$ is orthogonal to it. Electroweak theory does not predict $\theta_W$ because $\su(2)\oplus\uu(1)$ is not simple; $\SU(5)$ grand unification gives $\sin^2\theta_W=\tfrac38$ at the unification scale, lowered by running towards the measured value. Neutral-current couplings depend on it through $g_V=T^3-2Q\sin^2\theta_W$; since $\sin^2\theta_W\approx\tfrac14$, the charged leptons’ vector coupling to the $Z$ is accidentally small.` },

    'charged-current': { term: 'Charged current', cat: EW,
      short: R`The weak interaction mediated by $W^\pm$, which changes a fermion’s electric charge by one unit: $\Lag_{CC}=\tfrac{g}{\sqrt2}(W^+_\mu J^{\mu+}+\hc)$ with $J^{\mu+}=\bar\nu_L\gamma^\mu e_L+\bar u_L\gamma^\mu V_{\rm CKM}d_L$ (summed over generations). Only left-handed fields take part. It drives β-decay, muon decay and quark flavour change.` },

    'neutral-current': { term: 'Neutral current', cat: EW,
      short: R`The weak interaction mediated by the $Z$, which conserves charge and, at tree level, flavour: $\Lag_{NC}\supset\tfrac{g}{\cos\theta_W}Z_\mu(J^\mu_3-\sin^2\theta_WJ^\mu_{\rm em})$. Unlike the $W$, the $Z$ couples to both chiralities, with $g_L=T^3-Q\sin^2\theta_W$ and $g_R=-Q\sin^2\theta_W$. Neutral currents were discovered with the Gargamelle bubble chamber at CERN in 1973.` },

    'fermi-theory': { term: 'Fermi theory', cat: EW,
      short: R`Fermi’s theory of β-decay (1933, published 1934): a point-like interaction of four fermions with strength $G_F$, in modern V−A form $\Lag=-\tfrac{4G_F}{\sqrt2}J^{\mu+}J^-_\mu$ with $J^{\mu+}=\bar\nu_L\gamma^\mu e_L+\dots$. It is the low-energy limit of $W$ exchange. Since $G_F$ has mass dimension $-2$, it is non-renormalisable and violates unitarity near $617\GeV$.`,
      long: R`It describes all low-energy charged-current processes with one constant. At leading order the muon decay rate is $\Gamma=G_F^2m_\mu^5/192\pi^3$, giving $\tau_\mu=2.187\,\mu\mathrm s$ (massless electron) against the measured $2.19698\,\mu\mathrm s$; the 0.4 % difference is mainly the QED radiative correction, which is included when $G_F$ is extracted from $\tau_\mu$. The cross-section $\sigma(\nu_\mu e\to\mu\nu_e)=G_F^2s/\pi$ grows with energy and would violate the $J=0$ unitarity bound at $\sqrt s\approx617\GeV$. Replacing the contact interaction by $W$ exchange, with $G_F/\sqrt2=g^2/8m_W^2$, tames this growth; but a massive charged vector boson alone causes new problems (for instance in $e^+e^-\to W^+W^-$), which are solved only by the full gauge structure with $\gamma$ and $Z$ exchange and, finally, by the Higgs boson.` },

    'fermi-constant': { term: 'Fermi constant', cat: EW,
      short: R`$G_F=1.1663785(6)\times10^{-5}\GeV^{-2}$, the strength of low-energy weak interactions, determined from the muon lifetime. In the Standard Model $G_F/\sqrt2=g^2/8m_W^2=1/2v^2$, which fixes the Higgs vacuum expectation value $v=(\sqrt2G_F)^{-1/2}=246.22\GeV$.` },

    'v-minus-a': { term: 'V−A structure', cat: EW,
      short: R`The form of the charged weak current, vector minus axial vector: $\bar\nu\gamma^\mu(1-\gamma^5)e=2\,\bar\nu_L\gamma^\mu e_L$, proposed in 1958 by Feynman and Gell-Mann and by Sudarshan and Marshak. Only left-handed fermions and right-handed antifermions take part — maximal parity violation. In the Standard Model it follows from $\SU(2)_L$ acting only on left-handed doublets.` },

    'ckm-matrix': { term: 'CKM matrix', cat: EW,
      short: R`The unitary $3\times3$ Cabibbo–Kobayashi–Maskawa matrix $V_{\rm CKM}=U_L^{u\dagger}U_L^d$ in the charged current $\bar u_L\gamma^\mu V_{\rm CKM}d_L$; it relates quark mass eigenstates to the combinations connected by the $W$. It has three mixing angles and one CP-violating phase; Kobayashi and Maskawa (1973) showed that CP violation in this way needs at least three generations.` },

    'pmns-matrix': { term: 'PMNS matrix', cat: EW,
      short: R`The lepton analogue of the CKM matrix (Pontecorvo–Maki–Nakagawa–Sakata): the unitary matrix relating the flavour neutrinos $\nu_e,\nu_\mu,\nu_\tau$ produced with charged leptons by the $W$ to the mass eigenstates $\nu_1,\nu_2,\nu_3$. It has three mixing angles (two of them large) and a CP phase, plus two Majorana phases if neutrinos are Majorana particles; it governs neutrino oscillations.` },

    'generation': { term: 'Generation (family)', cat: EW,
      short: R`One copy of the fermion content: an up-type and a down-type quark (each in three colours), a charged lepton and a neutrino, e.g. $(u,d,e,\nu_e)$. There are three generations with identical gauge charges but very different masses; each generation cancels the gauge anomalies on its own. The $Z$ width measured at LEP shows that there are three light neutrinos.` },

    'lepton': { term: 'Lepton', cat: EW,
      short: R`A spin-½ fermion without colour, hence without strong interactions: the electron, muon and tau (charge $-1$; masses $0.511\MeV$, $105.66\MeV$ and $1776.9\MeV$) and three neutrinos. Left-handed leptons form $\SU(2)_L$ doublets $(\nu_\ell,\ell)_L$ with $Y=-\tfrac12$; the right-handed charged leptons are singlets with $Y=-1$.` },

    'neutrino': { term: 'Neutrino', cat: EW,
      short: R`An electrically neutral lepton that feels only the weak interaction (and gravity), in three flavours $\nu_e,\nu_\mu,\nu_\tau$. In the minimal Standard Model neutrinos are massless and purely left-handed, but oscillations prove that at least two are massive. KATRIN finds $m_\nu\lt0.45\eV$ (90 % CL); cosmology suggests $\sum m_\nu\lt0.12\eV$ (model dependent).` },

    'w-boson': { term: 'W boson', cat: EW,
      short: R`The charged weak gauge bosons $W^\pm=(W^1\mp\ii W^2)/\sqrt2$, with mass $m_W=80.3625\pm0.0077\GeV$ (world average, excluding the discrepant CDF value) and width about $2.1\GeV$. They mediate charged currents and couple only to left-handed fermions; at tree level $m_W=\tfrac12gv$. Discovered by UA1 and UA2 at CERN in 1983.` },

    'z-boson': { term: 'Z boson', cat: EW,
      short: R`The neutral massive weak gauge boson $Z=\cos\theta_WW^3-\sin\theta_WB$, with $m_Z=91.1879\GeV$ and $\Gamma_Z=2.4955\GeV$; at tree level $m_Z=\tfrac12\sqrt{g^2+g'^2}\,v=m_W/\cos\theta_W$. It mediates neutral currents and couples to both chiralities. Discovered at CERN in 1983; LEP (1989–2000) measured its properties with high precision.` },

    'photon': { term: 'Photon', cat: EW,
      short: R`The massless, neutral gauge boson of the unbroken $\U(1)_{\rm em}$: $A=\sin\theta_WW^3+\cos\theta_WB$, coupling to $Q=T^3+Y$ with strength $e=g\sin\theta_W=g'\cos\theta_W$. Its masslessness is protected by the unbroken symmetry ($Q$ annihilates the Higgs vacuum). It carries no charge, so photons interact with each other only through loops.` },

    'rho-parameter': { term: 'ρ parameter', cat: EW,
      short: R`The ratio of neutral- to charged-current strengths at low energy; at tree level $\rho=m_W^2/(m_Z^2\cos^2\theta_W)$ with $\theta_W$ defined by the couplings. Higgs doublets give $\rho=1$, a consequence of custodial symmetry; loops (notably $\Delta\rho\propto G_Fm_t^2$) shift it slightly. Fits give $\rho_0=1.00031\pm0.00019$ (Standard Model: 1), strongly limiting Higgs triplets.` },

    'custodial-symmetry': { term: 'Custodial symmetry', cat: EW,
      short: R`An approximate global $\SU(2)$ of the Higgs sector. The potential depends only on $\Phi^\dagger\Phi$, which is invariant under $\SO(4)\cong(\SU(2)_L\times\SU(2)_R)/\Z_2$; the vacuum breaks this to the diagonal $\SU(2)_V$, which guarantees $\rho=1$ at tree level. It is broken by hypercharge ($g'\ne0$) and by unequal Yukawa couplings such as $m_t\ne m_b$.`,
      long: R`Write $M=(\tilde\Phi,\Phi)=\begin{pmatrix}\phi^{0*} & \phi^+\\ -\phi^- & \phi^0\end{pmatrix}$; then $\Phi^\dagger\Phi=\tfrac12\Tr M^\dagger M$, and $\SU(2)_L\times\SU(2)_R$ acts as $M\to LMR^\dagger$. The vacuum $\langle M\rangle=\tfrac{v}{\sqrt2}\one$ is invariant only for $L=R$. Under the surviving $\SU(2)_V$ the three $W^a$ form a triplet with a common mass, so for $g'\to0$ one would have $m_W=m_Z$; hypercharge gauges the $T^3$ direction of $\SU(2)_R$ and splits them in just the way that keeps $\rho=1$ at tree level. Quantum corrections from the top–bottom mass splitting, $\Delta\rho\approx3G_Fm_t^2/(8\sqrt2\pi^2)$, allowed the top mass to be inferred from precision data before its discovery in 1995. The same coset $(\SU(2)_L\times\SU(2)_R)/\SU(2)_V$ describes two-flavour chiral symmetry breaking in QCD.` },

    'grand-unification': { term: 'Grand unification', cat: EW,
      short: R`The hypothesis that the Standard Model gauge group, up to a finite quotient, embeds in a simple group such as $\SU(5)$ (Georgi and Glashow, 1974) or $\SO(10)$, with a single coupling above a very high scale. It explains charge quantisation, predicts $\sin^2\theta_W=\tfrac38$ at that scale, and predicts proton decay. The minimal non-supersymmetric $\SU(5)$ model is excluded; grand unification remains unconfirmed.`,
      long: R`In $\SU(5)$ one generation fills $\crep5\oplus\rep{10}$, with $\crep5=d^c\oplus L$ and $\rep{10}=Q\oplus u^c\oplus e^c$. The block-diagonal subgroup $\mathrm S(\U(3)\times\U(2))$ is isomorphic to $G_{\rm SM}/\Z_6$, the group acting faithfully on the Standard Model fields. Hypercharge is the traceless generator $Y=\diag(-\tfrac13,-\tfrac13,-\tfrac13,\tfrac12,\tfrac12)$ on the $\rep5$; its correctly normalised version is $\sqrt{3/5}\,Y$, so $g'=\sqrt{3/5}\,g_{\rm GUT}$ and $\tan^2\theta_W=\tfrac35$, i.e. $\sin^2\theta_W=\tfrac38$, at unification. Running down to $m_Z$ lowers this towards the measured $0.231$, but in the minimal model the three couplings do not quite meet, and its predicted proton lifetime is excluded by experiment. In $\SO(10)$ a whole generation plus a right-handed neutrino forms the single spinor representation $\rep{16}$. Grand unified theories also predict magnetic monopoles.` },

    /* ------------------------------------------------------------- Strong interaction */

    'quark': { term: 'Quark', cat: QCD,
      short: R`A spin-½ fermion carrying colour (a triplet of $\SU(3)_c$) and fractional electric charge: up-type $u,c,t$ with $Q=+\tfrac23$ and down-type $d,s,b$ with $Q=-\tfrac13$. Quarks were proposed by Gell-Mann and by Zweig in 1964 and are confined in hadrons. Masses range from $m_u\approx2.2\MeV$ ($\overline{\rm MS}$, $2\GeV$) to $m_t\approx172.6\GeV$.` },

    'gluon': { term: 'Gluon', cat: QCD,
      short: R`The gauge boson of QCD: eight massless spin-1 fields, one per generator of $\SU(3)_c$, in the adjoint $\rep8$. Gluons carry colour (colour–anticolour combinations), so they interact with each other — the origin of asymptotic freedom and, it is believed, of confinement. There are 8, not 9: the singlet $(r\bar r+g\bar g+b\bar b)/\sqrt3$ is not a gluon.` },

    'color-charge': { term: 'Colour charge', cat: QCD,
      short: R`The charge of the strong interaction. Quarks come in three colours (“red, green, blue”: a basis of the $\rep3$ of $\SU(3)_c$), antiquarks in anticolours ($\crep3$), gluons in colour–anticolour combinations ($\rep8$). Colour charges are the weights $(T^3,T^8)$ of these representations; the names are only a metaphor.`,
      long: R`Evidence for three colours: the spin-statistics puzzle of the $\Delta^{++}$ (Greenberg, 1964; Han and Nambu, 1965); the ratio $R=\sigma(e^+e^-\to\text{hadrons})/\sigma(e^+e^-\to\mu^+\mu^-)\approx N_c\sum_qQ_q^2$; and the $\pi^0\to\gamma\gamma$ rate, proportional to $N_c^2$ for fixed quark charges. With the observed hypercharges, anomaly cancellation also requires $N_c=3$. Colour is an exact gauge symmetry, unlike flavour. The quark weights are $(\tfrac12,\tfrac1{2\sqrt3})$, $(-\tfrac12,\tfrac1{2\sqrt3})$ and $(0,-\tfrac1{\sqrt3})$ in the $(T^3,T^8)$ basis. Unlike electric charge, the colour of an individual quark is not gauge invariant — a gauge transformation rotates red into green — and only the representation, characterised by Casimirs and triality, has invariant meaning. Isolated states are colour singlets (confinement).` },

    'flavor': { term: 'Flavour', cat: QCD,
      short: R`The type of a quark or lepton: six quark flavours ($u,d,s,c,b,t$) and six lepton flavours ($e,\mu,\tau$ and their neutrinos). Flavour is not a gauge charge: the strong and electromagnetic interactions conserve it, while charged weak currents change it (through the CKM and PMNS matrices). The approximate flavour symmetries of QCD reflect the small light-quark masses.` },

    'hadron': { term: 'Hadron', cat: QCD,
      short: R`A bound state of quarks and gluons, a meson (integer spin, e.g. $\pi$, $K$) or a baryon (half-integer spin); all observed hadrons are colour singlets. About 90 % of the proton’s mass is gluon-field energy and quark and gluon kinetic energy; the $u$, $d$, $s$ quark masses add roughly 10 % (sigma terms), the valence-quark masses about 1 %.` },

    'meson': { term: 'Meson', cat: QCD,
      short: R`A hadron with integer spin, in the simplest picture a quark–antiquark pair in the colour singlet $\tfrac1{\sqrt3}\delta^i{}_j\,\bar q_iq^j$. Examples: pions ($m_{\pi^\pm}=139.570\MeV$), kaons, the $\eta$, the $J/\psi$. The light pseudoscalar mesons are pseudo-Goldstone bosons of chiral symmetry breaking, which explains why they are so light.` },

    'baryon': { term: 'Baryon', cat: QCD,
      short: R`A hadron with half-integer spin and baryon number 1; in the quark model, three quarks in the totally antisymmetric colour singlet $\tfrac1{\sqrt6}\epsilon_{ijk}q^iq^jq^k$. Examples: the proton ($uud$), neutron ($udd$), $\Lambda$ and $\Omega^-$ ($sss$). Colour antisymmetry resolves the spin-statistics puzzle of the $\Delta^{++}$ ($uuu$ with spin $\tfrac32$).` },

    'color-singlet': { term: 'Colour singlet', cat: QCD,
      short: R`A state invariant under $\SU(3)_c$, i.e. with no net colour: the meson combination $\tfrac1{\sqrt3}\delta^i{}_j\,\bar q_iq^j=\tfrac1{\sqrt3}\bar q_iq^i$ (antiquarks carry lower colour indices) or the baryon combination $\tfrac1{\sqrt6}\epsilon_{ijk}q^iq^jq^k$. Confinement means that all isolated, observable states are colour singlets; a singlet requires total triality zero.` },

    'eightfold-way': { term: 'Eightfold Way', cat: QCD,
      short: R`The classification of hadrons by flavour $\SU(3)$ proposed by Gell-Mann and by Ne’eman (1961): the light baryons and mesons fill octets and the baryon resonances a decuplet, arranged by isospin $I_3$ and hypercharge $Y_h$. The missing decuplet member, the $\Omega^-$, was predicted in 1962 and found at Brookhaven in 1964. The quark model later explained the pattern.` },

    'strangeness': { term: 'Strangeness', cat: QCD,
      short: R`A flavour quantum number $S$ counting strange quarks: each $s$ contributes $S=-1$, each $\bar s$ contributes $S=+1$. The strong and electromagnetic interactions conserve it and weak decays change it, which is why “strange” particles such as the $K$, $\Lambda$ and $\Sigma^\pm$ are produced copiously but decay slowly (the $\Sigma^0$ decays electromagnetically, $\Sigma^0\to\Lambda\gamma$). It enters the hadronic hypercharge $Y_h=B+S$.` },

    'hadronic-hypercharge': { term: 'Hypercharge (hadronic)', cat: QCD,
      short: R`$Y_h=B+S$, baryon number plus strangeness (for hadrons made of $u$, $d$, $s$). With the Gell-Mann–Nishijima relation $Q=I_3+Y_h/2$ it organises hadrons into flavour-$\SU(3)$ multiplets — the vertical axis of Eightfold-Way diagrams; in terms of the flavour generators, $Y_h=\tfrac{2}{\sqrt3}F^8$ (on the quark triplet $F^a=\lambda^a/2$). It is <em>not</em> the weak hypercharge $Y$ of the electroweak theory, for which $Q=T^3+Y$.` },

    'asymptotic-freedom': { term: 'Asymptotic freedom', cat: QCD,
      short: R`The logarithmic decrease of the strong coupling at high energies (short distances): $\alpha_s(Q^2)\approx4\pi/[\beta_0\ln(Q^2/\Lambda^2)]$ with $\beta_0=11-\tfrac23n_f$. Gluon self-interactions anti-screen colour charge, outweighing the screening by quark loops. Discovered by Gross and Wilczek and by Politzer (1973; Nobel Prize 2004).`,
      long: R`In four dimensions only non-abelian gauge theories can be asymptotically free (Coleman and Gross, 1973); for $\SU(3)$ it requires at most 16 quark flavours. It explains why quarks behave as nearly free partons in deep inelastic scattering (Bjorken scaling, SLAC–MIT 1968–69) and makes perturbative QCD predictive for jets, the $R$-ratio and LHC cross-sections. It is not absolute freedom: corrections are only logarithmically small, with $\alpha_s(m_Z)=0.1180$. The other side of the coin is the growth of the coupling at low energies, towards $\Lambda_{\rm QCD}$, where perturbation theory fails and confinement sets in. In the Standard Model $\SU(2)_L$ is asymptotically free as well, while $\U(1)_Y$ is not.` },

    'confinement': { term: 'Confinement', cat: QCD,
      short: R`The property that colour-charged particles (quarks, gluons) are never observed in isolation, only inside colour-singlet hadrons. Between static quarks the potential grows linearly at large distances, $V(r)\approx\sigma r$ with $\sqrt\sigma\approx440\MeV$; pulling them apart creates new quark–antiquark pairs instead. Supported overwhelmingly by lattice QCD and experiment, but not proven.`,
      long: R`Criteria: an area law for Wilson loops, $\langle W(C)\rangle\sim e^{-\sigma A}$; the Cornell potential $V(r)=-\tfrac43\alpha_s/r+\sigma r$ for heavy quarks; and, in pure Yang–Mills theory, unbroken centre symmetry, i.e. a vanishing Polyakov loop $\langle L\rangle=0$. With light dynamical quarks the flux tube breaks — lattice QCD finds string breaking at about $1.2\fm$ — so these are no longer strict order parameters, and confinement is better characterised by the spectrum: only colour singlets. Confinement has not been proven; the related Clay Millennium problem asks for a rigorous construction of four-dimensional quantum Yang–Mills theory with a mass gap, and Jaffe and Witten list a proof of confinement only as a natural extension. At high temperature hadrons dissolve into a quark–gluon plasma, through a smooth crossover near $T_c\approx155\MeV$ for physical quark masses.` },

    'lambda-qcd': { term: 'Λ<sub>QCD</sub>', cat: QCD,
      short: R`The scale at which the QCD coupling becomes strong, generated by dimensional transmutation; at one loop $\alpha_s(Q^2)=4\pi/[\beta_0\ln(Q^2/\Lambda^2)]$. Its value depends on the scheme, loop order and number of active flavours: $\Lambda^{(5)}_{\overline{\rm MS}}=213\pm8\MeV$ (FLAG 2024), while a one-loop fit gives about $88\MeV$. It sets the scale of hadron masses and sizes ($1/\Lambda\sim1\fm$).` },

    'string-tension': { term: 'String tension', cat: QCD,
      short: R`The energy per unit length $\sigma$ of the colour flux tube between a static quark and antiquark — the slope of the linear potential $V(r)\approx\sigma r$. Lattice QCD gives $\sqrt\sigma\approx440\MeV$, i.e. $\sigma\approx0.98\GeV/\mathrm{fm}$: a constant force of about $1.6\times10^5$ newtons, roughly the weight of 16 tonnes.` },

    'lattice-qcd': { term: 'Lattice QCD', cat: QCD,
      short: R`QCD on a discrete Euclidean spacetime lattice (Wilson, 1974): quark fields on sites, gluons as $\SU(3)$ link variables, with exact gauge invariance. Evaluated by Monte Carlo methods on supercomputers, it computes hadron masses, quark masses, $\alpha_s$ and the string tension from first principles — the main non-perturbative tool of QCD.` },

    'chiral-symmetry': { term: 'Chiral symmetry', cat: QCD,
      short: R`The symmetry of QCD with massless quarks under independent rotations of left- and right-handed quarks, $\U(n_f)_L\times\U(n_f)_R$. The quark condensate breaks $\SU(n_f)_L\times\SU(n_f)_R$ spontaneously to $\SU(n_f)_V$, producing light pseudo-Goldstone bosons (pions); $\U(1)_A$ is broken by the anomaly; quark masses break the symmetry explicitly.`,
      long: R`Decomposition: $\U(n_f)_L\times\U(n_f)_R=\SU(n_f)_L\times\SU(n_f)_R\times\U(1)_V\times\U(1)_A$ up to a discrete quotient, where $\U(1)_V$ is baryon number, exactly conserved in QCD. The coset $(\SU(n_f)_L\times\SU(n_f)_R)/\SU(n_f)_V$ has dimension $n_f^2-1$: three pions for $n_f=2$, the octet $\pi,K,\eta$ for $n_f=3$. Small quark masses tilt the vacuum manifold, giving the Gell-Mann–Oakes–Renner relation $F_\pi^2m_\pi^2=(m_u+m_d)\Sigma$ with $F_\pi=92.1\MeV$ and condensate $\Sigma^{1/3}=272\MeV$. The $\U(1)_A$ anomaly makes the $\eta'$ heavy, $958\MeV$ (’t Hooft; Witten and Veneziano). Together with confinement, chiral symmetry breaking generates most of the nucleon mass; Nambu, who recognised spontaneous symmetry breaking in particle physics, shared the 2008 Nobel Prize.` },

    'quark-condensate': { term: 'Quark condensate', cat: QCD,
      short: R`The vacuum expectation value $\langle\bar qq\rangle=\langle\bar q_Lq_R+\bar q_Rq_L\rangle\ne0$ of QCD. It is not invariant under separate left and right rotations, so it signals spontaneous chiral symmetry breaking. Lattice value: $\langle\bar qq\rangle\approx-(272\MeV)^3$ ($\overline{\rm MS}$, $2\GeV$). It enters the GMOR relation $F_\pi^2m_\pi^2=(m_u+m_d)\Sigma$ with $\Sigma=-\langle\bar qq\rangle$.` },

    'theta-term': { term: 'θ-term and the strong CP problem', cat: QCD,
      short: R`QCD allows the term $\theta\frac{g_s^2}{32\pi^2}G^a_{\mu\nu}\tilde G^{a\mu\nu}$, a total derivative that matters through topology (instantons) and violates P and CP. The physical combination $\bar\theta$ of $\theta$ and the quark-mass phase is bounded by the neutron EDM, $\abs{d_n}\lt1.8\times10^{-26}\,e\,\mathrm{cm}$, to $\abs{\bar\theta}\lesssim10^{-10}$. Why it is so small is the strong CP problem; axions are one proposed answer.` },

    'instanton': { term: 'Instanton', cat: QCD,
      short: R`A finite-action solution of the Euclidean (imaginary-time) Yang–Mills equations, self-dual or anti-self-dual ($F=\pm\star F$) and localised in space and time. Instantons carry an integer topological charge from $\pi_3(\SU(N))=\Z$ (a Chern number) and describe tunnelling between topologically distinct vacua; they make $\theta$ physical and break $\U(1)_A$ (’t Hooft). The basic example is the BPST instanton (1975).` },

    'parton': { term: 'Parton', cat: QCD,
      short: R`Feynman’s name for the point-like constituents of a hadron probed in high-energy collisions — quarks, antiquarks and gluons. At large momentum transfer they act as nearly free particles (asymptotic freedom), so cross-sections factorise into parton distribution functions times partonic cross-sections. Deep inelastic scattering at SLAC (1968–69) first revealed them.` },

    'jet': { term: 'Jet', cat: QCD,
      short: R`A collimated spray of hadrons produced when a high-energy quark or gluon fragments: confinement converts the coloured parton into colourless hadrons moving roughly along its direction. Jets are the observable footprints of partons; three-jet events at PETRA (1979) gave direct evidence for the gluon.` },

    'quark-gluon-plasma': { term: 'Quark–gluon plasma', cat: QCD,
      short: R`The state of QCD matter at very high temperature or density in which hadrons dissolve and quarks and gluons are no longer confined to individual hadrons. At zero baryon density and physical quark masses the transition is a smooth crossover near $T_c\approx155\MeV$, about $1.8\times10^{12}$ kelvin. It filled the universe microseconds after the Big Bang and is recreated in heavy-ion collisions.` },

    'polyakov-loop': { term: 'Polyakov loop', cat: QCD,
      short: R`The trace of the Wilson line winding once around the periodic Euclidean time direction at temperature $T$: $L(\boldsymbol x)=\tfrac1N\Tr\,\Pexp\big(\ii g\int_0^{1/T}A_0\,\dd\tau\big)$. Its expectation value $\sim e^{-F_q/T}$ measures the free energy $F_q$ of a static quark: in pure Yang–Mills theory $\langle L\rangle=0$ (confined, centre symmetry unbroken) or $\ne0$ (deconfined).` },

    'dimensional-transmutation': { term: 'Dimensional transmutation', cat: QCD,
      short: R`The appearance of a mass scale in a classically scale-invariant theory through renormalisation. Massless QCD has only a dimensionless coupling, yet its running defines $\Lambda_{\rm QCD}$: at one loop $\Lambda=\mu\exp[-8\pi^2/(\beta_0g_s^2(\mu))]$, independent of $\mu$. In the chiral limit every hadron mass is a pure number times $\Lambda$.` },

    /* -------------------------------------------------- Symmetry breaking & the Higgs */

    'ssb': { term: 'Spontaneous symmetry breaking', cat: HIG,
      short: R`The laws (the Lagrangian) are symmetric but the ground state is not: the symmetric configuration is unstable, and the system settles into one of many equivalent vacua related by the symmetry. Examples: a ferromagnet picking a magnetisation direction; the Mexican-hat potential. A broken continuous global symmetry implies Goldstone bosons.`,
      long: R`The vacua form a manifold $G/H$, with $H$ the stabiliser of the chosen vacuum, and an <em>order parameter</em> — a non-invariant quantity with a non-zero expectation value — distinguishes them: the magnetisation, the quark condensate $\langle\bar qq\rangle$, the Higgs field in a fixed gauge. Genuine spontaneous breaking needs infinitely many degrees of freedom: in quantum mechanics tunnelling restores a symmetric ground state, but in infinite volume the different vacua become superselection sectors that no local operator connects. Continuous global symmetries cannot break spontaneously in two spacetime dimensions (Coleman), nor in two-dimensional systems at non-zero temperature (Mermin–Wagner). For gauge symmetries “breaking” is gauge-fixed language (Elitzur’s theorem); the invariant physics is the Higgs mechanism, with massive vector bosons instead of Goldstone bosons.` },

    'vacuum': { term: 'Vacuum (ground state)', cat: HIG,
      short: R`The state of lowest energy of a quantum field theory — not “nothing”, but a state in which fields fluctuate and may have non-zero expectation values, such as the Higgs field or the quark condensate. Particles are excitations above it. If the vacuum is not invariant under a symmetry of the laws, that symmetry is spontaneously broken.` },

    'vev': { term: 'Vacuum expectation value', cat: HIG,
      short: R`The ground-state average $\langle0|\phi|0\rangle$ of a field. A non-zero vev of a field that is not invariant signals symmetry breaking; Lorentz invariance allows vevs only for scalars (including composites such as $\bar qq$). In a fixed gauge the Higgs vev is $\langle\Phi\rangle=(0,v/\sqrt2)^T$ with $v=(\sqrt2G_F)^{-1/2}=246.22\GeV$, which sets the scale of all electroweak masses.` },

    'vacuum-manifold': { term: 'Vacuum manifold', cat: HIG,
      short: R`The set of all minima of the potential, $\mathcal M_0=\{\phi:V(\phi)=V_{\min}\}$. If the symmetry group $G$ acts transitively on it with stabiliser $H$ (the unbroken subgroup), $\mathcal M_0\cong G/H$. Mexican hat: a circle; Standard Model Higgs: $\Phi^\dagger\Phi=v^2/2$, a 3-sphere. In relativistic theories its dimension counts Goldstone modes; its topology classifies defects (domain walls, strings, monopoles).` },

    'goldstone-boson': { term: 'Goldstone boson', cat: HIG,
      short: R`A massless spin-0 particle arising when a continuous global symmetry is spontaneously broken (one per broken generator in relativistic theories); it corresponds to slow motion along the vacuum manifold — the flat rim of the Mexican hat. Examples: phonons in superfluids and, approximately, pions. In gauge theories the would-be Goldstones are absorbed as longitudinal polarisations of massive vector bosons.` },

    'goldstone-theorem': { term: 'Goldstone’s theorem', cat: HIG,
      short: R`In a Lorentz-invariant theory, spontaneous breaking of a continuous global symmetry $G\to H$ yields $\dim G-\dim H$ massless spin-0 particles, one per broken generator (Goldstone, 1961; Goldstone, Salam and Weinberg, 1962). It does not apply to gauge symmetries (Higgs mechanism); without Lorentz invariance the counting changes (Watanabe and Murayama).`,
      long: R`Classical proof: invariance of the potential, $V(e^{\epsilon^at^a}\phi)=V(\phi)$ with real antisymmetric generators $t^a$ acting on real fields, gives $\frac{\partial V}{\partial\phi_i}(t^a\phi)_i=0$ for all $\phi$; differentiating at a minimum $\phi_0$ yields $M^2\,t^a\phi_0=0$, so every broken generator ($t^a\phi_0\ne0$) provides a zero eigenvector of the mass matrix. Quantum proof: if a conserved charge $Q^a$ does not annihilate the vacuum, $\langle0|[Q^a,\phi]|0\rangle\ne0$ for some field, and the current correlator must contain a massless pole. Examples: $\Or(N)\to\Or(N-1)$ gives $N-1$ Goldstone bosons; two-flavour chiral symmetry breaking gives three pions; a superfluid has a phonon. Non-relativistically the count can differ: a ferromagnet has a single magnon, with $\omega\propto k^2$, for two broken generators. Small explicit breaking gives pseudo-Goldstone bosons with $m^2$ proportional to the breaking.` },

    'pseudo-goldstone': { term: 'Pseudo-Goldstone boson', cat: HIG,
      short: R`A light but not massless spin-0 particle that arises when a spontaneously broken symmetry is also slightly broken explicitly — a tilted Mexican hat. Its squared mass is proportional to the explicit breaking: pions, with $m_\pi^2\propto m_u+m_d$ (Gell-Mann–Oakes–Renner), are pseudo-Goldstone bosons of chiral symmetry; kaons and the $\eta$ are heavier because $m_s$ is larger.` },

    'higgs-mechanism': { term: 'Higgs mechanism', cat: HIG,
      short: R`How gauge bosons acquire mass without spoiling the gauge invariance of the laws: a scalar field with a non-zero vacuum value turns would-be Goldstone bosons into longitudinal polarisations of the gauge fields. In the electroweak theory three of the four real Higgs components are absorbed by $W^\pm$ and $Z$, giving $m_W=\tfrac12gv$ and $m_Z=\tfrac12\sqrt{g^2+g'^2}\,v$; the photon stays massless.`,
      long: R`Abelian model: with $D_\mu=\partial_\mu-\ii qA_\mu$ and $\phi=\tfrac1{\sqrt2}(v+h)e^{\ii\theta/v}$, the kinetic term contains $\tfrac12q^2v^2\big(A_\mu-\tfrac{1}{qv}\partial_\mu\theta\big)^2$: the Goldstone field $\theta$ can be absorbed into $A_\mu$ by a gauge transformation, which then has mass $m_A=qv$. Degrees of freedom are conserved, $2+2=3+1$. Anderson (1963) described the mechanism in superconductors; Englert and Brout, Higgs, and Guralnik, Hagen and Kibble (1964) in relativistic field theory; Weinberg (1967) and Salam (1968) applied it to $\SU(2)\times\U(1)$; ’t Hooft (1971) showed the resulting theories to be renormalisable. Strictly, a local symmetry cannot break (Elitzur): the gauge-invariant content is a spectrum of massive vector bosons and no Goldstone bosons. Nobel Prize 2013: Englert and Higgs.` },

    'higgs-field': { term: 'Higgs field', cat: HIG,
      short: R`The complex scalar $\SU(2)_L$ doublet $\Phi=(\phi^+,\phi^0)^T$ with hypercharge $Y=\tfrac12$: four real fields. Its potential $V=-\mu^2\Phi^\dagger\Phi+\lambda(\Phi^\dagger\Phi)^2$ is minimised on $\Phi^\dagger\Phi=v^2/2$; in unitary gauge $\Phi=(0,(v+h)/\sqrt2)^T$. Three components become the longitudinal $W^\pm$ and $Z$; the fourth is the Higgs boson.`,
      long: R`Tree-level parameters: $v=\sqrt{\mu^2/\lambda}=246.22\GeV$, $\lambda=m_H^2/(2v^2)\approx0.129$ and $\mu=m_H/\sqrt2\approx88.5\GeV$. Yukawa couplings to fermions give the masses $m_f=y_fv/\sqrt2$; the conjugate doublet $\tilde\Phi=\ii\sigma^2\Phi^*$, with $Y=-\tfrac12$, gives mass to the up-type quarks. The potential has an accidental $\SO(4)$ symmetry, the origin of custodial symmetry and of $\rho=1$. It is the only elementary scalar field of the Standard Model, and the sensitivity of its mass parameter to heavy physics is the hierarchy problem. Gauge-invariant statements use combinations such as $\Phi^\dagger\Phi$, which equals $\tfrac12(v+h)^2$ in unitary gauge.` },

    'higgs-boson': { term: 'Higgs boson', cat: HIG,
      short: R`The neutral spin-0 particle $h$, the quantum of the radial excitation of the Higgs field about its vacuum value. Discovered by ATLAS and CMS (announced 4 July 2012), with $m_H=125.1\GeV$. As predicted, its couplings are proportional to fermion masses and to squared $W$ and $Z$ masses; its self-coupling is not yet measured. Nobel Prize 2013 to Englert and Higgs.`,
      long: R`Standard Model expectations at $m_H=125.1\GeV$: total width $\Gamma_H\approx4.1\MeV$; branching ratios $b\bar b$ 58.1 %, $WW^*$ 21.5 %, $gg$ 8.2 %, $\tau\tau$ 6.3 %, $c\bar c$ 2.9 %, $ZZ^*$ 2.6 %, $\gamma\gamma$ 0.23 % (LHC Higgs Cross Section Working Group). At the LHC it is produced mainly by gluon fusion through a top-quark loop. The discovery channels were $\gamma\gamma$ and $ZZ^*\to4\ell$, with significances of 5.9σ (ATLAS) and 5.0σ (CMS). Spin-parity $0^+$ is strongly favoured, and the measured couplings agree with the Standard Model within the present precision. The self-coupling, which probes the shape of the potential, is only loosely constrained: $-0.71\lt\kappa_\lambda\lt6.1$ at 95 % CL (ATLAS and CMS combined).` },

    'unitary-gauge': { term: 'Unitary gauge', cat: HIG,
      short: R`The gauge in which the would-be Goldstone fields are set to zero, e.g. $\Phi=(0,(v+h)/\sqrt2)^T$, so that only physical particles appear: massive $W$ and $Z$ with three polarisations each, and the Higgs boson $h$. It is ideal for reading off masses and couplings, but its massive-vector propagators behave badly at high momentum, so loop calculations prefer $R_\xi$ gauges.` },

    'r-xi-gauge': { term: 'R<sub>ξ</sub> gauges', cat: HIG,
      short: R`A one-parameter family of gauge-fixing conditions for spontaneously broken gauge theories (’t Hooft, 1971, for $\xi=1$; general $\xi$: Fujikawa, Lee and Sanda, 1972) that cancel the mixing between gauge bosons and would-be Goldstones. Gauge propagators then fall like $1/k^2$, making renormalisability manifest, while Goldstones and ghosts acquire gauge-dependent squared masses $\xi m^2$. $\xi\to\infty$ gives unitary gauge, $\xi=1$ the Feynman–’t Hooft gauge.`,
      long: R`In the abelian Higgs model with $D_\mu=\partial_\mu-\ii qA_\mu$ and $\phi=\tfrac1{\sqrt2}(v+h+\ii\chi)$, the kinetic term contains the mixing $-qv\,A^\mu\partial_\mu\chi$. Adding $-\frac1{2\xi}(\partial^\mu A_\mu+\xi qv\chi)^2$ cancels it up to a total derivative and leaves the vector propagator $\frac{-\ii}{k^2-m_A^2}\big[\eta^{\mu\nu}-(1-\xi)\frac{k^\mu k^\nu}{k^2-\xi m_A^2}\big]$, a Goldstone mass squared $\xi m_A^2$, and ghosts with the same mass. Physical amplitudes are independent of $\xi$ — a useful check in calculations — because the unphysical poles at $k^2=\xi m_A^2$ cancel between vector, Goldstone and ghost contributions. The same construction, with matrix-valued masses, applies to the $W$ and $Z$ of the electroweak theory.` },

    'yukawa-coupling': { term: 'Yukawa coupling', cat: HIG,
      short: R`A coupling $y$ between a scalar and two fermions, $-y\,\phi\bar\psi\psi$, named after Yukawa’s 1935 meson theory. In the Standard Model terms such as $-y_e\bar L_L\Phi e_R+\hc$ couple fermions to the Higgs doublet, and its vacuum value turns them into masses $m_f=y_fv/\sqrt2$, from $y_e\approx2.9\times10^{-6}$ to $y_t\approx0.99$ — an unexplained hierarchy.` },

    'equivalence-theorem': { term: 'Goldstone-boson equivalence theorem', cat: HIG,
      short: R`At energies $E\gg m_W$, amplitudes with longitudinally polarised $W$ and $Z$ bosons equal those with the corresponding eaten Goldstone bosons, up to corrections of order $m_W/E$ (anticipated by Cornwall, Levin and Tiktopoulos, 1974, and by Vayonakis; formulated by Lee, Quigg and Thacker, 1977; first general argument by Chanowitz and Gaillard, 1985). It explains why $W_LW_L$ scattering probes the Higgs sector.` },

    'elitzur-theorem': { term: 'Elitzur’s theorem', cat: HIG,
      short: R`A local gauge symmetry cannot break spontaneously (Elitzur, 1975): without gauge fixing, every local quantity with no gauge-invariant part, such as $\Phi(x)$, has zero expectation value. Non-local or gauge-fixed order parameters, like $\langle\Phi\rangle$ in Landau gauge, may be non-zero. “Electroweak symmetry breaking” is thus gauge-fixed language; its invariant content is the spectrum: massive $W$, $Z$, $h$, no Goldstone bosons.`,
      long: R`Elitzur worked in lattice gauge theory, where gauge invariance is exact without gauge fixing. A gauge transformation on finitely many sites changes a symmetry-breaking source term by an amount independent of the volume, so, unlike for a global symmetry, no barrier grows with the volume, and averaging over such transformations makes the expectation values of these local quantities vanish once the source is removed. In practice one fixes a gauge: in Landau gauge constant transformations survive as a global symmetry, for which $\langle\Phi\rangle\ne0$ is a legitimate but gauge-dependent order parameter, and perturbation theory proceeds as usual. Gauge-invariant composites — e.g. $\Phi^\dagger\Phi=\tfrac{v^2}2+vh+\tfrac{h^2}2$ in unitary gauge — reproduce the elementary fields at leading order (Fröhlich, Morchio and Strocchi, 1981). For a Higgs field in the fundamental representation the “Higgs” and “confinement” regimes are analytically connected (Osterwalder and Seiler; Fradkin and Shenker): no local gauge-invariant order parameter separates them.` },

    'superconductivity': { term: 'Superconductivity', cat: HIG,
      short: R`The state of certain materials below a critical temperature, with zero electrical resistance and expulsion of magnetic fields (the Meissner effect). Electrons bind into Cooper pairs whose condensate, a scalar order parameter of charge $-2e$, gives the photon an effective mass inside the material — the condensed-matter prototype of the Higgs mechanism (Anderson, 1963).` },

    'meissner-effect': { term: 'Meissner effect', cat: HIG,
      short: R`The expulsion of magnetic fields from a superconductor: inside, $\boldsymbol B$ decays exponentially over the London penetration depth, $\nabla^2\boldsymbol B=\boldsymbol B/\lambda_L^2$. It shows that the photon is effectively massive in the superconducting medium, $m_A=1/\lambda_L$ — the Higgs mechanism in the laboratory. Discovered by Meissner and Ochsenfeld in 1933.` },

    'penetration-depth': { term: 'London penetration depth', cat: HIG,
      short: R`The length $\lambda_L$ over which a magnetic field decays inside a superconductor, $B(x)=B_0e^{-x/\lambda_L}$; typically tens to hundreds of nanometres. In particle-physics language it is the inverse mass of the photon in the medium, $\lambda_L=1/m_A$ (in natural units). Introduced by F. and H. London (1935).` },

    'cooper-pair': { term: 'Cooper pair', cat: HIG,
      short: R`A bound pair of electrons (Cooper, 1956), of charge $-2e$. The pairs condense into one coherent quantum state, making the material superconducting, with flux quantum $h/2e$. In conventional (BCS) superconductors the partners have opposite momenta and spins and attract through lattice vibrations (phonons). In the Higgs analogy the pair condensate plays the role of the Higgs field.`,
      long: R`Cooper (1956) showed that an arbitrarily weak attraction binds two electrons near the Fermi surface into a pair; Bardeen, Cooper and Schrieffer (1957) built the theory of the condensate of such pairs. In conventional superconductors the attraction comes from the exchange of phonons, and the pairs are spin singlets with zero total momentum. In unconventional superconductors electrons still pair — the flux quantum is still $h/2e$ — but not as in the BCS phonon picture: in the copper-oxide (cuprate) high-temperature superconductors, for instance, the pairs have $d$-wave symmetry and the pairing mechanism is still debated. In every case the condensate is described by a complex order parameter of charge $-2e$, the counterpart of the Higgs field in Ginzburg–Landau theory.` },

    'hierarchy-problem': { term: 'Hierarchy (naturalness) problem', cat: HIG,
      short: R`The puzzle of why the Higgs mass, $125\GeV$, lies so far below much higher scales such as the Planck scale ($\sim10^{19}\GeV$), when quantum corrections to $m_H^2$ from heavy particles coupled to the Higgs field are proportional to their masses squared. It is a question of naturalness (fine-tuning), not an inconsistency; proposed answers include supersymmetry and compositeness.` },

    'vacuum-stability': { term: 'Vacuum stability and metastability', cat: HIG,
      short: R`Whether the electroweak vacuum is the lowest state of the Higgs potential. Extrapolating the measured couplings, the quartic coupling $\lambda(\mu)$ turns negative near $10^{10}$–$10^{11}\GeV$, driven by the top Yukawa coupling, so our vacuum appears metastable, with a lifetime vastly exceeding the age of the universe. The conclusion is sensitive to $m_t$ and $\alpha_s$.` },

    'seesaw': { term: 'Seesaw mechanism', cat: HIG,
      short: R`A mechanism for tiny neutrino masses: heavy right-handed Majorana neutrinos of mass $M$, coupled to the light ones through a Dirac mass $m_D=yv/\sqrt2$, induce light masses $m_\nu\approx m_D^2/M$. With $m_D\sim100\GeV$ and $M\sim10^{14}\GeV$ this gives $m_\nu\sim0.1\eV$. Integrating out the heavy states produces the dimension-5 Weinberg operator.` },

    /* ------------------------------------------------------------- Experiment & units */

    'electronvolt': { term: 'Electronvolt (eV, GeV)', cat: EXP,
      short: R`The energy an electron gains across a potential difference of one volt, $1\eV=1.602\times10^{-19}\,\mathrm J$. With $c=1$ it also measures masses and momenta: $1\GeV=10^9\eV$, about the proton mass ($m_p=0.938\GeV$), and $1\TeV=10^3\GeV$. Lengths convert through $\hbar c=0.1973\GeV\,\mathrm{fm}$.` },

    'pdg': { term: 'Particle Data Group (PDG)', cat: EXP,
      short: R`The international collaboration that collects, evaluates and averages particle-physics measurements in the <em>Review of Particle Physics</em> (pdg.lbl.gov), published every two years. This site quotes reference values from the 2026 edition, and from the 2024 edition where noted — e.g. $m_Z=91.1879\GeV$ and $\alpha_s(m_Z)=0.1180$.` },

    'lep': { term: 'LEP', cat: EXP,
      short: R`The Large Electron–Positron collider at CERN (1989–2000), a 27 km ring whose tunnel now houses the LHC. Its four experiments (ALEPH, DELPHI, L3, OPAL) measured the $Z$ resonance with high precision — $m_Z$, $\Gamma_Z$, the number of light neutrinos — and, at LEP2, $W$-pair production, which tested the non-abelian gauge couplings.` },

    'lhc': { term: 'Large Hadron Collider (LHC)', cat: EXP,
      short: R`CERN’s proton–proton (and heavy-ion) collider in the former LEP tunnel. It collided protons at up to $13.6\TeV$ in Run 3 (2022 to June 2026) and is now being upgraded to the High-Luminosity LHC, due to restart in 2030. Its experiments ATLAS and CMS discovered the Higgs boson in 2012; LHCb studies flavour physics and exotic hadrons; ALICE the quark–gluon plasma.` },

    'significance': { term: 'Statistical significance (σ)', cat: EXP,
      short: R`How unlikely an observed excess would be if only background were present, quoted in Gaussian standard deviations: $3\sigma$ (one-sided $p\approx1.3\times10^{-3}$) counts as “evidence”, and $5\sigma$ ($p\approx2.9\times10^{-7}$) is the convention for an “observation” or discovery. The 2012 Higgs discovery papers reported $5.9\sigma$ (ATLAS) and $5.0\sigma$ (CMS).` }
  };
})();
