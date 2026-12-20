/* ============================================================================
   src/lib/config.js — Paramètres calibrables (source unique)
   Tout ce qui se règle sans toucher à la logique vit ici.
   ARBITRAGE_CONFIG = sortie de la console de calibration (profil RDE).
   ========================================================================== */

import { CREDIT_CALAGE } from "../data/credit";
import { MARCHE } from "../data/marche";

/* RÈGLE : le rendement d'un actif doit dépasser le taux de financement.
   Valeur retenue : crédit + 2,5 points pour un actif ordinaire, jusqu'à + 2 points
   pour les meilleurs (emplacement, locataire, bail, état). Passage progressif : la
   marge de 2 points est atteinte quand ces critères abaissent le taux d'au moins
   `decotePleine`. Haut de fourchette : jamais moins de crédit + 2 points. Le taux de crédit vient de src/data/marche.js : l'actualiser
   déplace automatiquement le plancher. Rendement ACTE EN MAINS = loyer HT HC /
   (prix net vendeur + frais d'acte + honoraires TTC), voir acquisition.js. */
export const PRIME_FINANCEMENT = { credit: MARCHE.credit.v, central: 0.025, minimum: 0.02, decotePleine: 0.01 };

/* Frais d'acte dans l'ancien : droits de mutation 6,32 % en Ille-et-Vilaine (taux
   départemental de 5 %), sécurité immobilière 0,10 %, notaire et débours. */
export const FRAIS_ACTE = 0.075;

/* RÈGLE DES TAUX. Le référentiel est réglé sur des ventes de 2023 à 2025, signées quand
   le crédit coûtait en moyenne creditCalage. Depuis, chaque variation du crédit se répercute :
     1. rendement demandé = rendement de référence + transmission × (crédit du jour − creditCalage)
     2. les prix de comparaison au m² évoluent dans la même proportion
     3. dans tous les cas, rendement acte en mains ≥ crédit du jour + 2 à 2,5 points
   transmission : 0,75. Les ventes rennaises (6 % de hausse des prix entre 2024 et 2025 pour un
   crédit en baisse de 0,6 point) donnent environ 0,7, avec une forte incertitude. À réviser
   avec les ventes de 2026. Taux à actualiser : src/data/credit.js. */
export const SENSIBILITE_CREDIT = { creditCalage: CREDIT_CALAGE, transmission: 0.75 };

/* Arbitrage — profil RDE recommandé (issu de l'audit + console de calibration) */
export const ARBITRAGE_CONFIG = {
  weights: { pv: 0.18, fisc: 0.20, obso: 0.20, fin: 0.24, bail: 0.12, mkt: 0.06 },
  thresholds: { conserver: 40, arbitrer: 64 },
  params: { coutDette: MARCHE.credit.v, vacanceAbattementRoe: 0.50, gainCap: 80 },
};

/* Valorisation — bornes et pondérations du moteur d'estimation */
export const VALUATION = {
  relocation: 1,              // local vide : années de loyer déduites (délai, charges, honoraires de location)
  wRevLoue: 0.90,             // pondération revenu/comparaison si loué
  tauxFloorRatio: 0.62,       // taux ajusté ≥ taux base × 0.62
  tauxCeilRatio: 1.70,        // taux ajusté ≤ taux base × 1.70
  tauxAbsMin: 0.035,
  tauxAbsMax: 0.12,
  fourchette: 0.08,           // ±8 % autour de la valeur centrale
  dureeFermeLongueBps: -0.0025, // bail ferme ≥ 6 ans
  dureeFermeCourteBps: 0.005,   // bail ferme < 3 ans
};

/* Effet de la surface sur le loyer et le prix au m² : (surface / ref) ^ exposant.
   Murs : deux pentes, la plus prudente de chaque côté.
   - sous 100 m², -0,20 : les ventes réelles (DVF 2024-2025) donnent -0,12 au centre de
     Rennes (± 0,19) et -0,23 autour (± 0,17). Avec -0,35, tiré des loyers affichés, les
     petites boutiques du centre sortaient 30 % au-dessus des prix signés.
   - au-delà, -0,35 : pente des loyers affichés (-0,29 à -0,58, LoopNet, 19/12/2026).
   Bureaux : -0,20, calé le 20/12/2026 sur trois ventes de l'agence (55, 88 et 670 m²) ; avec
   -0,05, un grand plateau de couronne sortait près de 40 % trop haut.
   Autres classes d'actif : hypothèses à vérifier. 0 = aucun effet. */
export const SURFACE = {
  ref: 100, min: 20, max: 1500,
  exposant: { murs: -0.20, immeuble: 0, bureaux: -0.20, activite: -0.08, entrepot: -0.08, foncier: 0 },
  grandes: { murs: -0.35 }, // au-delà de ref
};

/* Cohérence DVF : la catégorie publique mélange boutiques, bureaux et ateliers.
   Plus la médiane s'éloigne de la référence, moins elle pèse ; au-delà de
   « nul » (écart logarithmique, 0,60 ≈ −45 % / +80 %), elle est écartée. */
export const DVF_COHERENCE = { plein: 0.20, nul: 0.60 };

/* Fourchette élargie selon l'incertitude */
export const INCERTITUDE = { sansDvf: 0.02, loyerDecale: 0.03, vacant: 0.04, max: 0.18 };

/* DVF — poids de la médiane DVF dans la comparaison, selon la confiance */
export const DVF_W_CONF = { elevee: 0.80, moyenne: 0.50, faible: 0.20, nulle: 0 };

/* Part des charges supportée par le bailleur, déduite de la répartition Pinel
   (sert au revenu net pour le rendement sur fonds propres à l'arbitrage) */
export const CHARGES_RATIO = { net: 0.04, standard: 0.09, bailleur: 0.18 };

/* Fiscalité — barèmes 2026 (LFSS 2026).
   Plus-values immobilières des particuliers : prélèvements sociaux maintenus à 17,2 %.
   Dividendes : PFU porté à 31,4 % (12,8 % + 18,6 %).
   psPro : taux retenu par prudence pour l'actif d'exploitation, à valider. */
export const FISCAL = {
  irRate: 0.19,
  psRate: 0.172,
  isReduit: 0.15,
  isReduitPlafond: 42500,
  isNormal: 0.25,
  psPro: 0.186,
  pfu: 0.314,
  forfaitFrais: 0.075,       // frais d'acquisition forfaitaires (CGI art. 150 VB)
  forfaitTravaux: 0.15,      // travaux forfaitaires, immeuble bâti détenu > 5 ans
  ltRate: 0.128,             // taux PV long terme (151 septies B) + psRate
  mainleveeForfait: 800,
};
