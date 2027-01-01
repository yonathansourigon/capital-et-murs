/* src/components/Abonnement.jsx — Inscription au suivi trimestriel (un local, ou le baromètre seul) */
import { useState } from "react";
import { Link } from "react-router-dom";
import { emailValide } from "../lib/lead";
import { pushEvent } from "../lib/tracking";
import { Field } from "./ui";

const PREVIEW = import.meta.env?.VITE_PREVIEW === "1";
const MESSAGES = {
  email: "Vérifiez l'adresse e-mail : elle semble incomplète.",
  deja: "Un message de confirmation vient d'être envoyé à cette adresse. Regardez aussi dans les indésirables.",
  trop: "Cette adresse suit déjà cinq locaux, le maximum.",
  bien: "Ce local ne peut pas être suivi automatiquement. Demandez plutôt un avis de valeur.",
  panne: "L'inscription n'a pas pu être enregistrée. Réessayez dans quelques minutes.",
};

export async function appelSuivi(corps) {
  try { const r = await fetch("/api/suivi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) }); const d = await r.json(); return r.ok ? { ok: true, ...d } : { erreur: d.erreur || "panne" }; }
  catch (_) { return { erreur: "panne" }; }
}

export default function Abonnement({ bien, bouton }) {
  const [email, setEmail] = useState(""), [site, setSite] = useState(""), [etat, setEtat] = useState("");
  const envoyer = async (e) => {
    e.preventDefault();
    if (!emailValide(email)) return setEtat("email");
    if (PREVIEW) return setEtat("apercu");
    setEtat("envoi");
    const r = await appelSuivi({ action: "inscrire", email, site, ...(bien ? { bien } : {}) });
    if (r.ok) pushEvent({ event: bien ? "suivi_demande" : "barometre_demande" });
    setEtat(r.ok ? "ok" : r.erreur);
  };
  if (etat === "ok") return <div className="note good" role="status"><strong>Il reste une étape.</strong> Ouvrez le message que nous venons d'envoyer à {email} et confirmez. Le suivi démarre ensuite.</div>;
  return (
    <form onSubmit={envoyer} noValidate>
      <Field label="Adresse e-mail"><input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setEtat(""); }} autoComplete="email" /></Field>
      <div className="trap" aria-hidden="true"><label>Ne pas remplir<input tabIndex={-1} autoComplete="off" value={site} onChange={(e) => setSite(e.target.value)} /></label></div>
      <button className="btn gold full" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi en cours…" : bouton}</button>
      <div role="alert" style={{ marginTop: 12 }}>{etat === "apercu" ? <div className="note">Aperçu : l'envoi est désactivé ici.</div> : etat && etat !== "envoi" && <div className="note bad">{MESSAGES[etat] || MESSAGES.panne}</div>}</div>
      <p className="small soft">Quatre messages par an. Vous arrêtez en un clic et vos données sont effacées. <Link to="/confidentialite">Confidentialité</Link></p>
    </form>
  );
}
