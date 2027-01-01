/* netlify/outils/courriel.js — Envoi par Brevo et gabarit commun des messages automatiques */
export const SITE = (process.env.URL || "https://capital-etmurs.netlify.app").replace(/\/$/, "");
export const txt = (v, n = 300) => String(v ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
export const html = (v) => txt(v, 2000).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const brevo = (chemin, corps) => fetch("https://api.brevo.com/v3" + chemin, {
  method: "POST",
  headers: { "Content-Type": "application/json", accept: "application/json", "api-key": process.env.BREVO_API_KEY || "" },
  body: JSON.stringify(corps),
});

export const bouton = (lien, texte) => `<p style="margin:24px 0"><a href="${lien}" style="background:#d3a82c;color:#14222f;padding:13px 20px;text-decoration:none;font-weight:bold;display:inline-block">${texte}</a></p>`;
const td = 'style="padding:10px 0;border-bottom:1px solid #d9e0e7;vertical-align:top"';
export const tableau = (lignes) => `<table style="width:100%;border-collapse:collapse;font-size:15px">${lignes.filter(Boolean).map(([k, v]) => `<tr><td ${td}><b>${k}</b></td><td ${td}>${v}</td></tr>`).join("")}</table>`;
export const gabarit = (corps, pied) => `<div style="font-family:Arial,Helvetica,sans-serif;color:#14222f;max-width:560px;margin:auto;line-height:1.55">
<p style="font-size:20px;color:#0d1e2e;margin:0 0 4px"><b>Capital &amp; murs</b></p><p style="color:#51616f;margin:0 0 20px">Murs commerciaux et immeubles à Rennes</p>
${corps}
<p style="font-size:12px;color:#51616f;margin-top:28px">${pied}<br>Capital &amp; murs, une marque de NOSIDEO (Rive Droite), SARL, 3 rue de Robien, 35000 Rennes. Carte professionnelle CPI 3502 2018 000 036 145.</p></div>`;

/* Renvoie une erreur si Brevo refuse : l'appelant ne doit jamais annoncer un envoi qui n'a pas eu lieu */
export async function envoyer({ to, subject, htmlContent, tags, headers }) {
  if (!process.env.SENDER_EMAIL) throw new Error("expéditeur non configuré");
  const r = await brevo("/smtp/email", {
    sender: { name: "Capital & murs", email: process.env.SENDER_EMAIL }, to: [{ email: to }],
    replyTo: { email: process.env.NOTIFY_EMAIL || process.env.SENDER_EMAIL, name: "Yonathan Sourigon" },
    subject: txt(subject, 150), htmlContent, ...(tags ? { tags } : {}), ...(headers ? { headers } : {}),
  });
  if (!r.ok) throw new Error("envoi " + r.status);
}
