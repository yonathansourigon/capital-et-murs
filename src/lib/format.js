/* ============================================================================
   src/lib/format.js — Formatage et utilitaires numériques (source unique)
   ========================================================================== */

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const fmtE = (n) =>
  n == null || isNaN(n) ? "—" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " €";

export const fmtPct = (n, d = 2) =>
  n == null || isNaN(n) ? "—" : (n * 100).toFixed(d).replace(".", ",") + " %";

export const fmtNum = (n) =>
  n == null || isNaN(n) ? "—" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n));

/* Points de base : -0.0075 → "−75 pb" */
export const fmtBps = (x) =>
  (x > 0 ? "+" : "−") + Math.round(Math.abs(x) * 10000) + " pb";

export const quantile = (sorted, q) => {
  if (!sorted || !sorted.length) return null;
  const p = (sorted.length - 1) * q, b = Math.floor(p), r = p - b;
  return sorted[b + 1] != null ? sorted[b] + r * (sorted[b + 1] - sorted[b]) : sorted[b];
};

/* Fourchette : arrondie à 5 000 € pour ne pas afficher une fausse précision */
export const arrondi = (n, pas = 5000) => Math.round(n / pas) * pas;
/* Haut de fourchette : vers le bas, pour ne jamais afficher un prix au-delà du plafond */
export const arrondiBas = (n, pas = 1000) => Math.floor(n / pas) * pas;
