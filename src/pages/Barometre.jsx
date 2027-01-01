/* ============================================================================
   src/pages/Barometre.jsx — Baromètre trimestriel des murs commerciaux à Rennes
   Chaque édition garde ses propres chiffres (src/data/barometre) : rien n'est
   recalculé à l'affichage, une édition publiée ne change donc plus.
   ========================================================================== */
import { Link, Navigate, useParams } from "react-router-dom";
import { CHEMIN, DERNIERE, EDITIONS, cheminEdition, libTrim } from "../data/barometre";
import { fmtDate, jour, libTrimestre } from "../lib/bail";
import { fmtE, fmtNum, fmtPct } from "../lib/format";
import { IDENTITE } from "../lib/identite";
import { usePageMeta } from "../lib/seo";
import { Bouton } from "../components/ui";
import Abonnement from "../components/Abonnement";
import Courbe from "../components/Courbe";

const SECTEUR = { centre: "Centre de Rennes", secondaire: "Autres quartiers et 1re couronne", peripherie: "Périphérie" };
const ZONE = { centre: "Centre de Rennes", quartiers: "Rennes, hors du centre", communes: "Communes voisines" };
const signe = (n, d = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + fmtPct(Math.abs(n), d);

export default function Barometre() {
  const { edition } = useParams();
  const e = edition ? EDITIONS.find((x) => x.edition.toLowerCase() === edition.toLowerCase()) : DERNIERE;
  return e && !(edition && e === DERNIERE) ? <Edition e={e} /> : <Navigate to={CHEMIN} replace />;
}

function Edition({ e }) {
  const c = e.chiffres, s = c.secteurs, ce = s.centre, url = IDENTITE.site + cheminEdition(e), var1 = ce.valeur / ce.avant - 1;
  const annees = Object.keys(c.ventes.centre), nVentes = Object.values(c.ventes).flatMap((z) => Object.values(z)).reduce((t, l) => t + l[0], 0);
  const description = `${e.libelle} : 10 000 € de loyer valent ${fmtE(ce.valeur)} au centre de Rennes. Rendements, prix de vente, crédit et indices, secteur par secteur.`;
  usePageMeta("Baromètre des murs commerciaux à Rennes", description, { path: cheminEdition(e) });
  const points = [...c.serie.map(([t, credit, valeur]) => ({ libelle: libTrim(t), valeur, detail: `crédit à ${fmtPct(credit, 1)}`, repere: t.endsWith("T1") ? t.slice(0, 4) : "" })), { libelle: "Aujourd'hui", valeur: ce.valeur, detail: `crédit à ${fmtPct(c.credit.jour, 1)}`, repere: "" }];
  const citation = `Baromètre des murs commerciaux à Rennes, ${e.libelle}, Capital & murs, ${url}`;
  const faq = [
    [`Combien valent des murs commerciaux loués à Rennes au ${e.libelle} ?`, `Pour 10 000 € de loyer annuel hors taxes et hors charges, environ ${fmtE(ce.valeur)} au centre, ${fmtE(s.secondaire.valeur)} dans les autres quartiers et la première couronne, et ${fmtE(s.peripherie.valeur)} en périphérie. Ces montants sont des prix nets vendeur pour une boutique ordinaire au loyer de marché.`],
    ["Quel rendement attend un acheteur de murs à Rennes ?", `Environ ${fmtPct(ce.rendement, 1)} au centre, ${fmtPct(s.secondaire.rendement, 1)} dans les autres quartiers et la première couronne, et ${fmtPct(s.peripherie.rendement, 1)} en périphérie, avant frais. Un meilleur emplacement, un locataire solide ou un bail long abaissent ce rendement, donc augmentent le prix.`],
  ];
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Dataset", name: `Baromètre des murs commerciaux à Rennes, ${e.libelle}`, description, url, inLanguage: "fr", datePublished: e.date, creator: { "@type": "Organization", name: IDENTITE.marque, url: IDENTITE.site }, spatialCoverage: "Rennes Métropole, France", temporalCoverage: `${annees[0]}/${e.date}`, isBasedOn: "https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres/", variableMeasured: ["Prix net vendeur pour 10 000 € de loyer annuel", "Rendement", "Prix médian au m²"] },
    { "@type": "FAQPage", mainEntity: faq.map(([n, r]) => ({ "@type": "Question", name: n, acceptedAnswer: { "@type": "Answer", text: r } })) },
  ] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="hero baro"><div className="wrap">
        <p className="ariane"><span>Édition n° {e.numero}, {e.libelle}</span></p>
        <h1>Baromètre des murs commerciaux à Rennes</h1>
        <div className="baro-tete">
          <p>10&nbsp;000&nbsp;€ de loyer annuel valent aujourd'hui, au centre de Rennes&nbsp;:</p>
          <strong className="num">{fmtE(ce.valeur)}</strong>
          <p>{signe(var1)} par rapport au {libTrim(c.credit.unAn[0])} ({fmtE(ce.avant)}), à loyer et bail identiques.</p>
        </div>
      </div></section>

      <div className="wrap body sections" style={{ paddingTop: 20 }}>
        <section className="marge">
          <div><h2>Ce que valent 10&nbsp;000&nbsp;€ de loyer</h2><p className="intro">Prix net vendeur estimé pour une boutique en rue commerçante ordinaire, louée au prix du marché à un indépendant établi.</p></div>
          <div>
            <div className="scroll"><table><thead><tr><th>Secteur</th><th>Aujourd'hui</th><th className="large">{libTrim(c.credit.unAn[0]).replace("trimestre", "trim.")}</th><th>Sur un an</th><th>Rendement</th></tr></thead>
              <tbody className="num">{Object.entries(s).map(([k, x]) => <tr key={k}><td>{SECTEUR[k]}</td><td><b>{fmtE(x.valeur)}</b></td><td className="large">{fmtE(x.avant)}</td><td>{signe(x.valeur / x.avant - 1)}</td><td>{fmtPct(x.rendement, 1)}</td></tr>)}</tbody></table></div>
            <p className="small soft" style={{ margin: "10px 0 34px" }}>Rendement avant frais d'acte et honoraires. Pour un loyer de 24 000 €, par exemple, multipliez par 2,4.</p>
            <Courbe titre="Centre de Rennes, trimestre par trimestre" points={points} format={fmtE} />
            <p className="small soft" style={{ marginTop: 8 }}>Calcul de l'agence selon le coût du crédit de chaque trimestre, non des prix constatés. L'échelle ne part pas de zéro.</p>
            <details style={{ marginTop: 10 }}><summary>Voir les valeurs</summary><div className="scroll"><table><thead><tr><th>Trimestre</th><th>Crédit sur 15 ans</th><th>10 000 € de loyer</th></tr></thead><tbody className="num">{c.serie.map(([t, cr, v]) => <tr key={t}><td>{libTrim(t)}</td><td>{fmtPct(cr, 2)}</td><td>{fmtE(v)}</td></tr>)}<tr><td>Aujourd'hui</td><td>{fmtPct(c.credit.jour, 2)}</td><td>{fmtE(ce.valeur)}</td></tr></tbody></table></div></details>
          </div>
        </section>

        <section className="marge">
          <div><h2>Notre lecture</h2></div>
          <div className="baro-lecture">{e.lecture.map((t) => <p key={t}>{t.replace(/ (?=[:;?!%€])/g, "\u00a0")}</p>)}</div>
        </section>

        <section className="marge">
          <div><h2>Les ventes signées</h2><p className="intro">{fmtNum(nVentes)} ventes de locaux professionnels de 20 à 200 m², de {annees[0]} à {annees.at(-1)}.</p></div>
          <div>
            <div className="scroll"><table><thead><tr><th>Prix médian au m²</th>{annees.map((a) => <th key={a}>{a}</th>)}</tr></thead>
              <tbody className="num">{Object.entries(c.ventes).sort(([a], [b]) => Object.keys(ZONE).indexOf(a) - Object.keys(ZONE).indexOf(b)).map(([z, l]) => <tr key={z}><td>{ZONE[z]}</td>{annees.map((a) => <td key={a}><b>{fmtNum(l[a][2])} €</b><br /><span className="small soft">{l[a][0]} ventes</span></td>)}</tr>)}</tbody></table></div>
            <p className="small soft" style={{ marginTop: 10 }}>Source : DGFiP, demandes de valeurs foncières. La source mélange boutiques, bureaux et petits locaux d'activité, loués ou libres. Avec quelques dizaines de ventes par an, un écart d'une année à l'autre peut venir des biens vendus autant que du marché. Détail sur la page <Link to="/prix-murs-commerciaux-rennes">Prix à Rennes</Link>.</p>
          </div>
        </section>

        <section className="marge">
          <div><h2>Crédit et indices</h2></div>
          <div className="scroll"><table><thead><tr><th>Indicateur</th><th>Valeur</th><th>Un an plus tôt</th></tr></thead><tbody className="num">
            <tr><td>Crédit sur 15 ans obtenu par nos acheteurs, {c.credit.releve}, hors assurance</td><td>{fmtPct(c.credit.jour, 1)}</td><td>non relevé</td></tr>
            <tr><td>Taux moyen des sociétés sans activité professionnelle, 10 à 20 ans, frais compris, {libTrim(c.credit.banqueDeFrance[0])} (Banque de France)</td><td>{fmtPct(c.credit.banqueDeFrance[1])}</td><td>{fmtPct(c.credit.unAn[1])}</td></tr>
            {[["ILC, commerce et artisanat", c.indices.ilc], ["ILAT, bureaux et autres activités", c.indices.ilat]].map(([n, x]) => <tr key={n}><td>{n}, {libTrimestre(x.trimestre)} (Insee)</td><td>{x.valeur.toFixed(2).replace(".", ",")}</td><td>{signe(x.annuel, 2)} sur un an</td></tr>)}
          </tbody></table></div>
        </section>

        <section className="marge" id="abonnement">
          <div><h2>Recevoir le prochain baromètre</h2><p className="intro">Une édition par trimestre, pour les propriétaires, notaires, experts-comptables et gestionnaires. Vous avez un local à Rennes&nbsp;? <Link to="/estimer">Estimez-le</Link>, puis suivez sa valeur.</p></div>
          <div className="card" style={{ maxWidth: 520 }}><Abonnement bouton="Recevoir le baromètre" /></div>
        </section>

        <section className="marge">
          <div><h2>Méthode et citation</h2></div>
          <div className="stack" style={{ gap: 18 }}>
            <p>La valeur de 10 000 € de loyer vient du moteur d'estimation du site, réglé sur les ventes réelles de 2023 à 2025. Le rendement demandé suit le crédit : 0,75 point de plus par point de crédit, avec un rendement frais compris toujours supérieur d'au moins 2 points au crédit. Jusqu'au {libTrim(c.serie.at(-1)[0])}, le crédit est déduit des relevés de la Banque de France. Aujourd'hui, c'est le taux obtenu par nos acheteurs.</p>
            <p>Ce sont des ordres de grandeur, pas une expertise. L'emplacement, le locataire et le bail peuvent faire varier le prix de plus de 20&nbsp;%.</p>
            <p>Vous pouvez reprendre ces chiffres en citant la source :<br /><em>{citation}</em></p>
            <div className="row noprint">{import.meta.env?.VITE_PREVIEW !== "1" && <Bouton kind="line" onClick={() => window.print()}>Imprimer ou enregistrer en PDF</Bouton>}<Bouton to="/estimer" kind="gold">Estimer mes murs</Bouton></div>
            <p className="small soft">Publié le {fmtDate(jour(e.date))}.{EDITIONS.length > 1 && <> Autres éditions : {EDITIONS.filter((x) => x !== e).map((x) => <Link key={x.edition} to={cheminEdition(x)} style={{ marginRight: 12 }}>{x.libelle}</Link>)}</>}</p>
          </div>
        </section>

        <section className="marge"><div><h2>Questions fréquentes</h2></div><div className="stack">{faq.map(([n, r]) => <div key={n}><h3>{n}</h3><p className="soft" style={{ marginTop: 6 }}>{r}</p></div>)}</div></section>
      </div>
    </>
  );
}
