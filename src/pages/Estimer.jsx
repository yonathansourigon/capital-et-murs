/* ============================================================================
   src/pages/Estimer.jsx — Parcours en trois étapes → /bilan
   Adresse pré-remplissable depuis un courrier :
   /estimer?ref=A123&type=murs&commune=35238&secteur=centre&surface=95&loyer=24000
   (ne jamais y placer de nom ni d'adresse)
   ========================================================================== */
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { estimate } from "../lib/estimation";
import { fetchDvf } from "../lib/dvf";
import { memoriserRef } from "../lib/lead";
import { usePageMeta } from "../lib/seo";
import { ASSETS, SECTEURS, ETATS, EMPLACEMENT, EMPL_SENS, COVENANT, BAIL, VETUSTE, CHARGES, RISQUES, COMMUNES, CESSION } from "../lib/referentiel";
import Parcours from "../components/Parcours";
import { Bouton, Choix, Hero, Nombre } from "../components/ui";

const ETAPES = ["Le local", "Le bail", "Votre situation"];
const REGIMES = { particulier: "En nom propre ou SCI à l'impôt sur le revenu", is: "Société à l'impôt sur les sociétés", exploitant: "Murs inscrits à l'actif de mon entreprise" };

export default function Estimer() {
  usePageMeta("Estimer des murs commerciaux à Rennes", "Estimez vos murs commerciaux, bureaux ou locaux d'activité à Rennes : valeur au rendement, loyer de marché, droit de préférence et produit net.", { path: "/estimer" });
  const { dossier, setBien, setSituation, setEstimation } = useDossier();
  const b = dossier.bien, s = dossier.situation;
  const [etape, setEtape] = useState(0);
  const [erreur, setErreur] = useState("");
  const [calcul, setCalcul] = useState(false);
  const [params] = useSearchParams();
  const naviguer = useNavigate();
  const up = (k) => (v) => { setErreur(""); setBien({ [k]: v }); };
  const us = (k) => (v) => setSituation({ [k]: v });
  const revenu = ASSETS[b.asset].income, immeuble = b.asset === "immeuble";

  useEffect(() => {
    memoriserRef(params.get("ref"));
    const p = {}, get = (k) => params.get(k);
    if (ASSETS[get("type")]) p.asset = get("type");
    if (COMMUNES[get("commune")]) p.commune = get("commune");
    if (SECTEURS[get("secteur")]) p.secteur = get("secteur");
    if (+get("surface") > 0) p.surface = +get("surface");
    if (+get("loyer") > 0) { p.loyerHTHC = +get("loyer"); p.occupe = true; }
    if (Object.keys(p).length) setBien(p);
  }, []); // eslint-disable-line

  const suivant = async () => {
    if (etape === 0 && !(+b.surface > 0)) return setErreur("Indiquez la surface pour continuer.");
    if (etape === 1 && revenu && b.occupe && !(+b.loyerHTHC > 0)) return setErreur("Indiquez le loyer annuel, ou choisissez « Vide ».");
    setErreur("");
    if (etape < 2) { setEtape(etape + 1 === 1 && !revenu ? 2 : etape + 1); window.scrollTo(0, 0); return; }
    setCalcul(true);
    const dvf = revenu ? await fetchDvf(b.commune, { surface: +b.surface, secteur: b.secteur }) : null;
    setEstimation(estimate(b, dvf));
    naviguer("/bilan");
  };

  return (
    <>
      <Hero titre="Combien valent vos murs ?"><p>Comptez deux minutes. Munissez-vous du loyer annuel et, si possible, du prix d'achat. Vous connaissez déjà votre prix ? <Link to="/deposer">Présentez directement vos murs.</Link></p></Hero>
      <Parcours etape="valeur" />
      <div className="wrap narrow body">
        <ol className="steps" aria-label="Étapes">{ETAPES.map((t, i) => <li key={t} className={i === etape ? "on" : i < etape ? "done" : ""} aria-current={i === etape ? "step" : undefined}>{i + 1}. {t}</li>)}</ol>
        <div className="card">
          {immeuble ? <><Choix label="Type de bien" options={ASSETS} value={b.asset} onChange={up("asset")} /><p className="soft" style={{ marginBottom: 16 }}>Un immeuble entier réunit plusieurs baux : il a son propre calcul, à partir de l'ensemble des loyers.</p><Bouton to="/immeuble" kind="gold">Estimer mon immeuble</Bouton></> : <>
          {etape === 0 && <>
            <div className="pair">
              <Choix label="Type de bien" options={ASSETS} value={b.asset} onChange={up("asset")} />
              <Nombre label="Surface (m²)" value={b.surface} onChange={up("surface")} placeholder="Ex. : 95" />
              <Choix label="Commune" options={COMMUNES} value={b.commune} onChange={up("commune")} />
              <Choix label="Secteur" options={SECTEURS} value={b.secteur} onChange={up("secteur")} />
            </div>
            {(EMPL_SENS[b.asset] ?? 1) >= 0.45 && <Choix label="Emplacement" hint="Pour un commerce, c'est le premier facteur de valeur." options={EMPLACEMENT} value={b.emplacement} onChange={up("emplacement")} />}
            <Choix label="État général" options={ETATS} value={b.etat} onChange={up("etat")} />
            {revenu && <details style={{ marginBottom: 14 }}><summary>Préciser l'état technique et les risques</summary><div style={{ paddingTop: 10 }}>
              <Choix label="État technique" options={VETUSTE} value={b.vetuste} onChange={up("vetuste")} />
              <Choix label="Risques recensés" options={RISQUES} value={b.risques} onChange={up("risques")} />
            </div></details>}
          </>}

          {etape === 1 && <>
            <Choix label="Occupation" options={{ 1: "Loué", 0: "Vide" }} value={b.occupe ? "1" : "0"} onChange={(v) => up("occupe")(v === "1")} />
            {b.occupe && <>
              <Nombre label="Loyer annuel hors taxes et hors charges (€)" hint={+b.loyerHTHC > 0 ? `Soit ${Math.round(b.loyerHTHC / 12).toLocaleString("fr-FR")} € par mois.` : "Douze fois le loyer mensuel."} value={b.loyerHTHC} onChange={up("loyerHTHC")} placeholder="Ex. : 24 000" />
              <Choix label="Votre locataire" options={COVENANT} value={b.covenant} onChange={up("covenant")} />
              <Choix label="Type de bail" options={BAIL} value={b.bail} onChange={up("bail")} />
              <Nombre label="Années restantes avant la prochaine échéance ferme" hint="Date à laquelle le locataire peut donner congé." value={b.bailFerme} onChange={up("bailFerme")} />
              <Choix label="Charges et taxe foncière" options={CHARGES} value={b.charges} onChange={up("charges")} />
            </>}
          </>}

          {etape === 2 && <>
            {revenu && b.occupe && <Choix label="Que souhaitez-vous vendre ?" hint="La réponse détermine si votre locataire est prioritaire." options={CESSION} value={b.cession} onChange={up("cession")} />}
            <Choix label="Mode de détention" options={REGIMES} value={s.regime} onChange={us("regime")} />
            <p className="note" style={{ marginBottom: 14 }}>Les champs suivants sont facultatifs. Ils servent à calculer ce qu'il vous restera et restent sur votre appareil : ils ne nous sont pas transmis.</p>
            <div className="pair">
              <Nombre label="Prix d'achat (€)" value={s.prixAchat} onChange={us("prixAchat")} />
              <Nombre label="Durée de détention (années)" value={s.annees} onChange={us("annees")} />
              <Nombre label="Capital restant dû (€)" value={s.crd} onChange={us("crd")} />
              {s.regime !== "particulier" && <Nombre label="Amortissements pratiqués (€)" value={s.amort} onChange={us("amort")} />}
            </div>
          </>}

          <div role="alert">{erreur && <div className="note bad" style={{ marginBottom: 14 }}>{erreur}</div>}</div>
          <div className="row" style={{ justifyContent: "space-between" }}>
            {etape > 0 ? <Bouton kind="line" onClick={() => setEtape(etape === 2 && !revenu ? 0 : etape - 1)}>Retour</Bouton> : <span />}
            <Bouton kind="gold" onClick={suivant} disabled={calcul}>{calcul ? "Calcul en cours…" : etape < 2 ? "Continuer" : "Voir mon bilan"}</Bouton>
          </div>
          </>}
        </div>
      </div>
    </>
  );
}
