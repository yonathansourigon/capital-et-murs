/* ============================================================================
   src/lib/dvf.js — Client du Worker DVF commerciale
   Interroge le Worker Cloudflare. Si le Worker ne répond pas, renvoie null :
   l'estimation se fonde alors sur le rendement et le référentiel, sans DVF.
   URL via variable d'environnement Vite : VITE_DVF_WORKER_URL
   ========================================================================== */

const WORKER_URL = import.meta.env?.VITE_DVF_WORKER_URL || "";

export async function fetchDvf(commune, { annees = 4, lat, lon, dist } = {}) {
  if (!WORKER_URL) return null;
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
    return null;
  }
}
