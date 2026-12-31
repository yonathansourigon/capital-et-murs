/* ============================================================================
   src/lib/referentiel.js — SOURCE UNIQUE du référentiel marché
   Valeurs auditées (métropole rennaise, S2 2025). Toute correction se fait ICI
   et se propage à l'estimation, l'arbitrage et la fiscalité.
   taux = taux de capitalisation · loyer = €/m²/an HT HC · prix = €/m² comparables
   pressure = pression de marché à l'arbitrage (momentum classe d'actif)
   ========================================================================== */

export const ASSETS = {
  murs: { label: "Murs commerciaux", income: true, pressure: 45, note: "marché sélectif, signatures de qualité recherchées",
    // Taux : 4 annonces au centre de 6,9 à 7,9 % et un ensemble loué à Cesson vers 7,9 % (loyer ÷ prix
    // hors honoraires). Ce sont des prix demandés : + 0,25 point pour la négociation. Périphérie à vérifier.
    // Couronne : 8,0 % confirmé par cette vente de Cesson, signée en 2025 à 7,9 % du prix net vendeur.
    // Prix (100 m², emplacement n°2) : calés sur 450 ventes réelles (2023-2025), voir data/locaux.js.
    // Loyers hors centre relevés (couronne 190, périphérie 155) : les anciens (150 et 90) donnaient des
    // valeurs 10 à 40 % sous les ventes réelles. Recoupés avec deux baux en place (Jacques-Cartier, Cesson) ; périphérie à vérifier.
    taux: { centre: 0.075, secondaire: 0.080, peripherie: 0.085 }, loyer: { centre: 250, secondaire: 190, peripherie: 155 }, prix: { centre: 3250, secondaire: 2400, peripherie: 2000 } },
  bureaux: { label: "Bureaux", income: true, pressure: 70, note: "demande placée en repli, stock obsolète en hausse",
    // Couronne 7,0 → 7,5 % : bureaux loués en ZAC à Rennes affichés à 7,7 %, et grandes ventes sous l'ancien calcul.
    // Périphérie : loyer 145 (Saint-Grégoire 151 €, BureauxLocaux) et prix relevé sur les ventes réelles.
    taux: { centre: 0.0625, secondaire: 0.075, peripherie: 0.080 }, loyer: { centre: 215, secondaire: 165, peripherie: 145 }, prix: { centre: 3300, secondaire: 2300, peripherie: 2000 } },
  activite: { label: "Local d'activité", income: true, pressure: 25, note: "marché dynamique, demande soutenue",
    taux: { centre: 0.0675, secondaire: 0.075, peripherie: 0.085 }, loyer: { centre: 140, secondaire: 110, peripherie: 105 }, prix: { centre: 1700, secondaire: 1400, peripherie: 1300 } },
  entrepot: { label: "Entrepôt / logistique", income: true, pressure: 30, note: "offre tendue sur le neuf aux normes",
    taux: { centre: 0.065, secondaire: 0.0725, peripherie: 0.080 }, loyer: { centre: 60, secondaire: 55, peripherie: 50 }, prix: { centre: 1450, secondaire: 1333, peripherie: 1100 } },
  immeuble: { label: "Immeuble de rapport", income: true, pressure: 45, note: "liquidité satisfaisante en deçà de 1 M€",
    taux: { centre: 0.058, secondaire: 0.068, peripherie: 0.078 }, loyer: { centre: 170, secondaire: 140, peripherie: 115 }, prix: { centre: 3400, secondaire: 2600, peripherie: 2000 } },
  foncier: { label: "Foncier / terrain", income: false, pressure: 40, note: "valorisé à la charge foncière",
    chargeFonciere: { centre: 600, secondaire: 380, peripherie: 230 } },
};

export const SECTEURS = {
  centre: "Centre / EuroRennes / hyper-centre",
  secondaire: "Autres quartiers de Rennes / 1re couronne (Cesson et ses zones d'activité, La Courrouze, ViaSilva)",
  peripherie: "Périphérie et ses zones d'activité (St-Jacques, Vern, Pacé…)",
};

export const ETATS = {
  neuf: { label: "Neuf / restructuré", coef: 1.12 },
  bon: { label: "Bon état d'usage", coef: 1.0 },
  renover: { label: "À rénover / obsolète", coef: 0.82 },
};

/* Emplacement commercial : ajuste le taux + le loyer + le prix de référence */
export const EMPLACEMENT = {
  n1: { label: "N°1 · artère principale, piétonne ou très passante", short: "emplacement n°1", capBps: -0.0075, loyerMult: 1.35, prixMult: 1.30 },
  n1bis: { label: "N°1 bis · rue commerçante de report", short: "emplacement n°1 bis", capBps: -0.0025, loyerMult: 1.12, prixMult: 1.10 },
  n2: { label: "N°2 · rue commerçante ordinaire", short: "emplacement n°2", capBps: 0, loyerMult: 1.0, prixMult: 1.0 },
  n3: { label: "N°3 · rue périphérique / flux diffus", short: "emplacement n°3", capBps: 0.0075, loyerMult: 0.78, prixMult: 0.82 },
};
/* Sensibilité de l'emplacement selon la classe d'actif (1 = plein effet retail) */
export const EMPL_SENS = { murs: 1.0, immeuble: 0.8, bureaux: 0.45, activite: 0.2, entrepot: 0.15, foncier: 0.3 };

/* Qualité de la signature locative (covenant) — ajuste le taux */
export const COVENANT = {
  institutionnel: { label: "Institutionnel / banque / assurance / enseigne cotée", short: "locataire institutionnel", capBps: -0.005 },
  national: { label: "Enseigne nationale / franchise structurée", short: "enseigne nationale", capBps: -0.0025 },
  bon_indep: { label: "Indépendant établi, secteur porteur", short: "indépendant établi", capBps: 0 },
  fragile: { label: "Indépendant en secteur fragile (cigarette électronique, etc.)", short: "signature fragile", capBps: 0.0075 },
};

/* Type de bail — ajuste le taux */
export const BAIL = {
  ferme_long: { label: "Bail ferme long (6 à 12 ans fermes)", short: "bail ferme long", capBps: -0.005 },
  classique: { label: "Bail commercial 3/6/9 classique", short: "bail 3/6/9", capBps: 0 },
  derogatoire: { label: "Bail dérogatoire / convention précaire", short: "bail précaire", capBps: 0.0075 },
  sans_bail: { label: "Occupation sans bail / propriétaire occupant", short: "absence de bail", capBps: 0.005 },
};

/* Vétusté technique (clos-couvert, équipements), distincte de l'état d'usage */
export const VETUSTE = {
  recent: { label: "Récent / conforme, sans capex prévisible", short: "équipements récents", capBps: -0.001 },
  standard: { label: "Entretien courant satisfaisant", short: "entretien courant", capBps: 0 },
  vieillissant: { label: "Clos-couvert ou CVC à reprendre à moyen terme", short: "clos-couvert vieillissant", capBps: 0.0025 },
  obsolete: { label: "Obsolescence technique, gros travaux imminents (art. 606)", short: "capex technique lourd", capBps: 0.006 },
};

/* Répartition des charges (loi Pinel) */
export const CHARGES = {
  net: { label: "Bail « net » investisseur (TF et charges refacturées)", short: "bail net investisseur", capBps: -0.002 },
  standard: { label: "Répartition standard post-Pinel", short: "répartition standard", capBps: 0 },
  bailleur: { label: "Charges significatives à la charge du bailleur", short: "charges au bailleur", capBps: 0.003 },
};

/* État des risques (ERP) */
export const RISQUES = {
  aucun: { label: "Aucun risque identifié", short: "", capBps: 0 },
  modere: { label: "Risque modéré (RGA, radon, sismicité faible)", short: "risques naturels modérés", capBps: 0.002 },
  significatif: { label: "Risque significatif (zone inondable, proximité ICPE/SEVESO)", short: "exposition inondation / ICPE", capBps: 0.005 },
  pollution: { label: "Pollution avérée / site SIS (dépollution à prévoir)", short: "dépollution à prévoir (SIS)", capBps: 0.009 },
};

export const DPE = { A: 5, B: 8, C: 20, D: 40, E: 60, F: 82, G: 95 };

/* Communes de Rennes Métropole (INSEE) — à compléter / vérifier */
export const COMMUNES = {
  "35238": "Rennes", "35051": "Cesson-Sévigné", "35278": "Saint-Grégoire", "35047": "Bruz",
  "35055": "Chantepie", "35281": "Saint-Jacques-de-la-Lande", "35210": "Pacé", "35352": "Vern-sur-Seiche",
  "35024": "Betton", "35206": "Noyal-Châtillon-sur-Seiche",
};

/* Étendue de la cession : conditionne le droit de préférence du locataire */
export const CESSION = {
  local: "Un seul local",
  plusieurs: "Plusieurs locaux vendus ensemble",
  immeuble: "L'immeuble entier",
  famille: "À mon conjoint, un ascendant ou un descendant",
};

/* Dossier par défaut : surface et loyer vides, jamais de chiffres d'exemple */
export const DEFAULT_BIEN = {
  asset: "murs", secteur: "centre", commune: "35238", emplacement: "n2", surface: "", etat: "bon",
  occupe: true, loyerHTHC: "", charges: "standard", covenant: "bon_indep", bail: "classique", bailFerme: 3,
  vetuste: "standard", risques: "aucun", cession: "local",
};
export const DEFAULT_SITUATION = {
  regime: "particulier", prixAchat: "", annees: 12, crd: "", amort: "", capex: "", remploi: 5.0, frais: "", travaux: "",
  dureePret: "", horizon: 5, evolution: 1, tmi: 30,
};
