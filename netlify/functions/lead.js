/* ============================================================================
   netlify/functions/lead.js — Réception d'une demande
   1. enregistre le contact dans Brevo ;
   2. vous envoie un e-mail d'alerte avec le détail complet.
   Répond 200 si l'une des deux étapes au moins a réussi, sinon 502 : le site
   affiche alors le téléphone de l'agence au lieu d'un faux « transmis ».

   Variables : BREVO_API_KEY, BREVO_LIST_ENTREPRISE, BREVO_LIST_RDV,
   NOTIFY_EMAIL (destinataire de l'alerte), SENDER_EMAIL (expéditeur validé Brevo).
   ========================================================================== */

const TYPES = { cedant: "Propriétaire vendeur", bilan: "Bilan de vente", investisseur: "Acheteur", rdv: "Rendez-vous" };
const rep = (statusCode, body) => ({ statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const txt = (v, n = 300) => String(v ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
const html = (v) => txt(v, 2000).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Brevo rejette tout le contact si le numéro n'est pas au format international */
export function telE164(v) {
  const t = String(v || "").replace(/[\s.\-()]/g, "");
  if (/^0[1-9]\d{8}$/.test(t)) return "+33" + t.slice(1);
  if (/^0033[1-9]\d{8}$/.test(t)) return "+" + t.slice(2);
  if (/^\+\d{8,15}$/.test(t)) return t;
  return "";
}

const brevo = (chemin, corps) => fetch("https://api.brevo.com/v3" + chemin, {
  method: "POST",
  headers: { "Content-Type": "application/json", accept: "application/json", "api-key": process.env.BREVO_API_KEY || "" },
  body: JSON.stringify(corps),
});

export const handler = async (event) => {
  if (event.httpMethod !== "POST") return rep(405, { error: "méthode" });
  let d;
  try { d = JSON.parse(event.body || "{}"); } catch (_) { return rep(400, { error: "format" }); }

  if (d.site) return rep(200, { ok: true }); // champ piège rempli : robot
  const email = txt(d.email, 160), type = TYPES[d.type] ? d.type : "rdv";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return rep(400, { error: "email" });

  const payload = Object.fromEntries(Object.entries(d.payload && typeof d.payload === "object" ? d.payload : {}).slice(0, 40).map(([k, v]) => [txt(k, 40), txt(v, 1500)]));
  const nom = txt(d.nom, 120), tel = txt(d.tel, 40), ref = txt(d.ref, 40), sms = telE164(tel);
  const liste = parseInt((type === "rdv" && process.env.BREVO_LIST_RDV) || process.env.BREVO_LIST_ENTREPRISE, 10);
  const listIds = Number.isFinite(liste) ? [liste] : undefined;

  const contact = async () => {
    const base = { email, updateEnabled: true, listIds };
    const attributes = { NOM: nom, SOURCE: "capital-et-murs", TYPE_LEAD: type, REF_COURRIER: ref, ...(sms ? { SMS: sms } : {}), ...payload };
    let r = await brevo("/contacts", { ...base, attributes });
    // Attribut refusé ou téléphone déjà rattaché à un autre contact : on garde au moins l'adresse
    if (r.status === 400) r = await brevo("/contacts", { ...base, attributes: { NOM: nom } });
    if (!r.ok) throw new Error("contact " + r.status);
  };
  const alerte = async () => {
    if (!process.env.NOTIFY_EMAIL || !process.env.SENDER_EMAIL) throw new Error("alerte non configurée");
    const lignes = [["Nom", nom], ["E-mail", email], ["Téléphone", tel], ["Référence courrier", ref], ["Page", txt(d.page, 80)], ...Object.entries(payload)].filter(([, v]) => v);
    const r = await brevo("/smtp/email", {
      sender: { name: "Capital & murs", email: process.env.SENDER_EMAIL },
      to: [{ email: process.env.NOTIFY_EMAIL }],
      replyTo: { email },
      subject: txt(`${TYPES[type]} — ${nom || email}`, 150),
      htmlContent: `<table cellpadding="6">${lignes.map(([k, v]) => `<tr><td><b>${html(k)}</b></td><td>${html(v)}</td></tr>`).join("")}</table>`,
    });
    if (!r.ok) throw new Error("alerte " + r.status);
  };

  const res = await Promise.allSettled([contact(), alerte()]);
  res.forEach((x) => x.status === "rejected" && console.error("lead:", x.reason?.message));
  return res.some((x) => x.status === "fulfilled") ? rep(200, { ok: true }) : rep(502, { error: "transmission" });
};
