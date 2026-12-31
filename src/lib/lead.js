/* ============================================================================
   src/lib/lead.js — Transmission d'une demande (client)
   Renvoie true uniquement si le serveur confirme. L'interface ne doit jamais
   annoncer « transmis » sans cette confirmation. La conversion n'est comptée
   qu'après succès.
   ========================================================================== */

import { pushEvent } from "./tracking";

const EVENT = { investisseur: "lead_email_soumis", cedant: "lead_email_soumis", bilan: "lead_email_soumis", diagnostic_bail: "lead_email_soumis", envoi_bilan: "bilan_envoye", rdv: "rdv_pris" };
const REF = "cm_ref";

/* Référence de courrier : /estimer?ref=A123 → rattache la demande au courrier */
export function memoriserRef(ref) { try { if (ref) sessionStorage.setItem(REF, String(ref).slice(0, 40)); } catch (_) {} }
export function lireRef() { try { return sessionStorage.getItem(REF) || ""; } catch (_) { return ""; } }

export const emailValide = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || "").trim());

export async function captureLead({ type, email, nom = "", tel = "", payload = {}, site = "", bilan }) {
  try {
    const r = await fetch("/.netlify/functions/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, email: email.trim(), nom, tel, site, ref: lireRef(), page: location.pathname, payload, ...(bilan ? { bilan } : {}) }),
    });
    if (!r.ok) return false;
    pushEvent({ event: EVENT[type] || "lead_email_soumis", lead_type: type });
    return true;
  } catch (_) {
    return false;
  }
}
