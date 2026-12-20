/* src/pages/Investisseurs.jsx — Critères de recherche + actifs sous mandat */
import Commercialisons from "../components/Commercialisons";
import { useState } from "react";
import { ACTIFS } from "../data/actifs";
import { ASSETS, SECTEURS } from "../lib/referentiel";
import { fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Choix, Field, Hero, Lignes, Nombre } from "../components/ui";
import LeadForm from "../components/LeadForm";
import Notes from "../components/Notes";
import { noterActif } from "../lib/notation";

const FINANCEMENT = { etude: "À étudier", banque: "Accord de principe de la banque", comptant: "Fonds propres disponibles" };
const PROJET = { investir: "Pour investir (murs loués)", exercer: "Pour y exercer mon activité (local libre)" };
const ACHETEUR = { particulier: "Votre nom propre", sci: "SCI", societe: "Société", fonciere: "Foncière ou marchand de biens" };

function Actif({ a, onChoisir }) {
  const net = (a.loyer - (a.chargesBailleur || 0)) / a.prix, n = noterActif(a);
  return (
    <article className="card">
      <h3>{ASSETS[a.type].label}, {fmtNum(a.surface)} m²</h3>
      <p className="soft">{a.secteur} · réf. {a.ref}{n.globale && <> · <strong>{String(n.globale).replace(".", ",")} / 5</strong></>}</p>
      <Lignes rows={[["Prix, honoraires inclus", fmtE(a.prix)], ["Loyer annuel HT HC", fmtE(a.loyer)], ["Rendement après charges non récupérables", fmtPct(net, 1)], ["Locataire", a.locataire], ["Prochaine échéance du bail", a.bailEcheance]]} />
      <p className="small soft" style={{ margin: "10px 0" }}>{a.note} Honoraires : {a.honoraires}.</p>
      {n.notes.length > 0 && <details style={{ marginBottom: 12 }}><summary>Voir la notation</summary><div style={{ paddingTop: 8 }}><Notes notation={n} /></div></details>}
      <div className="stack" style={{ gap: 10 }}>
      <Bouton kind="navy" full to={`/simulateur?prix=${a.prix}&loyer=${a.loyer}&charges=${a.chargesBailleur || 0}&ref=${encodeURIComponent(a.ref)}`}>Simuler cet investissement</Bouton>
      <a className="btn line full" href="#criteres" onClick={(e) => { e.preventDefault(); onChoisir(a.ref); document.getElementById("criteres").scrollIntoView({ behavior: "smooth" }); }}>Demander le dossier</a>
      </div>
    </article>
  );
}

export default function Investisseurs() {
  usePageMeta("Acheter des murs commerciaux à Rennes", "Murs loués pour investir ou local libre pour votre activité, à Rennes et dans sa métropole : décrivez votre recherche, vous êtes prévenu avant diffusion publique.", { path: "/investisseurs" });
  const [r, setR] = useState({ projet: "investir", activite: "", surface: "", type: "murs", budget: 500000, rendement: 6.5, secteur: "centre", financement: "etude", acheteur: "sci", ref: "" });
  const exercer = r.projet === "exercer";
  const [ok, setOk] = useState(false);
  const up = (k) => (v) => setR((s) => ({ ...s, [k]: v }));
  return (
    <>
      <Hero titre="Acheter des murs commerciaux"><p>Pour investir, ou pour y installer votre activité. Décrivez votre recherche : vous êtes prévenu avant toute diffusion publique.</p></Hero>
      <div className="wrap body cols even">
        <div className="card" id="criteres">
          <h3>Votre recherche</h3>
          <LeadForm type="investisseur" valide={ok} bouton={r.ref ? `Demander le dossier ${r.ref}` : "Être prévenu en priorité"} succes="Nous vous contactons dès qu'un local correspond."
            payload={{ PROJET: PROJET[r.projet], TYPOLOGIE: ASSETS[r.type].label, BUDGET: r.budget, ...(exercer ? { ACTIVITE: r.activite, SURFACE: r.surface } : { RENDEMENT_CIBLE: r.rendement }), SECTEUR: SECTEURS[r.secteur], FINANCEMENT: FINANCEMENT[r.financement], ACQUEREUR: ACHETEUR[r.acheteur], DOSSIER_DEMANDE: r.ref, CONFIDENTIALITE: ok ? "acceptée" : "" }}>
            <Choix label="Vous achetez" options={PROJET} value={r.projet} onChange={up("projet")} />
            <Choix label="Type de bien" options={ASSETS} value={r.type} onChange={up("type")} />
            <Field label={`Budget maximum : ${fmtE(r.budget)}`}><input type="range" min="100000" max="3000000" step="50000" value={r.budget} onChange={(e) => up("budget")(+e.target.value)} /></Field>
            {exercer ? <div className="pair">
              <Field label="Votre activité"><input value={r.activite} onChange={(e) => up("activite")(e.target.value)} placeholder="Ex. : cabinet dentaire" autoComplete="off" /></Field>
              <Nombre label="Surface souhaitée (m²)" value={r.surface} onChange={up("surface")} />
            </div> : <Field label={`Rendement recherché : ${String(r.rendement).replace(".", ",")} %`}><input type="range" min="4" max="10" step="0.1" value={r.rendement} onChange={(e) => up("rendement")(+e.target.value)} /></Field>}
            <Choix label="Secteur" options={SECTEURS} value={r.secteur} onChange={up("secteur")} />
            <div className="pair">
              <Choix label="Financement" options={FINANCEMENT} value={r.financement} onChange={up("financement")} />
              <Choix label="Au nom de" options={ACHETEUR} value={r.acheteur} onChange={up("acheteur")} />
            </div>
            <label className="check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />Je m'engage à garder confidentielles les informations reçues et à ne contacter ni le locataire ni le propriétaire.</label>
          </LeadForm>
        </div>
        <div className="stack">
          {ACTIFS.length ? ACTIFS.map((a) => <Actif key={a.ref} a={a} onChoisir={up("ref")} />) : (
            <div className="card"><h3>Les locaux partent d'abord aux inscrits</h3><p className="soft">Nous les présentons en priorité aux acheteurs dont la recherche correspond. Seuls des biens réellement sous mandat seront affichés ici : il n'y en a pas en ce moment.</p></div>
          )}
          {!exercer && <div className="card"><h3>Testez vos hypothèses</h3><p className="soft" style={{ marginBottom: 14 }}>Rendement après frais et charges, effet du crédit, rentabilité à 5, 10 et 15 ans.</p><Bouton to="/simulateur">Ouvrir le simulateur</Bouton></div>}
          <div className="card"><h3>Ce que contient chaque dossier</h3>
            {exercer ? <ul className="todo"><li><strong>Les activités autorisées</strong><span className="soft">Destination du local, règlement de copropriété et règles d'urbanisme.</span></li><li><strong>L'état réel du local</strong><span className="soft">Accessibilité, extraction, réseaux, diagnostics et travaux à prévoir.</span></li><li><strong>Le coût complet</strong><span className="soft">Prix, frais d'acte, honoraires, taxe foncière et charges.</span></li></ul> : <ul className="todo"><li><strong>Le bail, lu et résumé</strong><span className="soft">Échéances, indexation, charges, travaux à la charge de chacun.</span></li><li><strong>Le rendement après charges</strong><span className="soft">Calculé sur les montants réels, non sur le loyer affiché seul.</span></li><li><strong>La position du locataire</strong><span className="soft">Historique de paiement et situation au regard de son droit de préférence.</span></li></ul>}
          </div>
        </div>
      </div>
      <div className="wrap" style={{ paddingBottom: 60 }}><Commercialisons acheteur onChoisir={(t) => setR((s) => ({ ...s, type: t, ref: "" }))} /></div>
    </>
  );
}
