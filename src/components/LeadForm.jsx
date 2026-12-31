/* ============================================================================
   src/components/LeadForm.jsx — Formulaire de contact unique du site
   N'affiche « transmis » que si le serveur l'a confirmé ; sinon, propose le
   téléphone et conserve la saisie.
   ========================================================================== */
import { useState } from "react";
import { Link } from "react-router-dom";
import { captureLead, emailValide, lireRef, memoriserRef } from "../lib/lead";
import { IDENTITE } from "../lib/identite";
import { Field } from "./ui";

const PREVIEW = import.meta.env?.VITE_PREVIEW === "1";

export default function LeadForm({ type, payload = {}, bilan, bouton, succes, children, valide = true, aide, telephone = true }) {
  const [f, setF] = useState({ nom: "", email: "", tel: "", site: "" });
  const [ref, setRef] = useState(lireRef);
  const [etat, setEtat] = useState("saisie"); // saisie | envoi | ok | echec | email | apercu
  const up = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); if (etat !== "saisie") setEtat("saisie"); };

  const envoyer = async (e) => {
    e.preventDefault();
    if (!emailValide(f.email)) return setEtat("email");
    if (PREVIEW) return setEtat("apercu");
    memoriserRef(ref);
    setEtat("envoi");
    setEtat((await captureLead({ type, ...f, payload, bilan })) ? "ok" : "echec");
  };

  if (etat === "ok") return <div className="note good" role="status"><strong>Demande transmise.</strong> {succes}</div>;

  return (
    <form onSubmit={envoyer} noValidate>
      {children}
      <Field label="Nom"><input value={f.nom} onChange={up("nom")} autoComplete="name" /></Field>
      {telephone ? <div className="pair">
        <Field label="Adresse e-mail"><input type="email" value={f.email} onChange={up("email")} autoComplete="email" /></Field>
        <Field label="Téléphone (facultatif)"><input type="tel" value={f.tel} onChange={up("tel")} autoComplete="tel" /></Field>
      </div> : <Field label="Adresse e-mail"><input type="email" value={f.email} onChange={up("email")} autoComplete="email" /></Field>}
      {["bilan", "cedant", "diagnostic_bail"].includes(type) && <Field label="Référence de notre courrier (facultatif)"><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Ex. : A001" autoComplete="off" /></Field>}
      <div className="trap" aria-hidden="true"><label>Ne pas remplir<input tabIndex={-1} autoComplete="off" value={f.site} onChange={up("site")} /></label></div>
      <button className="btn gold full" disabled={etat === "envoi" || !valide}>{etat === "envoi" ? "Envoi en cours…" : bouton}</button>
      <div role="alert" style={{ marginTop: 12 }}>
        {etat === "email" && <div className="note bad">Vérifiez l'adresse e-mail : elle semble incomplète.</div>}
        {etat === "echec" && <div className="note bad">{type === "envoi_bilan" ? "Le bilan n'a pas pu être envoyé." : "Votre demande n'a pas pu être transmise."} Réessayez, ou appelez-nous au <a href={"tel:" + IDENTITE.telLien}>{IDENTITE.tel}</a>. Votre saisie est conservée.</div>}
        {etat === "apercu" && <div className="note">Aperçu : l'envoi est désactivé ici. Sur le site en ligne, la demande parvient à l'agence.</div>}
      </div>
      <p className="small soft">{aide} Vos informations servent uniquement à traiter votre demande. <Link to="/confidentialite">Confidentialité</Link></p>
    </form>
  );
}
