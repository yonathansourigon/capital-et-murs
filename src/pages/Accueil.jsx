/* src/pages/Accueil.jsx — La question du propriétaire, et le parcours qui y répond */
import { Link } from "react-router-dom";
import { MIN_MENU, VENTES } from "../data/ventes";
import { effetValeur, indexer, jour } from "../lib/bail";
import { PRIME_FINANCEMENT } from "../lib/config";
import { ANNEE_DECISION, IDENTITE, INVESTISSEURS } from "../lib/identite";
import { arrondi, fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bouton, Lignes } from "../components/ui";
import Commercialisons from "../components/Commercialisons";
import { CHEMIN, DERNIERE } from "../data/barometre";
import Facade from "../components/Facade";
import { ETAPES, useAvancement } from "../components/Parcours";
import PremiereValeur from "../components/PremiereValeur";

/* Exemple calculé par le moteur du diagnostic : loyer de 24 000 €, jamais indexé depuis octobre 2021 */
const RENDEMENT = PRIME_FINANCEMENT.credit + PRIME_FINANCEMENT.central;
const EXEMPLE = indexer({ loyer: 24000, encaisse: 24000, derniere: jour("2021-10-01"), trimestre: "2021-2", pme: true });

export default function Accueil() {
  usePageMeta(`Murs commerciaux à Rennes : conserver ou vendre en ${ANNEE_DECISION} ?`, "Propriétaire de murs commerciaux, de bureaux ou d'un immeuble à Rennes : valeur, état du bail, comparaison entre conserver et vendre, puis présentation à des investisseurs.", { path: "/" });
  const fait = useAvancement();
  return (
    <>
      <section className="accueil">
        <div className="wrap accueil-g">
          <div>
            <h1>Vos murs commerciaux : les conserver ou les vendre en {ANNEE_DECISION} ?</h1>
            <p className="chapo">Décidez sur des chiffres. Leur valeur, l'état du bail et ce qu'il vous restera, à Rennes et dans sa métropole.</p>
            <p className="preuve">Une agence rennaise, vingt ans de marché, 800 transactions et une clientèle d'investisseurs : {INVESTISSEURS}.</p>
          </div>
          <PremiereValeur />
        </div>
        <Facade />
      </section>

      <div className="wrap sections">
        <section className="marge">
          <div><h2>Quatre questions, dans le bon ordre</h2>
          <p className="intro">Chaque réponse sert à la suivante. Vous pouvez vous arrêter à tout moment : les résultats s'affichent sans laisser vos coordonnées.</p></div>
          <ol className="questions">
            {ETAPES.map((s, i) => (
              <li key={s.cle}>
                <span className="rang" aria-hidden="true">{i + 1}</span>
                <div><h3>{s.titre}</h3><p>{s.texte}</p>{fait[s.cle] && <p className="fait-r">{fait[s.cle]}</p>}</div>
                <div className="q-a"><Link to={s.to}>{s.action}</Link><span>{s.duree}</span></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="exemple">
          <div>
            <h2>Un loyer oublié coûte bien plus qu'un loyer</h2>
            <p className="intro">Un acheteur paie un revenu. Quand l'indexation prévue au bail n'est pas appliquée, le manque se retrouve multiplié dans le prix.</p>
            <div style={{ marginTop: 22 }}><Bouton to="/diagnostic-bail">Vérifier mon bail</Bouton></div>
          </div>
          <div>
            <p className="exemple-t">Exemple : 24 000 € par an, jamais indexés depuis octobre 2021</p>
            <Lignes rows={[["Loyer après indexation", fmtE(EXEMPLE.loyer)], ["Manque chaque année", fmtE(EXEMPLE.ecart)], ["Effet possible sur la valeur", fmtE(arrondi(effetValeur(EXEMPLE.ecart, RENDEMENT), 1000)), "total"]]} />
            <p className="small soft" style={{ marginTop: 10 }}>Indice des loyers commerciaux du 2e trimestre, plafond des petites entreprises appliqué. Valeur acte en mains au rendement de {fmtPct(RENDEMENT, 1)}. Suppose une clause valable et un loyer inférieur au marché.</p>
          </div>
        </section>

        {VENTES.length > 0 && <section className="marge">
          <div><h2>Vendus par l'agence</h2><p className="intro">Prix nets vendeur. Par discrétion, ni nom ni adresse.</p>
          {VENTES.length >= MIN_MENU && <p style={{ marginTop: 14 }}><Link to="/ventes">Voir toutes les ventes</Link></p>}</div>
          <ul className="registre">
            {VENTES.slice(0, 5).map((v, i) => <li key={i}><div><strong>{v.titre}</strong><span>{v.lieu}</span></div><span>{fmtNum(v.surface)} m², {v.etat}</span><b className="num">{v.prix ? fmtE(v.prix) : ""}</b></li>)}
          </ul>
        </section>}

        <section className="marge">
          <div><h2>Le baromètre de Rennes</h2><p className="intro">Prix, rendements, crédit et indices. Nouvelle édition chaque trimestre.</p></div>
          <div className="baro-tete" style={{ marginTop: 0 }}><p>10&nbsp;000&nbsp;€ de loyer annuel valent, au centre&nbsp;:</p><strong className="num">{fmtE(DERNIERE.chiffres.secteurs.centre.valeur)}</strong><p><Link to={CHEMIN}>Lire le baromètre du {DERNIERE.libelle}</Link></p></div>
        </section>

        <Commercialisons />

        <section className="deux">
          <div>
            <h2>Un seul interlocuteur : Yonathan Sourigon</h2>
            <p className="intro">Le calcul donne un ordre de grandeur. Pour fixer le bon prix, il faut lire le bail, voir l'emplacement et connaître les acheteurs du moment. Si conserver est préférable, il vous le dira.</p>
            <div className="row" style={{ marginTop: 22 }}><Bouton to="/rendez-vous">Prendre rendez-vous</Bouton><a className="btn line" href={"tel:" + IDENTITE.telLien}>{IDENTITE.tel}</a></div>
          </div>
          <div className="acheter">
            <h3>Vous cherchez à acheter ?</h3>
            <p>Décrivez votre recherche, pour investir ou pour exercer votre activité. Vous êtes prévenu avant toute annonce publique.</p>
            <Link to="/investisseurs">Décrire ma recherche</Link>
          </div>
        </section>
      </div>
    </>
  );
}
