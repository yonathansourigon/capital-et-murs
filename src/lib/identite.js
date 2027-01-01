/* ============================================================================
   src/lib/identite.js — Identité et mentions (source unique)
   Les valeurs à null restent signalées « à compléter » sur les pages légales.
   ========================================================================== */

export const IDENTITE = {
  marque: "Capital & murs",
  /* Adresse publique du site : canoniques, plan du site et données structurées en dépendent.
     À remplacer par "https://capitaletmurs.fr" une fois le domaine réservé et relié à Netlify. */
  site: "https://capital-etmurs.netlify.app",
  societe: "NOSIDEO",
  enseigne: "Rive Droite",
  forme: "SARL",
  siren: "499 313 138",
  rcs: "Rennes",
  tva: "FR48 499 313 138",
  directeur: "Yonathan Sourigon",
  adresse: "3 rue de Robien, 35000 Rennes",
  tel: "02 79 93 00 11",
  telLien: "+33279930011",
  email: "yonathan.sourigon@rivedroite.immo",
  carteT: "CPI 3502 2018 000 036 145",
  carteAutorite: "CCI Ille-et-Vilaine",
  rcp: "Allianz, contrat n° 41319858",
  hebergeur: "Netlify, Inc., 101 2nd Street, San Francisco, CA 94105, États-Unis",
  capital: "40 000 €",
  mediateur: "Médiation – Vivons mieux ensemble, 465 avenue de la Libération, 54000 Nancy, www.mediation-vivons-mieux-ensemble.fr",
};

/* Barème d'honoraires, identique à celui publié sur rivedroite.immo/honoraires
   (murs commerciaux et bureaux, relevé le 19/12/2026). Saisi en HT ; le TTC
   affiché est calculé. Prix maximums pratiqués. */
export const HONORAIRES = {
  charge: "acquéreur",
  tva: 0.2,
  tranches: ["Jusqu'à 150 000 €", "De 150 001 à 300 000 €", "De 300 001 à 600 000 €", "De 600 001 à 1 000 000 €", "Au-delà de 1 000 000 €"],
  mandats: [
    { nom: "Mandat exclusif", valeurs: [9000, 0.06, 0.055, 0.05, 0.045] },
    { nom: "Mandat simple", valeurs: [9500, 0.065, 0.06, 0.055, 0.05] },
  ],
};

/* Composition de la clientèle d'investisseurs, telle que l'agence la décrit.
   Aucun effectif affiché : un chiffre public doit pouvoir être justifié. */
export const INVESTISSEURS = "investisseurs privés, family offices, grands comptes";
/* Année mise en avant dans le parcours « conserver ou vendre » */
export const ANNEE_DECISION = 2027;
