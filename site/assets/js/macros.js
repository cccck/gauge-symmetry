/*
 * Shared KaTeX macros. Loaded by every page (before core.js) and by tools/check.mjs,
 * so math that renders in the browser is exactly the math that is validated in CI.
 * Keep this file dependency-free and side-effect-free except for the global below.
 */
(function (root) {
  var M = {
    // Number systems
    "\\R": "\\mathbb{R}",
    "\\C": "\\mathbb{C}",
    "\\Z": "\\mathbb{Z}",
    "\\Q": "\\mathbb{Q}",
    // Lie groups (roman) and Lie algebras (fraktur)
    "\\U": "\\mathrm{U}",
    "\\SU": "\\mathrm{SU}",
    "\\SO": "\\mathrm{SO}",
    "\\Or": "\\mathrm{O}",
    "\\GL": "\\mathrm{GL}",
    "\\SL": "\\mathrm{SL}",
    "\\Sp": "\\mathrm{Sp}",
    "\\su": "\\mathfrak{su}",
    "\\so": "\\mathfrak{so}",
    "\\uu": "\\mathfrak{u}",
    "\\gl": "\\mathfrak{gl}",
    "\\slg": "\\mathfrak{sl}",
    "\\g": "\\mathfrak{g}",
    "\\h": "\\mathfrak{h}",
    "\\kk": "\\mathfrak{k}",
    // Operators
    "\\Tr": "\\operatorname{Tr}",
    "\\tr": "\\operatorname{tr}",
    "\\Ad": "\\operatorname{Ad}",
    "\\ad": "\\operatorname{ad}",
    "\\Lie": "\\operatorname{Lie}",
    "\\End": "\\operatorname{End}",
    "\\Hom": "\\operatorname{Hom}",
    "\\Aut": "\\operatorname{Aut}",
    "\\diag": "\\operatorname{diag}",
    "\\sgn": "\\operatorname{sgn}",
    "\\rank": "\\operatorname{rank}",
    "\\Pexp": "\\mathcal{P}\\exp",
    "\\one": "\\mathrm{1\\!\\!1}",
    // Physics shorthands
    "\\slashed": "\\mathrlap{\\,/}{#1}",
    "\\Lag": "\\mathcal{L}",
    "\\dd": "\\mathrm{d}",
    "\\ii": "\\mathrm{i}",
    "\\ee": "\\mathrm{e}",
    "\\vev": "\\langle #1 \\rangle",
    "\\abs": "\\left\\lvert #1 \\right\\rvert",
    "\\norm": "\\left\\lVert #1 \\right\\rVert",
    "\\half": "\\tfrac{1}{2}",
    "\\hc": "\\text{h.c.}",
    "\\sw": "s_{W}",
    "\\cw": "c_{W}",
    "\\thw": "\\theta_{W}",
    "\\GeV": "\\,\\mathrm{GeV}",
    "\\MeV": "\\,\\mathrm{MeV}",
    "\\TeV": "\\,\\mathrm{TeV}",
    "\\keV": "\\,\\mathrm{keV}",
    "\\eV": "\\,\\mathrm{eV}",
    "\\fm": "\\,\\mathrm{fm}",
    "\\nb": "\\,\\mathrm{nb}",
    "\\pb": "\\,\\mathrm{pb}",
    "\\rep": "\\mathbf{#1}",
    "\\crep": "\\overline{\\mathbf{#1}}"
  };
  root.KATEX_MACROS = M;
  if (typeof module !== "undefined" && module.exports) module.exports = M;
})(typeof window !== "undefined" ? window : globalThis);
