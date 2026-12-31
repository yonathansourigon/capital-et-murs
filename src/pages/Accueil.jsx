/* src/pages/Accueil.jsx — Page d'accueil : le propriétaire d'abord, l'acheteur ensuite */
import { Link } from "react-router-dom";
import { MIN_MENU, VENTES } from "../data/ventes";
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero } from "../components/ui";
import Vente from "../components/Vente";
import Commercialisons from "../components/Commercialisons";

const QUESTIONS = [
  ["Combien valent vos murs ?", "Une fourchette fondée sur le loyer et le rendement attendu par les acheteurs, avec chaque ajustement affiché."],
  ["Votre loyer est-il au bon niveau ?", "Trop haut, il fragilise le prix. Trop bas, il cache une réserve de valeur.", "/diagnostic-bail", "Vérifier mon loyer"],
  ["Votre locataire est-il prioritaire ?", "Dans la plupart des ventes de murs loués, la loi lui réserve l'offre en premier. L'oublier expose à la nullité."],
  ["Que vous restera-t-il ?", "Le montant net après impôt et remboursement du prêt, selon votre mode de détention."],
];

export default function Accueil() {
  usePageMeta("Vendre vos murs commerciaux à Rennes", "Vendez vos murs commerciaux, bureaux, locaux d'activité, entrepôts ou votre immeuble entier à Rennes, loués ou vides : estimation gratuite, niveau du loyer, priorité du locataire et montant qu'il vous restera.", { path: "/" });
  return (
    <>
      <Hero titre={<>Vendre vos murs commerciaux : leur prix, <span className="gold">et ce qu'il vous restera.</span></>}>
        <p style={{ fontSize: 18 }}>Local loué, local vide ou immeuble entier, à Rennes et dans sa métropole : obtenez une estimation argumentée en deux minutes.</p>
        <div className="row" style={{ marginTop: 26 }}>
          <Bouton to="/estimer" kind="gold">Estimer mes murs</Bouton>
          <Bouton to="/immeuble" kind="ghost">Vendre un immeuble</Bouton>
          <Bouton to="/local-vide" kind="ghost">Mon local est vide</Bouton>
        </div>
        <p className="small" style={{ marginTop: 14 }}>Gratuit, sans inscription, résultat immédiat. <Link to="/prix-murs-commerciaux-rennes" style={{ color: "var(--gold)" }}>Voir les prix à Rennes</Link></p>
      </Hero>

      <div className="wrap body stack" style={{ gap: 44 }}>
        <section>
          <h2>Quatre réponses avant de vendre</h2>
          <div className="tiles deux" style={{ marginTop: 18 }}>
            {QUESTIONS.map(([t, d, to, lien]) => <div className="card" key={t}><h3>{t}</h3><p className="soft">{d}</p>{to && <p style={{ marginTop: 10 }}><Link to={to}>{lien}</Link></p>}</div>)}
          </div>
        </section>

        <Commercialisons />

        {VENTES.length > 0 && <section>
          <h2>Vendu par l'agence</h2>
          <div className="tiles" style={{ marginTop: 18 }}>{VENTES.slice(0, 3).map((v, i) => <Vente key={i} v={v} />)}</div>
          {VENTES.length >= MIN_MENU && <div style={{ marginTop: 16 }}><Bouton to="/ventes" kind="line">Voir toutes les ventes</Bouton></div>}
        </section>}

        <section className="cols even">
          <div>
            <h2>Yonathan Sourigon suit votre vente</h2>
            <p className="soft" style={{ marginTop: 10 }}>L'estimation en ligne donne un ordre de grandeur. Pour fixer le bon prix, il faut lire le bail, voir l'emplacement et connaître les acheteurs. Vous avez un seul interlocuteur, à Rennes, fort de vingt ans de marché et de plus de 800 transactions.</p>
            <div className="row" style={{ marginTop: 18 }}><Bouton to="/rendez-vous" kind="line">Prendre rendez-vous</Bouton></div>
          </div>
          <div className="card">
            <h3>Vous cherchez à acheter ?</h3>
            <p className="soft">Pour investir ou pour y installer votre activité : dites-nous ce que vous cherchez. Vous êtes prévenu avant toute diffusion publique.</p>
            <div style={{ marginTop: 16 }}><Bouton to="/investisseurs">Décrire ma recherche</Bouton></div>
          </div>
        </section>
      </div>
    </>
  );
}
