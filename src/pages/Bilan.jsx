/* ============================================================================
   src/pages/Bilan.jsx — Bilan de cession
   En tête : la valeur, l'essentiel en quatre lignes, l'envoi par e-mail. Le
   détail (calcul, ventes, taux, loyer, locataire, montant net, points à régler)
   est replié dessous, et s'ouvre en entier à l'impression. Tout est visible
   sans laisser ses coordonnées.
   ========================================================================== */
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { analyseLoyer, droitPreference, pointsVigilance } from "../lib/cession";
import { PRIME_FINANCEMENT, SENSIBILITE_CREDIT } from "../lib/config";
import { estimate } from "../lib/estimation";
import { MARCHE } from "../data/marche";
import { produitNet } from "../lib/fiscalite";
import { ASSETS, COMMUNES, BAIL, COVENANT } from "../lib/referentiel";
import { arrondi, arrondiBas, fmtBps, fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Choix, Field, Hero, Lignes, Nombre } from "../components/ui";
import EffetTaux from "../components/EffetTaux";
import VentesReelles from "../components/VentesReelles";
import Notes from "../components/Notes";
import { noterBien } from "../lib/notation";
import Parcours, { Suite } from "../components/Parcours";
import Abonnement from "../components/Abonnement";
import LeadForm from "../components/LeadForm";
import { useEffect, useState } from "react";

const pts = (x, d = 1) => (x * 100).toFixed(d).replace(".", ",") + " points";
const REGIMES = { particulier: "En nom propre ou SCI à l'impôt sur le revenu", is: "Société à l'impôt sur les sociétés", exploitant: "Murs inscrits à l'actif de mon entreprise" };
const REGIME = { particulier: "détention directe ou SCI à l'IR", is: "société à l'IS, après distribution", exploitant: "actif d'exploitation" };

export default function Bilan() {
  usePageMeta("Votre bilan de vente", "Valeur, loyer, droit de préférence et montant net.", { path: "/bilan", noindex: true });
  const { dossier, setSituation } = useDossier();
  const [adresse, setAdresse] = useState("");
  // À l'impression, tout le détail est déplié
  useEffect(() => { const f = () => document.querySelectorAll("details.detail").forEach((d) => { d.open = true; }); window.addEventListener("beforeprint", f); return () => window.removeEventListener("beforeprint", f); }, []);
  const { bien: b, estimation: r, situation: s } = dossier;

  if (!r) return (
    <div className="wrap narrow body stack" style={{ paddingTop: 60 }}><h1>Votre bilan n'est pas encore établi</h1><p className="soft">Décrivez votre local pour obtenir sa valeur et ce qu'il vous restera.</p><div><Bouton to="/estimer" kind="gold">Commencer</Bouton></div></div>
  );

  const revenu = r.mode === "income";
  const loyer = analyseLoyer(b, r), pref = revenu ? droitPreference(b) : null, points = pointsVigilance(b, r, loyer);
  const net = produitNet(s, r.central, { bati: revenu });
  const a = ASSETS[b.asset];
  const hausse = revenu ? estimate(b, r.dvf, PRIME_FINANCEMENT.credit + 0.01).central : null;
  const us = (k) => (v) => setSituation({ [k]: v });
  const bilan = { asset: b.asset, commune: b.commune, secteur: b.secteur, surface: +b.surface, occupe: !!b.occupe, loyer: b.occupe ? +b.loyerHTHC || 0 : 0,
    low: Math.round(r.low), high: Math.round(r.high), central: Math.round(r.central), rendement: revenu ? r.rendementImplicite : null,
    loyerRef: revenu ? Math.round(loyer?.loyerMarche || r.loyerMarche || 0) || null : null, pref: pref?.statut || "", net: net ? Math.round(net.produit) : null, taux1: hausse ? Math.round(hausse) : null };
  const vers = (id) => (e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: "smooth" }); };
  const montantNet = (
    <div className="pair noprint">
      <Nombre label="Prix d'achat (€)" value={s.prixAchat} onChange={us("prixAchat")} placeholder="Ex. : 150 000" />
      <Nombre label="Durée de détention (années)" value={s.annees} onChange={us("annees")} />
      <Nombre label="Capital restant dû (€)" value={s.crd} onChange={us("crd")} placeholder="0 si aucun prêt" />
      <Choix label="Mode de détention" options={REGIMES} value={s.regime} onChange={us("regime")} />
    </div>
  );
  const payload = {
    ADRESSE: adresse, ACTIF: a.label, COMMUNE: COMMUNES[b.commune], SURFACE: b.surface, LOYER: b.occupe ? b.loyerHTHC : "vacant",
    VALEUR: Math.round(r.central), LOCATAIRE: b.occupe ? COVENANT[b.covenant].short : "", BAIL: b.occupe ? `${BAIL[b.bail].short}, ${b.bailFerme} an(s) ferme(s)` : "",
    ECART_LOYER: loyer ? fmtPct(loyer.ecart, 0) : "", DROIT_PREFERENCE: pref?.titre || "", 
  };

  return (
    <>
      <Hero titre={`${a.label}, ${fmtNum(b.surface)} m² à ${COMMUNES[b.commune]}`} />
      <Parcours etape="valeur" />
      <div className="wrap body cols wide">
        <div className="stack">
          <section className="value">
            <div className="sub">Valeur estimée</div>
            <div className="big num"><span className="nw">{fmtE(arrondi(r.low, 1000))}</span> à <span className="nw">{fmtE(arrondiBas(r.high))}</span></div>
            <div className="sub">Prix net vendeur · valeur retenue {fmtE(arrondiBas(r.central))}{revenu && <> · {fmtNum(r.central / b.surface)} €/m² · rendement {fmtPct(r.rendementImplicite, 1)} hors frais{!b.occupe && ", une fois loué"}</>}</div>
            <div className="row noprint" style={{ marginTop: 16 }}>
              <a className="btn gold mobile" href="#avis" onClick={vers("avis")}>Faire confirmer ce prix</a>
              <a className="btn ghost" href="#envoi" onClick={vers("envoi")}>Recevoir ce bilan par e-mail</a>
            </div>
          </section>

          <section className="card">
            <h3>L'essentiel</h3>
            <Lignes rows={[
              loyer && ["Votre loyer", `${fmtE(b.loyerHTHC)} (${loyer.ecart > 0 ? "+" : ""}${fmtPct(loyer.ecart, 0)})`],
              loyer && bilan.loyerRef && ["Loyer de référence", fmtE(arrondi(bilan.loyerRef, 100))],
              revenu && !b.occupe && ["Loyer possible par an", fmtE(arrondi(r.loyerMarche, 100))],
              pref && ["Locataire prioritaire", { oui: "Oui", verifier: "À vérifier", non: "Non" }[pref.statut] || "À vérifier"],
              net && ["Ce qu'il vous restera", fmtE(arrondiBas(net.produit)), "total"],
              hausse && ["Si le crédit monte d'un point", `${fmtE(arrondiBas(hausse))} (−${fmtPct(1 - hausse / r.central, 0)})`],
            ]} />
            {!net && <><p className="soft" style={{ margin: "14px 0 10px" }}><strong>Ce qu'il vous restera :</strong> indiquez votre prix d'achat. Ces montants restent sur votre appareil.</p>{montantNet}</>}
          </section>

          {revenu && (b.occupe && !dossier.bail ? <Suite cle="bail">Cette valeur repose sur le loyer que vous encaissez. S'il n'a pas été indexé, vos murs peuvent valoir davantage.</Suite> : <Suite cle="decision" />)}

          <section className="card noprint" id="envoi">
            <h3>Recevoir ce bilan par e-mail</h3>
            <p className="soft" style={{ marginBottom: 14 }}>Pour le garder, le transmettre à votre notaire ou y revenir plus tard. Un seul message, avec un lien pour le retrouver.</p>
            <LeadForm type="envoi_bilan" telephone={false} bilan={bilan} payload={{ ...payload, ADRESSE: undefined, ENVOI: "bilan demandé par e-mail" }} bouton="M'envoyer ce bilan" succes="Le bilan part à l'adresse indiquée. S'il n'arrive pas, regardez dans les indésirables." />
          </section>

          {revenu && <section className="card noprint" id="suivre">
            <h3>Suivre la valeur de mes murs</h3>
            <p className="soft" style={{ marginBottom: 14 }}>Chaque trimestre, la valeur de ce local recalculée avec les derniers taux, indices et ventes. Utile si vous ne vendez pas tout de suite. Personne ne vous appellera sans que vous le demandiez.</p>
            <Abonnement bien={b} bouton="Suivre la valeur de mes murs" />
          </section>}

          <h2 style={{ marginTop: 8 }}>Le détail</h2>

          {revenu && <details className="card detail" open>
            <summary><h3>Comment cette valeur est construite</h3></summary>
            <Lignes rows={[["Taux de référence du secteur", fmtPct(r.tauxBase)], ...r.adj.map((x) => [x.label.charAt(0).toUpperCase() + x.label.slice(1), fmtBps(x.bps)]), ["Taux retenu", fmtPct(r.tauxAjuste), "total"], !b.occupe && ["Valeur une fois loué au prix du marché", fmtE(arrondiBas(r.valeurLouee))], !b.occupe && ["Relocation : un an de loyer", "− " + fmtE(arrondi(r.relocation, 100))], b.occupe && ["Rendement acte en mains", fmtPct(r.rendementActe)], b.occupe && ["Écart avec le crédit (" + fmtPct(PRIME_FINANCEMENT.credit, 1) + ")", "+" + pts(r.prime)]]} />
            <p className="small soft" style={{ marginTop: 10 }}>100 pb = 1 point de taux. Un taux plus bas augmente la valeur. {b.occupe && `Le rendement acte en mains ajoute au prix les frais d'acte et les honoraires. Un investisseur l'attend au-dessus du taux de son crédit, d'au moins 2 points pour les meilleurs biens et 2,5 points pour les autres. Écart minimal retenu pour le vôtre : ${(r.primeExigee * 100).toFixed(2).replace(/0$/, "").replace(/\.0?$/, "").replace(".", ",")} points.`} {r.wDvf > 0 ? `Corroboré par ${r.dvf.echantillon.retenu} ventes réelles de locaux professionnels${r.dvf.bande ? " de surface comparable" : ""} ${b.commune === "35238" ? (b.secteur === "centre" ? "au centre de Rennes" : "à Rennes, hors du centre") : "dans la commune"} (source DGFiP, ${r.dvf.periode}).` : r.dvfEcartee ? "Les ventes publiques de la commune mélangent des locaux trop différents du vôtre : elles n'ont pas été retenues." : "L'estimation repose sur le rendement et sur nos prix de référence."}</p>
          </details>}

          <VentesReelles bien={b} replie />

          {revenu && <EffetTaux replie valeur={(c) => estimate(b, r.dvf, c).central}>
            Quand le crédit renchérit, un investisseur demande plus de rendement : à loyer égal, le prix baisse. Notre règle : pour un point de crédit en plus, {String(SENSIBILITE_CREDIT.transmission).replace(".", ",")} point de rendement en plus, et toujours 2 à 2,5 points au-dessus du crédit, acte en mains. Nos références datent de ventes signées avec un crédit à {fmtPct(SENSIBILITE_CREDIT.creditCalage, 1)} en moyenne ; il est aujourd'hui à {fmtPct(PRIME_FINANCEMENT.credit, 1)} sur 15 ans, hors assurance ({MARCHE.credit.source}).
          </EffetTaux>}

          {loyer && <details className="card detail">
            <summary><h3>{loyer.titre}</h3></summary>
            <Lignes rows={[["Votre loyer annuel", fmtE(b.loyerHTHC)], ["Référence pour cette surface", fmtE(loyer.loyerMarche)], ["Écart", (loyer.ecart > 0 ? "+" : "") + fmtPct(loyer.ecart, 0)], loyer.niveau === "haut" && ["Valeur si le loyer revenait à la référence", fmtE(arrondi(loyer.valeurMarche))]]} />
            <p className="soft" style={{ marginTop: 10 }}>{loyer.texte}</p>
          </details>}

          {pref && <details className="card detail">
            <summary><div className="row" style={{ alignItems: "center", marginBottom: 8, display: "inline-flex" }}><h3 style={{ margin: 0 }}>{pref.titre}</h3><span className={"tag " + (pref.statut === "non" ? "good" : "warn")}>{{ oui: "À notifier", verifier: "À vérifier", non: "Pas d'obligation repérée" }[pref.statut]}</span></div></summary>
            <p className="soft">{pref.texte}</p>
            {pref.procedure && <ol className="todo" style={{ marginTop: 16 }}>{pref.procedure.map(([t, d]) => <li key={t}><strong>{t}</strong><span className="soft">{d}</span></li>)}</ol>}
            <p className="small soft" style={{ marginTop: 12 }}>Article L. 145-46-1 du Code de commerce. Diagnostic indicatif, à confirmer par votre notaire sur lecture du bail.</p>
          </details>}

          <details className="card detail">
            <summary><h3>Ce qu'il vous restera</h3></summary>
            {net ? <>
              <Lignes rows={[["Prix retenu", fmtE(r.central)], ["Imposition estimée", "− " + fmtE(net.impot)], net.crd > 0 && ["Capital restant dû", "− " + fmtE(net.crd)], net.mainlevee > 0 && ["Mainlevée (forfait)", "− " + fmtE(net.mainlevee)], ["Produit net de cession", fmtE(net.produit), "total"]]} />
              <p className="small soft" style={{ marginTop: 10 }}>Hypothèse : {REGIME[s.regime]}, {s.annees} ans de détention{s.regime === "particulier" && revenu ? ", frais et travaux au forfait légal lorsqu'il est plus favorable" : ""}. Hors honoraires. À valider par votre notaire ou votre expert-comptable.</p>
              <div className="row noprint" style={{ marginTop: 14 }}><Bouton to="/fiscalite" kind="line">Comparer les régimes</Bouton>{revenu && <Bouton to="/conserver-ou-vendre" kind="line">Conserver ou vendre ?</Bouton>}</div>
              <div style={{ marginTop: 14 }}>{montantNet}</div>
            </> : <><p className="soft" style={{ marginBottom: 12 }}>Indiquez votre prix d'achat pour calculer l'imposition et le montant net.</p>{montantNet}</>}
          </details>

          {revenu && <details className="card detail">
            <summary><h3>Le regard d'un investisseur</h3></summary>
            <p className="soft" style={{ marginBottom: 14 }}>Les critères qu'un acquéreur examinera en premier, notés à partir de vos réponses.</p>
            <Notes notation={noterBien(b)} />
          </details>}

          <details className="card detail" open>
            <summary><h3>À régler avant de mettre en vente</h3></summary>
            <ul className="todo">{points.map((p) => <li key={p.titre}><strong>{p.titre}</strong><span className="soft">{p.texte}</span></li>)}</ul>
          </details>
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
