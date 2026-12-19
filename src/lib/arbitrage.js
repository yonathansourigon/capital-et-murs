/* ============================================================================
   src/lib/arbitrage.js — Moteur d'arbitrage (source unique)
   Six signaux pondérés (config RDE). La VALEUR provient de l'estimation du
   dossier ; aucune ressaisie. Le revenu net dérive du loyer et de la
   répartition des charges (loi Pinel) déjà saisie à l'estimation.
   ========================================================================== */

import { ASSETS, DPE } from "./referentiel";
import { ARBITRAGE_CONFIG, CHARGES_RATIO } from "./config";
import { fiscalIR } from "./fiscalite";
import { clamp, fmtE, fmtPct } from "./format";

/**
 * @param {object} bien
 * @param {object} situation - { regime, prixAchat, annees, crd, amort, capex, remploi }
 * @param {object} estim     - résultat de estimate() (estim.central = valeur)
 * @param {object} cfg       - ARBITRAGE_CONFIG (par défaut)
 */
export function computeArbitrage(bien, situation, estim, cfg = ARBITRAGE_CONFIG) {
  const a = ASSETS[bien.asset], p = cfg.params;
  const valeur = estim.central;
  const prixAchat = +situation.prixAchat || 0, an = +situation.annees || 0, crd = +situation.crd || 0;
  const capex = +situation.capex || 0, remploi = (+situation.remploi || 0) / 100;

  const grossRoe = bien.occupe ? +bien.loyerHTHC : (estim.loyerMarche || 0) * (1 - p.vacanceAbattementRoe);
  const ownerRatio = CHARGES_RATIO[bien.charges] ?? 0.09;
  const netLoyer = Math.max(0, grossRoe * (1 - ownerRatio));

  const gain = prixAchat > 0 ? (valeur - prixAchat) / prixAchat : 0;
  const equity = Math.max(1, valeur - crd), ltv = valeur > 0 ? crd / valeur : 0;
  const roe = netLoyer / equity, yieldNet = valeur > 0 ? netLoyer / valeur : 0;

  // 1. Potentiel de valorisation atteint
  let s1 = clamp(gain * 100, 0, p.gainCap); s1 = clamp(s1 * 0.6 + a.pressure * 0.4, 0, 100);
  const r1 = !prixAchat
    ? `Prix d'acquisition non renseigné : ce signal repose sur le seul contexte de marché (${a.note}).`
    : gain >= 0
    ? `Le moteur valorise l'actif ${fmtE(valeur)} : ${fmtPct(gain, 1)} de valorisation acquise. Le marché ${a.label.toLowerCase()} (${a.note}) offre un potentiel de hausse limité.`
    : `Actif valorisé en deçà de son prix d'acquisition (${fmtPct(gain, 1)}). Une cession matérialiserait une moins-value.`;

  // 2. Maturité fiscale
  let s2, r2;
  if (situation.regime === "is") {
    const ar = prixAchat > 0 ? clamp((+situation.amort || 0) / prixAchat, 0, 1) : 0;
    s2 = clamp(ar * 100, 10, 100);
    r2 = `Société à l'IS : ${Math.round(ar * 100)} % du prix amorti. La plus-value taxable (prix − VNC) approche son maximum et l'avantage d'amortissement s'épuise.`;
  } else {
    s2 = fiscalIR(an);
    r2 = an >= 22 ? `Détention ${an} ans : plus-value exonérée d'IR (PS exonérés à 30 ans). Fenêtre fiscale ouverte.`
      : `Détention ${an} ans : ${Math.round(s2)} % de l'imposition déjà neutralisée par les abattements. Exonération d'IR à 22 ans.`;
  }

  // 3. Obsolescence (DPE + capex saisis sur la page Arbitrage, dans `situation`)
  const dpeKey = situation.dpe ?? "D";
  const dpeS = DPE[dpeKey] ?? 40;
  const capexR = valeur > 0 ? capex / valeur : 0, capexS = clamp(capexR * 480, 0, 95);
  const s3 = clamp(dpeS * 0.55 + capexS * 0.45, 0, 100);
  const r3 = `DPE ${dpeKey}, ${fmtE(capex)} de capex à provisionner (${fmtPct(capexR, 1)} de la valeur).` + (dpeS >= 60 ? " Exposition au décret tertiaire." : " Obsolescence maîtrisée.");

  // 4. Saturation du financement (LTV + réemploi + levier négatif)
  const sLtv = clamp((1 - ltv) * 100, 0, 100);
  const sRedeploy = clamp(40 + (remploi - roe) * 1200, 0, 100);
  const sSpread = clamp(50 + (p.coutDette - yieldNet) * 1500, 0, 100);
  const s4 = clamp(sLtv * 0.45 + sRedeploy * 0.30 + sSpread * 0.25, 0, 100);
  let r4;
  if (yieldNet < p.coutDette - 0.002) r4 = `Effet de levier défavorable : rendement net ${fmtPct(yieldNet, 1)} inférieur au coût de la dette (~${fmtPct(p.coutDette, 1)}). Le financement érode la rentabilité.`;
  else if (ltv < 0.3) r4 = `Crédit largement amorti (LTV ${fmtPct(ltv, 1)}) : ${fmtE(equity)} de fonds propres immobilisés à ${fmtPct(roe, 1)}, contre ${fmtPct(remploi, 1)} en réemploi. L'effet de levier est épuisé.`;
  else r4 = `Effet de levier actif (LTV ${fmtPct(ltv, 1)}) : le financement soutient le rendement sur fonds propres (${fmtPct(roe, 1)}).`;

  // 5. Risque locatif / bail
  let s5, r5;
  if (!bien.occupe) { s5 = 75; r5 = "Actif vacant : valorisation fragilisée tant que la relocation n'est pas sécurisée."; }
  else { const bf = +bien.bailFerme || 0; if (bf >= 6) { s5 = 55; r5 = `Bail ferme ${bf} ans : sécurité locative valorisée par l'acquéreur. Cession à pleine valeur opportune.`; } else if (bf >= 3) { s5 = 35; r5 = `Bail ferme ${bf} ans : le revenu porte encore la valorisation.`; } else { s5 = 80; r5 = `Échéance de bail à ${bf} an(s) : risque de vacance imminent. Céder occupé avant la décote.`; } }

  // 6. Momentum
  const s6 = a.pressure, r6 = `${a.label} : ${a.note}.`;

  const dims = [
    { key: "pv", label: "Potentiel de valorisation atteint", score: s1, w: cfg.weights.pv, reason: r1 },
    { key: "fisc", label: "Maturité fiscale", score: s2, w: cfg.weights.fisc, reason: r2 },
    { key: "obso", label: "Obsolescence de l'actif", score: s3, w: cfg.weights.obso, reason: r3 },
    { key: "fin", label: "Saturation du financement", score: s4, w: cfg.weights.fin, reason: r4 },
    { key: "bail", label: "Risque locatif / bail", score: s5, w: cfg.weights.bail, reason: r5 },
    { key: "mkt", label: "Momentum de la classe d'actif", score: s6, w: cfg.weights.mkt, reason: r6 },
  ];
  const sum = dims.reduce((acc, d) => acc + d.w, 0) || 1;
  const indice = Math.round(dims.reduce((acc, d) => acc + d.score * d.w, 0) / sum);
  const bucket = indice >= cfg.thresholds.arbitrer ? "sell" : indice >= cfg.thresholds.conserver ? "watch" : "hold";
  return { indice, bucket, dims, diag: { gain, ltv, roe, yieldNet, equity, netLoyer } };
}

export const BUCKETS = {
  hold: { color: "#1f7a4d", label: "Conserver", lead: "L'actif demeure performant au regard de votre stratégie." },
  watch: { color: "#b5611f", label: "Surveiller", lead: "Une fenêtre d'arbitrage se dessine ; il convient de préparer la cession." },
  sell: { color: "#a4341f", label: "Arbitrer", lead: "Les signaux convergent vers une cession et un réemploi du capital." },
};
