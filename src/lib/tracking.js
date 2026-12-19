/* ============================================================================
   src/lib/tracking.js — Mesure d'audience, après consentement uniquement
   Actif seulement si VITE_GTM_ID est renseigné. Aucun script tiers n'est chargé
   avant l'accord du visiteur.
   ========================================================================== */

export const GTM_ID = import.meta.env?.VITE_GTM_ID || "";
const KEY = "cm_consent";

export function lireConsentement() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }
export function enregistrerConsentement(v) { try { localStorage.setItem(KEY, v); } catch (_) {} if (v === "oui") chargerGtm(); }

let charge = false;
export function chargerGtm() {
  if (!GTM_ID || charge || typeof document === "undefined") return;
  charge = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const s = document.createElement("script");
  s.async = true; s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(s);
}
export function pushEvent(e) { if (charge) window.dataLayer.push(e); }
