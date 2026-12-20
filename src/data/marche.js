/* ============================================================================
   src/data/marche.js — Repères de marché affichés dans le simulateur
   À actualiser chaque trimestre. Chaque valeur porte sa date et sa source.
   ========================================================================== */
import { CREDIT_ACTUEL, DEPUIS } from "./credit";

export const MARCHE = {
  releve: "20 décembre 2026",
  ilc: { v: 0.0103, libelle: "Indice des loyers commerciaux, 3e trimestre 2026, sur un an", source: "INSEE", url: "https://www.insee.fr/fr/statistiques/9192818" },
  credit: { v: CREDIT_ACTUEL, libelle: "Financement immobilier professionnel sur 15 ans, taux moyen indicatif hors assurance", source: "estimation d'après la Banque de France, " + DEPUIS.releve, url: "https://www.banque-france.fr/fr/statistiques/taux-et-cours/taux-dusure-2026-q4" },
  oat: { v: 0.0457, libelle: "Emprunt d'État français à 10 ans", source: "MySweetImmo, 17 décembre 2026", url: "https://www.mysweetimmo.com/taux-immobilier/" },
  scpi: { v: 0.0491, libelle: "SCPI, taux de distribution moyen 2025", source: "ASPIM", url: "https://www.aspim.fr/content/uploads/2026/02/ASPIM_CP-4T-2025_V4.pdf", reserve: "Pour les SCPI, la performance 2025 tombe à 1,46 % en comptant la baisse du prix des parts." },
  livretA: { v: 0.017, libelle: "Livret A, net d'impôt", source: "Service Public, décembre 2026", url: "https://www.l-investisseur-long-terme.fr/taux-du-livret-a/" },
};
