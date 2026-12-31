/* ============================================================================
   src/data/ilc.js — Indice des loyers commerciaux (INSEE), par trimestre
   À compléter chaque trimestre (parution fin mars, juin, septembre, décembre).
   2020 à 2026 T2 : INSEE, Informations rapides n° 227 du 23 septembre 2026,
   https://www.insee.fr/fr/statistiques/9053531
   2019 : reconstitué à partir des évolutions annuelles de la même publication.
   2026 T3 : https://www.insee.fr/fr/statistiques/9192818
   ========================================================================== */
export const ILC = {
  "2019-1": 114.64, "2019-2": 115.21, "2019-3": 115.60, "2019-4": 116.16,
  "2020-1": 116.23, "2020-2": 115.42, "2020-3": 115.70, "2020-4": 115.79,
  "2021-1": 116.73, "2021-2": 118.41, "2021-3": 119.70, "2021-4": 118.59,
  "2022-1": 120.61, "2022-2": 123.65, "2022-3": 126.13, "2022-4": 126.05,
  "2023-1": 128.68, "2023-2": 131.81, "2023-3": 133.66, "2023-4": 132.63,
  "2024-1": 134.58, "2024-2": 136.72, "2024-3": 137.71, "2024-4": 135.30,
  "2025-1": 135.87, "2025-2": 136.81, "2025-3": 137.09, "2025-4": 134.62,
  "2026-1": 135.26, "2026-2": 137.16, "2026-3": 138.50,
};

/* Hausse annuelle limitée à 3,5 % pour les locataires PME, du 2e trimestre 2022 au
   1er trimestre 2024 (lois du 16 août 2022 et du 7 juillet 2023). */
export const PLAFOND_PME = { taux: 0.035, trimestres: ["2022-2", "2022-3", "2022-4", "2023-1", "2023-2", "2023-3", "2023-4", "2024-1"] };
