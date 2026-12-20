/* src/pages/Ventes.jsx — Ventes réalisées (dans le menu à partir de MIN_MENU ventes) */
import { MIN_MENU, VENTES } from "../data/ventes";
import { usePageMeta } from "../lib/seo";
import { Bouton, Hero } from "../components/ui";
import Vente from "../components/Vente";

export default function Ventes() {
  usePageMeta("Murs commerciaux et immeubles vendus à Rennes", "Exemples de locaux commerciaux, de bureaux et d'immeubles, loués ou libres, vendus par l'agence à Rennes et dans sa métropole.", { path: "/ventes", noindex: VENTES.length < MIN_MENU });
  return (
    <>
      <Hero titre="Ventes réalisées"><p>Des locaux, des bureaux et des immeubles entiers vendus par l'agence, loués ou libres. Par discrétion, les adresses et les noms ne sont pas publiés.</p></Hero>
      <div className="wrap body stack" style={{ gap: 30 }}>
        <div className="tiles">{VENTES.map((v, i) => <Vente key={i} v={v} />)}</div>
        <div><Bouton to="/estimer" kind="gold">Estimer mes murs</Bouton></div>
      </div>
    </>
  );
}
