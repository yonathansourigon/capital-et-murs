/* ============================================================================
   src/pages/Bilan.jsx — Bilan de cession
   Réunit valeur, loyer, droit de préférence, produit net et points à régler.
   Le résultat est intégralement visible : le contact n'est demandé que pour
   l'avis de valeur du conseiller.
   ========================================================================== */
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { analyseLoyer, droitPreference, pointsVigilance } from "../lib/cession";
import { PRIME_FINANCEMENT } from "../lib/config";
import { estimate } from "../lib/estimation";
import { MARCHE } from "../data/marche";
import { produitNet } from "../lib/fiscalite";
import { ASSETS, COMMUNES, BAIL, COVENANT } from "../lib/referentiel";
import { arrondi, arrondiBas, fmtBps, fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Field, Hero, Lignes } from "../components/ui";
import VentesReelles from "../components/VentesReelles";
import Notes from "../components/Notes";
import { noterBien } from "../lib/notation";
import LeadForm from "../components/LeadForm";
import { useState } from "react";

const pts = (x, d = 1) => (x * 100).toFixed(d).replace(".", ",") + " points";
const REGIME = { particulier: "détention directe ou SCI à l'IR", is: "société à l'IS, après distribution", exploitant: "actif d'exploitation" };

export default function Bilan() {
  usePageMeta("Votre bilan de vente", "Valeur, loyer, droit de préférence et montant net.", { path: "/bilan", noindex: true });
  const { dossier } = useDossier();
  const [adresse, setAdresse] = useState("");
  const { bien: b, estimation: r, situation: s } = dossier;

  if (!r) return (
    <div className="wrap narrow body stack" style={{ paddingTop: 60 }}><h1>Votre bilan n'est pas encore établi</h1><p className="soft">Décrivez votre local pour obtenir sa valeur et ce qu'il vous restera.</p><div><Bouton to="/estimer" kind="gold">Commencer</Bouton></div></div>
  );

  const revenu = r.mode === "income";
  const loyer = analyseLoyer(b, r), pref = revenu ? droitPreference(b) : null, points = pointsVigilance(b, r, loyer);
  const net = produitNet(s, r.central, { bati: revenu });
  const a = ASSETS[b.asset];
  const payload = {
    ADRESSE: adresse, ACTIF: a.label, COMMUNE: COMMUNES[b.commune], SURFACE: b.surface, LOYER: b.occupe ? b.loyerHTHC : "vacant",
    VALEUR: Math.round(r.central), LOCATAIRE: b.occupe ? COVENANT[b.covenant].short : "", BAIL: b.occupe ? `${BAIL[b.bail].short}, ${b.bailFerme} an(s) ferme(s)` : "",
    ECART_LOYER: loyer ? fmtPct(loyer.ecart, 0) : "", DROIT_PREFERENCE: pref?.titre || "", 
  };

  return (
    <>
      <Hero sur="Bilan de vente" titre={`${a.label}, ${fmtNum(b.surface)} m² à ${COMMUNES[b.commune]}`} />
      <div className="wrap body cols wide">
        <div className="stack">
          <section className="value">
            <div className="sub">Valeur estimée</div>
            <div className="big num"><span className="nw">{fmtE(arrondi(r.low, 1000))}</span> à <span className="nw">{fmtE(arrondiBas(r.high))}</span></div>
            <div className="sub">Prix net vendeur · valeur retenue {fmtE(arrondiBas(r.central))}{revenu && <> · {fmtNum(r.central / b.surface)} €/m² · rendement {fmtPct(r.rendementImplicite, 1)} hors frais{!b.occupe && ", une fois loué"}</>}</div>
            <a className="btn gold noprint mobile" style={{ marginTop: 16 }} href="#avis" onClick={(e) => { e.preventDefault(); document.getElementById("avis").scrollIntoView({ behavior: "smooth" }); }}>Faire confirmer ce prix</a>
          </section>

          {revenu && <section className="card">
            <h3>Comment cette valeur est construite</h3>
            <Lignes rows={[["Taux de référence du secteur", fmtPct(r.tauxBase)], ...r.adj.map((x) => [x.label.charAt(0).toUpperCase() + x.label.slice(1), fmtBps(x.bps)]), ["Taux retenu", fmtPct(r.tauxAjuste), "total"], !b.occupe && ["Valeur une fois loué au prix du marché", fmtE(arrondiBas(r.valeurLouee))], !b.occupe && ["Relocation : un an de loyer", "− " + fmtE(arrondi(r.relocation, 100))], b.occupe && ["Rendement acte en mains", fmtPct(r.rendementActe)], b.occupe && ["Écart avec le crédit (" + fmtPct(PRIME_FINANCEMENT.credit, 1) + ")", "+" + pts(r.prime)]]} />
            <p className="small soft" style={{ marginTop: 10 }}>100 pb = 1 point de taux. Un taux plus bas augmente la valeur. {b.occupe && `Le rendement acte en mains ajoute au prix les frais d'acte et les honoraires. Un investisseur l'attend au-dessus du taux de son crédit, d'au moins 2 points pour les meilleurs biens et 2,5 points pour les autres. Écart minimal retenu pour le vôtre : ${(r.primeExigee * 100).toFixed(2).replace(/0$/, "").replace(/\.0?$/, "").replace(".", ",")} points.`} {r.wDvf > 0 ? `Corroboré par ${r.dvf.echantillon.retenu} ventes réelles de locaux professionnels${r.dvf.bande ? " de surface comparable" : ""} dans la commune (source DGFiP, ${r.dvf.periode}).` : r.dvfEcartee ? "Les ventes publiques de la commune mélangent des locaux trop différents du vôtre : elles n'ont pas été retenues." : "L'estimation repose sur le rendement et sur nos prix de référence."}</p>
          </section>}

          <VentesReelles bien={b} />

          {revenu && <section className="card">
            <h3>Si les taux de crédit évoluent</h3>
            <Lignes rows={[[-0.01, "Crédit en baisse d'un point"], [0, "Crédit actuel"], [0.01, "Crédit en hausse d'un point"]].map(([d, l]) => [`${l} (${fmtPct(PRIME_FINANCEMENT.credit + d, 1)})`, fmtE(arrondiBas(estimate(b, r.dvf, PRIME_FINANCEMENT.credit + d).central))])} />
            <p className="small soft" style={{ marginTop: 10 }}>Valeur retenue, toutes choses égales par ailleurs. Cette estimation vaut pour les taux de crédit actuels ({MARCHE.credit.source}) : elle est à refaire s'ils bougent. Simulation fondée sur une répercussion partielle du crédit sur les prix, sans descendre sous l'écart exigé par les investisseurs.</p>
          </section>}

          {loyer && <section className="card">
            <h3>{loyer.titre}</h3>
            <Lignes rows={[["Votre loyer annuel", fmtE(b.loyerHTHC)], ["Référence pour cette surface", fmtE(loyer.loyerMarche)], ["Écart", (loyer.ecart > 0 ? "+" : "") + fmtPct(loyer.ecart, 0)], loyer.niveau === "haut" && ["Valeur si le loyer revenait à la référence", fmtE(arrondi(loyer.valeurMarche))]]} />
            <p className="soft" style={{ marginTop: 10 }}>{loyer.texte}</p>
          </section>}

          {pref && <section className="card">
            <div className="row" style={{ alignItems: "center", marginBottom: 8 }}><h3 style={{ margin: 0 }}>{pref.titre}</h3><span className={"tag " + (pref.statut === "non" ? "good" : "warn")}>{{ oui: "À notifier", verifier: "À vérifier", non: "Pas d'obligation repérée" }[pref.statut]}</span></div>
            <p className="soft">{pref.texte}</p>
            {pref.procedure && <ol className="todo" style={{ marginTop: 16 }}>{pref.procedure.map(([t, d]) => <li key={t}><strong>{t}</strong><span className="soft">{d}</span></li>)}</ol>}
            <p className="small soft" style={{ marginTop: 12 }}>Article L. 145-46-1 du Code de commerce. Diagnostic indicatif, à confirmer par votre notaire sur lecture du bail.</p>
          </section>}

          <section className="card">
            <h3>Ce qu'il vous restera</h3>
            {net ? <>
              <Lignes rows={[["Prix retenu", fmtE(r.central)], ["Imposition estimée", "− " + fmtE(net.impot)], net.crd > 0 && ["Capital restant dû", "− " + fmtE(net.crd)], net.mainlevee > 0 && ["Mainlevée (forfait)", "− " + fmtE(net.mainlevee)], ["Produit net de cession", fmtE(net.produit), "total"]]} />
              <p className="small soft" style={{ marginTop: 10 }}>Hypothèse : {REGIME[s.regime]}, {s.annees} ans de détention{s.regime === "particulier" && revenu ? ", frais et travaux au forfait légal lorsqu'il est plus favorable" : ""}. Hors honoraires. À valider par votre notaire ou votre expert-comptable.</p>
              <div className="row noprint" style={{ marginTop: 14 }}><Bouton to="/fiscalite" kind="line">Comparer les régimes</Bouton>{revenu && <Bouton to="/arbitrage" kind="line">Conserver ou vendre ?</Bouton>}</div>
            </> : <p className="soft">Indiquez votre prix d'acquisition pour calculer l'imposition et votre produit net. <Link to="/estimer">Compléter le dossier</Link></p>}
          </section>

          {revenu && <section className="card">
            <h3>Le regard d'un investisseur</h3>
            <p className="soft" style={{ marginBottom: 14 }}>Les critères qu'un acquéreur examinera en premier, notés à partir de vos réponses.</p>
            <Notes notation={noterBien(b)} />
          </section>}

          <section className="card">
            <h3>À régler avant de mettre en vente</h3>
            <ul className="todo">{points.map((p) => <li key={p.titre}><strong>{p.titre}</strong><span className="soft">{p.texte}</span></li>)}</ul>
          </section>
          <div className="row noprint">{import.meta.env?.VITE_PREVIEW !== "1" && <Bouton kind="line" onClick={() => window.print()}>Imprimer ou enregistrer en PDF</Bouton>}<Bouton to="/estimer" kind="line">Modifier les données</Bouton></div>
        </div>

        <aside id="avis" className="card noprint sticky" style={{ borderTop: "4px solid var(--gold)" }}>
          <h3>Faites confirmer ce prix</h3>
          <p className="soft" style={{ marginBottom: 16 }}>Un conseiller lit votre bail, vérifie l'emplacement et vous remet un avis de valeur argumenté. Votre locataire n'est pas contacté.</p>
          <LeadForm type="bilan" payload={payload} bouton="Demander l'avis de valeur" succes="Un conseiller vous rappelle pour convenir d'un échange.">
            <Field label="Adresse du local"><input value={adresse} onChange={(e) => setAdresse(e.target.value)} autoComplete="off" /></Field>
          </LeadForm>
        </aside>
      </div>
    </>
  );
}
