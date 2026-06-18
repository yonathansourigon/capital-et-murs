/* ============================================================================
   src/lib/estimation.js — Moteur d'estimation (source unique)
   Valorisation au taux de capitalisation, ajusté finement (emplacement,
   covenant, bail, durée ferme, vétusté, charges, risques), avec décomposition
   en points de base. Comparaison pondérée par la médiane DVF selon confiance.
   Mode foncier : valorisation à la charge foncière.
   ========================================================================== */

import { ASSETS, ETATS, EMPLACEMENT, EMPL_SENS, COVENANT, BAIL, VETUSTE, CHARGES, RISQUES } from "./referentiel";
import { VALUATION, DVF_W_CONF } from "./config";
import { clamp } from "./format";

/**
 * @param {object} bien  - voir DEFAULT_BIEN
 * @param {object|null} dvf - résultat de fetchDvf (optionnel)
 * @returns {object} estimation
 */
export function estimate(bien, dvf = null) {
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
  const loyerM2 = a.loyer[bien.secteur] * loyerMult;
  const prixTheo = a.prix[bien.secteur] * prixMult;
  const loyerMarche = (+bien.surface || 0) * loyerM2 * coef;
  const loyerRetenu = bien.occupe && +bien.loyerHTHC > 0 ? +bien.loyerHTHC : loyerMarche;
  const abatt = bien.occupe ? 1 : VALUATION.abattVacant;

  const valRevenu = (loyerRetenu / tauxAjuste) * abatt;

  // Comparaison : mélange référence théorique ↔ médiane DVF selon la confiance
  const wDvf = dvf && dvf.prixM2 && dvf.prixM2.median ? (DVF_W_CONF[dvf.confiance] ?? 0) : 0;
  const compTheo = (+bien.surface || 0) * prixTheo * coef;
  const compDvf = wDvf ? (+bien.surface || 0) * dvf.prixM2.median : compTheo;
  const valComp = compTheo * (1 - wDvf) + compDvf * wDvf;

  const wRev = bien.occupe ? VALUATION.wRevLoue : VALUATION.wRevVacant;
  const central = valRevenu * wRev + valComp * (1 - wRev);
  const f = VALUATION.fourchette;

  return {
    mode: "income",
    central, low: central * (1 - f), high: central * (1 + f),
    valRevenu, valComp, compTheo, compDvf, wDvf,
    loyerRetenu, loyerMarche, loyerM2, prixTheo,
    tauxBase, tauxAjuste, adj,
    rendementImplicite: central > 0 ? loyerRetenu / central : 0,
    dvf,
  };
}
