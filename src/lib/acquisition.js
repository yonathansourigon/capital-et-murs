/* ============================================================================
   src/lib/acquisition.js — Coût « acte en mains » pour l'acquéreur
   Prix net vendeur + frais d'acte + honoraires d'agence TTC (mandat exclusif).
   ========================================================================== */
import { HONORAIRES } from "./identite";
import { FRAIS_ACTE } from "./config";

const BORNES = [150000, 300000, 600000, 1000000, Infinity];
const BAREME = HONORAIRES.mandats[0].valeurs.map((v) => v * (1 + HONORAIRES.tva));
const tranche = (prix) => BORNES.findIndex((b) => prix <= b);

export const honorairesTTC = (prix) => (prix > 0 ? (BAREME[tranche(prix)] > 1 ? BAREME[tranche(prix)] : prix * BAREME[tranche(prix)]) : 0);
export const acteEnMains = (prix) => prix * (1 + FRAIS_ACTE) + honorairesTTC(prix);

/* Prix net vendeur le plus élevé tel que le coût acte en mains reste sous `budget`,
   à ce prix et à tous les prix inférieurs (le barème baisse à chaque palier). */
export function prixPourBudget(budget) {
  for (let i = 0; i < BORNES.length; i++) {
    const v = BAREME[i], prix = v > 1 ? (budget - v) / (1 + FRAIS_ACTE) : budget / (1 + FRAIS_ACTE + v);
    if (prix <= BORNES[i]) return Math.max(prix, 0);
  }
}
