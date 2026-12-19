/* ============================================================================
   src/pages/LocalVide.jsx — Propriétaire d'un local vide : vendre, ou louer d'abord ?
   Les deux valeurs viennent du même moteur que le bilan (lib/estimation).
   ========================================================================== */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { estimate } from "../lib/estimation";
import { COMMUNES, DEFAULT_BIEN, EMPLACEMENT, SECTEURS } from "../lib/referentiel";
import { arrondi, arrondiBas, fmtE } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Choix, Field, Hero, Lignes, Nombre } from "../components/ui";
import VentesReelles from "../components/VentesReelles";
import LeadForm from "../components/LeadForm";

const PROJET = { indecis: "Je ne sais pas encore", vendre: "Vendre le local vide", louer: "Trouver un locataire, puis vendre" };
const mille = (n) => fmtE(arrondiBas(n));

export default function LocalVide() {
  usePageMeta("Local commercial vide à Rennes : vendre ou louer ?", "Votre local commercial est vide à Rennes ? Comparez la vente libre et la vente après relocation : valeur, loyer possible et manque à gagner.", { path: "/local-vide" });
  const { setBien } = useDossier();
  const naviguer = useNavigate();
  const [f, setF] = useState({ surface: 80, commune: "35238", secteur: "centre", emplacement: "n2" });
  const [p, setP] = useState({ adresse: "", projet: "indecis", depuis: "" });
  const up = (k) => (v) => setF((s) => ({ ...s, [k]: v })), upP = (k) => (v) => setP((s) => ({ ...s, [k]: v }));

  const ok = +f.surface > 0;
  const base = { ...DEFAULT_BIEN, ...f, asset: "murs" };
  const libre = ok && estimate({ ...base, occupe: false });
  const bilan = () => { setBien({ ...f, asset: "murs", occupe: false }); naviguer("/estimer"); };

  return (
    <>
      <Hero titre={<>Votre local est vide : <span className="gold">vendre maintenant, ou louer d'abord ?</span></>}>
        <p>Les deux solutions se défendent. Comparez-les en indiquant quatre informations.</p>
      </Hero>
      <div className="wrap body stack" style={{ gap: 34 }}>
        <section className="cols">
          <div className="card">
            <h3>Votre local</h3>
            <Nombre label="Surface (m²)" value={f.surface} onChange={up("surface")} />
            <Choix label="Commune" options={COMMUNES} value={f.commune} onChange={up("commune")} />
            <Choix label="Secteur" options={SECTEURS} value={f.secteur} onChange={up("secteur")} />
            <Choix label="Emplacement" options={EMPLACEMENT} value={f.emplacement} onChange={up("emplacement")} />
          </div>
          {!ok ? <div className="card"><h3>Indiquez la surface</h3><p className="soft">Elle est nécessaire au calcul.</p></div> : (
            <div className="card" aria-live="polite">
              <h3>Ce que donne chaque solution</h3>
              <Lignes rows={[["Vendu loué au prix du marché", mille(libre.valeurLouee), "total"], ["Vendu vide", mille(libre.central), "total"], ["Loyer possible par an, hors taxes", fmtE(arrondi(libre.loyerMarche, 100))], ["Manque à gagner par mois de vacance", fmtE(arrondi(libre.loyerMarche / 12, 50))]]} />
              <p className="small soft" style={{ margin: "10px 0 16px" }}>Ordres de grandeur, prix net vendeur, pour un local commercial en bon état d'usage. L'écart correspond à un an de loyer : le temps et les frais pour trouver un locataire. Un acheteur qui veut s'installer lui-même peut payer davantage.</p>
              <Bouton kind="navy" full onClick={bilan}>Affiner avec le bilan complet</Bouton>
            </div>
          )}
        </section>
        <VentesReelles bien={base} />

        <section>
          <h2>Comment choisir</h2>
          <div className="tiles" style={{ marginTop: 18 }}>
            <div className="card"><h3>Vendre vide</h3><ul className="todo">
              <li><strong>Des acheteurs qui veulent s'installer</strong><span className="soft">Commerçants, professions libérales ou entreprises : ils jugent l'usage du local, pas seulement son rendement.</span></li>
              <li><strong>Aucun locataire prioritaire</strong><span className="soft">Le droit de préférence ne s'applique pas à un local libre.</span></li>
              <li><strong>À privilégier si</strong><span className="soft">vous voulez tourner la page, ou si le local convient à plusieurs activités.</span></li>
            </ul></div>
            <div className="card"><h3>Louer, puis vendre</h3><ul className="todo">
              <li><strong>Un revenu dès l'entrée du locataire</strong><span className="soft">Et un bien qui intéresse aussi les investisseurs.</span></li>
              <li><strong>Tout dépend du locataire et du bail</strong><span className="soft">Un bail mal rédigé ou un commerce fragile fait baisser le prix. En principe, le locataire sera prioritaire à la vente.</span></li>
              <li><strong>À privilégier si</strong><span className="soft">rien ne presse et si l'emplacement attire des commerces solides.</span></li>
            </ul></div>
          </div>
        </section>

        <section className="cols even" id="avis">
          <div>
            <h2>Parlons de votre local</h2>
            <p className="soft" style={{ marginTop: 10 }}>Nous le visitons, vérifions les activités possibles et vous disons franchement laquelle des deux solutions nous retiendrions à votre place.</p>
          </div>
          <div className="card">
            <LeadForm type="cedant" bouton="Demander un avis" succes="Nous étudions votre local et vous rappelons."
              payload={{ SITUATION: "Local vide", ADRESSE: p.adresse, ACTIF: "Murs commerciaux", COMMUNE: COMMUNES[f.commune], SURFACE: f.surface, LOYER: "vacant", VIDE_DEPUIS: p.depuis, PROJET: PROJET[p.projet] }}>
              <Field label="Adresse du local"><input value={p.adresse} onChange={(e) => upP("adresse")(e.target.value)} autoComplete="off" /></Field>
              <div className="pair">
                <Field label="Vide depuis (facultatif)"><input value={p.depuis} onChange={(e) => upP("depuis")(e.target.value)} placeholder="Ex. : 8 mois" autoComplete="off" /></Field>
                <Choix label="Votre projet" options={PROJET} value={p.projet} onChange={upP("projet")} />
              </div>
            </LeadForm>
          </div>
        </section>
      </div>
    </>
  );
}
