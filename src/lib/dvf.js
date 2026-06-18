/* ============================================================================
   src/lib/dvf.js — Client du Worker DVF commerciale
   Interroge le Worker Cloudflare ; repli sur un échantillon de démonstration
   si le Worker n'est pas joignable (étiqueté source: "demo").
   URL via variable d'environnement Vite : VITE_DVF_WORKER_URL
   ========================================================================== */

import { ASSETS } from "./referentiel";
import { quantile } from "./format";

const WORKER_URL = import.meta.env?.VITE_DVF_WORKER_URL || "";

export async function fetchDvf(asset, secteur, commune, { annees = 4, lat, lon, dist } = {}) {
  if (!WORKER_URL) return mockDvf(asset, secteur, commune);
  try {
    const p = new URLSearchParams({ codes: commune, annees: String(annees) });
    if (lat != null && lon != null) { p.set("lat", lat); p.set("lon", lon); if (dist) p.set("dist", dist); }
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 9000);
    const r = await fetch(`${WORKER_URL}?${p.toString()}`, { signal: ctrl.signal });
    clearTimeout(to);
    if (!r.ok) throw new Error("status " + r.status);
    const d = await r.json();
    if (!d || !d.prixM2 || d.prixM2.median == null) throw new Error("échantillon vide");
    return d;
  } catch (_) {
    return mockDvf(asset, secteur, commune);
  }
}

/* Repli : échantillon de démonstration déterministe (Worker non déployé) */
export function mockDvf(asset, secteur, commune) {
  let seed = asset.length * 131 + secteur.length * 17 + (+String(commune).slice(-2) || 0);
  const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const base = (ASSETS[asset]?.prix?.[secteur]) || 2000;
  const n = 8 + Math.floor(rng() * 7);
  const comps = [];
  for (let i = 0; i < n; i++) {
    const surface = Math.round(55 + rng() * 545);
    const prixM2 = Math.round(base * (0.76 + rng() * 0.52));
    const valeur = Math.round((surface * prixM2) / 1000) * 1000;
    const year = 2022 + Math.floor(rng() * 4), month = 1 + Math.floor(rng() * 12);
    comps.push({ date: `${year}-${String(month).padStart(2, "0")}-12`, commune: String(commune), surface, valeur, prixM2 });
  }
  const arr = comps.map((c) => c.prixM2).sort((a, b) => a - b);
  const retenu = arr.length;
  return {
    source: "demo", communes: [String(commune)], periode: "2022–2025",
    echantillon: { brut: retenu + 3, retenu },
    prixM2: { median: Math.round(quantile(arr, 0.5)), q1: Math.round(quantile(arr, 0.25)), q3: Math.round(quantile(arr, 0.75)), min: arr[0], max: arr[arr.length - 1] },
    confiance: retenu >= 15 ? "elevee" : retenu >= 5 ? "moyenne" : "faible",
    comparables: comps.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12),
  };
}
