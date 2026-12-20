/* ============================================================================
   src/data/immeubles.js — Repères d'immeubles vendus entiers à Rennes
   Ventes en monopropriété (aucun lot), source DGFiP (DVF), relevé du 20/12/2026.
   Détail : outils/ventes-dgfip.csv. Prix au m² de surface bâtie : 1er quartile,
   médiane, 3e quartile, par type et par taille. Échantillons courts : un repère,
   pas une cote. À actualiser deux fois par an.
   ========================================================================== */
export const COMMUNE = "35238";
// [surface max, nombre de ventes, 1er quartile, médiane, 3e quartile]
export const IMMEUBLES = {
  logements: { label: "de logements", periode: "2023 à 2025", tranches: [[120, 15, 3600, 3930, 4550], [1500, 17, 2960, 3210, 3520]] },
  mixte: { label: "avec commerce et logements", periode: "2021 à 2025", tranches: [[250, 16, 2410, 3140, 4050], [1500, 19, 1820, 2220, 3120]] },
  commerce: { label: "commerciaux, sans logement, à moins de 2 km du centre", periode: "2023 à 2025", tranches: [[250, 11, 2700, 2860, 4160], [1500, 8, 1180, 1690, 3090]] },
  commerceLoin: { label: "commerciaux, sans logement, à plus de 2 km du centre", periode: "2023 à 2025", tranches: [[1500, 32, 1120, 1610, 2260]] },
};

export function repereImmeuble({ commune, secteur, nbLogements, nbLocaux, surface }) {
  if (commune !== COMMUNE || !(surface > 0)) return null;
  const type = +nbLogements > 0 ? (+nbLocaux > 0 ? "mixte" : "logements") : +nbLocaux > 0 ? (secteur === "centre" ? "commerce" : "commerceLoin") : "logements";
  const t = IMMEUBLES[type], tr = t.tranches.find((x) => surface <= x[0]);
  if (!tr) return null;
  const [, n, q1, med, q3] = tr;
  return { type, label: t.label, periode: t.periode, n, q1, med, q3, low: q1 * surface, high: q3 * surface };
}
