/* ============================================================================
   netlify/functions/suivi.js — Inscription, confirmation et arrêt du suivi (POST /api/suivi)
   Corps JSON : { action: "inscrire", email, bien? } | { action: "confirmer" | "arreter", jeton }.
   Désinscription en un clic des messageries : POST /api/suivi?jeton=… sans JSON.
   Variables : BREVO_API_KEY, SENDER_EMAIL, NOTIFY_EMAIL (facultatif).
   ========================================================================== */
import { getStore } from "@netlify/blobs";
import { arreter, confirmer, inscrire } from "../outils/suivi";

const rep = ({ statut, ...corps }) => new Response(JSON.stringify(statut === 200 ? { ok: true, ...corps } : corps), { status: statut, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function traiter(req, store) {
  if (req.method !== "POST") return rep({ statut: 405, erreur: "methode" });
  try {
    const url = new URL(req.url), direct = url.searchParams.get("jeton");
    if (direct) return rep(await arreter(store(), direct));
    let hote; try { hote = new URL(req.headers.get("origin")).host; } catch (_) {}
    if (hote !== url.host) return rep({ statut: 403, erreur: "origine" });
    let d; try { d = JSON.parse((await req.text()).slice(0, 5000)); } catch (_) {}
    if (!d || typeof d !== "object") return rep({ statut: 400, erreur: "format" });
    if (d.site) return rep({ statut: 200 }); // champ piège rempli : robot
    if (d.action === "inscrire") return rep(await inscrire(store(), d));
    if (d.action === "confirmer") return rep(await confirmer(store(), String(d.jeton || "")));
    if (d.action === "arreter") return rep(await arreter(store(), String(d.jeton || "")));
    return rep({ statut: 400, erreur: "action" });
  } catch (e) { console.error("suivi:", e.message); return rep({ statut: 502, erreur: "panne" }); }
}

export default (req) => traiter(req, () => getStore({ name: "suivi", consistency: "strong" }));
export const config = { path: "/api/suivi", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
