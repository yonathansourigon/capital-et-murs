/* ============================================================================
   src/data/marche.js — Repères de marché affichés dans le simulateur
   À actualiser chaque trimestre. Chaque valeur porte sa date et sa source.
   ========================================================================== */
export const MARCHE = {
  releve: "19 décembre 2026",
  ilc: { v: 0.0103, libelle: "Indice des loyers commerciaux, 3e trimestre 2026, sur un an", source: "INSEE", url: "https://www.insee.fr/fr/statistiques/9192818" },
  credit: { v: 0.038, libelle: "Financement immobilier professionnel sur 15 ans, taux moyen indicatif", source: "Finance Conseil, octobre 2026", url: "https://professionnels.financeconseil.fr/guide-professionnel/taux-pret-professionnel/" },
  oat: { v: 0.0457, libelle: "Emprunt d'État français à 10 ans", source: "MySweetImmo, 17 décembre 2026", url: "https://www.mysweetimmo.com/taux-immobilier/" },
  scpi: { v: 0.0491, libelle: "SCPI, taux de distribution moyen 2025", source: "ASPIM", url: "https://www.aspim.fr/content/uploads/2026/02/ASPIM_CP-4T-2025_V4.pdf", reserve: "Pour les SCPI, la performance 2025 tombe à 1,46 % en comptant la baisse du prix des parts." },
  livretA: { v: 0.017, libelle: "Livret A, net d'impôt", source: "Service Public, décembre 2026", url: "https://www.l-investisseur-long-terme.fr/taux-du-livret-a/" },
};
