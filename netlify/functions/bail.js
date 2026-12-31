/* ============================================================================
   netlify/functions/bail.js — Lecture d'un bail par IA (POST /api/bail)
   Reçoit { accord, fichiers: [{ type, data (base64) }] }, transmet les documents à
   l'API Claude et renvoie { lecture } ou { erreur }. Rien n'est enregistré ni journalisé :
   le document ne fait que passer.

   La lecture dure 10 à 40 secondes : une espace est envoyée régulièrement pour garder la
   connexion ouverte, puis le JSON. Une fois l'envoi commencé, le statut est toujours 200 :
   l'issue se lit dans { erreur }.

   Variables : ANTHROPIC_API_KEY ; facultatif : BAIL_MODEL.
   ========================================================================== */
import { CONSIGNE, SCHEMA, nettoyerLecture } from "../../src/lib/lecture.js";

const SIGNATURES = { "application/pdf": "JVBERi", "image/jpeg": "/9j/", "image/png": "iVBORw0KGgo", "image/webp": "UklGR" };
const MAX_FICHIERS = 40, DELAI = 52e3;
const rep = (status, corps) => new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const valide = (f) => f && typeof f.data === "string" && SIGNATURES[f.type] && f.data.startsWith(SIGNATURES[f.type]) && /^[A-Za-z0-9+/]+={0,2}$/.test(f.data);

async function analyser(fichiers) {
  const content = fichiers.map((f) => ({ type: f.type === "application/pdf" ? "document" : "image", source: { type: "base64", media_type: f.type, data: f.data } }));
  content.push({ type: "text", text: "Voici le bail du propriétaire, avec ses avenants éventuels. Lis tout, puis remplis le diagnostic." });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(DELAI),
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY || "", "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.BAIL_MODEL || "claude-sonnet-5-6", max_tokens: 8000, system: CONSIGNE,
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } }, messages: [{ role: "user", content }] }),
    });
    if (!r.ok) { console.error("bail:", r.status); return { erreur: r.status === 400 || r.status === 413 ? "illisible" : "indisponible" }; }
    const d = await r.json();
    if (d.stop_reason !== "end_turn") { console.error("bail: arrêt", d.stop_reason); return { erreur: "illisible" }; }
    const lecture = nettoyerLecture(JSON.parse(d.content.filter((c) => c.type === "text").map((c) => c.text).join("")));
    return !lecture || lecture.document === "autre" ? { erreur: "pas_un_bail" } : { lecture };
  } catch (e) {
    console.error("bail:", e.name); // jamais le contenu du document
    return { erreur: e.name === "TimeoutError" ? "trop_long" : "indisponible" };
  }
}

export default async (req) => {
  if (req.method !== "POST") return rep(405, { erreur: "methode" });
  let hote; try { hote = new URL(req.headers.get("origin")).host; } catch (_) {}
  if (hote !== new URL(req.url).host) return rep(403, { erreur: "origine" });
  let d; try { d = await req.json(); } catch (_) { return rep(400, { erreur: "format" }); }
  const fichiers = Array.isArray(d?.fichiers) ? d.fichiers : [];
  if (d?.accord !== true) return rep(400, { erreur: "accord" });
  if (!fichiers.length || fichiers.length > MAX_FICHIERS || !fichiers.every(valide)) return rep(400, { erreur: "format" });

  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(c) {
      c.enqueue(enc.encode(" "));
      const t = setInterval(() => { try { c.enqueue(enc.encode(" ")); } catch (_) {} }, 3000);
      const r = await analyser(fichiers);
      clearInterval(t);
      try { c.enqueue(enc.encode(JSON.stringify(r))); c.close(); } catch (_) {} // visiteur parti
    },
  }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store, no-transform" } });
};

/* Chaque lecture coûte quelques centimes : cinq par adresse IP et par tranche de trois minutes */
export const config = { path: "/api/bail", rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ["ip", "domain"] } };
