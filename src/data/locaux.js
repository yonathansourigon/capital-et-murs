/* ============================================================================
   src/data/locaux.js — Prix réels des locaux professionnels vendus
   Source DGFiP (DVF), relevé du 20/12/2026, ventes de 2023 à 2025, sans logement,
   hors vente sur plan, prix aberrants écartés. Détail : outils/ventes-dgfip.csv.
   Prix au m² par tranche de surface : 1er quartile, médiane, 3e quartile.
   La source mélange boutiques, bureaux et locaux d'activité, et ne dit ni si le
   local était loué, ni le loyer : un repère, pas une cote.
   « centre » = moins de 900 m de la place de la République. « communes » : Cesson,
   Saint-Grégoire, Chantepie, Bruz, Saint-Jacques, Pacé, Vern et Betton réunies.
   À actualiser deux fois par an (et revoir les références du référentiel).
   ========================================================================== */
export const PERIODE = "2023 à 2025";
// [surface max, nombre de ventes, 1er quartile, médiane, 3e quartile]
export const VENTES_LOCAUX = {
  centre: { lieu: "au centre de Rennes", tranches: [[50, 32, 2820, 3800, 5370], [100, 56, 2770, 3410, 4390], [200, 28, 2780, 3190, 3800], [400, 13, 1360, 2590, 3390]] },
  quartiers: { lieu: "à Rennes, hors du centre", tranches: [[50, 63, 2580, 3460, 3910], [100, 57, 2070, 2670, 3140], [200, 46, 1450, 1990, 2470], [400, 30, 1170, 1750, 2160], [1500, 35, 810, 1280, 2420]] },
  communes: { lieu: "dans les communes voisines de Rennes", tranches: [[50, 27, 2030, 2670, 3050], [100, 30, 1710, 2170, 2980], [200, 30, 1470, 2070, 2490], [400, 42, 1140, 1430, 2110], [1500, 57, 940, 1190, 1590]] },
};
const MIN = 20;

export function ventesComparables({ asset, commune, secteur, surface }) {
  const s = +surface || 0;
  if (!["murs", "bureaux", "activite"].includes(asset) || s < MIN) return null;
  const zone = VENTES_LOCAUX[commune !== "35238" ? "communes" : secteur === "centre" ? "centre" : "quartiers"];
  const i = zone.tranches.findIndex((t) => s <= t[0]);
  if (i < 0) return null;
  const [max, n, q1, med, q3] = zone.tranches[i];
  return { lieu: zone.lieu, min: i ? zone.tranches[i - 1][0] : MIN, max, n, q1, med, q3, low: q1 * s, high: q3 * s };
}

/* Communes voisines ayant au moins 20 ventes, toutes surfaces de 20 à 1 500 m² confondues.
   [nombre de ventes, 1er quartile, médiane, 3e quartile (€/m²), surface médiane (m²)] */
export const PRIX_COMMUNES = {
  "35051": [49, 950, 1420, 2150, 350],
  "35047": [36, 1350, 2130, 2760, 197],
  "35278": [31, 1280, 1940, 2120, 277],
  "35281": [23, 1200, 1310, 1980, 328],
  "35055": [21, 1160, 1400, 1860, 197],
};
