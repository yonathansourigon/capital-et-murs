/* src/pages/Accueil.jsx — Page d'accueil : le cédant d'abord, l'investisseur ensuite */
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero } from "../components/ui";

const QUESTIONS = [
  ["Combien vaut l'actif ?", "Une fourchette fondée sur le loyer et le taux de rendement, avec chaque ajustement affiché."],
  ["Le loyer est-il au marché ?", "Un loyer trop haut fragilise le prix. Un loyer trop bas cache une réserve de valeur."],
  ["Le locataire est-il prioritaire ?", "Dans la plupart des ventes de murs occupés, la loi lui réserve l'offre en premier. L'oublier expose à la nullité."],
  ["Que vous restera-t-il ?", "Le produit net après imposition et remboursement du prêt, selon votre mode de détention."],
];

export default function Accueil() {
  usePageMeta("Vendre ou acheter des murs commerciaux à Rennes", "Murs commerciaux, bureaux et locaux d'activité à Rennes : valeur au rendement, niveau du loyer, droit de préférence du locataire et produit net de cession.", { path: "/" });
  return (
    <>
      <Hero titre={<>Vos murs commerciaux : ce qu'ils valent, <span className="gold">et ce qu'il vous restera.</span></>}>
        <p style={{ fontSize: 18 }}>En trois étapes, obtenez la valeur de votre actif à Rennes et dans sa métropole, la situation de votre locataire et votre produit net de cession.</p>
        <div className="row" style={{ marginTop: 26 }}>
          <Bouton to="/estimer" kind="gold">Établir mon bilan de cession</Bouton>
          <Bouton to="/investisseurs" kind="ghost">Je recherche un actif</Bouton>
        </div>
        <p className="small" style={{ marginTop: 14 }}>Gratuit, sans inscription, résultat immédiat.</p>
      </Hero>

      <div className="wrap body stack" style={{ gap: 44 }}>
        <section>
          <h2>Quatre questions à trancher avant de céder</h2>
          <div className="tiles" style={{ marginTop: 18 }}>
            {QUESTIONS.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p className="soft">{d}</p></div>)}
          </div>
        </section>

        <section className="cols even">
          <div>
            <h2>Un conseiller reprend chaque dossier</h2>
            <p className="soft" style={{ marginTop: 10 }}>Le bilan en ligne donne un ordre de grandeur. L'avis de valeur, lui, suppose de lire le bail, de voir l'emplacement et de connaître les acquéreurs. C'est le travail d'un professionnel rennais, vingt ans de marché et plus de 800 transactions.</p>
            <div className="row" style={{ marginTop: 18 }}><Bouton to="/rendez-vous" kind="line">Prendre rendez-vous</Bouton></div>
          </div>
          <div className="card">
            <h3>Vous investissez ?</h3>
            <p className="soft">Indiquez la classe d'actif, le budget et le rendement recherchés. Nous vous présentons les actifs correspondants avant toute diffusion publique.</p>
            <div style={{ marginTop: 16 }}><Bouton to="/investisseurs">Enregistrer mes critères</Bouton></div>
          </div>
        </section>
      </div>
    </>
  );
}
