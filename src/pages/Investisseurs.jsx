/* src/pages/Investisseurs.jsx — Critères de recherche + actifs sous mandat */
import { useState } from "react";
import { ACTIFS } from "../data/actifs";
import { ASSETS, SECTEURS } from "../lib/referentiel";
import { fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Choix, Field, Hero, Lignes } from "../components/ui";
import LeadForm from "../components/LeadForm";
import Notes from "../components/Notes";
import { noterActif } from "../lib/notation";

const FINANCEMENT = { etude: "À étudier", banque: "Accord de principe de la banque", comptant: "Fonds propres disponibles" };
const ACHETEUR = { particulier: "En nom propre", sci: "SCI", societe: "Société", fonciere: "Foncière ou marchand de biens" };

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
  usePageMeta("Investir dans des murs commerciaux à Rennes", "Enregistrez vos critères : murs commerciaux, bureaux et locaux d'activité loués à Rennes, présentés avant diffusion publique.", { path: "/investisseurs" });
  const [r, setR] = useState({ type: "murs", budget: 500000, rendement: 6.5, secteur: "centre", financement: "etude", acheteur: "sci", ref: "" });
  const [ok, setOk] = useState(false);
  const up = (k) => (v) => setR((s) => ({ ...s, [k]: v }));
  return (
    <>
      <Hero titre="Investir dans des murs loués"><p>Indiquez ce que vous recherchez. Nous vous présentons les actifs correspondants avant toute diffusion publique, avec le bail, les charges réelles et le rendement après charges.</p></Hero>
      <div className="wrap body cols even">
        <div className="card" id="criteres">
          <h3>Vos critères</h3>
          <LeadForm type="investisseur" valide={ok} bouton={r.ref ? `Demander le dossier ${r.ref}` : "Recevoir les actifs correspondants"} succes="Vous serez contacté dès qu'un actif répond à vos critères."
            payload={{ TYPOLOGIE: ASSETS[r.type].label, BUDGET: r.budget, RENDEMENT_CIBLE: r.rendement, SECTEUR: SECTEURS[r.secteur], FINANCEMENT: FINANCEMENT[r.financement], ACQUEREUR: ACHETEUR[r.acheteur], DOSSIER_DEMANDE: r.ref, CONFIDENTIALITE: ok ? "acceptée" : "" }}>
            <Choix label="Classe d'actif" options={ASSETS} value={r.type} onChange={up("type")} />
            <Field label={`Budget maximum : ${fmtE(r.budget)}`}><input type="range" min="100000" max="3000000" step="50000" value={r.budget} onChange={(e) => up("budget")(+e.target.value)} /></Field>
            <Field label={`Rendement recherché : ${String(r.rendement).replace(".", ",")} %`}><input type="range" min="4" max="10" step="0.1" value={r.rendement} onChange={(e) => up("rendement")(+e.target.value)} /></Field>
            <Choix label="Secteur" options={SECTEURS} value={r.secteur} onChange={up("secteur")} />
            <div className="pair">
              <Choix label="Financement" options={FINANCEMENT} value={r.financement} onChange={up("financement")} />
              <Choix label="Vous achetez" options={ACHETEUR} value={r.acheteur} onChange={up("acheteur")} />
            </div>
            <label className="check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />Je m'engage à garder confidentielles les informations reçues et à ne contacter ni le locataire ni le propriétaire.</label>
          </LeadForm>
        </div>
        <div className="stack">
          {ACTIFS.length ? ACTIFS.map((a) => <Actif key={a.ref} a={a} onChoisir={up("ref")} />) : (
            <div className="card"><h3>Aucun actif publié à ce jour</h3><p className="soft">Les actifs sont d'abord proposés aux investisseurs dont les critères correspondent. Nous n'affichons ici que des biens réellement sous mandat.</p></div>
          )}
          <div className="card"><h3>Testez vos hypothèses</h3><p className="soft" style={{ marginBottom: 14 }}>Rendement après frais et charges, effet du crédit, rentabilité à 5, 10 et 15 ans.</p><Bouton to="/simulateur">Ouvrir le simulateur</Bouton></div>
          <div className="card"><h3>Ce que contient chaque dossier</h3>
            <ul className="todo"><li><strong>Le bail, lu et résumé</strong><span className="soft">Échéances, indexation, charges, travaux à la charge de chacun.</span></li><li><strong>Le rendement après charges</strong><span className="soft">Calculé sur les montants réels, non sur le loyer affiché seul.</span></li><li><strong>La position du locataire</strong><span className="soft">Historique de paiement et situation au regard de son droit de préférence.</span></li></ul>
          </div>
        </div>
      </div>
    </>
  );
}
