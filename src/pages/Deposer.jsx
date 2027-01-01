/* src/pages/Deposer.jsx — Confier un actif : reprise du dossier + pièces disponibles */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { ASSETS, COMMUNES } from "../lib/referentiel";
import { arrondiBas, fmtE } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Choix, Field, Hero, Nombre } from "../components/ui";
import Parcours from "../components/Parcours";
import { INVESTISSEURS } from "../lib/identite";
import LeadForm from "../components/LeadForm";

const DOCS = ["Titre de propriété", "Bail commercial et avenants", "État locatif et quittancements", "Avis de taxe foncière", "Diagnostic de performance énergétique", "Diagnostic amiante", "État des risques", "Plans et attestation de surface", "Charges et règlement de copropriété"];

export default function Deposer() {
  usePageMeta("Présenter vos murs commerciaux à des investisseurs", "Présentez votre local en toute confidentialité : un conseiller étudie le bail, le prix et les acquéreurs possibles.", { path: "/deposer" });
  const { dossier } = useDossier();
  const b = dossier.bien, e = dossier.estimation;
  const [f, setF] = useState({ adresse: "", asset: b.asset, surface: b.surface, loyer: b.occupe ? b.loyerHTHC : "", prix: e ? Math.round(e.central) : "", desc: "" });
  const [docs, setDocs] = useState([]);
  const up = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  return (
    <>
      <Hero titre="Présenter vos murs à nos investisseurs"><p>{e ? `Repris de votre bilan : valeur retenue ${fmtE(arrondiBas(e.central))}.` : <>Vous ne connaissez pas la valeur ? <Link to="/estimer">Établissez d'abord votre bilan.</Link></>}</p></Hero>
      <Parcours etape="acheteurs" />
      <div className="wrap"><ol className="methode"><li><strong>Nous lisons le bail</strong><span>Un conseiller vérifie le dossier et fixe le prix avec vous.</span></li><li><strong>Vous choisissez les destinataires</strong><span>Parmi notre clientèle d'investisseurs ({INVESTISSEURS}), ceux dont la recherche correspond. Sans annonce publique.</span></li><li><strong>Vous recevez les offres</strong><span>Nous contrôlons leur financement et la priorité éventuelle du locataire.</span></li></ol></div>
      <div className="wrap body cols even">
        <div className="card">
          <LeadForm type="cedant" bouton="Transmettre à un conseiller" succes="Un conseiller étudie votre dossier et vous rappelle."
            payload={{ ADRESSE: f.adresse, ACTIF: ASSETS[f.asset].label, COMMUNE: e ? COMMUNES[b.commune] : "", SURFACE: f.surface, LOYER: f.loyer, PRIX_SOUHAITE: f.prix, PRECISIONS: f.desc, PIECES: docs.join(", ") }}>
            <Field label="Adresse du local"><input value={f.adresse} onChange={(x) => up("adresse")(x.target.value)} autoComplete="off" /></Field>
            <div className="pair">
              <Choix label="Type de bien" options={ASSETS} value={f.asset} onChange={up("asset")} />
              <Nombre label="Surface (m²)" value={f.surface} onChange={up("surface")} />
              <Nombre label="Loyer annuel, si loué (€)" value={f.loyer} onChange={up("loyer")} />
              <Nombre label="Prix souhaité (€)" value={f.prix} onChange={up("prix")} />
            </div>
            <Field label="Précisions (facultatif)"><textarea value={f.desc} onChange={(x) => up("desc")(x.target.value)} placeholder="Locataire, travaux récents, échéance souhaitée…" /></Field>
          </LeadForm>
        </div>
        <fieldset className="card">
          <legend style={{ float: "left", width: "100%", fontFamily: "'Lora Variable',Georgia,serif", fontSize: 20, marginBottom: 6 }}>Les pièces dont vous disposez</legend>
          <p className="soft small" style={{ clear: "both", marginBottom: 12 }}>Cochez simplement celles que vous avez. Vous les remettrez au conseiller ; rien n'est téléversé ici.</p>
          {DOCS.map((d) => <label className="check" key={d}><input type="checkbox" checked={docs.includes(d)} onChange={() => setDocs((l) => l.includes(d) ? l.filter((x) => x !== d) : [...l, d])} />{d}</label>)}
        </fieldset>
      </div>
    </>
  );
}
