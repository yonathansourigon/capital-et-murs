/* ============================================================================
   CAPITAL & MURS — Worker Cloudflare : DVF commerciale
   Interroge la DVF géolocalisée (Etalab/DGFiP), isole les locaux commerciaux,
   écarte les mutations mixtes, nettoie et agrège le prix/m² par zone.

   Route conseillée : https://dvf-proxy.<compte>.workers.dev/commercial
   Exemple : /commercial?codes=35238,35051&annees=4&lat=48.1119&lon=-1.6794&dist=1500

   Paramètres :
     codes   : codes INSEE communes, séparés par des virgules (obligatoire)
     annees  : nombre d'années à remonter (défaut 4, max 6)
     lat,lon : point central (optionnel) pour un filtrage par rayon
     dist    : rayon en mètres autour de lat/lon (optionnel)
     smin,smax : surfaces retenues en m² (optionnel) ; ignorées si moins de 5 ventes
     drift   : dérive annuelle du marché pour actualisation (ex. -0.03), défaut 0

   ⚠️ Plan Workers gratuit : limite de temps CPU. Le pré-filtrage par sous-chaîne
   réduit le coût ; pour de gros volumes (ex. Rennes sur 6 ans × communes),
   privilégier le plan payant ou une pré-agrégation nocturne (KV/R2).
   ========================================================================== */

const TYPE_COMMERCIAL = "Local industriel. commercial ou assimilé";
const BASE = "https://files.data.gouv.fr/geo-dvf/latest/csv";

const CFG = {
  anneesDefaut: 5,
  anneesMax: 6,
  derniereAnnee: 2026,      // millésime en cours : ignoré s'il n'est pas publié
  minSurface: 15,           // m² plancher pour retenir une mutation
  minValeur: 20000,         // € plancher
  prixMin: 200,             // garde-fou €/m²
  prixMax: 12000,
  maxCommunes: 8,
  cacheSeconds: 86400,      // 24 h
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

    const url = new URL(request.url);
    const codes = (url.searchParams.get("codes") || "")
      .split(",").map((c) => c.trim()).filter(Boolean).slice(0, CFG.maxCommunes);
    if (!codes.length) return json({ error: "Paramètre 'codes' (INSEE) requis." }, 400);

    const annees = clampInt(url.searchParams.get("annees"), 1, CFG.anneesMax, CFG.anneesDefaut);
    const lat = num(url.searchParams.get("lat"));
    const lon = num(url.searchParams.get("lon"));
    const dist = num(url.searchParams.get("dist"));
    const smin = num(url.searchParams.get("smin")), smax = num(url.searchParams.get("smax"));
    const drift = num(url.searchParams.get("drift")) || 0;

    // Cache (clé = URL normalisée)
    const cache = caches.default;
    const cacheKey = new Request(url.toString(), request);
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    const years = [];
    for (let y = CFG.derniereAnnee; y > CFG.derniereAnnee - annees; y--) years.push(y);

    // Récupère et agrège les mutations par id_mutation
    const mutations = new Map(); // id -> {valeur, surface, date, lat, lon, commune, annee}
    try {
      const tasks = [];
      for (const code of codes) for (const y of years) tasks.push(fetchCommuneYear(code, y, mutations));
      await Promise.all(tasks);
    } catch (e) {
      return json({ error: "Échec de récupération DVF", detail: String(e) }, 502);
    }

    // Calcule les prix/m², applique rayon, dérive temporelle et garde-fous
    const tous = [];
    for (const m of mutations.values()) {
      if (m.mixte) continue; // le prix inclut un logement : inutilisable
      if (m.surface < CFG.minSurface || m.valeur < CFG.minValeur) continue;
      if (lat != null && lon != null && dist != null && m.lat != null && m.lon != null) {
        if (haversine(lat, lon, m.lat, m.lon) > dist) continue;
      }
      let prixM2 = m.valeur / m.surface;
      // Actualisation : ramène la mutation à aujourd'hui
      const ecartAns = CFG.derniereAnnee + 1 - m.annee;
      if (drift) prixM2 *= Math.pow(1 + drift, ecartAns);
      if (prixM2 < CFG.prixMin || prixM2 > CFG.prixMax) continue;
      tous.push({ date: m.date, commune: m.commune, surface: Math.round(m.surface), valeur: Math.round(m.valeur), prixM2: Math.round(prixM2) });
    }

    // Surfaces comparables si l'échantillon suffit, sinon toute la commune
    const proches = smin != null && smax != null ? tous.filter((c) => c.surface >= smin && c.surface <= smax) : [];
    const bande = proches.length >= 5;
    const comps = bande ? proches : tous;

    const brut = comps.length;
    // Trim P5–P95 pour neutraliser les mutations mixtes résiduelles et aberrations
    const trimmed = trimOutliers(comps.map((c) => c.prixM2));
    const stats = describe(trimmed);
    const retenu = trimmed.length;

    const periode = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
    const confiance = retenu >= 15 ? "elevee" : retenu >= 5 ? "moyenne" : "faible";

    const body = {
      source: "dgfip-geo-dvf",
      communes: codes,
      periode,
      echantillon: { brut, retenu },
      prixM2: stats,           // { median, q1, q3, min, max }
      confiance,
      bande,
      comparables: comps.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12),
      avertissement:
        "Échantillon DVF commercial : surfaces fréquemment manquantes et mutations mixtes écartées. À utiliser comme corroboration de la valorisation au rendement, non comme valeur unique.",
    };

    const res = json(body, 200, { "Cache-Control": `public, max-age=${CFG.cacheSeconds}` });
    // ctx.waitUntil non requis ici ; on met en cache de façon synchrone
    try { await cache.put(cacheKey, res.clone()); } catch (_) {}
    return res;
  },
};

/* ---------- Récupération + parsing d'une commune/année ---------- */
async function fetchCommuneYear(insee, year, mutations) {
  const dep = depFromInsee(insee);
  const u = `${BASE}/${year}/communes/${dep}/${insee}.csv`;
  const r = await fetch(u, { cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) return; // 404 : commune/année absente
  const text = await r.text();

  const nl = text.indexOf("\n");
  if (nl < 0) return;
  const header = parseCSVLine(text.slice(0, nl).replace(/\r$/, ""));
  const idx = (name) => header.indexOf(name);
  const I = {
    id: idx("id_mutation"), date: idx("date_mutation"), nature: idx("nature_mutation"),
    valeur: idx("valeur_fonciere"), type: idx("type_local"), surface: idx("surface_reelle_bati"),
    parcelle: idx("id_parcelle"), lot: idx("lot1_numero"), dispo: idx("numero_disposition"),
    commune: idx("code_commune"), lat: idx("latitude"), lon: idx("longitude"),
  };
  if (I.type < 0 || I.valeur < 0) return;

  let pos = nl + 1;
  while (pos < text.length) {
    let end = text.indexOf("\n", pos);
    if (end < 0) end = text.length;
    const line = text.slice(pos, end);
    pos = end + 1;
    // Pré-filtrage rapide : locaux commerciaux, et logements vendus dans la même mutation
    const logement = line.indexOf("Appartement") !== -1 || line.indexOf("Maison") !== -1;
    if (!logement && line.indexOf("Local industriel") === -1) continue;
    const f = parseCSVLine(line.replace(/\r$/, ""));
    const estCommerce = f[I.type] === TYPE_COMMERCIAL;
    if (!estCommerce && f[I.type] !== "Appartement" && f[I.type] !== "Maison") continue;
    if (I.nature >= 0 && f[I.nature] && f[I.nature] !== "Vente") continue;

    const id = f[I.id];
    const valeur = parseFloat(f[I.valeur]);
    const surface = parseFloat(f[I.surface]);
    if (!id || !isFinite(valeur)) continue;

    let m = mutations.get(id);
    if (!m) {
      m = {
        valeur, surface: 0, date: f[I.date] || "", commune: f[I.commune] || insee,
        lat: I.lat >= 0 ? parseFloat(f[I.lat]) : null, lon: I.lon >= 0 ? parseFloat(f[I.lon]) : null,
        annee: year, mixte: false, vus: new Set(),
      };
      mutations.set(id, m);
    }
    if (!estCommerce) { m.mixte = true; continue; }
    // Un même local est répété autant de fois que sa parcelle compte de natures de terrain
    const cle = [f[I.dispo], f[I.parcelle], f[I.lot], f[I.surface]].join("|");
    if (m.vus.has(cle)) continue;
    m.vus.add(cle);
    if (isFinite(surface)) m.surface += surface; // somme des surfaces commerciales de la mutation
  }
}

/* ---------- Utilitaires ---------- */
function depFromInsee(insee) {
  if (insee.startsWith("2A") || insee.startsWith("2B")) return insee.slice(0, 2);
  if (insee.startsWith("97") || insee.startsWith("98")) return insee.slice(0, 3);
  return insee.slice(0, 2);
}
function parseCSVLine(line) {
  const out = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else { if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c; }
  }
  out.push(cur);
  return out;
}
function haversine(la1, lo1, la2, lo2) {
  const R = 6371000, t = Math.PI / 180;
  const dLa = (la2 - la1) * t, dLo = (lo2 - lo1) * t;
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * t) * Math.cos(la2 * t) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function trimOutliers(arr) {
  if (arr.length < 8) return arr.slice().sort((a, b) => a - b);
  const s = arr.slice().sort((a, b) => a - b);
  const lo = quantile(s, 0.05), hi = quantile(s, 0.95);
  return s.filter((v) => v >= lo && v <= hi);
}
function quantile(sorted, q) {
  if (!sorted.length) return null;
  const p = (sorted.length - 1) * q, b = Math.floor(p), r = p - b;
  return sorted[b + 1] != null ? sorted[b] + r * (sorted[b + 1] - sorted[b]) : sorted[b];
}
function describe(sorted) {
  if (!sorted.length) return { median: null, q1: null, q3: null, min: null, max: null };
  return {
    median: Math.round(quantile(sorted, 0.5)),
    q1: Math.round(quantile(sorted, 0.25)),
    q3: Math.round(quantile(sorted, 0.75)),
    min: sorted[0], max: sorted[sorted.length - 1],
  };
}
function num(v) { const n = parseFloat(v); return isFinite(n) ? n : null; }
function clampInt(v, lo, hi, def) { const n = parseInt(v, 10); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def; }
function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...extra } });
}
