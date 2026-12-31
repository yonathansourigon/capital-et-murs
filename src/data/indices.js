/* ============================================================================
   src/data/indices.js — Indices des loyers commerciaux et tertiaires (INSEE)
   Compléter ILC et ILAT chaque trimestre (parution fin mars, juin, septembre, décembre).
   ILC : commerce et artisanat. ILAT : autres activités (bureaux, professions libérales…).
   2020 à 2026 T2 : INSEE, Informations rapides n° 227 (ILC) et 228 (ILAT) du 23 septembre 2026,
   https://www.insee.fr/fr/statistiques/9053531 et https://www.insee.fr/fr/statistiques/9053539
   2019 : reconstitué à partir des évolutions annuelles des mêmes publications.
   2026 T3 : publications INSEE du 16 décembre 2026, relevées sur
   https://www.mysweetimmo.com/2026/12/18/baux-commerciaux-revision-loyer-ilc-ilat-icc-troisieme-trimestre-2026/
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

export const ILAT = {
  "2019-1": 113.88, "2019-2": 114.47, "2019-3": 114.85, "2019-4": 115.43,
  "2020-1": 115.53, "2020-2": 114.33, "2020-3": 114.23, "2020-4": 114.06,
  "2021-1": 114.87, "2021-2": 116.46, "2021-3": 117.61, "2021-4": 118.97,
  "2022-1": 120.73, "2022-2": 122.65, "2022-3": 124.53, "2022-4": 126.66,
  "2023-1": 128.59, "2023-2": 130.64, "2023-3": 132.15, "2023-4": 133.69,
  "2024-1": 135.13, "2024-2": 136.45, "2024-3": 137.12, "2024-4": 137.29,
  "2025-1": 137.29, "2025-2": 137.15, "2025-3": 137.07, "2025-4": 137.21,
  "2026-1": 137.42, "2026-2": 138.01, "2026-3": 138.82,
};

export const INDICES = {
  ilc: { serie: ILC, court: "ILC", label: "ILC, loyers commerciaux" },
  ilat: { serie: ILAT, court: "ILAT", label: "ILAT, activités tertiaires" },
};

/* ILC seulement, l'ILAT n'a jamais été plafonné. Hausse annuelle limitée à 3,5 % pour les locataires PME, du 2e trimestre 2022 au
   1er trimestre 2024 (lois du 16 août 2022 et du 7 juillet 2023). */
export const PLAFOND_PME = { taux: 0.035, trimestres: ["2022-2", "2022-3", "2022-4", "2023-1", "2023-2", "2023-3", "2023-4", "2024-1"] };
