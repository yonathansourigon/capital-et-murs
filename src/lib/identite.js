/* ============================================================================
   src/lib/identite.js — Identité et mentions (source unique)
   Les valeurs à null restent signalées « à compléter » sur les pages légales.
   ========================================================================== */

export const IDENTITE = {
  marque: "Capital & murs",
  site: "https://capitaletmurs.fr",
  societe: "NOSIDEO",
  enseigne: "Rive Droite",
  forme: "SARL",
  siren: "499 313 138",
  rcs: "Rennes",
  tva: "FR48 499 313 138",
  directeur: null,    // directeur de la publication : nom tel qu'inscrit au registre
  adresse: "3 rue de Robien, 35000 Rennes",
  tel: "02 79 93 00 11",
  telLien: "+33279930011",
  email: "yonathan.sourigon@rivedroite.immo",
  carteT: "CPI 3502 2018 000 036 145",
  carteAutorite: "CCI Ille-et-Vilaine",
  rcp: "Allianz, contrat n° 41319858",
  hebergeur: "Netlify, Inc., 101 2nd Street, San Francisco, CA 94105, États-Unis",
  capital: "40 000 €",
  mediateur: null,    // médiateur de la consommation : nom, adresse, site
};

/* Barème d'honoraires : prix maximums pratiqués, TTC. À compléter avant mise en
   ligne. Exemple de ligne : { tranche: "Jusqu'à 200 000 €", taux: "…" } */
export const HONORAIRES = {
  charge: "acquéreur",
  bareme: [],
};
