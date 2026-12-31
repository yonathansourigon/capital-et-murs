/* ============================================================================
   netlify/functions/lead.js — Réception d'une demande
   1. enregistre le contact dans Brevo ;
   2. vous envoie un e-mail d'alerte avec le détail complet.
   Répond 200 si l'une des deux étapes au moins a réussi, sinon 502 : le site
   affiche alors le téléphone de l'agence au lieu d'un faux « transmis ».

   Variables : BREVO_API_KEY, BREVO_LIST_ENTREPRISE, BREVO_LIST_RDV,
   NOTIFY_EMAIL (destinataire de l'alerte), SENDER_EMAIL (expéditeur validé Brevo).

   Type « envoi_bilan » : envoie aussi le bilan au visiteur qui l'a demandé. Le
   message suit un modèle fixe et n'accepte que des montants et des choix connus,
   pour que la fonction ne puisse pas servir à envoyer un texte quelconque.
   ========================================================================== */
import { ASSETS, COMMUNES, SECTEURS } from "../../src/lib/referentiel.js";

const TYPES = { cedant: "Propriétaire vendeur", bilan: "Bilan de vente", diagnostic_bail: "Diagnostic de bail", envoi_bilan: "Bilan envoyé par e-mail", investisseur: "Acheteur", rdv: "Rendez-vous" };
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

/* ---- Bilan envoyé au visiteur ---- */
const SITE = (process.env.URL || "https://capital-etmurs.netlify.app").replace(/\/$/, "");
const nb = (v, max = 1e9, min = 0) => { const x = +v; return v !== null && v !== "" && Number.isFinite(x) && x >= min && x <= max ? x : null; };
const eur = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n / 1000) * 1000) + " €";
const eurExact = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " €";
const pct = (n, d = 1) => (n * 100).toFixed(d).replace(".", ",") + " %";
const PREF = {
  oui: "Votre locataire est prioritaire : l'offre doit lui être notifiée avant toute vente à un tiers, sous peine de nullité.",
  verifier: "La priorité de votre locataire est à vérifier sur le bail avant la mise en vente.",
  non: "Aucun droit de préférence du locataire n'est repéré.",
};

export function bilanEmail(b, nom = "") {
  if (!b || typeof b !== "object" || !ASSETS[b.asset] || !COMMUNES[b.commune] || !SECTEURS[b.secteur]) return null;
  const surface = nb(b.surface, 1e6), low = nb(b.low), high = nb(b.high), central = nb(b.central);
  if (!(surface > 0) || !(low > 0) || !(low <= central && central <= high)) return null;
  const loyer = b.occupe ? nb(b.loyer, 1e8) : null, ref = nb(b.loyerRef, 1e8), rdt = nb(b.rendement, 0.5), net = nb(b.net, 1e9, -1e9), hausse = nb(b.taux1);
  const titre = `${ASSETS[b.asset].label}, ${new Intl.NumberFormat("fr-FR").format(surface)} m² à ${COMMUNES[b.commune]}`;
  const lignes = [
    ["Valeur estimée", `${eur(low)} à ${eur(high)}`],
    ["Valeur retenue", `${eur(central)}, soit ${eurExact(central / surface)} par m²`],
    rdt && ["Rendement pour l'acheteur", `${pct(rdt)} hors frais${b.occupe ? "" : ", une fois loué"}`],
    loyer && ["Votre loyer annuel", ref ? `${eurExact(loyer)}, pour une référence de ${eurExact(ref)}` : eurExact(loyer)],
    !b.occupe && ref && ["Loyer possible par an", eurExact(ref)],
    PREF[b.pref] && ["Votre locataire", PREF[b.pref]],
    net !== null && ["Ce qu'il vous restera", `${eur(net)} après impôt et remboursement du prêt (estimation)`],
    hausse && hausse < central && ["Si le crédit monte d'un point", `${eur(hausse)}, soit ${pct(1 - hausse / central, 0)} de moins`],
  ].filter(Boolean);
  const q = new URLSearchParams({ type: b.asset, commune: b.commune, secteur: b.secteur, surface: String(Math.round(surface)), ...(loyer ? { loyer: String(Math.round(loyer)) } : {}) });
  const lien = `${SITE}/estimer?${q}`;
  const td = 'style="padding:10px 0;border-bottom:1px solid #d9e0e7;vertical-align:top"';
  const corps = `<div style="font-family:Arial,Helvetica,sans-serif;color:#14222f;max-width:560px;margin:auto;line-height:1.5">
<p style="font-size:20px;color:#0d1e2e;margin:0 0 4px"><b>Capital &amp; murs</b></p><p style="color:#51616f;margin:0 0 20px">Murs commerciaux et immeubles à Rennes</p>
<p>Bonjour${nom ? " " + html(nom) : ""},</p><p>Voici le bilan que vous avez établi pour vos ${titre.charAt(0).toLowerCase() + titre.slice(1)}.</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${lignes.map(([k, v]) => `<tr><td ${td}><b>${k}</b></td><td ${td}>${v}</td></tr>`).join("")}</table>
<p style="margin:24px 0"><a href="${lien}" style="background:#d3a82c;color:#14222f;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Revoir et ajuster mon bilan</a></p>
<p>Ce chiffre reste un ordre de grandeur. Pour fixer le bon prix, il faut lire le bail, voir l'emplacement et connaître les acheteurs du moment. Répondez simplement à cet e-mail, ou appelez Yonathan Sourigon au 02 79 93 00 11 : l'avis de valeur est gratuit et votre locataire n'est pas contacté.</p>
<p style="font-size:12px;color:#51616f;margin-top:28px">Estimation indicative, établie à partir des informations que vous avez saisies ; elle ne constitue ni une expertise, ni un conseil fiscal. Vous recevez ce message parce que vous l'avez demandé sur notre site. Pour que vos coordonnées soient effacées, répondez à cet e-mail.<br>Capital &amp; murs, une marque de NOSIDEO (Rive Droite), SARL, 3 rue de Robien, 35000 Rennes. Carte professionnelle CPI 3502 2018 000 036 145.</p></div>`;
  return { subject: `Votre bilan : ${titre}`, html: corps };
}
const RECENTS = new Map(); // un envoi par adresse et par quart d'heure (par instance)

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

  if (type === "envoi_bilan") {
    const mail = bilanEmail(d.bilan, nom);
    if (!mail) return rep(400, { error: "bilan" });
    if ((RECENTS.get(email) || 0) > Date.now() - 15 * 60e3) return rep(429, { error: "déjà envoyé" });
    const envoi = async () => {
      if (!process.env.SENDER_EMAIL) throw new Error("expéditeur non configuré");
      const r = await brevo("/smtp/email", {
        sender: { name: "Capital & murs", email: process.env.SENDER_EMAIL }, to: [{ email }],
        replyTo: { email: process.env.NOTIFY_EMAIL || process.env.SENDER_EMAIL, name: "Yonathan Sourigon" },
        subject: mail.subject, htmlContent: mail.html, tags: ["bilan"],
      });
      if (!r.ok) throw new Error("envoi " + r.status);
    };
    const res = await Promise.allSettled([envoi(), contact(), alerte()]);
    res.forEach((x) => x.status === "rejected" && console.error("lead:", x.reason?.message));
    if (res[0].status !== "fulfilled") return rep(502, { error: "envoi" });
    RECENTS.set(email, Date.now());
    return rep(200, { ok: true });
  }

  const res = await Promise.allSettled([contact(), alerte()]);
  res.forEach((x) => x.status === "rejected" && console.error("lead:", x.reason?.message));
  return res.some((x) => x.status === "fulfilled") ? rep(200, { ok: true }) : rep(502, { error: "transmission" });
};
