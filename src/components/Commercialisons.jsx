/* ============================================================================
   src/components/Commercialisons.jsx — « Ce que nous commercialisons »
   Côté vendeur (accueil) : chaque type mène à l'estimation réglée sur ce type.
   Côté acheteur (page Acheter) : un clic règle le type dans le formulaire.
   Les retail parks n'ont pas d'estimation en ligne : avis de valeur sur rendez-vous.
   ========================================================================== */
import { Link } from "react-router-dom";

export const TYPES = [
  { titre: "Immeubles entiers", texte: "En pleine propriété : de rapport, mixtes ou commerciaux.", estimer: "/immeuble", type: "immeuble" },
  { titre: "Commerces en pied d'immeuble", texte: "Murs loués ou libres, en centre-ville comme en quartier.", estimer: "/estimer?type=murs", type: "murs" },
  { titre: "Bureaux", texte: "Plateaux, étages ou immeubles de bureaux.", estimer: "/estimer?type=bureaux", type: "bureaux" },
  { titre: "Locaux d'activité", texte: "Ateliers, locaux mixtes et petits bâtiments en zone d'activité.", estimer: "/estimer?type=activite", type: "activite" },
  { titre: "Entrepôts et logistique", texte: "Stockage, messagerie et plateformes logistiques.", estimer: "/estimer?type=entrepot", type: "entrepot" },
  { titre: "Retail parks", texte: "Ensembles commerciaux de périphérie : sur avis de valeur, sans estimation en ligne.", estimer: "/rendez-vous" },
];

export default function Commercialisons({ acheteur, onChoisir }) {
  return (
    <section>
      <h2>Ce que nous commercialisons</h2>
      <p className="soft" style={{ marginTop: 8 }}>À Rennes et dans sa métropole, loués ou libres.</p>
      <div className="tiles trois-col" style={{ marginTop: 18 }}>
        {TYPES.map((t) => {
          const corps = <><h3>{t.titre}</h3><p className="soft">{t.texte}</p></>;
          if (acheteur) return t.type
            ? <a key={t.titre} href="#criteres" className="card type" onClick={() => onChoisir(t.type)}>{corps}<span className="lien">Rechercher ce type de bien</span></a>
            : <Link key={t.titre} to="/rendez-vous" className="card type">{corps}<span className="lien">En parler avec nous</span></Link>;
          return <Link key={t.titre} to={t.estimer} className="card type">{corps}<span className="lien">{t.type ? "Estimer" : "Demander un avis de valeur"}</span></Link>;
        })}
      </div>
    </section>
  );
}
