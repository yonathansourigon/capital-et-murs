/* ============================================================================
   src/lib/notation.js — Notation d'un actif, sur 5, à règles publiques
   Chaque note se déduit des seules données saisies ; un critère sans donnée
   pertinente n'est pas noté plutôt que supposé.
   ========================================================================== */
import { FRAIS_ACTE, PRIME_FINANCEMENT } from "./config";
import { ASSETS, BAIL, COVENANT, EMPLACEMENT, EMPL_SENS, ETATS, VETUSTE } from "./referentiel";
import { clamp, fmtPct } from "./format";

const N = {
  emplacement: { n1: 5, n1bis: 4, n2: 3, n3: 2 },
  etat: { neuf: 5, bon: 3.5, renover: 1.5 },
  vetuste: { recent: 5, standard: 4, vieillissant: 2, obsolete: 1 },
  dpe: { A: 5, B: 4.5, C: 4, D: 3, E: 2, F: 1.5, G: 1 },
  risques: { aucun: 0, modere: -0.25, significatif: -1, pollution: -2 },
  covenant: { institutionnel: 5, national: 4, bon_indep: 3, fragile: 1.5 },
  bail: { ferme_long: 5, classique: 4, derogatoire: 1.5, sans_bail: 1 },
};
const moy = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const demi = (x) => Math.round(clamp(x, 1, 5) * 2) / 2;
const duree = (a) => (a >= 6 ? 5 : a >= 3 ? 4 : a >= 1.5 ? 2.5 : 1.5);

/** a : données d'un bien ; a.prix facultatif (le rendement n'est noté que si un prix est affiché) */
export function noterActif(a) {
  const notes = [];
  if (+a.prix > 0 && +a.loyer > 0) {
    const brut = a.loyer / (a.prix * (1 + FRAIS_ACTE)), prime = (brut - PRIME_FINANCEMENT.credit) * 100;
    // a.prix est honoraires inclus : on y ajoute les frais d'acte (rendement acte en mains)
    // 2,5 points au-dessus du crédit = 3/5 ; chaque point d'écart vaut une note
    notes.push({ cle: "rendement", label: "Rendement", note: demi(0.5 + prime), raison: `${fmtPct(brut, 1)} acte en mains, soit ${prime >= 0 ? "+" : "−"}${Math.abs(prime).toFixed(1).replace(".", ",")} point(s) par rapport au taux de crédit (${fmtPct(PRIME_FINANCEMENT.credit, 1)}).` });
  }
  if ((EMPL_SENS[a.type] ?? 0) >= 0.45 && N.emplacement[a.emplacement]) notes.push({ cle: "emplacement", label: "Emplacement", note: N.emplacement[a.emplacement], raison: EMPLACEMENT[a.emplacement].label + "." });
  if (ASSETS[a.type]?.income) {
    const p = [N.etat[a.etat], N.vetuste[a.vetuste], N.dpe[a.dpe]].filter(Boolean);
    if (p.length) notes.push({ cle: "prestations", label: "Prestations", note: demi(moy(p) + (N.risques[a.risques] ?? 0)), raison: [ETATS[a.etat]?.label, VETUSTE[a.vetuste]?.short, a.dpe && `DPE ${a.dpe}`].filter(Boolean).join(", ") + "." });
    if (a.occupe === false) notes.push({ cle: "revenu", label: "Solidité du revenu", note: 1, raison: "Actif vacant : aucun revenu à ce jour." });
    else if (N.covenant[a.covenant] && N.bail[a.bail]) notes.push({ cle: "revenu", label: "Solidité du revenu", note: demi(moy([N.covenant[a.covenant], N.bail[a.bail], duree(+a.bailFerme || 0)])), raison: maj(`${COVENANT[a.covenant].short}, ${BAIL[a.bail].short}, échéance dans ${String(+a.bailFerme || 0).replace(".", ",")} an(s).`) });
  }
  return { notes, globale: notes.length ? Math.round(moy(notes.map((n) => n.note)) * 10) / 10 : null };
}
export const noterBien = (b) => noterActif({ ...b, type: b.asset });
