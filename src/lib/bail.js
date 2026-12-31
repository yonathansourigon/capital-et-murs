/* ============================================================================
   src/lib/bail.js — Diagnostic du bail (source unique)
   1. loyer après indexation annuelle sur l'ILC (plafond PME compris) ou l'ILAT ;
   2. rappel possible sur cinq ans au plus ;
   3. échéances d'un bail de neuf ans ;
   4. points à vérifier.
   Diagnostic indicatif : ne remplace ni la lecture du bail ni un conseil juridique.
   ========================================================================== */
import { INDICES, PLAFOND_PME } from "../data/indices";
import { fmtE } from "./format";

const JOUR = 864e5;
export const jour = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m && +m[1] > 1900 ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
export const fmtDate = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }).replace(/^1 /, "1er ");
export const libTrimestre = (k) => { const [a, t] = k.split("-"); return `${t === "1" ? "1er" : t + "e"} trimestre ${a}`; };

/* Décale une date ; un 31 devient le dernier jour du mois d'arrivée */
export function decaler(d, ans, mois = 0) {
  const r = new Date(d.getFullYear() + ans, d.getMonth() + mois, 1);
  r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
  return r;
}

/**
 * Loyer dû année après année, à partir de la dernière indexation appliquée.
 * @param {{loyer:number, encaisse:number, derniere:Date, trimestre:string, pme:boolean, indice?:"ilc"|"ilat"}} p
 */
export function indexer({ loyer, encaisse, derniere, trimestre, pme, indice = "ilc" }, aujourdhui = new Date()) {
  const { serie } = INDICES[indice];
  const [an, t] = trimestre.split("-");
  const etapes = [{ date: derniere, trimestre, loyer, variation: 0, plafonne: false }];
  let courant = loyer, incomplet = false;
  for (let n = 1; ; n++) {
    const date = decaler(derniere, n);
    if (date > aujourdhui) break;
    const k = `${+an + n}-${t}`, avant = `${+an + n - 1}-${t}`;
    if (!serie[k]) { incomplet = true; break; }
    let variation = serie[k] / serie[avant] - 1;
    const plafonne = indice === "ilc" && pme && PLAFOND_PME.trimestres.includes(k) && variation > PLAFOND_PME.taux;
    if (plafonne) variation = PLAFOND_PME.taux;
    courant *= 1 + variation;
    etapes.push({ date, trimestre: k, loyer: courant, variation, plafonne });
  }
  // Rappel : hypothèse d'un loyer encaissé constant depuis la dernière indexation
  const debut = decaler(aujourdhui, -5);
  const rappel = etapes.reduce((s, e, i) => {
    const jours = ((etapes[i + 1]?.date || aujourdhui) - Math.max(e.date, debut)) / JOUR;
    return s + (jours > 0 ? Math.max(0, e.loyer - encaisse) * jours / 365.25 : 0);
  }, 0);
  return { etapes, loyer: courant, ecart: courant - encaisse, rappel, incomplet };
}

export function echeances(effet, aujourdhui = new Date()) {
  const l = [], neuf = decaler(effet, 9), douze = decaler(effet, 12);
  const triennale = [3, 6].map((n) => decaler(effet, n)).find((d) => d > aujourdhui);
  if (triennale) l.push(["Prochaine échéance triennale", triennale], ["Congé du locataire, au plus tard", decaler(triennale, 0, -6)]);
  if (neuf > aujourdhui) l.push(["Terme des neuf ans", neuf], ["Congé ou offre de renouvellement", decaler(neuf, 0, -6)]);
  else l.push(["Terme des neuf ans, dépassé", neuf]);
  l.push([douze > aujourdhui ? "Douze ans, loyer déplafonnable" : "Douze ans, dépassés", douze]);
  return { dates: l, prolonge: neuf <= aujourdhui };
}

export function pointsBail({ clause, loyer, indice = "ilc" }, r, prolonge) {
  const p = [], add = (titre, texte) => p.push({ titre, texte });
  if (clause === "verifier") add("Lire la clause d'indexation", "Sans clause annuelle valable, l'indexation n'est pas automatique et aucun rappel ne peut être réclamé à ce titre.");
  if (clause === "non") add("Demander la révision triennale", "Sans clause d'indexation, la révision se demande au locataire et ne vaut que pour l'avenir.");
  if (r.ecart > 1 && clause === "oui") add("Vérifier avant de réclamer", "La clause doit être valable, et aucun accord ne doit l'avoir écartée. Faites relire le bail par un avocat avant d'écrire au locataire.");
  if (r.ecart < -1) add("Loyer encaissé supérieur au calcul", "Vérifiez les indexations passées : un trop-perçu peut être réclamé par le locataire.");
  if (loyer > 0 && Math.abs(r.loyer / loyer - 1) > 0.25) add("Variation de plus de 25 %", "Au-delà de ce seuil, chacune des parties peut demander la fixation du loyer à la valeur locative.");
  if (prolonge) add("Rechercher un renouvellement signé", "À défaut, le bail se poursuit en tacite prolongation. Au-delà de douze ans, le loyer de renouvellement n'est plus plafonné.");
  if (indice === "ilat") add("Confirmer que l'ILAT convient", "Il concerne les activités autres que commerciales et artisanales : bureaux ou professions libérales, par exemple. Pour un commerce, l'indice attendu est l'ILC.");
  if (indice === "ilc") add("Confirmer que l'ILC convient", "Il vise le commerce et l'artisanat. Pour une profession libérale ou des bureaux, l'indice attendu est l'ILAT : une clause mal choisie peut être contestée. Faites-la vérifier avant tout rappel.");
  if (indice === "ilc") add("Paiement mensuel du loyer", "Depuis la loi du 26 mai 2026, un locataire commerçant ou artisan à jour de ses loyers peut le demander, même pour un bail en cours.");
  add("Garanties en cas de vente", "Depuis le 26 août 2026, l'acquéreur doit restituer le dépôt de garantie au locataire, et les autres garanties prennent fin avec la vente.");
  return p;
}

/* Effet du loyer actualisé sur la valeur acte en mains, au rendement exigé d'un actif ordinaire */
export const effetValeur = (ecart, rendement) => (ecart > 0 ? ecart / rendement : 0);
export const resumeEcart = (e) => (Math.abs(e) < 1 ? "Égal au loyer encaissé" : `${fmtE(Math.abs(e))} de ${e > 0 ? "plus" : "moins"} que le loyer encaissé`);
