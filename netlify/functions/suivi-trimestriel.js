/* netlify/functions/suivi-trimestriel.js — Passage quotidien du suivi (voir netlify/outils/suivi.js)
   Netlify n'exécute les fonctions programmées que sur le site publié, jamais sur un aperçu. */
import { getStore } from "@netlify/blobs";
import { passage } from "../outils/suivi";
import { envoyer, gabarit } from "../outils/courriel";

export default async () => {
  const d = new Date(), r = await passage(getStore({ name: "suivi", consistency: "strong" }), d);
  console.log("suivi:", JSON.stringify(r));
  const alerte = r.bloque && [20, 24, 28].includes(d.getUTCDate()) ? `${r.restants} envoi(s) en attente : le baromètre ou le taux de crédit du trimestre n'est pas à jour. Ils partiront d'eux-mêmes dès la mise à jour, jusqu'au 28.` : r.echecs ? `${r.echecs} envoi(s) du suivi trimestriel ont échoué. Nouvel essai demain, jusqu'au 28.` : "";
  if (alerte && process.env.NOTIFY_EMAIL) await envoyer({ to: process.env.NOTIFY_EMAIL, subject: "Suivi trimestriel : à vérifier", htmlContent: gabarit(`<p>${alerte}</p>`, "Message automatique du site.") }).catch((e) => console.error("suivi: alerte", e.message));
};
export const config = { schedule: "0 8 * * *" };
