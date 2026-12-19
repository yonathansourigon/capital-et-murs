/* src/pages/Deposer.jsx — Confier un actif : reprise du dossier + pièces disponibles */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { ASSETS, COMMUNES } from "../lib/referentiel";
import { arrondiBas, fmtE } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Choix, Field, Hero, Nombre } from "../components/ui";
import LeadForm from "../components/LeadForm";

const DOCS = ["Titre de propriété", "Bail commercial et avenants", "État locatif et quittancements", "Avis de taxe foncière", "Diagnostic de performance énergétique", "Diagnostic amiante", "État des risques", "Plans et attestation de surface", "Charges et règlement de copropriété"];

export default function Deposer() {
  usePageMeta("Confier la vente de vos murs commerciaux à Rennes", "Présentez votre actif en toute confidentialité : un conseiller étudie le bail, le prix et les acquéreurs possibles.", { path: "/deposer" });
  const { dossier } = useDossier();
  const b = dossier.bien, e = dossier.estimation;
  const [f, setF] = useState({ adresse: "", asset: b.asset, surface: b.surface, loyer: b.occupe ? b.loyerHTHC : "", prix: e ? Math.round(e.central) : "", desc: "" });
  const [docs, setDocs] = useState([]);
  const up = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  return (
    <>
      <Hero titre="Confier un actif"><p>{e ? `Repris de votre bilan : valeur retenue ${fmtE(arrondiBas(e.central))}.` : <>Vous ne connaissez pas la valeur ? <Link to="/estimer" style={{ color: "var(--gold)" }}>Établissez d'abord votre bilan.</Link></>}</p></Hero>
      <div className="wrap body cols even">
        <div className="card">
          <LeadForm type="cedant" bouton="Transmettre à un conseiller" succes="Un conseiller étudie votre dossier et vous rappelle."
            payload={{ ADRESSE: f.adresse, ACTIF: ASSETS[f.asset].label, COMMUNE: e ? COMMUNES[b.commune] : "", SURFACE: f.surface, LOYER: f.loyer, PRIX_SOUHAITE: f.prix, PRECISIONS: f.desc, PIECES: docs.join(", ") }}>
            <Field label="Adresse de l'actif"><input value={f.adresse} onChange={(x) => up("adresse")(x.target.value)} autoComplete="off" /></Field>
            <div className="pair">
              <Choix label="Classe d'actif" options={ASSETS} value={f.asset} onChange={up("asset")} />
              <Nombre label="Surface (m²)" value={f.surface} onChange={up("surface")} />
              <Nombre label="Loyer annuel, si loué (€)" value={f.loyer} onChange={up("loyer")} />
              <Nombre label="Prix souhaité (€)" value={f.prix} onChange={up("prix")} />
            </div>
            <Field label="Précisions (facultatif)"><textarea value={f.desc} onChange={(x) => up("desc")(x.target.value)} placeholder="Locataire, travaux récents, échéance souhaitée…" /></Field>
          </LeadForm>
        </div>
        <fieldset className="card">
          <legend style={{ float: "left", width: "100%", fontFamily: "'DM Serif Display',Georgia,serif", fontSize: 20, marginBottom: 6 }}>Les pièces dont vous disposez</legend>
          <p className="soft small" style={{ clear: "both", marginBottom: 12 }}>Cochez simplement celles que vous avez. Vous les remettrez au conseiller ; rien n'est téléversé ici.</p>
          {DOCS.map((d) => <label className="check" key={d}><input type="checkbox" checked={docs.includes(d)} onChange={() => setDocs((l) => l.includes(d) ? l.filter((x) => x !== d) : [...l, d])} />{d}</label>)}
        </fieldset>
      </div>
    </>
  );
}
