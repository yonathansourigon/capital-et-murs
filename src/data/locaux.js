/* ============================================================================
   src/data/locaux.js — Prix réels des locaux professionnels vendus
   Source DGFiP (DVF), relevé du 19/12/2026. Un seul local par vente, 25 à 200 m²,
   sans logement, hors vente sur plan, prix aberrants écartés. Prix au m² :
   1er quartile, médiane, 3e quartile. La source mélange boutiques et bureaux, et ne
   dit ni si le local était loué, ni le loyer : un repère, pas une cote.
   « centre » = moins de 900 m de la place de la République.
   À actualiser deux fois par an (et revoir les prix de référence du référentiel).
   ========================================================================== */
const R = "février 2024 à décembre 2025", M = "janvier 2023 à décembre 2025";
export const SURFACES = { min: 25, max: 200 };
export const VENTES_LOCAUX = {
  centre: { lieu: "au centre de Rennes", n: 81, q1: 2730, med: 3430, q3: 4080, periode: R },
  quartiers: { lieu: "à Rennes, hors du centre", n: 114, q1: 1860, med: 2650, q3: 3290, periode: R },
  "35051": { lieu: "à Cesson-Sévigné", n: 12, q1: 1840, med: 2670, q3: 3040, periode: "janvier 2024 à décembre 2025" },
  "35278": { lieu: "à Saint-Grégoire", n: 12, q1: 1970, med: 2050, q3: 2160, periode: M },
  "35055": { lieu: "à Chantepie", n: 11, q1: 1360, med: 1480, q3: 2480, periode: M },
  "35047": { lieu: "à Bruz", n: 17, q1: 1940, med: 2310, q3: 2780, periode: M },
  "35210": { lieu: "à Pacé", n: 11, q1: 1870, med: 3080, q3: 3670, periode: M },
  "35281": { lieu: "à Saint-Jacques-de-la-Lande", n: 7, q1: 1350, med: 1610, q3: 2140, periode: M },
  "35352": { lieu: "à Vern-sur-Seiche", n: 6, q1: 1500, med: 1790, q3: 2060, periode: M },
  "35024": { lieu: "à Betton", n: 7, q1: 2560, med: 2700, q3: 3260, periode: M },
};

export function ventesComparables({ asset, commune, secteur, surface }) {
  const s = +surface || 0;
  if (!["murs", "bureaux"].includes(asset) || s < SURFACES.min || s > SURFACES.max) return null;
  const v = VENTES_LOCAUX[commune === "35238" ? (secteur === "centre" ? "centre" : "quartiers") : commune];
  return v ? { ...v, low: v.q1 * s, high: v.q3 * s } : null;
}
