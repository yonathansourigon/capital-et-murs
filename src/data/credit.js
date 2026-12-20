/* ============================================================================
   src/data/credit.js — Le taux de crédit, trimestre par trimestre
   C'est LA donnée à actualiser pour que toutes les estimations suivent les taux.

   SERIE : taux effectif moyen, frais compris, des prêts à taux fixe de 10 à moins
   de 20 ans aux personnes morales sans activité professionnelle (SCI patrimoniales
   notamment). Source : Banque de France, publications trimestrielles du taux d'usure,
   https://www.banque-france.fr/fr/statistiques/taux-et-cours/taux-dusure-2026-q4
   FRAIS : écart entre ce taux, frais compris, et le taux nominal sur 15 ans. Réglé pour
   retrouver 3,8 %, taux obtenu par les acheteurs de l'agence en décembre 2026.
   DEPUIS : hausse constatée chez les courtiers depuis le dernier trimestre publié.

   Chaque trimestre : ajouter le nouveau taux à SERIE et remettre DEPUIS à zéro,
   ou à la variation observée depuis.
   ========================================================================== */
export const SERIE = {
  2023: [0.0391, 0.0450, 0.0480, 0.0518],
  2024: [0.0531, 0.0505, 0.0481, 0.0465],
  2025: [0.0441, 0.0431, 0.0432, 0.0430],
  2026: [0.0422, 0.0429, 0.0445],
};
export const FRAIS = 0.0095;
export const DEPUIS = { hausse: 0.0030, releve: "décembre 2026" }; // CAFPI sur 15 ans : 3,25 % au 3e trimestre, 3,59 % en décembre

const moyenne = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const arrondi = (x) => Math.round(x * 1e4) / 1e4;

/** Taux nominal moyen d'une année, hors frais */
export const creditAnnee = (an) => (SERIE[an] ? moyenne(SERIE[an]) - FRAIS : null);

/** Taux nominal du jour */
export const CREDIT_ACTUEL = arrondi(Object.values(SERIE).flat().at(-1) - FRAIS + DEPUIS.hausse);

/* Sur 20 ans, les acheteurs de l'agence obtiennent 4,1 % (décembre 2026), soit 0,3 point de plus.
   Les estimations retiennent le taux sur 15 ans ; le simulateur suit la durée choisie. */
export const ECART_20_ANS = 0.0030;
export const creditSelonDuree = (duree) => arrondi(CREDIT_ACTUEL + ECART_20_ANS * Math.min(1, Math.max(0, ((+duree || 15) - 15) / 5)));

/* Nombre de ventes de locaux utilisées pour régler le référentiel (outils/ventes-dgfip.csv) */
export const VENTES_CALAGE = { 2023: 161, 2024: 174, 2025: 218 };

/** Taux moyen à l'époque de ces ventes : le point de départ de la règle */
export const CREDIT_CALAGE = arrondi(Object.entries(VENTES_CALAGE).reduce((s, [an, n]) => s + n * creditAnnee(an), 0) / Object.values(VENTES_CALAGE).reduce((s, n) => s + n, 0));
