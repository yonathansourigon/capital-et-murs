/* ============================================================================
   src/lib/fiscalite.js — Fiscalité de cession (source unique)
   Trois régimes : détention directe IR · société IS · exploitant 151 septies B.
   Barèmes 2026 (config.js). fiscalIR() sert aussi le signal d'arbitrage.
   ========================================================================== */

import { FISCAL } from "./config";
import { clamp } from "./format";

/* Abattements pour durée de détention (plus-value des particuliers) */
export function abattementsIR(an) {
  const abIR = an <= 5 ? 0 : clamp((Math.min(an, 21) - 5) * 0.06 + (an >= 22 ? 0.04 : 0), 0, 1);
  let abPS = 0;
  if (an > 5) { let p = (Math.min(an, 21) - 5) * 0.0165; if (an >= 22) p += 0.016; if (an > 22) p += (Math.min(an, 30) - 22) * 0.09; abPS = clamp(p, 0, 1); }
  return { abIR, abPS };
}

/* Signal de maturité fiscale (arbitrage) : part d'imposition déjà effacée [10..100] */
export function fiscalIR(an) {
  const { abIR, abPS } = abattementsIR(an);
  const taxNow = 0.19 * (1 - abIR) + 0.172 * (1 - abPS);
  return clamp((1 - taxNow / 0.362) * 100, 10, 100);
}

/* Surtaxe plus-value > 50 000 € (barème 2048-IMM, lissage inclus) */
export function surtaxe(pv) {
  if (pv <= 50000) return 0;
  if (pv <= 60000) return 0.02 * pv - (60000 - pv) * (1 / 20);
  if (pv <= 100000) return 0.02 * pv;
  if (pv <= 110000) return 0.03 * pv - (110000 - pv) * (1 / 10);
  if (pv <= 150000) return 0.03 * pv;
  if (pv <= 160000) return 0.04 * pv - (160000 - pv) * 0.15;
  if (pv <= 200000) return 0.04 * pv;
  if (pv <= 210000) return 0.05 * pv - (210000 - pv) * 0.20;
  if (pv <= 250000) return 0.05 * pv;
  if (pv <= 260000) return 0.06 * pv - (260000 - pv) * 0.25;
  return 0.06 * pv;
}

/* 1) Détention directe / SCI à l'IR */
export function calcIR({ prixVente, prixAchat, frais = 0, travaux = 0, annees = 0, psRate = FISCAL.psRate, bati = true }) {
  // Le cédant retient le plus favorable entre le réel et le forfait légal.
  const fraisRetenus = Math.max(frais, prixAchat * FISCAL.forfaitFrais);
  const travauxRetenus = bati && annees > 5 ? Math.max(travaux, prixAchat * FISCAL.forfaitTravaux) : travaux;
  const base = Math.max(0, prixVente - prixAchat - fraisRetenus - travauxRetenus);
  const { abIR, abPS } = abattementsIR(annees);
  const baseIR = base * (1 - abIR), basePS = base * (1 - abPS);
  const ir = baseIR * FISCAL.irRate, ps = basePS * psRate, sur = surtaxe(baseIR);
  const impot = ir + ps + sur;
  return { regime: "ir", fraisRetenus, travauxRetenus, base, abIR, abPS, baseIR, basePS, ir, ps, sur, impot, net: prixVente - impot, taux: base > 0 ? impot / base : 0 };
}

/* 2) Société à l'IS (+ distribution dividendes PFU) */
export function calcIS({ prixVente, prixAchat, amort = 0, distribuer = true }) {
  const vnc = Math.max(0, prixAchat - amort);
  const pv = Math.max(0, prixVente - vnc);
  const is = pv <= FISCAL.isReduitPlafond ? pv * FISCAL.isReduit : FISCAL.isReduitPlafond * FISCAL.isReduit + (pv - FISCAL.isReduitPlafond) * FISCAL.isNormal;
  const netSociete = prixVente - is;
  const distribuable = Math.max(0, pv - is);
  const pfu = distribuer ? distribuable * FISCAL.pfu : 0;
  const netPersonnel = netSociete - pfu;
  const impot = is + pfu;
  return { regime: "is", vnc, base: pv, is, netSociete, pfu, netPersonnel, distribuable, impot, net: netPersonnel, taux: pv > 0 ? impot / pv : 0 };
}

/* 3) Exploitant — murs à l'actif (151 septies B) */
export function calcExploitant({ prixVente, prixAchat, amort = 0, annees = 0, tmi = 0.30, psRate = FISCAL.psPro }) {
  const vnc = Math.max(0, prixAchat - amort);
  const pvTot = Math.max(0, prixVente - vnc);
  const pvCT = Math.min(pvTot, amort);
  const pvLT = Math.max(0, pvTot - pvCT);
  const abLT = clamp((annees - 5) * 0.10, 0, 1);
  const baseLT = pvLT * (1 - abLT);
  const impotCT = pvCT * tmi;
  const impotLT = baseLT * (FISCAL.ltRate + psRate);
  const impot = impotCT + impotLT;
  return { regime: "exp", vnc, base: pvTot, pvCT, pvLT, abLT, impotCT, impotLT, impot, net: prixVente - impot, taux: pvTot > 0 ? impot / pvTot : 0 };
}

/* Produit net de cession : prix − imposition − capital restant dû − mainlevée */
export function produitNet(situation, prixVente, { bati = true, distribuer = true, tmi = 0.30 } = {}) {
  const n = (k) => +situation[k] || 0;
  if (!n("prixAchat")) return null; // sans prix d'acquisition, aucun calcul honnête
  const p = { prixVente, prixAchat: n("prixAchat"), frais: n("frais"), travaux: n("travaux"), annees: n("annees"), amort: n("amort"), bati, distribuer, tmi };
  const r = situation.regime === "is" ? calcIS(p) : situation.regime === "exploitant" ? calcExploitant(p) : calcIR(p);
  const crd = n("crd"), mainlevee = crd > 0 ? FISCAL.mainleveeForfait : 0;
  return { ...r, crd, mainlevee, produit: r.net - crd - mainlevee };
}
