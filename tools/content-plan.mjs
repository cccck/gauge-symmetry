// Single source of truth for the chapter structure shared by BOTH tracks.
// Section ids, titles and figure placements are identical in graduate/ and explorer/;
// only the prose differs. tools/scaffold.mjs turns this into page skeletons and
// tools/check.mjs verifies that both tracks still match it.

export const TRACKS = {
  graduate: {
    label: 'Graduate',
    long: 'Graduate track',
    blurb: 'For advanced graduate students of mathematical physics',
  },
  explorer: {
    label: 'Explorer',
    long: 'Explorer track',
    blurb: 'For the keen-minded reader building the foundations',
  },
};

export const CHAPTERS = [
  {
    slug: 'prelude', file: 'prelude.html', num: 0, roman: '0', kicker: 'Prelude',
    title: 'The Mathematics of Symmetry',
    subtitle: 'Groups, Lie algebras, representations and connections — the language in which every force of the Standard Model is written.',
    card: 'Groups, Lie groups and algebras, representations, Noether’s theorem and gauge fields as connections on bundles.',
    sections: [
      {
        id: 'pre-symmetry', title: 'Symmetry as the organising principle',
        brief: [
          'Why the forces of the Standard Model are dictated by symmetry groups: G_SM = SU(3)_c × SU(2)_L × U(1)_Y.',
          'Role of each later chapter: Ch. I electroweak SU(2)_L×U(1)_Y → U(1)_em; Ch. II unbroken, confining SU(3)_c; Ch. III the Higgs mechanism that does the breaking.',
          'Noether: continuous symmetry ↔ conservation law (preview). Gauge = local redundancy vs global symmetry (preview, one paragraph).',
          'Units & conventions: natural units ħ = c = 1, energies in GeV, metric (+,−,−,−), summation convention; link to ../conventions.html.',
          'How to read this site: tracks, margin notes, figures, glossary popovers.',
        ],
        figures: [],
      },
      {
        id: 'pre-groups', title: 'Groups, actions and representations',
        brief: [
          'Group axioms; examples Z_n, S_3, (R,+), U(1), SO(3), SU(2); abelian vs non-abelian.',
          'Homomorphisms, kernels, normal subgroups and quotients; centre Z(G) (e.g. Z(SU(N)) ≅ Z_N).',
          'Group actions; orbits and stabilisers; orbit–stabiliser theorem: orbit ≅ G/H — essential later for vacuum manifolds.',
          'Representations ρ: G → GL(V); unitary reps; equivalence; reducible vs irreducible; complete reducibility for compact groups (averaging/Haar measure); Schur’s lemma and its consequence that Casimirs act as scalars on irreps.',
          'Direct sums, tensor products, dual/conjugate representations; real, pseudoreal and complex reps (the doublet of SU(2) is pseudoreal — used for the Higgs field Φ̃ = iσ²Φ*).',
          'Characters (brief).',
        ],
        figures: [],
      },
      {
        id: 'pre-lie-groups', title: 'Lie groups: smooth families of symmetries',
        brief: [
          'Matrix Lie groups GL(n), U(n), SU(n), O(n), SO(n), SL(2,C): defining conditions; dimensions n², n²−1, n(n−1)/2.',
          'Manifold structure; compactness, connectedness, simple connectivity: U(1) ≅ S¹ (π₁ = Z), SU(2) ≅ S³ (simply connected), SO(3) ≅ RP³ (π₁ = Z₂).',
          'One-parameter subgroups t ↦ exp(tX); tangent space at the identity; the matrix exponential; surjectivity of exp for compact connected groups.',
          'Figure lie-exp: the exponential map for U(1) (tangent line wrapping the circle) and for SO(3) (rotation vector in the ball of radius π with antipodal identification).',
        ],
        figures: ['lie-exp'],
      },
      {
        id: 'pre-lie-algebras', title: 'Lie algebras: the infinitesimal view',
        brief: [
          'g = T_e G; the bracket from the group commutator: g h g⁻¹ h⁻¹ = 1 + ε²[X,Y] + O(ε³) for g = e^{εX}, h = e^{εY}; BCH formula.',
          'Abstract definition: bilinear, antisymmetric, Jacobi identity; structure constants.',
          'Physicists’ convention U = exp(iα^a T^a), T^a Hermitian, [T^a,T^b] = i f^{abc} T^c, versus mathematicians’ anti-Hermitian generators.',
          'su(2): T^a = σ^a/2, f^{abc} = ε^{abc}; su(2) ≅ so(3) as Lie algebras while SU(2) → SO(3) is a 2:1 cover (local vs global).',
          'Adjoint representation Ad_g X = gXg⁻¹, ad_X Y = [X,Y]; (T^a_adj)_{bc} = −i f^{abc}.',
          'Killing form; simple and semisimple algebras; compact real forms; Cartan classification preview (su(n) = A_{n−1}).',
          'Casimir operators; quadratic Casimir j(j+1) for su(2).',
          'Figure commutator: four successive small rotations e^{εX}e^{εY}e^{−εX}e^{−εY} ≈ rotation by ε² about the third axis.',
        ],
        figures: ['commutator'],
      },
      {
        id: 'pre-reps', title: 'Representations of su(2) and the highest-weight idea',
        brief: [
          'Ladder operators J± = J₁ ± iJ₂, [J₃,J±] = ±J±, [J₊,J₋] = 2J₃; highest-weight construction; spin-j irreps of dimension 2j+1, weights m = −j,…,j; J² = j(j+1).',
          'Tensor products j₁ ⊗ j₂ = ⊕_{j=|j₁−j₂|}^{j₁+j₂} j; weights add; Clebsch–Gordan; ½ ⊗ ½ = 0 ⊕ 1 (antisymmetric singlet, symmetric triplet).',
          'Physical incarnations: spin, nuclear isospin (p, n), weak isospin (preview of Ch. I).',
          'Generalisation preview for Ch. II: Cartan subalgebra, weights as vectors, roots as weights of the adjoint, Weyl group.',
          'Figure su2-ladder: weight diagram of spin j with ladder action and the decomposition of j₁ ⊗ j₂ by peeling off highest weights.',
        ],
        figures: ['su2-ladder'],
      },
      {
        id: 'pre-fields', title: 'Fields, Lagrangians and Noether’s theorem',
        brief: [
          'Classical fields, Lagrangian density, action S = ∫d⁴x 𝓛, Euler–Lagrange equations.',
          'Examples: real and complex scalar (Klein–Gordon), Dirac field, Maxwell field.',
          'Lorentz group SO⁺(1,3), double cover SL(2,C), representations (j_L, j_R): Weyl spinors (½,0), (0,½), vector (½,½); γ⁵, P_L = (1−γ⁵)/2, P_R = (1+γ⁵)/2; Dirac = L ⊕ R; a mass term couples L and R.',
          'Noether’s theorem: global continuous symmetry → conserved current ∂_μJ^μ = 0 and charge Q = ∫J⁰ d³x; example U(1) phase symmetry → charge / fermion-number current.',
          'Quantum remarks (light): particles as field quanta, propagators, coupling constants, Feynman diagrams as perturbative bookkeeping.',
        ],
        figures: [],
      },
      {
        id: 'pre-gauge', title: 'Gauge fields as connections',
        brief: [
          'From global to local symmetry: ∂_μψ is not covariant; introduce a connection A_μ; D_μ = ∂_μ − i g A_μ; transformation laws (abelian, and non-abelian A_μ → U A_μ U⁻¹ − (i/g)(∂_μU)U⁻¹).',
          'Parallel transport, Wilson lines W(C) = P exp(i g ∫_C A); holonomy around closed loops; gauge-invariant Wilson loops Tr W(C).',
          'Curvature: [D_μ, D_ν] = −i g F_μν; F_μν = ∂_μA_ν − ∂_νA_μ − i g[A_μ, A_ν]; F → U F U⁻¹; Bianchi identity.',
          'Geometric language: principal G-bundle P → M, connection 1-form ω, curvature Ω = dω + ½[ω∧ω]; matter fields as sections of associated bundles P ×_G V; gauge transformations as changes of local trivialisation; Yang–Mills action ∝ ∫ Tr F∧⋆F.',
          'Aharonov–Bohm effect as physical holonomy; Dirac monopole, U(1)-bundles over S² classified by c₁ ∈ Z ↔ charge quantisation.',
          'Gauge invariance forbids a mass term A_μA^μ — the puzzle resolved in Ch. III.',
          'Figure gauge-bundle: U(1) bundle over a circle (torus/cylinder), sections, gauge transformations, horizontal lift and holonomy exp(i∮A).',
        ],
        figures: ['gauge-bundle'],
      },
      {
        id: 'pre-roadmap', title: 'The Standard Model at a glance',
        brief: [
          'Gauge group and matter content of one generation as left-handed Weyl fields: Q (3,2)_{1/6}, u^c (3̄,1)_{−2/3}, d^c (3̄,1)_{1/3}, L (1,2)_{−1/2}, e^c (1,1)_{1}; Higgs (1,2)_{1/2}; gauge bosons in the adjoint: (8,1)_0 ⊕ (1,3)_0 ⊕ (1,1)_0 — 12 gauge bosons.',
          'Three generations; 19 parameters of the minimal SM with massless neutrinos (3 gauge couplings, μ² and λ, 6 quark + 3 charged-lepton masses, 4 CKM parameters, θ_QCD).',
          'How Chapters I–III fit together (a map).',
        ],
        figures: [],
      },
    ],
  },
  {
    slug: 'electroweak', file: 'electroweak.html', num: 1, roman: 'I', kicker: 'Chapter I',
    title: 'Electroweak Unification',
    subtitle: 'How electromagnetism and the weak force emerge from one gauge theory, SU(2)_L × U(1)_Y, and why only a U(1) survives at low energies.',
    card: 'QED as a U(1) gauge theory, Fermi’s theory and its failure, SU(2) and Yang–Mills, chirality, anomalies, the Weinberg angle and precision tests.',
    sections: [
      {
        id: 'ew-overview', title: 'From β-decay to electroweak unification',
        brief: [
          'Phenomena: β-decay, muon decay, neutrino scattering; weak vs electromagnetic strength; range ħ/(m_W c) ≈ 2.5×10⁻³ fm.',
          'Historical timeline (history callout): Fermi 1933/34; Lee–Yang 1956; Wu 1957; V−A 1958; Glashow 1961; Weinberg 1967; Salam 1968; ’t Hooft–Veltman 1971–72; Gargamelle 1973; W and Z at CERN SPS (UA1/UA2) 1983; LEP 1989–2000; top quark 1995; Higgs 2012.',
          'What “unification” means here: one gauge theory with group SU(2)_L × U(1)_Y and two independent couplings g, g′, spontaneously broken to U(1)_em — a mixing, not a simple group (contrast with grand unification).',
          'Preview of key results: e = g sinθ_W, m_W = m_Z cosθ_W, Q = T³ + Y.',
        ],
        figures: [],
      },
      {
        id: 'ew-qed', title: 'QED as a U(1) gauge theory',
        brief: [
          'Dirac Lagrangian; global U(1) and its Noether current; gauging: D_μ = ∂_μ − i q A_μ with q = Qe (electron Q = −1), ψ → e^{iqα(x)}ψ, A_μ → A_μ + ∂_μα; F_μν; 𝓛_QED.',
          'Photon masslessness enforced by gauge invariance; Ward identity (mention).',
          'Compactness of U(1) and charge quantisation (Dirac); refer back to the bundle picture in the Prelude (prelude.html#pre-gauge).',
          'Running of α by vacuum polarisation (screening): α(0)⁻¹ ≈ 137.036 → α(m_Z)⁻¹ ≈ 128; contrast with QCD (Ch. II).',
        ],
        figures: [],
      },
      {
        id: 'ew-weak-puzzle', title: 'The weak interaction and Fermi’s theory',
        brief: [
          'Fermi current–current interaction with G_F; muon decay rate Γ = G_F² m_μ⁵/(192π³) (leading order).',
          'Parity violation (Lee–Yang, Wu); V−A structure; chirality projectors; only left-handed fermions (right-handed antifermions) take part in charged currents.',
          'G_F has mass dimension −2 → non-renormalisable; σ(ν_μ e → μ ν_e) = G_F² s/π grows with s and violates the J = 0 partial-wave unitarity bound σ ≤ 2π/s at √s ≈ (√2π/G_F)^{1/2} ≈ 617 GeV.',
          'Intermediate vector boson: G_F/√2 = g²/(8m_W²); t-channel W propagator tames the growth: σ = (G_F² m_W²/π)·s/(s + m_W²).',
          'A massive charged vector alone still fails (e⁺e⁻ → W⁺W⁻ grows); gauge structure with γ and Z exchange restores good behaviour — motivates a gauge theory + Higgs.',
          'Figure fermi-unitarity.',
        ],
        figures: ['fermi-unitarity'],
      },
      {
        id: 'ew-su2', title: 'SU(2): the group behind weak isospin',
        brief: [
          'SU(2) = {a₀𝟙 + i a·σ : a₀² + |a|² = 1} ≅ S³; U = exp(iθ n·σ/2) = cos(θ/2)𝟙 + i sin(θ/2) n·σ.',
          'Double cover SU(2) → SO(3): R_ij = ½Tr(σ_i U σ_j U†); kernel {±𝟙}; a 2π rotation acts as −𝟙 on spinors, 4π returns to 𝟙.',
          'Representations relevant here: doublets (j = ½) for left-handed fermions and the Higgs; the adjoint triplet for W¹, W², W³.',
          'Weak isospin vs nuclear isospin: same algebra, different physics.',
          'Pseudoreality: 2 ≅ 2̄ via ε = iσ².',
          'Figure su2-double-cover.',
        ],
        figures: ['su2-double-cover'],
      },
      {
        id: 'ew-yang-mills', title: 'Non-abelian gauge theory: Yang–Mills',
        brief: [
          'Yang–Mills 1954; D_μ = ∂_μ − i g W^a_μ T^a; gauge transformation law; W^a_μν = ∂_μW^a_ν − ∂_νW^a_μ + g ε^{abc} W^b_μ W^c_ν; 𝓛 = −¼ W^a_μν W^{aμν} = −½ Tr W_μν W^{μν}.',
          'Self-interactions: cubic and quartic vertices; physical consequences (WWγ, WWZ couplings tested at LEP2).',
          'No gauge-invariant mass term; Pauli’s objection to massless charged vector bosons.',
          'Geometric reading: curvature of a connection on an SU(2)-bundle.',
          'Renormalisability (’t Hooft–Veltman), including the spontaneously broken case.',
        ],
        figures: [],
      },
      {
        id: 'ew-chirality', title: 'Chirality and the representation content',
        brief: [
          'Chiral gauge theory: left- and right-handed Weyl components in different representations.',
          'One-generation table with (SU(3), SU(2))_Y, T³, Y, Q, using Q = T³ + Y: Q_L (3,2)_{1/6}; u_R (3,1)_{2/3}; d_R (3,1)_{−1/3}; L_L (1,2)_{−1/2}; e_R (1,1)_{−1}; three generations; no ν_R in the minimal SM.',
          'Why hypercharge is needed (Q is not an SU(2) generator for these multiplets); the photon couples to T³ + Y; an SU(2)-only model with γ = W³ (Georgi–Glashow 1972) is excluded by neutral currents.',
          'Mass terms ψ̄_Lψ_R are not gauge-invariant → fermion masses need the Higgs (Ch. III).',
          'Global structure: the faithfully acting group is (SU(3)×SU(2)×U(1))/Z₆ (mention; detail in graduate track).',
          'Figure isospin-hypercharge.',
        ],
        figures: ['isospin-hypercharge'],
      },
      {
        id: 'ew-anomalies', title: 'Anomaly cancellation: why quarks and leptons come together',
        brief: [
          'Classical symmetry vs quantum consistency: triangle diagrams; ABJ anomaly of a global symmetry (π⁰ → γγ) is harmless and observable; gauge anomalies must cancel.',
          'Anomaly coefficient A^{abc} ∝ Tr[T^a{T^b,T^c}] summed over left-handed Weyl fermions (right-handed ones enter conjugated, with a minus sign).',
          'Conditions for the SM: SU(3)³, SU(3)²U(1)_Y, SU(2)²U(1)_Y, U(1)_Y³, grav²U(1)_Y; Witten’s global SU(2) anomaly (even number of doublets: 3 + 1 = 4 per generation).',
          'Explicit arithmetic with SM hypercharges; cancellation per generation needs N_c = 3 and both quarks and leptons.',
          'Hypercharge quantisation from anomaly cancellation (with the SM field content, ratios are fixed).',
          'Figure anomaly-checker.',
        ],
        figures: ['anomaly-checker'],
      },
      {
        id: 'ew-lagrangian', title: 'The electroweak Lagrangian',
        brief: [
          '𝓛_EW = −¼W^a_μνW^{aμν} − ¼B_μνB^{μν} + Σ ψ̄ iγ^μD_μψ + (D_μΦ)†(D^μΦ) − V(Φ) + 𝓛_Yukawa.',
          'Covariant derivative on each multiplet, e.g. D_μL = (∂_μ − i g W^a_μ σ^a/2 + i (g′/2) B_μ)L and D_μe_R = (∂_μ + i g′ B_μ)e_R.',
          'Gauge fixing and Faddeev–Popov ghosts (mention); renormalisability.',
          'Parameter count of the electroweak sector.',
        ],
        figures: [],
      },
      {
        id: 'ew-mixing', title: 'Symmetry breaking and the Weinberg angle',
        brief: [
          'Higgs vacuum ⟨Φ⟩ = (0, v/√2)ᵀ (mechanism in Ch. III): unbroken generator Q = T³ + Y annihilates ⟨Φ⟩.',
          'W^± = (W¹ ∓ iW²)/√2; Z = cosθ_W W³ − sinθ_W B; A = sinθ_W W³ + cosθ_W B; tanθ_W = g′/g.',
          'Covariant derivative in the mass basis: D_μ = ∂_μ − i(g/√2)(W⁺_μT⁺ + W⁻_μT⁻) − i(g/cosθ_W)Z_μ(T³ − sin²θ_W Q) − i e A_μ Q, with e = g sinθ_W = g′ cosθ_W and T^± = T¹ ± iT².',
          'Masses m_W = gv/2, m_Z = m_W/cosθ_W, m_γ = 0.',
          'Lie-algebraic picture: the unbroken u(1)_em is a line in the Cartan subalgebra of su(2) ⊕ u(1); θ_W is the angle of that line with respect to the coupling-weighted invariant metric.',
          'Numbers and scheme dependence: on-shell s_W² = 1 − m_W²/m_Z² ≈ 0.223 vs MS-bar ŝ²(m_Z) ≈ 0.2313.',
          'Figure weinberg-mixing.',
        ],
        figures: ['weinberg-mixing'],
      },
      {
        id: 'ew-currents', title: 'Charged and neutral currents',
        brief: [
          '𝓛_CC = (g/√2)(W⁺_μ J^{μ+} + h.c.), J^{μ+} = ν̄_Lγ^μ e_L + ū_Lγ^μ V_CKM d_L; 𝓛_NC = e A_μ J^μ_em + (g/cosθ_W) Z_μ(J^μ_3 − sin²θ_W J^μ_em).',
          'Couplings g_L = T³ − Q sin²θ_W, g_R = −Q sin²θ_W, g_V = T³ − 2Q sin²θ_W, g_A = T³; table for ν, e, u, d.',
          'Low-energy limit: G_F/√2 = g²/(8m_W²) = 1/(2v²); ρ = 1 relates neutral- and charged-current strengths.',
          'Discovery of neutral currents (Gargamelle 1973); parity violation in polarised e–D scattering (SLAC E122, Prescott et al. 1978).',
          'Gauge cancellations in e⁺e⁻ → W⁺W⁻ at LEP2 (ν t-channel, γ and Z s-channel).',
          'Figure z-couplings.',
        ],
        figures: ['z-couplings'],
      },
      {
        id: 'ew-precision', title: 'Precision tests: the Z resonance and beyond',
        brief: [
          'Z lineshape: Breit–Wigner; Γ(Z → f f̄) = N_c G_F m_Z³ (g_V² + g_A²)/(6√2π) at tree level (× (1 + α_s/π) for quarks); hadronic peak cross-section σ⁰_had = 12π Γ_ee Γ_had/(m_Z² Γ_Z²).',
          'Invisible width and the number of light neutrinos N_ν (LEP).',
          'Radiative corrections: Δρ ∝ G_F m_t² predicted the top mass before its 1995 discovery; logarithmic sensitivity to m_H.',
          'W-mass measurements and the CDF 2022 tension with ATLAS/CMS/LHCb and with the SM prediction.',
          'Figure z-lineshape.',
        ],
        figures: ['z-lineshape'],
      },
      {
        id: 'ew-outlook', title: 'What unification means — and what it doesn’t',
        brief: [
          'SU(2)×U(1) is not simple: two couplings, θ_W is an input. Grand unification (e.g. SU(5), Georgi–Glashow 1974) predicts sin²θ_W = 3/8 at the unification scale with hypercharge normalised by √(3/5); running to m_Z lowers it toward the measured value (minimal non-SUSY SU(5) fails quantitatively); proton decay limits.',
          'Open questions: neutrino masses, origin of flavour, the hierarchy problem.',
          'Chapter summary (summary callout).',
        ],
        figures: [],
      },
    ],
  },
  {
    slug: 'strong', file: 'strong.html', num: 2, roman: 'II', kicker: 'Chapter II',
    title: 'The Strong Force',
    subtitle: 'SU(3) colour, gluons that carry charge, asymptotic freedom and confinement — the Lie-algebraic anatomy of quantum chromodynamics.',
    card: 'Flavour SU(3) and the Eightfold Way, colour, the algebra su(3), roots and weights, hadrons as colour singlets, running coupling, confinement and chiral symmetry breaking.',
    sections: [
      {
        id: 'qcd-overview', title: 'The strong force: from nuclei to quarks and gluons',
        brief: [
          'Nuclear binding, range ~1 fm; Yukawa’s pion (1935) as an effective description; the hadron zoo.',
          'QCD = SU(3) gauge theory of colour; hallmark phenomena: asymptotic freedom, confinement, chiral symmetry breaking; most of the visible mass of the universe arises from QCD dynamics rather than the Higgs.',
          'α_s ~ 1 at hadronic scales vs α_s(m_Z) ≈ 0.118.',
        ],
        figures: [],
      },
      {
        id: 'qcd-flavor', title: 'Flavour SU(3) and the Eightfold Way',
        brief: [
          'Isospin SU(2) (Heisenberg 1932), approximate because m_u ≈ m_d and EM is small; strangeness; Gell-Mann–Nishijima Q = I₃ + Y_h/2 with hadronic hypercharge Y_h = B + S — distinct from weak hypercharge.',
          'Baryon octet and decuplet, meson nonets; Gell-Mann–Okubo mass relations; the Ω⁻ predicted (1962) and discovered at Brookhaven (1964).',
          'Quark model (Gell-Mann; Zweig, 1964): flavour SU(3) is an approximate global symmetry broken mainly by m_s.',
          'Figure eightfold-way.',
        ],
        figures: ['eightfold-way'],
      },
      {
        id: 'qcd-color', title: 'Why colour? Three lines of evidence',
        brief: [
          'Δ⁺⁺ = uuu with spin 3/2 needs an antisymmetric extra label (Greenberg 1964; Han–Nambu 1965): colour singlet ε_ijk.',
          'R = σ(e⁺e⁻ → hadrons)/σ(e⁺e⁻ → μ⁺μ⁻) ≈ N_c Σ_q Q_q²: 2 (u,d,s), 10/3 (+c), 11/3 (+b), times (1 + α_s/π + …).',
          'π⁰ → γγ: rate ∝ N_c² via the ABJ anomaly; Γ = α²m_π³/(64π³f_π²)·(N_c/3)² ≈ 7.7 eV with f_π ≈ 92 MeV, matching experiment.',
          'Anomaly cancellation in the SM requires N_c = 3 (link to electroweak.html#ew-anomalies).',
          'Colour is an exact gauge symmetry; flavour is an approximate global one.',
        ],
        figures: [],
      },
      {
        id: 'qcd-su3', title: 'The Lie algebra su(3)',
        brief: [
          'Gell-Mann matrices λ^a; t^a = λ^a/2; Tr(t^a t^b) = ½δ^{ab}; [t^a, t^b] = i f^{abc} t^c.',
          'Nonzero structure constants: f^{123} = 1; f^{147} = f^{246} = f^{257} = f^{345} = ½; f^{156} = f^{367} = −½; f^{458} = f^{678} = √3/2. d-symbols: {λ^a, λ^b} = (4/3)δ^{ab}𝟙 + 2 d^{abc} λ^c.',
          'Cartan subalgebra (λ³, λ⁸), rank 2; ladder operators I±, U±, V± and three su(2) subalgebras.',
          'SU(3): dimension 8, centre Z₃, compact and simply connected.',
          'Figure gell-mann.',
        ],
        figures: ['gell-mann'],
      },
      {
        id: 'qcd-weights', title: 'Roots, weights and the representations of SU(3)',
        brief: [
          'Weights of the 3 in the (T³, T⁸) basis: (½, 1/(2√3)), (−½, 1/(2√3)), (0, −1/√3); the 3̄ has the negatives.',
          'Six roots (±1, 0), (±½, ±√3/2); simple roots; Cartan matrix [[2,−1],[−1,2]]; Dynkin diagram A₂; Weyl group S₃ (order 6).',
          'Highest weight (p, q) (Dynkin labels); dim(p,q) = (p+1)(q+1)(p+q+2)/2; C₂(p,q) = (p² + q² + pq + 3p + 3q)/3 so that C₂(3) = 4/3, C₂(8) = 3.',
          'Triality (p − q) mod 3 and the centre Z₃.',
          'Gluons = adjoint 8: six root vectors (colour–anticolour) plus two Cartan (zero-weight) states; why 8 and not 9 (SU(3), not U(3)).',
          'Figure su3-weights.',
        ],
        figures: ['su3-weights'],
      },
      {
        id: 'qcd-hadrons', title: 'Tensor products, colour singlets and hadrons',
        brief: [
          '3⊗3̄ = 8⊕1; 3⊗3 = 6⊕3̄; 3⊗3⊗3 = 10⊕8⊕8⊕1; 8⊗8 = 27⊕10⊕10̄⊕8⊕8⊕1.',
          'Colour singlets: mesons δ_ij q̄^i q^j/√3, baryons ε_ijk q^i q^j q^k/√6; zero triality; exotics allowed and observed: X(3872) (Belle 2003), LHCb pentaquarks (2015), T_cc⁺ (LHCb 2021); glueballs predicted by lattice QCD but not unambiguously identified.',
          'Young tableaux (brief).',
          'One-gluon-exchange colour factors: V_R(r) = ½[C₂(R) − C₂(R₁) − C₂(R₂)]·α_s/r: q q̄ singlet −4/3 (attractive), octet +1/6; qq in 3̄ −2/3 (attractive), in 6 +1/3.',
          'Figure su3-tensor.',
        ],
        figures: ['su3-tensor'],
      },
      {
        id: 'qcd-lagrangian', title: 'The QCD Lagrangian',
        brief: [
          '𝓛_QCD = −¼G^a_μνG^{aμν} + Σ_f q̄_f(iγ^μD_μ − m_f)q_f; D_μ = ∂_μ − i g_s t^a A^a_μ; G^a_μν = ∂_μA^a_ν − ∂_νA^a_μ + g_s f^{abc}A^b_μA^c_ν.',
          'Feynman-rule structure: quark–gluon vertex ∝ g_s γ^μ t^a, three- and four-gluon vertices ∝ f^{abc}; ghosts in covariant gauges.',
          'Group identities: Fierz t^a_ij t^a_kl = ½(δ_il δ_kj − δ_ij δ_kl/N); C_F = (N²−1)/(2N) = 4/3, C_A = N = 3, T_F = ½.',
          'Current quark masses (PDG); the θ-term θ g_s²/(32π²) G G̃ and the strong CP problem (|θ̄| ≲ 10⁻¹⁰ from the neutron EDM); axions (Peccei–Quinn 1977).',
          'Global symmetries: baryon number, flavour, approximate chiral symmetry.',
        ],
        figures: [],
      },
      {
        id: 'qcd-running', title: 'Asymptotic freedom',
        brief: [
          'Renormalisation and running couplings; β(g) = μ dg/dμ = −β₀ g³/(16π²) + …, β₀ = (11/3)C_A − (4/3)T_F n_f = 11 − 2n_f/3.',
          'Screening by quark loops vs antiscreening by gluon self-interaction (physical picture; gluons carry colour).',
          'α_s(Q²) = α_s(μ²)/[1 + β₀ α_s(μ²) ln(Q²/μ²)/(4π)] = 4π/[β₀ ln(Q²/Λ²)]; dimensional transmutation and Λ_QCD (scheme-dependent).',
          'Contrast with QED (β > 0, Landau pole). Asymptotic freedom needs n_f ≤ 16 for SU(3); Coleman–Gross: in 4D only non-abelian gauge theories can be asymptotically free.',
          'Gross–Wilczek and Politzer (1973), Nobel 2004; deep-inelastic scattering and Bjorken scaling (SLAC–MIT 1968–69); three-jet events at PETRA (1979).',
          'α_s(m_Z) world average.',
          'Figure running-coupling.',
        ],
        figures: ['running-coupling'],
      },
      {
        id: 'qcd-confinement', title: 'Confinement',
        brief: [
          'No isolated colour charges; Wilson-loop criterion: ⟨W(C)⟩ ~ exp(−σ·Area) ⇔ linear static potential; perimeter law otherwise.',
          'Cornell potential V(r) = −(4/3)α_s/r + σr with √σ ≈ 0.42–0.44 GeV (≈ 0.9–1 GeV/fm ≈ 1.5×10⁵ N).',
          'Flux tubes and strings; string breaking and hadronisation; jets.',
          'Lattice QCD (Wilson 1974): hadron masses from first principles.',
          'Centre symmetry and the Polyakov loop (pure gauge); deconfinement and the quark–gluon plasma (crossover around T ≈ 155 MeV for physical quark masses).',
          'Yang–Mills existence and mass gap (Clay Millennium problem).',
          'Figure confinement.',
        ],
        figures: ['confinement'],
      },
      {
        id: 'qcd-chiral', title: 'Chiral symmetry breaking and the origin of hadron mass',
        brief: [
          'Massless-quark symmetry U(N_f)_L × U(N_f)_R = SU(N_f)_L × SU(N_f)_R × U(1)_V × U(1)_A; condensate ⟨q̄q⟩ ≈ −(250 MeV)³ breaks SU(N_f)_L×SU(N_f)_R → SU(N_f)_V; N_f² − 1 Goldstones (pions for N_f = 2; pseudoscalar octet for N_f = 3).',
          'Explicit breaking by quark masses → pseudo-Goldstones; GMOR: f_π² m_π² = −(m_u + m_d)⟨q̄q⟩ (f_π ≈ 92 MeV convention).',
          'U(1)_A anomaly and the heavy η′ (’t Hooft; Witten–Veneziano).',
          'Proton mass budget: Higgs-generated quark masses contribute only a few per cent; the rest is QCD dynamics.',
          'Bridge to Ch. III: global SSB → Goldstones; gauge SSB → Higgs mechanism. The QCD condensate alone would give m_W ~ g f_π/2 ≈ 30 MeV.',
          'Figure mexican-hat with data-preset="chiral" (tilted hat → pseudo-Goldstone).',
        ],
        figures: ['mexican-hat:chiral'],
      },
      {
        id: 'qcd-outlook', title: 'Open problems and summary',
        brief: [
          'Mass gap and confinement proofs; strong CP; exotic hadrons; quark–gluon plasma; proton spin; lattice frontier.',
          'Chapter summary (summary callout).',
        ],
        figures: [],
      },
    ],
  },
  {
    slug: 'higgs', file: 'higgs.html', num: 3, roman: 'III', kicker: 'Chapter III',
    title: 'The Higgs Mechanism',
    subtitle: 'Spontaneous symmetry breaking, Goldstone bosons that are eaten, and the origin of the masses of the W, the Z and every charged fermion.',
    card: 'Spontaneous symmetry breaking and Goldstone’s theorem, the abelian Higgs model and superconductors, the SM doublet, gauge-boson and fermion masses, the Higgs boson and unitarity.',
    sections: [
      {
        id: 'higgs-overview', title: 'The puzzle of mass in a gauge theory',
        brief: [
          'Gauge invariance forbids m²A_μA^μ and, for chiral fermions, m ψ̄_Lψ_R; yet m_W ≈ 80 GeV, m_Z ≈ 91 GeV and fermion masses span ~12 orders of magnitude (neutrinos included).',
          'Resolution: the vacuum breaks the symmetry. History: Nambu (1960, superconductivity), Goldstone (1961), Anderson (1962/63), Englert–Brout, Higgs, Guralnik–Hagen–Kibble (1964), Weinberg (1967), ’t Hooft (1971), discovery (2012), Nobel (2013, Englert and Higgs).',
        ],
        figures: [],
      },
      {
        id: 'higgs-ssb', title: 'Spontaneous symmetry breaking',
        brief: [
          'Symmetric laws, asymmetric ground state: ferromagnet O(3) → O(2).',
          'Complex scalar with V = −μ²|φ|² + λ|φ|⁴: minimum at |φ| = v/√2, v = √(μ²/λ); vacuum manifold = orbit ≅ G/H (here a circle).',
          'Expansion around the vacuum: radial mode m² = 2μ² = 2λv²; angular mode massless.',
          'Quantum subtleties: infinite volume, superselection sectors, inequivalent vacua (graduate depth).',
          'Figure mexican-hat.',
        ],
        figures: ['mexican-hat'],
      },
      {
        id: 'higgs-goldstone', title: 'Goldstone’s theorem',
        brief: [
          'Statement: one massless spin-0 particle per broken generator of a continuous global symmetry; count dim G − dim H = dim(G/H) (Lorentz-invariant case; non-relativistic type-B Goldstones counted differently — Watanabe–Murayama).',
          'Classical proof: V(e^{iεT}φ) = V(φ) ⇒ M²_{ij}(T^aφ₀)_j = 0.',
          'Quantum argument (Goldstone–Salam–Weinberg 1962; current-algebra sketch).',
          'Examples: O(N) → O(N−1) gives N−1; chiral SU(2)×SU(2) → SU(2) gives 3 pions; superfluid phonon.',
          'Pseudo-Goldstones under small explicit breaking: m² ∝ breaking (tilted hat; refer to strong.html#qcd-chiral).',
        ],
        figures: [],
      },
      {
        id: 'higgs-abelian', title: 'The abelian Higgs model',
        brief: [
          'Scalar QED with the Mexican-hat potential; D_μ = ∂_μ − i q A_μ; φ = (v + h)e^{iθ/v}/√2; unitary gauge; m_A = q v, m_h = √(2λ) v.',
          'Counting degrees of freedom: 2 (massless photon) + 2 (complex scalar) = 3 (massive vector) + 1 (h).',
          'The eaten Goldstone becomes the longitudinal polarisation; R_ξ gauges (graduate).',
          'Superconductivity: Ginzburg–Landau, Cooper pairs of charge 2e, Meissner effect, London penetration depth λ_L = 1/m_A, flux quantum h/(2e), Abrikosov vortices (π₁(U(1)) = Z).',
          'Elitzur’s theorem: a local gauge symmetry cannot break spontaneously; “breaking” is gauge-fixed language; gauge-invariant formulation (’t Hooft; Fröhlich–Morchio–Strocchi).',
          'Figure meissner.',
        ],
        figures: ['meissner'],
      },
      {
        id: 'higgs-doublet', title: 'The Standard Model Higgs doublet',
        brief: [
          'Φ = (φ⁺, φ⁰)ᵀ ∈ (1,2)_{1/2}; V = −μ²Φ†Φ + λ(Φ†Φ)²; vacuum manifold Φ†Φ = v²/2 ≅ S³.',
          '⟨Φ⟩ = (0, v/√2)ᵀ; broken generators T¹, T², T³ − Y; unbroken Q = T³ + Y (check Q⟨Φ⟩ = 0).',
          'Parametrisation Φ = exp(iξ^aσ^a/(2v))(0, (v + h)/√2)ᵀ; unitary gauge; three Goldstones eaten by W±, Z.',
          'Accidental O(4) ≅ (SU(2)_L × SU(2)_R)/Z₂ symmetry of the potential; custodial SU(2)_V after breaking.',
          'Figure dof-counting.',
        ],
        figures: ['dof-counting'],
      },
      {
        id: 'higgs-gauge-masses', title: 'How W and Z acquire mass',
        brief: [
          '|D_μ⟨Φ⟩|² = (v²/8)[g²((W¹)² + (W²)²) + (gW³ − g′B)²] ⇒ m_W = gv/2, m_Z = √(g² + g′²) v/2, photon massless.',
          'Neutral mass matrix (v²/4)[[g², −gg′], [−gg′, g′²]] in the (W³, B) basis; eigenvectors at angle θ_W (link to electroweak.html#ew-mixing).',
          'ρ = m_W²/(m_Z² cos²θ_W) = 1 at tree level from custodial symmetry; general multiplets: ρ = Σ_i [T_i(T_i+1) − Y_i²] c_i v_i² / Σ_i 2Y_i² v_i² (c = 1 complex, ½ real); measured ρ₀ ≈ 1.',
          'v = (√2 G_F)^{−1/2} ≈ 246.22 GeV.',
          'Figure ew-mass-matrix.',
        ],
        figures: ['ew-mass-matrix'],
      },
      {
        id: 'higgs-yukawa', title: 'Fermion masses, Yukawa couplings and flavour',
        brief: [
          '𝓛_Y = −y_e L̄Φe_R − y_d Q̄Φd_R − y_u Q̄Φ̃u_R + h.c., Φ̃ = iσ²Φ* (pseudoreality); m_f = y_f v/√2; h f̄f coupling m_f/v.',
          'Three generations: Yukawa matrices, bi-unitary diagonalisation, V_CKM = U_L^{u†}U_L^{d}; counting: 36 real parameters − (27 − 1) broken U(3)³ generators = 10 = 6 masses + 3 angles + 1 CP phase; Kobayashi–Maskawa (≥ 3 generations for CP violation).',
          'Leptons and neutrinos: massless in the minimal SM; oscillations imply masses; Dirac (ν_R) vs Majorana (Weinberg operator, seesaw); PMNS.',
          'Hierarchy of Yukawas: y_e ≈ 2.9×10⁻⁶ … y_t ≈ 0.99.',
          'Figure yukawa-masses.',
        ],
        figures: ['yukawa-masses'],
      },
      {
        id: 'higgs-boson', title: 'The Higgs boson',
        brief: [
          'Unitary-gauge interactions: ½(∂h)² − ½m_H²h² − λvh³ − (λ/4)h⁴ + (2m_W²/v)hW⁺W⁻ + (m_Z²/v)hZZ + (m_W²/v²)h²W⁺W⁻ + (m_Z²/(2v²))h²ZZ − Σ_f (m_f/v) h f̄f.',
          'm_H² = 2λv² ⇒ λ ≈ 0.13 for m_H ≈ 125 GeV.',
          'LHC production: gluon fusion through a top loop dominates; VBF, VH, tt̄H.',
          'Decays and branching ratios; Γ_H ≈ 4 MeV in the SM; H → γγ via W and top loops.',
          'Discovery 4 July 2012 (ATLAS, CMS; Phys. Lett. B 716), γγ and ZZ* → 4ℓ; spin-parity 0⁺ favoured; couplings agree with the SM at the ~10% level; self-coupling not yet measured (κ_λ constraints).',
          'Figure higgs-decays.',
        ],
        figures: ['higgs-decays'],
      },
      {
        id: 'higgs-unitarity', title: 'Why the Higgs had to exist: unitarity',
        brief: [
          'Longitudinal polarisation ε_L^μ ≈ p^μ/m_W at high energy; W_L W_L scattering grows like s/v² without a Higgs.',
          'Goldstone-boson equivalence theorem: W_L ≈ eaten Goldstone at E ≫ m_W.',
          'M(W⁺_LW⁻_L → Z_LZ_L) ≈ s/v² (no Higgs) vs −(m_H²/v²)·s/(s − m_H²) (SM); J = 0 partial wave a₀ = M/(16π); |Re a₀| ≤ ½ violated at √s ≈ √(8π) v ≈ 1.2 TeV without a Higgs; Lee–Quigg–Thacker bound m_H ≲ 1 TeV (coupled channels: m_H² ≤ 8π√2/(3G_F)).',
          'The pattern: Fermi theory → W; W_L W_L → Higgs (link to electroweak.html#ew-weak-puzzle).',
          'Figure ww-unitarity.',
        ],
        figures: ['ww-unitarity'],
      },
      {
        id: 'higgs-open', title: 'Open questions: naturalness, stability and beyond',
        brief: [
          'Hierarchy/naturalness problem (sensitivity of m_H² to heavy scales) — framed carefully.',
          'Vacuum stability: λ(μ) turns negative around 10¹⁰–10¹¹ GeV for current m_t; the SM vacuum appears metastable with a lifetime far exceeding the age of the universe (Degrassi et al. 2012; Buttazzo et al. 2013).',
          'Electroweak phase transition: a crossover in the SM for m_H ≈ 125 GeV (lattice: first-order only for m_H ≲ 70 GeV) — implications for baryogenesis.',
          'Higgs self-coupling at HL-LHC; extended Higgs sectors, compositeness, supersymmetry; neutrino masses; Higgs portal.',
        ],
        figures: [],
      },
      {
        id: 'higgs-synthesis', title: 'Synthesis: the Standard Model as a Lie-theoretic structure',
        brief: [
          'Recap: G_SM, representations, breaking SU(3)×SU(2)×U(1)_Y → SU(3)×U(1)_em, mass generation.',
          'Dictionary table: generators ↔ gauge bosons; weights ↔ charges; roots ↔ charges of gauge bosons; Casimirs ↔ colour factors and β-function coefficients; cosets G/H ↔ vacuum manifolds and Goldstones; holonomy ↔ Aharonov–Bohm and Wilson loops (confinement); anomalies ↔ consistency of the representation content.',
          'Course summary (summary callout).',
        ],
        figures: [],
      },
    ],
  },
];

export const VIZ_IDS = [
  'lie-exp', 'commutator', 'su2-ladder', 'gauge-bundle',
  'fermi-unitarity', 'su2-double-cover', 'isospin-hypercharge', 'anomaly-checker',
  'weinberg-mixing', 'z-couplings', 'z-lineshape',
  'eightfold-way', 'gell-mann', 'su3-weights', 'su3-tensor', 'running-coupling', 'confinement',
  'mexican-hat', 'meissner', 'dof-counting', 'ew-mass-matrix', 'yukawa-masses', 'higgs-decays', 'ww-unitarity',
];
