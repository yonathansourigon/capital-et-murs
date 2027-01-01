/* ============================================================================
   src/pages/Prix.jsx — Prix des murs commerciaux à Rennes (page de référence)
   Tout vient des fichiers de données : ventes DGFiP (data/locaux.js et
   data/immeubles.js), rendements et loyers du référentiel, taux de crédit.
   Actualiser les données suffit à actualiser la page.
   ========================================================================== */
import { Link } from "react-router-dom";
import { PERIODE, PRIX_COMMUNES, VENTES_LOCAUX } from "../data/locaux";
import { IMMEUBLES } from "../data/immeubles";
import { PRIME_FINANCEMENT, SENSIBILITE_CREDIT } from "../lib/config";
import { ASSETS, COMMUNES, SECTEURS } from "../lib/referentiel";
import { fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero } from "../components/ui";

const total = Object.values(VENTES_LOCAUX).reduce((s, z) => s + z.tranches.reduce((t, x) => t + x[1], 0), 0);
const m2 = (v) => fmtNum(v) + " €";

function Tranches({ tranches }) {
  return (
    <div className="scroll"><table><thead><tr><th>Surface</th><th>Prix médian au m²</th><th>Prix le plus courant</th><th>Ventes</th></tr></thead>
      <tbody className="num">{tranches.map(([max, n, q1, med, q3], i) => <tr key={max}><td>{i ? `${tranches[i - 1][0]} à ${max} m²` : `jusqu'à ${max} m²`}</td><td>{m2(med)}</td><td>{fmtNum(q1)} à {m2(q3)}</td><td>{n}</td></tr>)}</tbody>
    </table></div>
  );
}

const FAQ = [
  ["Comment se calcule le prix de murs commerciaux loués ?", `Un investisseur achète un revenu : le prix se déduit du loyer annuel hors taxes et hors charges, divisé par le rendement qu'il attend. À Rennes, ce rendement tourne autour de ${fmtPct(ASSETS.murs.taux.centre, 1)} au centre et de ${fmtPct(ASSETS.murs.taux.secondaire, 1)} en première couronne pour des murs de commerce ordinaires. Le prix au m² ne sert qu'à vérifier.`],
  ["Un local vide vaut-il moins qu'un local loué ?", "En principe oui, pour un investisseur : il devra trouver un locataire, ce qui prend du temps et coûte de l'argent. Comptez environ une année de loyer de moins que le même local loué au prix du marché. Un acheteur qui veut s'y installer peut en revanche payer davantage."],
  ["Les taux de crédit font-ils baisser les prix ?", `Oui. Un acheteur demande un rendement supérieur au coût de son crédit, de 2 à 2,5 points acte en mains. Quand le crédit monte d'un point, le prix d'un local loué baisse d'environ 10 %. Le crédit immobilier professionnel est aujourd'hui autour de ${fmtPct(PRIME_FINANCEMENT.credit, 1)} sur 15 ans.`],
  ["Mon locataire est-il prioritaire si je vends ?", "Dans la plupart des ventes d'un local commercial loué, oui : l'offre doit lui être notifiée avant toute vente à un tiers, sous peine de nullité. Il en va autrement pour la vente d'un immeuble entier, de plusieurs locaux ensemble ou à un membre de la famille."],
];

export default function Prix() {
  usePageMeta("Prix des murs commerciaux à Rennes : ventes réelles", `Prix au m² des murs commerciaux, bureaux et immeubles vendus à Rennes et dans sa métropole, d'après ${total} ventes réelles (DGFiP, ${PERIODE}). Rendements, loyers et effet des taux de crédit.`, { path: "/prix-murs-commerciaux-rennes" });
  const murs = ASSETS.murs, bur = ASSETS.bureaux;
  return (
    <>
      <Hero titre="Prix des murs commerciaux à Rennes"><p>D'après {total} ventes réelles de locaux professionnels, de {PERIODE} (source DGFiP), et notre pratique du marché rennais.</p></Hero>
      <div className="wrap body stack" style={{ gap: 36 }}>
        <section className="card">
          <h2>À retenir</h2>
          <ul className="todo" style={{ marginTop: 12 }}>
            <li><strong>Au centre de Rennes, autour de {m2(VENTES_LOCAUX.centre.tranches[1][3])} le m²</strong><span className="soft">Pour un local de 50 à 100 m². Le prix au m² baisse nettement au-delà de 200 m².</span></li>
            <li><strong>Loué, le prix suit d'abord le loyer</strong><span className="soft">Rendement d'environ {fmtPct(murs.taux.centre, 1)} au centre, {fmtPct(murs.taux.secondaire, 1)} en première couronne et {fmtPct(murs.taux.peripherie, 1)} en périphérie, avant frais, pour des murs de commerce ordinaires.</span></li>
            <li><strong>Le crédit pèse sur les prix</strong><span className="soft">Les ventes de référence ont été signées avec un crédit moyen de {fmtPct(SENSIBILITE_CREDIT.creditCalage, 1)} ; il est de {fmtPct(PRIME_FINANCEMENT.credit, 1)} sur 15 ans aujourd'hui.</span></li>
          </ul>
          <div className="row" style={{ marginTop: 18 }}><Bouton to="/estimer" kind="gold">Estimer mes murs</Bouton><Bouton to="/barometre-murs-commerciaux-rennes" kind="line">Baromètre du trimestre</Bouton></div>
        </section>

        {Object.entries(VENTES_LOCAUX).map(([k, z]) => <section key={k}>
          <h2>Locaux professionnels vendus {z.lieu}</h2>
          <div style={{ marginTop: 14 }}><Tranches tranches={z.tranches} /></div>
          {k === "centre" && <p className="small soft" style={{ marginTop: 8 }}>Centre : à moins de 900 m de la place de la République.</p>}
        </section>)}

        <section>
          <h2>Commune par commune</h2>
          <div className="scroll" style={{ marginTop: 14 }}><table><thead><tr><th>Commune</th><th>Prix médian au m²</th><th>Prix le plus courant</th><th>Surface médiane</th><th>Ventes</th></tr></thead>
            <tbody className="num">{Object.entries(PRIX_COMMUNES).map(([c, [n, q1, med, q3, s]]) => <tr key={c}><td>{COMMUNES[c]}</td><td>{m2(med)}</td><td>{fmtNum(q1)} à {m2(q3)}</td><td>{s} m²</td><td>{n}</td></tr>)}</tbody>
          </table></div>
          <p className="small soft" style={{ marginTop: 8 }}>Toutes surfaces confondues : une commune où se vendent surtout de grands locaux d'activité affiche un prix au m² plus bas.</p>
        </section>

        <section>
          <h2>Immeubles vendus entiers à Rennes</h2>
          <div className="scroll" style={{ marginTop: 14 }}><table><thead><tr><th>Immeuble</th><th>Surface</th><th>Prix médian au m²</th><th>Prix le plus courant</th><th>Ventes</th></tr></thead>
            <tbody className="num">{Object.values(IMMEUBLES).flatMap((t) => t.tranches.map(([max, n, q1, med, q3], i) => <tr key={t.label + max}><td>{t.label.charAt(0).toUpperCase() + t.label.slice(1)}</td><td>{t.tranches.length === 1 ? "toutes" : i ? `plus de ${t.tranches[i - 1][0]} m²` : `jusqu'à ${max} m²`}</td><td>{m2(med)}</td><td>{fmtNum(q1)} à {m2(q3)}</td><td>{n}</td></tr>))}</tbody>
          </table></div>
        </section>

        <section>
          <h2>Loyers et rendements de référence</h2>
          <div className="scroll" style={{ marginTop: 14 }}><table><thead><tr><th>Secteur</th><th>Murs : loyer au m² par an</th><th>Murs : rendement</th><th>Bureaux : loyer</th><th>Bureaux : rendement</th></tr></thead>
            <tbody className="num">{Object.keys(SECTEURS).map((k) => <tr key={k}><td>{SECTEURS[k].split(" / ")[0].split(" (")[0]}</td><td>{m2(murs.loyer[k])}</td><td>{fmtPct(murs.taux[k], 1)}</td><td>{m2(bur.loyer[k])}</td><td>{fmtPct(bur.taux[k], 1)}</td></tr>)}</tbody>
          </table></div>
          <p className="small soft" style={{ marginTop: 8 }}>Pour 100 m² en emplacement ordinaire, hors taxes et hors charges, rendement avant frais d'acte. Repères utilisés par notre estimation en ligne, issus de baux et de ventes que nous avons traités.</p>
        </section>

        <section>
          <h2>Questions fréquentes</h2>
          <div className="stack" style={{ marginTop: 14 }}>{FAQ.map(([q, r]) => <div className="card" key={q}><h3>{q}</h3><p className="soft">{r}</p></div>)}</div>
        </section>

        <section className="card">
          <h2>Et vos murs ?</h2>
          <p className="soft" style={{ margin: "10px 0 16px" }}>Ces chiffres mélangent des locaux très différents. Pour le vôtre, l'estimation en ligne part de votre loyer, de l'emplacement et du bail, et vous dit aussi si votre locataire est prioritaire et ce qu'il vous restera. <Link to="/ventes">Voir nos ventes réalisées</Link>.</p>
          <Bouton to="/estimer" kind="gold">Estimer mes murs</Bouton>
        </section>
      </div>
    </>
  );
}
