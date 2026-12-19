/* src/pages/RendezVous.jsx — Demande de rendez-vous */
import { useState } from "react";
import { IDENTITE } from "../lib/identite";
import { usePageMeta } from "../lib/seo";
import { Choix, Field, Hero } from "../components/ui";
import LeadForm from "../components/LeadForm";

const OBJET = { estimation: "Je souhaite un avis de valeur", vente: "Je souhaite vendre", immeuble: "Je souhaite vendre un immeuble entier", vide: "Mon local est vide", achat: "Je cherche à investir", occuper: "Je cherche un local pour mon activité", autre: "Autre question" };

export default function RendezVous() {
  usePageMeta("Prendre rendez-vous à Rennes", "Échangez avec un conseiller en murs commerciaux, au bureau à Rennes ou par téléphone.", { path: "/rendez-vous" });
  const [f, setF] = useState({ objet: "estimation", msg: "" });
  return (
    <>
      <Hero titre="Nous contacter"><p>Au bureau, {IDENTITE.adresse}, ou par téléphone au <a href={"tel:" + IDENTITE.telLien} style={{ color: "var(--gold)" }}>{IDENTITE.tel}</a>.</p></Hero>
      <div className="wrap narrow body"><div className="card">
        <LeadForm type="rdv" bouton="Demander un rendez-vous" succes="Un conseiller vous rappelle pour fixer la date." payload={{ OBJET: OBJET[f.objet], MESSAGE: f.msg }}>
          <Choix label="Objet" options={OBJET} value={f.objet} onChange={(v) => setF((s) => ({ ...s, objet: v }))} />
          <Field label="Votre projet (facultatif)"><textarea value={f.msg} onChange={(e) => setF((s) => ({ ...s, msg: e.target.value }))} placeholder="Type de local, commune, échéance…" /></Field>
        </LeadForm>
      </div></div>
    </>
  );
}
