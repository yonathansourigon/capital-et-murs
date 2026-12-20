/* ============================================================================
   src/lib/dvf.js — Ventes réelles de locaux professionnels (DGFiP)
   Calcule, sans appel réseau, le prix médian au m² des ventes de la commune
   (à Rennes : du centre, ou du reste de la ville), de surface voisine si
   l'échantillon le permet. Même forme de résultat que l'ancien Worker DVF.
   Données : src/data/dvf.js, produit par outils/genere-dvf.py.
   ========================================================================== */
import { VENTES_DVF } from "../data/dvf";

const RENNES = "35238";
const median = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
const quartile = (l, q) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))] : null; };

export function dvfLocal(commune, { surface, secteur } = {}) {
  const tous = VENTES_DVF.filter(([, c, z, s, p]) => c === commune && s >= 15 && p >= 20000 && p / s >= 200 && p / s <= 12000
    && (commune !== RENNES || (secteur === "centre" ? z === 0 : z !== 0)));
  if (tous.length < 3) return null;
  const proches = +surface > 0 ? tous.filter(([, , , s]) => s >= surface * 0.5 && s <= surface * 2) : [];
  const bande = proches.length >= 5;
  const comps = bande ? proches : tous;
  const m2 = comps.map(([, , , s, p]) => p / s), annees = comps.map(([a]) => a);
  const retenu = comps.length;
  return {
    prixM2: { median: Math.round(median(m2)), q1: Math.round(quartile(m2, 0.25)), q3: Math.round(quartile(m2, 0.75)) },
    periode: `${Math.min(...annees)}–${Math.max(...annees)}`,
    echantillon: { brut: tous.length, retenu },
    confiance: retenu >= 15 ? "elevee" : retenu >= 5 ? "moyenne" : "faible",
    bande,
    source: "DGFiP, Demandes de valeurs foncières",
  };
}

/* Conservé pour les appels existants (asynchrones) */
export async function fetchDvf(commune, options) { return dvfLocal(commune, options); }
