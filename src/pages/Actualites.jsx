/* src/pages/Actualites.jsx — Liste des actualités et page d'article (contenu : src/data/actualites) */
import { Link, Navigate, useParams } from "react-router-dom";
import { ACTUALITES } from "../data/actualites";
import { fmtDate, jour } from "../lib/bail";
import { IDENTITE } from "../lib/identite";
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero } from "../components/ui";

const url = (p) => IDENTITE.site + p;
const chemin = (a) => "/actualites/" + a.slug;
const dateLongue = (d) => fmtDate(jour(d));
const Json = ({ data }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
const EDITEUR = { "@type": "Organization", name: IDENTITE.marque, url: url("/"), logo: url("/logo.png") };
const fil = (...pages) => ({ "@type": "BreadcrumbList", itemListElement: pages.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(p) })) });

/* Espaces insécables devant la ponctuation double et les unités */
const typo = (t) => t.replace(/ (?=[:;?!%€»])/g, "\u00a0").replace(/(\d) (?=\d{3})/g, "$1\u00a0");

/* Texte avec liens internes au format [texte](/page) */
function Texte({ children }) {
  return typo(children).split(/(\[[^\]]+\]\(\/[^)]*\))/).map((m, i) => { const l = /^\[([^\]]+)\]\((.+)\)$/.exec(m); return l ? <Link key={i} to={l[2]}>{l[1]}</Link> : m; });
}

export function ListeActualites({ articles, niveau: H = "h2" }) {
  return (
    <ul className="journal">{articles.map((a) => (
      <li key={a.slug}>
        <p className="journal-d"><time dateTime={a.date}>{dateLongue(a.date)}</time><span>{a.rubrique}</span></p>
        <div><H><Link to={chemin(a)}>{typo(a.titre)}</Link></H><p>{typo(a.essentiel[0])}</p></div>
      </li>
    ))}</ul>
  );
}

export default function Actualites() {
  usePageMeta("Actualités des murs commerciaux : indices, taux, lois", "Indices ILC et ILAT, taux de crédit, jurisprudence du bail commercial et marché : l'actualité utile aux propriétaires et investisseurs, sources à l'appui.", { path: "/actualites" });
  return (
    <>
      <Json data={{ "@context": "https://schema.org", "@graph": [{ "@type": "CollectionPage", name: "Actualités", url: url("/actualites"), inLanguage: "fr", publisher: EDITEUR, hasPart: ACTUALITES.map((a) => ({ "@type": "Article", headline: a.titre, url: url(chemin(a)), datePublished: a.date })) }, fil(["Accueil", "/"], ["Actualités", "/actualites"])] }} />
      <Hero titre="Actualités des murs commerciaux"><p>Indices, taux, lois et décisions de justice : ce qui change pour les propriétaires et les investisseurs, avec les sources.</p></Hero>
      <div className="wrap body"><p style={{ marginBottom: 24 }}><Link to="/barometre-murs-commerciaux-rennes">Lire le baromètre trimestriel des murs commerciaux à Rennes</Link></p><ListeActualites articles={ACTUALITES} /></div>
    </>
  );
}

export function Actualite() {
  const { slug } = useParams();
  const a = ACTUALITES.find((x) => x.slug === slug);
  return a ? <Article a={a} /> : <Navigate to="/actualites" replace />;
}

function Article({ a }) {
  const p = chemin(a), maj = a.miseAJour || a.date;
  usePageMeta(a.titreSeo, a.description, { path: p, type: "article", suffixe: "" });
  const autres = ACTUALITES.filter((x) => x !== a).sort((x, y) => (y.rubrique === a.rubrique) - (x.rubrique === a.rubrique)).slice(0, 3);
  return (
    <>
      <Json data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Article", headline: a.titre, description: a.description, datePublished: a.date, dateModified: maj, inLanguage: "fr", articleSection: a.rubrique, mainEntityOfPage: url(p), image: url("/og-image.png"), author: EDITEUR, publisher: EDITEUR, citation: a.sources.map((s) => s[1]) },
        { "@type": "FAQPage", mainEntity: a.faq.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
        fil(["Accueil", "/"], ["Actualités", "/actualites"], [a.titre, p]),
      ] }} />
      <article className="article wrap">
        <p className="ariane"><Link to="/actualites">Actualités</Link><span>{a.rubrique}</span></p>
        <h1>{typo(a.titre)}</h1>
        <p className="signature">Par la rédaction de Capital & murs, le <time dateTime={a.date}>{dateLongue(a.date)}</time>{maj !== a.date && <>, mis à jour le <time dateTime={maj}>{dateLongue(maj)}</time></>}</p>
        <section className="essentiel"><h2>L'essentiel</h2><ul>{a.essentiel.map((e) => <li key={e}>{typo(e)}</li>)}</ul></section>
        {a.corps.map((s) => (
          <section key={s.h2}><h2>{typo(s.h2)}</h2>
            {s.p.map((t) => <p key={t}><Texte>{t}</Texte></p>)}
            {s.liste && <ul>{s.liste.map((t) => <li key={t}><Texte>{t}</Texte></li>)}</ul>}
            {s.tableau && <div className="scroll"><table className={s.tableau.tetes.length === 2 ? "texte" : ""}><thead><tr>{s.tableau.tetes.map((t, i) => <th key={i} scope="col">{t}</th>)}</tr></thead><tbody>{s.tableau.lignes.map((l) => <tr key={l[0]}>{l.map((c, i) => <td key={i}>{typo(c)}</td>)}</tr>)}</tbody></table></div>}
            {s.apres?.map((t) => <p key={t}><Texte>{t}</Texte></p>)}
          </section>
        ))}
        <section><h2>Questions fréquentes</h2>{a.faq.map(([q, r]) => <div key={q}><h3>{typo(q)}</h3><p>{typo(r)}</p></div>)}</section>
        <p className="noprint"><Bouton to={a.action.to} kind="gold">{a.action.texte}</Bouton></p>
        <section className="sources"><h2>Sources</h2><ul>{a.sources.map(([t, u]) => <li key={u}><a href={u} rel="noopener">{typo(t)}</a></li>)}</ul>
          <p>Article rédigé avec l'aide de l'intelligence artificielle, à partir des sources ci-dessus. Information générale, qui ne remplace pas un conseil juridique ou fiscal. Une erreur ? <a href={"mailto:" + IDENTITE.email}>Signalez-la-nous</a>.</p></section>
      </article>
      <div className="wrap suite-lecture"><h2>À lire aussi</h2><ListeActualites articles={autres} niveau="h3" /></div>
    </>
  );
}
