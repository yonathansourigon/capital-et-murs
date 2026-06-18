/* ============================================================================
   src/lib/lead.js — Capture lead (client)
   Pousse l'événement de conversion dans le dataLayer GTM, puis transmet le
   contact à la fonction Netlify (Brevo). Échoue silencieusement côté réseau
   pour ne jamais bloquer l'UI.
   ========================================================================== */

const EVENT = {
  investisseur: "lead_email_soumis",
  cedant: "lead_email_soumis",
  rdv: "rdv_pris",
};

export async function captureLead({ type, email, nom = "", tel = "", payload = {} }) {
  // 1) Conversion GTM
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: EVENT[type] || "lead_email_soumis", lead_type: type });
  } catch (_) {}

  // 2) Brevo via fonction Netlify
  try {
    const r = await fetch("/.netlify/functions/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, email, nom, tel, payload }),
    });
    return r.ok;
  } catch (_) {
    return false; // l'UI confirme quand même la réception
  }
}
