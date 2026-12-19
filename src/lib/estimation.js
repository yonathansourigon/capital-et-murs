/* ============================================================================
   src/lib/estimation.js — Moteur d'estimation (source unique)
   Valorisation au taux de capitalisation, ajusté finement (emplacement,
   covenant, bail, durée ferme, vétusté, charges, risques), avec décomposition
   en points de base. Comparaison pondérée par la médiane DVF selon confiance.
   Mode foncier : valorisation à la charge foncière.
   ========================================================================== */

import { ASSETS, ETATS, EMPLACEMENT, EMPL_SENS, COVENANT, BAIL, VETUSTE, CHARGES, RISQUES } from "./referentiel";
import { VALUATION, DVF_W_CONF, DVF_COHERENCE, INCERTITUDE, PRIME_FINANCEMENT, SENSIBILITE_CREDIT, SURFACE } from "./config";
import { acteEnMains, prixPourBudget } from "./acquisition";
import { clamp } from "./format";

export const effetSurface = (asset, surface) =>
  Math.pow(clamp(+surface || SURFACE.ref, SURFACE.min, SURFACE.max) / SURFACE.ref, SURFACE.exposant[asset] ?? 0);

/**
 * @param {object} bien  - voir DEFAULT_BIEN
 * @param {object|null} dvf - résultat de fetchDvf (optionnel)
 * @returns {object} estimation
 */
export function estimate(bien, dvf = null, credit = PRIME_FINANCEMENT.credit) {
  const a = ASSETS[bien.asset];
  const coef = ETATS[bien.etat]?.coef ?? 1;

  /* ---- Mode foncier : charge foncière ---- */
  if (!a.income) {
    const cf = a.chargeFonciere[bien.secteur];
    const central = (+bien.surface || 0) * cf * coef;
    return { mode: "foncier", central, low: central * 0.9, high: central * 1.1, chargeFonciere: cf, adj: [], dvf };
  }

  /* ---- Construction du taux de capitalisation ---- */
  const sens = EMPL_SENS[bien.asset] ?? 0.5;
  const empl = EMPLACEMENT[bien.emplacement];
  const emplCapBps = empl.capBps * sens;
  const loyerMult = 1 + (empl.loyerMult - 1) * sens;
  const prixMult = 1 + (empl.prixMult - 1) * sens;

  const tauxBase = a.taux[bien.secteur];
  const adj = [];
  const derive = (credit - SENSIBILITE_CREDIT.creditCalage) * SENSIBILITE_CREDIT.transmission;
  if (Math.abs(derive) >= 0.00005) adj.push({ label: "évolution du taux de crédit", bps: derive });
  if (Math.abs(emplCapBps) >= 0.00005) adj.push({ label: empl.short + (sens < 1 ? " (effet amorti)" : ""), bps: emplCapBps });

  if (bien.occupe) {
    const cov = COVENANT[bien.covenant], bail = BAIL[bien.bail];
    if (cov.capBps) adj.push({ label: cov.short, bps: cov.capBps });
    if (bail.capBps) adj.push({ label: bail.short, bps: bail.capBps });
    const bf = +bien.bailFerme || 0;
    const dureeBps = bf >= 6 ? VALUATION.dureeFermeLongueBps : bf < 3 ? VALUATION.dureeFermeCourteBps : 0;
    if (dureeBps) adj.push({ label: `durée ferme ${bf} an(s)`, bps: dureeBps });
    const ch = CHARGES[bien.charges];
    if (ch.capBps) adj.push({ label: ch.short, bps: ch.capBps });
  }
  const vet = VETUSTE[bien.vetuste];
  if (vet.capBps) adj.push({ label: vet.short, bps: vet.capBps });
  const ris = RISQUES[bien.risques];
  if (ris.capBps) adj.push({ label: ris.short, bps: ris.capBps });
  if (!bien.occupe) adj.push({ label: "vacance locative — prime de risque", bps: VALUATION.vacancePrimeTaux });

  let tauxAjuste = tauxBase + adj.reduce((s, x) => s + x.bps, 0);
  tauxAjuste = clamp(tauxAjuste, tauxBase * VALUATION.tauxFloorRatio, tauxBase * VALUATION.tauxCeilRatio);
  tauxAjuste = clamp(tauxAjuste, VALUATION.tauxAbsMin, VALUATION.tauxAbsMax);

  /* ---- Loyers et méthodes ---- */
  const surf = effetSurface(bien.asset, bien.surface);
  const loyerM2 = a.loyer[bien.secteur] * loyerMult * surf;
  const prixTheo = a.prix[bien.secteur] * prixMult * surf;
  const loyerMarche = (+bien.surface || 0) * loyerM2 * coef;
  const loyerRetenu = bien.occupe && +bien.loyerHTHC > 0 ? +bien.loyerHTHC : loyerMarche;
  const abatt = bien.occupe ? 1 : VALUATION.abattVacant;

  /* ---- Plancher : le rendement acte en mains couvre le crédit et la prime exigée ---- */
  // Plus la qualité abaisse le taux de référence, plus la marge exigée se rapproche du minimum
  const decote = -adj.reduce((s, x) => s + x.bps, 0) + derive;
  const primeExigee = PRIME_FINANCEMENT.central - (PRIME_FINANCEMENT.central - PRIME_FINANCEMENT.minimum) * clamp(decote / PRIME_FINANCEMENT.decotePleine, 0, 1);
  const prixPlafond = prixPourBudget(loyerRetenu / (credit + primeExigee));
  const plancher = prixPlafond > 0 ? loyerRetenu / prixPlafond : tauxAjuste;
  if (tauxAjuste < plancher) {
    adj.push({ label: "plancher lié au taux de crédit", bps: plancher - tauxAjuste });
    tauxAjuste = plancher;
  }

  const valRevenu = (loyerRetenu / tauxAjuste) * abatt;

  // Comparaison : mélange référence théorique ↔ médiane DVF selon la confiance
  // La médiane porte sur un emplacement moyen : on lui applique les mêmes correctifs.
  // Si elle provient déjà de surfaces voisines (dvf.bande), pas de correctif de surface.
  const mediane = dvf?.prixM2?.median || 0;
  const dvfM2 = mediane * prixMult * (dvf?.bande ? 1 : surf);
  // Deux repères possibles : le prix de référence, ou la valeur que donne le loyer de marché
  const ecartDvf = mediane ? Math.min(Math.abs(Math.log(dvfM2 / prixTheo)), Math.abs(Math.log(dvfM2 / (loyerM2 / tauxAjuste)))) : Infinity;
  const coherence = clamp((DVF_COHERENCE.nul - ecartDvf) / (DVF_COHERENCE.nul - DVF_COHERENCE.plein), 0, 1);
  const wDvf = mediane ? (DVF_W_CONF[dvf.confiance] ?? 0) * coherence : 0;
  const compTheo = (+bien.surface || 0) * prixTheo * coef;
  const compDvf = wDvf ? (+bien.surface || 0) * dvfM2 * coef : compTheo;
  const valComp = compTheo * (1 - wDvf) + compDvf * wDvf;

  const wRev = bien.occupe ? VALUATION.wRevLoue : VALUATION.wRevVacant;
  let central = valRevenu * wRev + valComp * (1 - wRev);
  // Loué : la comparaison au m² ne peut pas faire passer le rendement sous le plancher
  if (bien.occupe) central = Math.min(central, loyerRetenu / plancher);
  const decale = bien.occupe && loyerMarche > 0 && Math.abs(loyerRetenu / loyerMarche - 1) > 0.15;
  const f = Math.min(INCERTITUDE.max, VALUATION.fourchette + (wDvf < 0.2 ? INCERTITUDE.sansDvf : 0) + (decale ? INCERTITUDE.loyerDecale : 0) + (bien.occupe ? 0 : INCERTITUDE.vacant));

  return {
    mode: "income",
    central, low: central * (1 - f), high: bien.occupe ? Math.max(central, Math.min(central * (1 + f), prixPourBudget(loyerRetenu / (credit + PRIME_FINANCEMENT.minimum)))) : central * (1 + f),
    plancher, primeExigee, rendementActe: central > 0 ? loyerRetenu / acteEnMains(central) : 0, prime: central > 0 ? loyerRetenu / acteEnMains(central) - credit : 0,
    valRevenu, valComp, compTheo, compDvf, wDvf, dvfEcartee: !!mediane && coherence === 0, marge: f,
    loyerRetenu, loyerMarche, loyerM2, prixTheo,
    tauxBase, tauxAjuste, adj,
    rendementImplicite: central > 0 ? loyerRetenu / central : 0,
    dvf,
  };
}
