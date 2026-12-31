/* ============================================================================
   src/components/PremiereValeur.jsx — Entrée du parcours
   Quatre réponses, un ordre de grandeur immédiat (même moteur que /estimer,
   emplacement et bail ordinaires), puis l'estimation détaillée préremplie.
   ========================================================================== */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { estimate } from "../lib/estimation";
import { ASSETS, DEFAULT_BIEN } from "../lib/referentiel";
import { arrondi, fmtE } from "../lib/format";
import { Choix, Nombre } from "./ui";

const TYPES = Object.fromEntries(["murs", "bureaux", "activite", "entrepot"].map((k) => [k, ASSETS[k].label]));
const SECTEURS = { centre: "Centre de Rennes", secondaire: "Autres quartiers, 1re couronne", peripherie: "Périphérie" };

export default function PremiereValeur({ titre = "Commencez par leur valeur", vers = "/estimer", bouton = "Affiner cette valeur" }) {
  const { dossier, setBien, setEstimation } = useDossier();
  const naviguer = useNavigate();
  const b = dossier.bien;
  const [f, setF] = useState({ asset: TYPES[b.asset] ? b.asset : "murs", secteur: b.secteur, surface: b.surface, loyerHTHC: b.loyerHTHC });
  const [manque, setManque] = useState(false);
  const up = (k) => (v) => { setManque(false); setF((s) => ({ ...s, [k]: v })); };
  const pret = +f.surface > 0 && +f.loyerHTHC > 0;
  const r = pret && estimate({ ...DEFAULT_BIEN, ...f });
  const envoyer = (e) => {
    e.preventDefault();
    if (!pret) return setManque(true);
    const bien = { ...b, ...f, occupe: true };
    setBien({ ...f, occupe: true });
    if (vers !== "/estimer") setEstimation(estimate(bien)); else naviguer(vers);
  };
  return (
    <form className="entree" onSubmit={envoyer} noValidate>
      <h2>{titre}</h2>
      <div className="pair">
        <Choix label="Type de local" options={TYPES} value={f.asset} onChange={up("asset")} />
        <Choix label="Secteur" options={SECTEURS} value={f.secteur} onChange={up("secteur")} />
        <Nombre label="Surface (m²)" value={f.surface} onChange={up("surface")} placeholder="Ex. : 95" />
        <Nombre label="Loyer annuel hors charges (€)" value={f.loyerHTHC} onChange={up("loyerHTHC")} placeholder="Ex. : 24 000" />
      </div>
      <output className="entree-r" aria-live="polite">
        {r ? <><span>Premier ordre de grandeur</span><strong>{fmtE(arrondi(r.low))} à {fmtE(arrondi(r.high))}</strong></>
          : <span className={manque ? "alerte" : ""}>{manque ? "Indiquez la surface et le loyer annuel." : "La fourchette s'affiche ici dès que la surface et le loyer sont saisis."}</span>}
      </output>
      <button className="btn gold full">{bouton}</button>
      <p className="small soft">Gratuit, sans inscription. Vous vendez <Link to="/immeuble">un immeuble entier</Link> ou <Link to="/local-vide">un local vide</Link> ?</p>
    </form>
  );
}
