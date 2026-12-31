/* ============================================================================
   src/lib/decision.js — Conserver ou vendre : la comparaison en euros
   Deux scénarios, même horizon, même taux de placement :
   - conserver : loyers nets encaissés et placés, puis revente à l'horizon ;
   - vendre    : produit net de cession replacé dès aujourd'hui.
   Tout est compté après impôt : loyers selon le mode de détention, placement au PFU.
   Simplifié : pas de micro-foncier, de déficit reporté ni de CSG déductible.
   La valeur vient de l'estimation du dossier, jamais ressaisie.
   ========================================================================== */
import { CHARGES_RATIO, FISCAL } from "./config";
import { CREDIT_ACTUEL } from "../data/credit";
import { produitNet } from "./fiscalite";

const AMORT_ANNUEL = 0.025; // société à l'IS ou exploitant : amortissement qui continue pendant la détention
const AMORT_MAX = 0.85;     // le terrain ne s'amortit pas

export const annuite = (crd, taux, duree) => (crd > 0 && duree > 0 ? (taux > 0 ? (crd * taux) / (1 - Math.pow(1 + taux, -duree)) : crd / duree) : 0);

/** Impôt annuel sur les loyers. `resultat` : loyers nets de charges et d'intérêts. */
export function impotLoyers(regime, resultat, amortissement, tmi) {
  if (regime === "is") { // société, puis distribution à l'associé
    const base = Math.max(0, resultat - amortissement), is = Math.min(base, FISCAL.isReduitPlafond) * FISCAL.isReduit + Math.max(0, base - FISCAL.isReduitPlafond) * FISCAL.isNormal;
    return is + (base - is) * FISCAL.pfu;
  }
  if (regime === "exploitant") return Math.max(0, resultat - amortissement) * (tmi + FISCAL.psPro);
  return Math.max(0, resultat) * (tmi + FISCAL.psRate);
}

/**
 * @returns {null | {conserver, vendre, ecart, verdict, loyers, netAujourdhui, netHorizon, impotAujourdhui, impotHorizon, crdHorizon}}
 *          null sans prix d'achat : l'impôt serait inventé.
 */
export function comparer(bien, estim, situation, options = {}) {
  const n = (k, d = 0) => (situation[k] === "" || situation[k] == null || isNaN(+situation[k]) ? d : +situation[k]);
  const horizon = options.horizon ?? n("horizon", 5), r = (options.remploi ?? n("remploi", 5) / 100) * (1 - FISCAL.pfu), tmi = n("tmi", 30) / 100, g = options.evolution ?? n("evolution", 1) / 100;
  if (estim?.mode !== "income") return null;
  const opt = { bati: true }, auj = produitNet(situation, estim.central, opt);
  if (!auj) return null;

  const loyer = bien.occupe ? +bien.loyerHTHC || estim.loyerMarche : estim.loyerMarche;
  const net = loyer * (1 - (CHARGES_RATIO[bien.charges] ?? CHARGES_RATIO.standard));
  const crd0 = n("crd"), duree = Math.max(1, Math.round(n("dureePret", 8))), a = annuite(crd0, CREDIT_ACTUEL, duree);
  const prixAchat = n("prixAchat"), amortAn = situation.regime === "particulier" ? 0 : prixAchat * AMORT_ANNUEL;
  let fonds = -n("capex"), crd = crd0, loyers = 0, amort = n("amort");
  for (let y = 1; y <= horizon; y++) {
    const l = !bien.occupe && y === 1 ? 0 : net * Math.pow(1 + g, y - 1); // local vide : un an de relocation
    const versement = y <= duree ? a : 0;
    const reste = Math.max(0, Math.min(amortAn, prixAchat * AMORT_MAX - amort)); amort += reste;
    const impot = impotLoyers(situation.regime, l - (y <= duree ? crd * CREDIT_ACTUEL : 0), reste, tmi);
    crd = y <= duree ? Math.max(0, crd * (1 + CREDIT_ACTUEL) - versement) : 0;
    loyers += l - impot;
    fonds = fonds * (1 + r) + l - impot - versement;
  }
  // Local vide : à l'horizon, il se revend loué
  const base = !bien.occupe && estim.valeurLouee ? estim.valeurLouee : estim.central;
  const fin = produitNet({ ...situation, annees: n("annees") + horizon, crd: crd < 1 ? 0 : crd, amort }, base * Math.pow(1 + g, horizon), opt);
  const conserver = fonds + fin.produit, vendre = auj.produit * Math.pow(1 + r, horizon);
  const ecart = conserver - vendre, seuil = Math.max(5000, Math.abs(vendre) * 0.05);
  return {
    horizon, conserver, vendre, ecart, verdict: ecart > seuil ? "conserver" : ecart < -seuil ? "vendre" : "equilibre",
    loyers, netAujourdhui: auj.produit, netHorizon: fin.produit, impotAujourdhui: auj.impot, impotHorizon: fin.impot, crdHorizon: crd,
  };
}

/** Rendement du placement à partir duquel vendre fait jeu égal. null hors de 0 à 15 %. */
export function seuilPlacement(bien, estim, situation) {
  const e = (t) => comparer(bien, estim, situation, { remploi: t })?.ecart;
  let bas = 0, haut = 0.15;
  if (e(bas) == null || e(bas) <= 0 || e(haut) >= 0) return null;
  for (let i = 0; i < 40; i++) { const m = (bas + haut) / 2; if (e(m) > 0) bas = m; else haut = m; }
  return (bas + haut) / 2;
}

/** Les dates qui peuvent changer la décision */
export function reperes(bien, situation, bail) {
  const p = [], add = (titre, texte) => p.push({ titre, texte }), an = +situation.annees || 0;
  if (situation.regime === "particulier" && an > 0) {
    if (an < 22) add(`Exonération d'impôt sur le revenu dans ${22 - an} an${22 - an > 1 ? "s" : ""}`, "La plus-value n'est plus soumise à cet impôt après 22 ans de détention. Les prélèvements sociaux s'éteignent à 30 ans.");
    else if (an < 30) add("Plus-value déjà exonérée d'impôt sur le revenu", `Il reste des prélèvements sociaux, qui s'éteignent dans ${30 - an} an${30 - an > 1 ? "s" : ""}.`);
    else add("Plus-value totalement exonérée", "Après 30 ans de détention, attendre n'apporte plus aucun avantage fiscal.");
  }
  if (situation.regime === "is") add("L'impôt augmente avec le temps", "En société à l'IS, les amortissements passés s'ajoutent à la plus-value taxable. Attendre ne l'efface pas.");
  if (bien.occupe && (+bien.bailFerme || 0) < 3) add("Une échéance de bail proche", "Un acheteur paie mieux un locataire engagé. Obtenez un renouvellement ou un accord écrit avant de vendre.");
  if (!bien.occupe) add("Un local vide coûte chaque mois", "Relouer avant de vendre élargit le nombre d'acheteurs, mais demande du temps. Comparez les deux voies.");
  if (bail?.ecart > 1) add("Un loyer à remettre à jour", "Une clause d'indexation valable, appliquée avant la vente, soutient le prix. Faites d'abord relire le bail.");
  return p;
}
