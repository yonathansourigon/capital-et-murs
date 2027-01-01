/* ============================================================================
   src/lib/suivi.js — Suivi trimestriel : logique commune au site et aux fonctions
   Un abonnement suit soit un local (`bien`), soit seulement le baromètre (bien null).
   ========================================================================== */
import { ASSETS, BAIL, CHARGES, COMMUNES, COVENANT, DEFAULT_BIEN, EMPLACEMENT, ETATS, RISQUES, SECTEURS, VETUSTE } from "./referentiel";
import { dvfLocal } from "./dvf";
import { estimate } from "./estimation";

const LISTES = { asset: ASSETS, secteur: SECTEURS, commune: COMMUNES, emplacement: EMPLACEMENT, etat: ETATS, charges: CHARGES, covenant: COVENANT, bail: BAIL, vetuste: VETUSTE, risques: RISQUES };

/* N'accepte que des choix connus et des nombres bornés ; renvoie null si le local n'est pas suivable */
export function nettoyerBien(b) {
  if (!b || typeof b !== "object") return null;
  const r = { occupe: b.occupe !== false };
  for (const [k, l] of Object.entries(LISTES)) { const v = b[k] ?? DEFAULT_BIEN[k]; if (typeof v !== "string" || !Object.hasOwn(l, v)) return null; r[k] = v; }
  const n = (v, max) => { const x = Number(v); return Number.isFinite(x) && x > 0 && x <= max ? Math.round(x) : 0; };
  r.surface = n(b.surface, 50000); r.loyerHTHC = (r.occupe && n(b.loyerHTHC, 1e7)) || ""; r.bailFerme = n(b.bailFerme, 20);
  return r.surface && ASSETS[r.asset].income ? r : null;
}

/* Même calcul que le bilan en ligne, avec les données de marché du jour */
export function valeurDuJour(bien, credit) {
  const e = estimate(bien, dvfLocal(bien.commune, bien), credit);
  return { low: Math.round(e.low), central: Math.round(e.central), high: Math.round(e.high) };
}
