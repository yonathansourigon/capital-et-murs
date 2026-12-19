/* ============================================================================
   src/data/immeubles.js — Repères d'immeubles vendus entiers à Rennes
   Ventes en monopropriété (aucun lot), source DGFiP (DVF), relevé du 19/12/2026.
   Prix au m² de surface bâtie : 1er quartile, médiane, 3e quartile. Échantillons
   courts : un repère, pas une cote. À actualiser deux fois par an.
   ========================================================================== */
export const REPERES = {
  commune: "35238",
  logements: { n: 20, q1: 2950, med: 3250, q3: 4040, periode: "mars 2023 à octobre 2025" },
  mixte: { n: 9, q1: 2120, med: 2830, q3: 3500, periode: "août 2023 à octobre 2025" },
};
