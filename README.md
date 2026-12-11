# Gauge Symmetry & the Standard Model — Lie groups at work

An interactive, long-form educational site on the Lie-group and Lie-algebra structure of the
Standard Model:

| | Chapter | Highlights |
|---|---|---|
| 0 | **Prelude: The Mathematics of Symmetry** | groups and representations, Lie groups and algebras, su(2) highest weights, Noether, gauge fields as connections on bundles |
| I | **Electroweak Unification** | QED as a U(1) gauge theory, Fermi theory and unitarity, SU(2) and Yang–Mills, chirality, anomaly cancellation, the Weinberg angle, the Z resonance |
| II | **The Strong Force** | the Eightfold Way, colour, su(3) roots and weights, hadrons as colour singlets, asymptotic freedom, confinement, chiral symmetry breaking |
| III | **The Higgs Mechanism** | spontaneous symmetry breaking, Goldstone’s theorem, the abelian Higgs model and superconductors, W/Z and fermion masses, the Higgs boson, unitarity |

Every chapter exists in **two tracks** with identical structure, section numbers and figures:

* **Graduate track** (`site/graduate/`): for advanced graduate students of mathematical physics.
* **Explorer track** (`site/explorer/`): for keen-minded readers who want the real mathematics
  with every step unpacked and many margin notes.

A selector in the header switches tracks and keeps your place. There are 24 interactive figures
(plain JavaScript, no frameworks), a searchable glossary with in-text popovers, and a
notation-and-conventions page. All mathematics is typeset with a vendored copy of
[KaTeX](https://katex.org), so the site has no runtime dependencies on third-party servers.

<p>
  <img src="docs/screenshots/graduate-electroweak.jpg" width="49%" alt="Graduate track, Chapter I, section 9: the vacuum and the unbroken generator, with a 'Common pitfall' box">
  <img src="docs/screenshots/explorer-electroweak.jpg" width="49%" alt="Explorer track, the same section: the generators acting on the vacuum step by step, with margin notes">
</p>
<p>
  <img src="docs/screenshots/figure-su3-weights.jpg" width="49%" alt="Interactive figure: weight diagram of the SU(3) adjoint with ladder moves, simple roots and Weyl chambers">
  <img src="docs/screenshots/figure-mexican-hat-dark.jpg" width="49%" alt="Interactive figure in the dark theme: the Mexican-hat potential with Higgs and Goldstone modes">
</p>

*The same section in the graduate and explorer tracks (top), and two of the interactive figures
(bottom; the second in the dark theme).*

## Run locally

```bash
npm install          # tooling only: KaTeX (for validation), an HTML parser, puppeteer-core
npm run serve        # → http://127.0.0.1:8000/
```

You can also open `site/index.html` directly in a browser.

## Quality checks

```bash
npm run check        # compiles every formula with KaTeX, checks links, anchors, glossary keys,
                     # citations, doubled cross-reference labels, figure modules and that both
                     # tracks match tools/content-plan.mjs
npm run smoke        # headless-Chrome pass over every page: console errors, unmounted figures,
                     # KaTeX render errors, display formulas wider than the column, margin notes
                     # colliding with figures (needs Google Chrome; set CHROME_PATH if it is elsewhere)
npm run smoke:mobile # the same at a 390 px phone viewport
npm run refs:sort    # put each page's reference list in order of first citation
node tools/smoke.mjs --only graduate/higgs.html --theme dark --report /tmp/smoke.json   # one page
node tools/shot.mjs "graduate/strong.html" --selector "#fig-su3-weights" --hide-chrome --out shot.png
                     # screenshot of one element once it and its figures have settled; --hide-chrome
                     # hides the sticky header and progress bar (see the options at the top of shot.mjs)
```

`site/dev/viz.html?id=<figure-id>` renders any single figure in isolation, and
`site/dev/components.html` shows every authoring component. The `dev/` folder is not deployed.

## Deploy to GitHub Pages

1. Create a repository on GitHub and push this folder to the `main` branch:
   ```bash
   git init -b main
   git add .
   git commit -m "Interactive notes on gauge symmetry and the Standard Model"
   git remote add origin git@github.com:<you>/<repo>.git
   git push -u origin main
   ```
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`: it installs the tooling, runs
   `npm run check` (a broken formula or link stops the deployment), and publishes `site/` to
   `https://<you>.github.io/<repo>/`. Pull requests run the validation only.

All links in the site are relative, so it works under any repository name or a custom domain.

## Project layout

```
site/                     the published site
  index.html              landing page
  graduate/*.html         graduate track (prelude, electroweak, strong, higgs)
  explorer/*.html         explorer track (same files)
  glossary.html           glossary (rendered from assets/js/glossary-data.js)
  conventions.html        notation, normalisations and reference values
  assets/css/main.css     design system (light and dark themes)
  assets/js/core.js       page runtime: math rendering, numbering, contents, popovers, lazy figures
  assets/js/viz-kit.js    toolkit shared by the interactive figures
  assets/js/viz/*.js      one module per interactive figure
  assets/vendor/katex/    KaTeX 0.19 (MIT licence)
  dev/                    figure harness and component gallery (not deployed)
tools/                    content plan, scaffolding, validation, screenshot and smoke tools
docs/                     authoring guide, figure specifications, reference values, bibliography,
                          screenshots for this README
```

## Editing

* `tools/content-plan.mjs` is the single source of truth for the chapter structure shared by both
  tracks; `npm run check` fails if a page drifts from it.
* Shared chrome (head, header, footer, chapter pager) lives between `<!-- BEGIN:x -->` /
  `<!-- END:x -->` markers and is regenerated with `node tools/scaffold.mjs --chrome`.
* Conventions and every quoted number are fixed in `docs/AUTHORING.md` and `docs/CONSTANTS.md`
  (values from the Particle Data Group’s *Review of Particle Physics*, 2026 edition).

## Licence

Choose a licence before publishing (for example CC BY 4.0 for the text and MIT for the code).
KaTeX is distributed under the MIT licence (`site/assets/vendor/katex/LICENSE`).
