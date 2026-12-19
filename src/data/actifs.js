/* ============================================================================
   src/data/actifs.js — Actifs publiés dans l'espace investisseurs
   RÈGLE : n'ajouter que des actifs sous mandat écrit. Jamais d'exemple fictif.
   Tant que la liste est vide, la page l'indique clairement.

   Modèle à copier dans le tableau :
   {
     ref: "CM-001",                     // référence interne (n° de mandat)
     type: "murs",                      // clé de ASSETS
     secteur: "Rennes, centre",         // sans adresse exacte
     surface: 95,                       // m²
     prix: 420000,                      // prix honoraires inclus
     honoraires: "6 % TTC à la charge de l'acquéreur",
     loyer: 25200,                      // loyer annuel HT HC
     chargesBailleur: 1400,             // charges annuelles non récupérables
     locataire: "Enseigne nationale",   // sans nom
     bailEcheance: "2031-06",           // prochaine échéance
     note: "Bail 3/6/9 renouvelé en 2025.",
     // Facultatif : sert à la notation affichée (clés de referentiel.js)
     emplacement: "n1bis", etat: "bon", vetuste: "standard", dpe: "C", risques: "aucun",
     covenant: "national", bail: "classique", bailFerme: 4.5,
   }
   ========================================================================== */

export const ACTIFS = [];
