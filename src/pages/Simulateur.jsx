/* ============================================================================
   src/pages/Simulateur.jsx — Simulation d'un investissement en murs loués
   Préremplissage : /simulateur?prix=420000&loyer=25200&charges=1400&ref=CM-001
   ========================================================================== */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { creditSelonDuree } from "../data/credit";
import { MARCHE } from "../data/marche";
import { PRIME_FINANCEMENT } from "../lib/config";
import { simuler } from "../lib/investissement";
import { fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero, Lignes, Nombre } from "../components/ui";

const repere = (duree) => Math.round(creditSelonDuree(duree) * 1e4) / 100; // en %
const EXEMPLE = { prix: 300000, loyer: 19500, charges: 1200, frais: 7.5, vacance: 4, indexation: 1, apportPct: 30, taux: repere(15), duree: 15 };
const kE = (n) => fmtNum(n / 1000) + " k€";
const pos = (v) => (Number.isFinite(+v) && +v >= 0 ? +v : 0);

export default function Simulateur() {
  usePageMeta("Simuler un investissement en murs commerciaux", "Rendement net, trésorerie, effet du crédit et rentabilité à 5, 10 et 15 ans d'un local commercial loué, comparés aux autres placements.", { path: "/simulateur" });
  const [q] = useSearchParams();
  const repris = +q.get("prix") > 0 && +q.get("loyer") > 0;
  const [f, setF] = useState(() => repris ? { ...EXEMPLE, prix: +q.get("prix"), loyer: +q.get("loyer"), charges: pos(q.get("charges")) } : EXEMPLE);
  const [touche, setTouche] = useState(repris);
  const up = (k) => (v) => { setTouche(true); setF((s) => ({ ...s, [k]: v })); };
  // Le taux suit la durée tant que le visiteur n'a pas saisi le sien
  const changerDuree = (v) => { setTouche(true); setF((s) => ({ ...s, duree: v, taux: +s.taux === repere(s.duree) ? repere(v) : s.taux })); };
  const valide = +f.prix > 0 && +f.loyer > 0;
  const frais = pos(f.frais) / 100;
  const r = valide && simuler({ prix: +f.prix, loyer: +f.loyer, charges: pos(f.charges), frais, vacance: Math.min(pos(f.vacance) / 100, 1), indexation: (+f.indexation || 0) / 100, apport: f.prix * (1 + frais) * Math.min(pos(f.apportPct) / 100, 1), taux: pos(f.taux) / 100, duree: Math.max(pos(f.duree), 1) });
  const h = r && r.horizons[1];
  const compare = r && [
    ["Cet actif, sans crédit, sur 10 ans", h.triProjet, true],
    ["Cet actif, avec crédit, sur 10 ans", r.emprunt > 0 ? h.triPropres : null, true],
    [MARCHE.scpi.libelle, MARCHE.scpi.v], [MARCHE.oat.libelle, MARCHE.oat.v], [MARCHE.livretA.libelle, MARCHE.livretA.v],
  ].filter((x) => x[1] != null);
  const max = r ? Math.max(0.01, ...compare.map((x) => x[1])) : 1;

  return (
    <>
      <Hero titre="Que rapporte vraiment ce local ?"><p>Le rendement affiché oublie les frais, les charges et la vacance. Ce calcul les réintègre, puis mesure l'effet du crédit à 5, 10 et 15 ans.</p></Hero>
      <div className="wrap body cols">
        <div className="card">
          <p className={"note" + (touche ? "" : " warn")} style={{ marginBottom: 16 }}>{repris ? `Données de l'actif ${(q.get("ref") || "").slice(0, 20)}. Adaptez le financement à votre situation.` : touche ? "Les résultats se mettent à jour à chaque modification." : "Exemple prérempli : remplacez les montants par les vôtres."}</p>
          <div className="pair">
            <Nombre label="Prix, honoraires inclus (€)" value={f.prix} onChange={up("prix")} />
            <Nombre label="Loyer annuel HT HC (€)" value={f.loyer} onChange={up("loyer")} />
            <Nombre label="Charges non récupérables par an (€)" value={f.charges} onChange={up("charges")} />
            <Nombre label="Frais d'acquisition (%)" value={f.frais} onChange={up("frais")} />
            <Nombre label="Vacance et impayés (%)" hint="4 % équivaut à un semestre vide sur douze ans." value={f.vacance} onChange={up("vacance")} />
            <Nombre label="Indexation du loyer par an (%)" hint={`Dernier indice : ${fmtPct(MARCHE.ilc.v, 2)} sur un an.`} value={f.indexation} onChange={up("indexation")} min={-5} />
            <Nombre label="Apport (% du coût total)" value={f.apportPct} onChange={up("apportPct")} />
            <Nombre label="Taux du crédit, hors assurance (%)" hint={`Repères : ${fmtPct(repere(15) / 100, 1)} sur 15 ans, ${fmtPct(repere(20) / 100, 1)} sur 20 ans.`} value={f.taux} onChange={up("taux")} />
            <Nombre label="Durée du crédit (années)" value={f.duree} onChange={changerDuree} />
          </div>
        </div>

        {!valide ? <div className="card"><h3>Indiquez un prix et un loyer</h3><p className="soft">Les deux montants sont nécessaires au calcul.</p></div> : (
          <div className="stack">
            <section className="value">
              <div className="sub" style={{ marginBottom: 10 }}>Rentabilité annuelle de votre apport, revente comprise, avant impôt</div>
              <div className="trois">{r.horizons.map((x) => <div key={x.H}><b className="num">{x.triPropres == null ? "—" : fmtPct(x.triPropres, 1)}</b><span className="sub">{x.H} ans</span></div>)}</div>
              <div className="sub" style={{ marginTop: 12 }}>{r.emprunt > 0 && h.triPropres != null ? (h.triPropres > h.triProjet ? "Le crédit améliore la rentabilité : il coûte moins que ce que rapporte l'actif." : "Le crédit réduit la rentabilité : il coûte plus que ce que rapporte l'actif.") : r.emprunt > 0 ? "Sans apport, cette rentabilité ne peut pas être calculée." : "Achat sans crédit."}</div>
            </section>

            <section className="card">
              <h3>Du rendement affiché au rendement réel</h3>
              <Lignes rows={[["Rendement affiché (loyer ÷ prix)", fmtPct(r.brut, 1)], ["Rendement acte en mains (loyer ÷ coût total)", fmtPct(r.brutActe, 1)], ["Rendement net, frais et charges compris", fmtPct(r.netActe, 1), "total"], r.emprunt > 0 && ["Écart entre rendement acte en mains et crédit", (r.prime >= 0 ? "+" : "−") + Math.abs(r.prime * 100).toFixed(1).replace(".", ",") + " pt"], ["Coût total de l'acquisition", fmtE(r.cout)], ["Apport", fmtE(r.apport)], r.emprunt > 0 && ["Emprunt", fmtE(r.emprunt)]]} />
              {r.emprunt > 0 && <p className={"note" + (r.prime < PRIME_FINANCEMENT.minimum ? " warn" : "")} style={{ marginTop: 12 }}>{r.prime < PRIME_FINANCEMENT.minimum ? `Écart insuffisant : visez au moins 2 à 2,5 points au-dessus du crédit, frais compris. À ce loyer, le prix honoraires inclus devrait descendre sous ${fmtE(Math.floor(f.loyer / (pos(f.taux) / 100 + PRIME_FINANCEMENT.minimum) / (1 + frais) / 1000) * 1000)}.` : r.prime < PRIME_FINANCEMENT.central ? "Écart acceptable, dans la fourchette basse de 2 à 2,5 points attendue au-dessus du crédit." : "Écart satisfaisant : le rendement acte en mains dépasse le crédit d'au moins 2,5 points."}</p>}
            </section>

            {r.emprunt > 0 && <section className="card">
              <h3>{r.tresorerie >= 0 ? "Le loyer couvre le crédit" : "Le loyer ne couvre pas le crédit"}</h3>
              <Lignes rows={[["Revenu net la première année", fmtE(r.revenuNet)], ["Échéances annuelles du crédit", "− " + fmtE(r.annuite)], [r.tresorerie >= 0 ? "Excédent annuel" : "À compléter chaque année", fmtE(Math.abs(r.tresorerie)), "total"]]} />
              <p className="small soft" style={{ marginTop: 10 }}>Le revenu net représente {Math.round(r.couverture * 100)} % des échéances. Un prêteur demande en général une marge au-dessus de 100 %.</p>
            </section>}

            <section className="card">
              <h3>À la revente</h3>
              <div className="scroll"><table><thead><tr><th>Après</th>{r.horizons.map((x) => <th key={x.H}>{x.H} ans</th>)}</tr></thead><tbody className="num">
                <tr><td>Prix de revente</td>{r.horizons.map((x) => <td key={x.H}>{kE(x.revente)}</td>)}</tr>
                {r.emprunt > 0 && <tr><td>Capital restant dû</td>{r.horizons.map((x) => <td key={x.H}>{kE(x.crd)}</td>)}</tr>}
                <tr><td>Rentabilité sans crédit</td>{r.horizons.map((x) => <td key={x.H}>{x.triProjet == null ? "—" : fmtPct(x.triProjet, 1)}</td>)}</tr>
              </tbody></table></div>
              <p className="small soft" style={{ marginTop: 10 }}>Hypothèse : revente au même rendement net qu'à l'achat ({fmtPct(r.tauxSortie, 1)}). Le prix suit donc uniquement l'indexation du loyer.</p>
            </section>

            <section className="card">
              <h3>Face aux autres placements</h3>
              <div className="barres">{compare.map(([l, v, soi]) => <div key={l} className={soi ? "soi" : ""}><div className="notes-l"><span>{l}</span><span className="num">{fmtPct(v, 1)}</span></div><div className="jauge" aria-hidden="true"><i style={{ width: `${Math.max(0, v / max) * 100}%` }} /></div></div>)}</div>
              <p className="small soft" style={{ marginTop: 14 }}>Comparaison indicative : les fiscalités, les risques et la liquidité diffèrent. {MARCHE.scpi.reserve} Repères au {MARCHE.releve}. Sources : {["scpi", "oat", "livretA", "ilc", "credit"].map((k, i) => <span key={k}>{i ? ", " : ""}{MARCHE[k].url ? <a href={MARCHE[k].url} target="_blank" rel="noreferrer">{MARCHE[k].source.split(",")[0]}</a> : MARCHE[k].source.split(",")[0]}</span>)}.</p>
            </section>
            <div className="card"><h3>Vous cherchez un local de ce type ?</h3><p className="soft" style={{ marginBottom: 14 }}>Enregistrez vos critères : vous serez informé avant toute diffusion publique.</p><Bouton to="/investisseurs" kind="gold">Enregistrer mes critères</Bouton></div>
            <p className="small soft">Simulation avant impôt, fondée sur vos hypothèses. Elle ne constitue ni une promesse de rendement ni un conseil en investissement.</p>
          </div>
        )}
      </div>
    </>
  );
}
