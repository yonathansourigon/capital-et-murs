/* ============================================================================
   netlify/outils/suivi.js — Abonnements au suivi trimestriel
   Stockage : Netlify Blobs, un enregistrement par abonnement.
     { email, bien | null, etat: "attente" | "actif", cree, confirme, valeurs: [{ t, date, central, credit }], envoye }
   Le jeton (clé de l'enregistrement) sert à confirmer et à se désinscrire.
   Rien n'est envoyé chaque trimestre à une adresse qui n'a pas confirmé.
   ========================================================================== */
import { createHash, randomBytes } from "node:crypto";
import { SERIE } from "../../src/data/credit";
import { DERNIERE, CHEMIN, trimestreDe } from "../../src/data/barometre";
import { PRIME_FINANCEMENT } from "../../src/lib/config";
import { arrondi, arrondiBas, fmtE, fmtNum, fmtPct } from "../../src/lib/format";
import { ASSETS, COMMUNES } from "../../src/lib/referentiel";
import { nettoyerBien, valeurDuJour } from "../../src/lib/suivi";
import { SITE, bouton, envoyer, gabarit, html, tableau } from "./courriel";

const JOUR = 864e5;
export const REGLES = { attente: 7 * JOUR, duree: 3 * 365 * JOUR, recent: 30 * JOUR, parAdresse: 5, pause: 15 * 60e3, parPassage: 60 };
const JETON = /^[0-9a-f]{16}\.[0-9a-f]{32}$/;
const prefixe = (email) => createHash("sha256").update(email).digest("hex").slice(0, 16);
const titreBien = (b) => `${ASSETS[b.asset].label}, ${fmtNum(b.surface)} m² à ${COMMUNES[b.commune]}`;
const minuscule = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const fourchette = (v) => `${fmtE(arrondi(v.low, 1000))} à ${fmtE(arrondiBas(v.high))}`;
const lienPage = (jeton, action) => `${SITE}/suivi?jeton=${jeton}&action=${action}`;

/* ---- Inscription : enregistre en attente, puis demande la confirmation ---- */
export async function inscrire(store, { email, bien }, maintenant = Date.now()) {
  email = String(email || "").trim().toLowerCase();
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { statut: 400, erreur: "email" };
  const propre = bien ? nettoyerBien(bien) : null;
  if (bien && !propre) return { statut: 400, erreur: "bien" };
  const p = prefixe(email), existants = [];
  for (const { key } of (await store.list({ prefix: p + "." })).blobs) { const a = await store.get(key, { type: "json" }); if (a) existants.push(a); }
  if (existants.some((a) => maintenant - a.cree < REGLES.pause)) return { statut: 429, erreur: "deja" };
  if (existants.length >= REGLES.parAdresse) return { statut: 429, erreur: "trop" };

  const jeton = `${p}.${randomBytes(16).toString("hex")}`;
  await store.setJSON(jeton, { email, bien: propre, etat: "attente", cree: maintenant, valeurs: [] });
  const objet = propre ? `la valeur de vos ${minuscule(titreBien(propre))}` : "le baromètre des murs commerciaux à Rennes";
  try {
    await envoyer({ to: email, subject: "Confirmez votre suivi trimestriel", tags: ["suivi-confirmation"],
      htmlContent: gabarit(`<p>Bonjour,</p><p>Vous avez demandé à recevoir chaque trimestre ${objet}. Confirmez pour activer l'envoi :</p>${bouton(lienPage(jeton, "confirmer"), "Confirmer mon suivi")}<p>Quatre messages par an, et un lien pour arrêter dans chacun.</p>`,
        "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : sans confirmation sous sept jours, votre adresse est effacée.") });
  } catch (e) { await store.delete(jeton); throw e; }
  return { statut: 200 };
}

export async function confirmer(store, jeton, maintenant = Date.now()) {
  if (!JETON.test(jeton)) return { statut: 404, erreur: "lien" };
  const a = await store.get(jeton, { type: "json" });
  if (!a || (a.etat === "attente" && maintenant - a.cree > REGLES.attente)) return { statut: 404, erreur: "lien" };
  if (a.etat === "actif") return { statut: 200, bien: !!a.bien };
  const t = trimestreDe(new Date(maintenant));
  await store.setJSON(jeton, { ...a, etat: "actif", confirme: maintenant, valeurs: a.bien ? [{ t, date: maintenant, central: valeurDuJour(a.bien).central, credit: PRIME_FINANCEMENT.credit }] : [] });
  if (process.env.NOTIFY_EMAIL) {
    const q = a.bien ? [["Local", html(titreBien(a.bien))], ["Loyer annuel", a.bien.loyerHTHC ? fmtE(a.bien.loyerHTHC) : a.bien.occupe ? "non indiqué" : "local vide"], ["Valeur estimée", fourchette(valeurDuJour(a.bien))]] : [["Abonnement", "baromètre trimestriel"]];
    await envoyer({ to: process.env.NOTIFY_EMAIL, subject: a.bien ? "Nouveau propriétaire suivi" : "Nouvel abonné au baromètre",
      htmlContent: gabarit(`${tableau([["Adresse", html(a.email)], ...q])}<p>Cette personne a demandé un suivi trimestriel, pas un rappel.</p>`, "Message automatique du site.") }).catch((e) => console.error("suivi: alerte", e.message));
  }
  return { statut: 200, bien: !!a.bien };
}

export async function arreter(store, jeton) {
  if (!JETON.test(jeton)) return { statut: 404, erreur: "lien" };
  await store.delete(jeton); // effacement complet, sans dire si le lien existait
  return { statut: 200 };
}

/* ---- Message du trimestre ---- */
export function messageTrimestre(a, jeton, credit = PRIME_FINANCEMENT.credit, e = DERNIERE) {
  const c = e.chiffres, baro = SITE + CHEMIN, stop = lienPage(jeton, "arreter");
  const pied = `Vous recevez ce message parce que vous avez confirmé ce suivi sur notre site. <a href="${stop}" style="color:#51616f">Arrêter le suivi et effacer mes données</a>.`;
  const reperes = [["Crédit sur 15 ans", fmtPct(c.credit.jour, 1)], ["Indice ILC, sur un an", (c.indices.ilc.annuel > 0 ? "+" : "") + fmtPct(c.indices.ilc.annuel, 2)]];
  if (!a.bien) return { subject: `Baromètre des murs commerciaux à Rennes, ${e.libelle}`,
    htmlContent: gabarit(`<p>Bonjour,</p><p>La nouvelle édition du baromètre est en ligne.</p>${tableau([["Ce que valent 10 000 € de loyer, au centre de Rennes", fmtE(c.secteurs.centre.valeur)], ["Un an plus tôt", fmtE(c.secteurs.centre.avant)], ...reperes])}<p style="margin-top:18px">${html(e.lecture[0])}</p>${bouton(baro, "Lire le baromètre")}`, pied) };

  const b = a.bien, v = valeurDuJour(b, credit), prec = a.valeurs.at(-1), ecart = prec ? v.central / prec.central - 1 : 0;
  const sens = Math.abs(ecart) < 0.005 ? "stable" : ecart > 0 ? "en hausse" : "en baisse";
  const dCredit = prec ? credit - prec.credit : 0;
  const pourquoi = sens === "stable" ? "Le crédit et les ventes de référence ont peu bougé." : Math.abs(dCredit) >= 0.0005 ? `Le crédit retenu est passé de ${fmtPct(prec.credit, 1)} à ${fmtPct(credit, 1)} : un acheteur demande ${dCredit > 0 ? "plus" : "moins"} de rendement.` : "Nos ventes de référence ont été mises à jour.";
  const ajuster = `${SITE}/estimer?${new URLSearchParams({ type: b.asset, commune: b.commune, secteur: b.secteur, surface: String(b.surface), ...(b.loyerHTHC ? { loyer: String(b.loyerHTHC) } : {}) })}`.replaceAll("&", "&amp;");
  return { subject: `Vos murs ce trimestre : ${fourchette(v)}`, central: v.central,
    htmlContent: gabarit(`<p>Bonjour,</p><p>Voici la valeur estimée de vos ${html(minuscule(titreBien(b)))}, pour le ${e.libelle}.</p>
${tableau([["Valeur estimée", fourchette(v)], prec && ["Depuis le dernier calcul", sens === "stable" ? "stable" : `${sens}, ${ecart > 0 ? "+" : "−"}${fmtPct(Math.abs(ecart), 1)}`], ["Loyer annuel pris en compte", b.loyerHTHC ? fmtE(b.loyerHTHC) : "loyer de marché"], ...reperes])}
<p style="margin-top:18px">${pourquoi} Le calcul suppose que le loyer, le bail et l'état du local n'ont pas changé. <a href="${ajuster}" style="color:#0d1e2e">Mettre à jour mes informations</a>.</p>
${bouton(baro, "Voir le baromètre du trimestre")}
<p>Vous envisagez de vendre, ou vous hésitez ? Répondez à ce message : Yonathan Sourigon lit votre bail et vous donne un avis de valeur gratuit. Votre locataire n'est pas contacté.</p>`, "Estimation indicative, qui ne constitue pas une expertise. " + pied) };
}

/* ---- Passage quotidien : ménage, puis envois du 20 au 28 du premier mois de chaque trimestre ---- */
export const periodeEnvoi = (d) => d.getUTCMonth() % 3 === 0 && d.getUTCDate() >= 20 && d.getUTCDate() <= 28;
/* On n'écrit à personne avec des données périmées : édition du trimestre en ligne et crédit du trimestre écoulé saisi */
export function donneesAJour(d, serie = SERIE, edition = DERNIERE.edition) {
  const q = Math.floor(d.getUTCMonth() / 3), an = q ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return edition === trimestreDe(d) && (serie[an]?.length || 0) >= (q || 4);
}

export async function passage(store, d = new Date(), pret = donneesAJour(d)) {
  const t = trimestreDe(d), now = d.getTime(), r = { envoyes: 0, effaces: 0, echecs: 0, restants: 0 };
  const cles = (await store.list()).blobs.map((b) => b.key).filter((k) => JETON.test(k)), dus = [];
  for (let i = 0; i < cles.length; i += 20) await Promise.all(cles.slice(i, i + 20).map(async (k) => {
    const a = await store.get(k, { type: "json" });
    if (!a) return;
    if (a.etat !== "actif" ? now - a.cree > REGLES.attente : now - a.confirme > REGLES.duree) { await store.delete(k); r.effaces++; return; }
    if (a.etat === "actif" && a.envoye !== t && now - a.confirme >= REGLES.recent) dus.push([k, a]);
  }));
  if (!periodeEnvoi(d) || !dus.length) return r;
  if (!pret) { r.restants = dus.length; return { ...r, bloque: true }; }
  for (let i = 0; i < Math.min(dus.length, REGLES.parPassage); i += 5) await Promise.all(dus.slice(i, Math.min(i + 5, REGLES.parPassage)).map(async ([k, a]) => {
    const m = messageTrimestre(a, k), stop = `${SITE}/api/suivi?jeton=${k}`;
    // Marqué avant l'envoi : en cas de coupure, mieux vaut un message manquant qu'un doublon
    await store.setJSON(k, { ...a, envoye: t, valeurs: m.central ? [...a.valeurs, { t, date: now, central: m.central, credit: PRIME_FINANCEMENT.credit }].slice(-12) : a.valeurs });
    try { await envoyer({ to: a.email, subject: m.subject, htmlContent: m.htmlContent, tags: ["suivi"], headers: { "List-Unsubscribe": `<${stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }); r.envoyes++; }
    catch (e) { r.echecs++; await store.setJSON(k, a); console.error("suivi:", e.message); }
  }));
  r.restants = dus.length - r.envoyes;
  return r;
}
