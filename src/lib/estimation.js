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

export function effetSurface(asset, surface) {
  const x = clamp(+surface || SURFACE.ref, SURFACE.min, SURFACE.max) / SURFACE.ref, e = SURFACE.exposant[asset] ?? 0;
  return Math.pow(x, x > 1 ? SURFACE.grandes[asset] ?? e : e);
}

/* Règle des taux (voir config.js) : variation du rendement demandé, et effet sur un prix au m² */
export const deriveTaux = (credit) => (credit - SENSIBILITE_CREDIT.creditCalage) * SENSIBILITE_CREDIT.transmission;
export const facteurTaux = (taux, credit) => taux / Math.max(taux / 2, taux + deriveTaux(credit));

/* Locataire et bail supposés pour un local vide : un indépendant établi, en 3/6/9 */
const VACANT = { covenant: "bon_indep", bail: "classique", bailFerme: 3, charges: "standard" };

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

  /* ---- Local vide : sa valeur une fois loué au prix du marché, moins le coût de la relocation ----
     Un local libre ne vaut donc jamais plus que le même, loué au prix du marché. Il peut en
     revanche dépasser un local loué bien en dessous du marché. */
  if (!bien.occupe) {
    const loue = estimate({ ...bien, occupe: true, loyerHTHC: "", ...VACANT }, dvf, credit);
    const relocation = loue.loyerMarche * VALUATION.relocation;
    const central = Math.max(0, loue.central - relocation), f = Math.min(INCERTITUDE.max, loue.marge + INCERTITUDE.vacant);
    return { ...loue, central, low: central * (1 - f), high: Math.min(central * (1 + f), loue.high), marge: f, relocation, valeurLouee: loue.central,
      rendementActe: loue.loyerMarche / acteEnMains(central), prime: loue.loyerMarche / acteEnMains(central) - credit, rendementImplicite: loue.loyerMarche / central };
  }

  /* ---- Construction du taux de capitalisation ---- */
  const sens = EMPL_SENS[bien.asset] ?? 0.5;
  const empl = EMPLACEMENT[bien.emplacement];
  const emplCapBps = empl.capBps * sens;
  const loyerMult = 1 + (empl.loyerMult - 1) * sens;
  const prixMult = 1 + (empl.prixMult - 1) * sens;

  const tauxBase = a.taux[bien.secteur];
  const adj = [];
  const derive = deriveTaux(credit);
  if (Math.abs(derive) >= 0.00005) adj.push({ label: "évolution du crédit depuis les ventes de référence", bps: derive });
  if (Math.abs(emplCapBps) >= 0.00005) adj.push({ label: empl.short + (sens < 1 ? " (effet amorti)" : ""), bps: emplCapBps });

  {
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

  let tauxAjuste = tauxBase + adj.reduce((s, x) => s + x.bps, 0);
  tauxAjuste = clamp(tauxAjuste, tauxBase * VALUATION.tauxFloorRatio, tauxBase * VALUATION.tauxCeilRatio);
  tauxAjuste = clamp(tauxAjuste, VALUATION.tauxAbsMin, VALUATION.tauxAbsMax);

  /* ---- Loyers et méthodes ---- */
  const surf = effetSurface(bien.asset, bien.surface);
  const loyerM2 = a.loyer[bien.secteur] * loyerMult * surf;
  const suiviTaux = facteurTaux(tauxBase, credit);
  const prixTheo = a.prix[bien.secteur] * prixMult * surf * suiviTaux;
  const loyerMarche = (+bien.surface || 0) * loyerM2 * coef;
  const loyerRetenu = +bien.loyerHTHC > 0 ? +bien.loyerHTHC : loyerMarche;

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

  const valRevenu = loyerRetenu / tauxAjuste;

  // Comparaison : mélange référence théorique ↔ médiane DVF selon la confiance
  // La médiane porte sur un emplacement moyen : on lui applique les mêmes correctifs.
  // Si elle provient déjà de surfaces voisines (dvf.bande), pas de correctif de surface.
  const mediane = dvf?.prixM2?.median || 0;
  const dvfM2 = mediane * prixMult * (dvf?.bande ? 1 : surf) * suiviTaux;
  // Deux repères possibles : le prix de référence, ou la valeur que donne le loyer de marché
  const ecartDvf = mediane ? Math.min(Math.abs(Math.log(dvfM2 / prixTheo)), Math.abs(Math.log(dvfM2 / (loyerM2 / tauxAjuste)))) : Infinity;
  const coherence = clamp((DVF_COHERENCE.nul - ecartDvf) / (DVF_COHERENCE.nul - DVF_COHERENCE.plein), 0, 1);
  const wDvf = mediane ? (DVF_W_CONF[dvf.confiance] ?? 0) * coherence : 0;
  const compTheo = (+bien.surface || 0) * prixTheo * coef;
  const compDvf = wDvf ? (+bien.surface || 0) * dvfM2 * coef : compTheo;
  const valComp = compTheo * (1 - wDvf) + compDvf * wDvf;

  const wRev = VALUATION.wRevLoue;
  let central = valRevenu * wRev + valComp * (1 - wRev);
  // La comparaison au m² ne peut pas faire passer le rendement sous le plancher
  central = Math.min(central, loyerRetenu / plancher);
  const decale = loyerMarche > 0 && Math.abs(loyerRetenu / loyerMarche - 1) > 0.15;
  const f = Math.min(INCERTITUDE.max, VALUATION.fourchette + (wDvf < 0.2 ? INCERTITUDE.sansDvf : 0) + (decale ? INCERTITUDE.loyerDecale : 0));

  return {
    mode: "income",
    central, low: central * (1 - f), high: Math.max(central, Math.min(central * (1 + f), prixPourBudget(loyerRetenu / (credit + PRIME_FINANCEMENT.minimum)))),
    plancher, primeExigee, rendementActe: central > 0 ? loyerRetenu / acteEnMains(central) : 0, prime: central > 0 ? loyerRetenu / acteEnMains(central) - credit : 0,
    valRevenu, valComp, compTheo, compDvf, wDvf, dvfEcartee: !!mediane && coherence === 0, marge: f,
    loyerRetenu, loyerMarche, loyerM2, prixTheo,
    tauxBase, tauxAjuste, adj,
    rendementImplicite: central > 0 ? loyerRetenu / central : 0,
    dvf,
  };
}
