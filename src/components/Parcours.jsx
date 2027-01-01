/* ============================================================================
   src/components/Parcours.jsx — Le fil du site, en quatre questions
   Même ordre partout : valeur, bail, décision, acheteurs. L'état vient du
   dossier : une étape faite affiche son résultat.
   ========================================================================== */
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { ANNEE_DECISION, INVESTISSEURS } from "../lib/identite";
import { arrondi, arrondiBas, fmtE } from "../lib/format";

export const ETAPES = [
  { cle: "valeur", court: "Valeur", to: "/estimer", titre: "Combien valent vos murs ?", texte: "Une fourchette fondée sur votre loyer et sur le rendement qu'attendent les acheteurs, avec chaque ajustement expliqué.", action: "Estimer mes murs", duree: "2 minutes" },
  { cle: "bail", court: "Bail", to: "/diagnostic-bail", titre: "Votre bail est-il à jour ?", texte: "Un loyer jamais indexé réduit le prix. Déposez le bail : le loyer dû, les échéances et les clauses fragiles sont relevés.", action: "Vérifier mon bail", duree: "3 minutes, bail en main" },
  { cle: "decision", court: "Décision", to: "/conserver-ou-vendre", titre: `Conserver ou vendre en ${ANNEE_DECISION} ?`, texte: "Les deux scénarios comparés en euros, après impôt sur la vente et remboursement du prêt. Parfois, la bonne réponse est de garder.", action: "Comparer les deux", duree: "2 minutes" },
  { cle: "acheteurs", court: "Acheteurs", to: "/deposer", titre: "À qui les vendre ?", texte: `Votre dossier est présenté à notre clientèle d'investisseurs (${INVESTISSEURS}), avant toute annonce publique.`, action: "Présenter mes murs", duree: "Réponse d'un conseiller" },
];

export function useAvancement() {
  const { dossier: { estimation: e, bail } } = useDossier();
  return {
    valeur: e ? `${fmtE(arrondi(e.low, 1000))} à ${fmtE(arrondiBas(e.high))}` : "",
    bail: bail ? (bail.ecart > 1 ? `${fmtE(bail.ecart)} de loyer annuel à vérifier` : "Loyer à jour") : "",
  };
}

export default function Parcours({ etape }) {
  const fait = useAvancement();
  return (
    <nav className="fil noprint" aria-label="Étapes du parcours"><ol className="wrap">
      {ETAPES.map((s, i) => (
        <li key={s.cle} className={(s.cle === etape ? "ici" : "") + (fait[s.cle] ? " fait" : "")}>
          <Link to={s.cle === "valeur" && fait.valeur && etape !== "valeur" ? "/bilan" : s.to} aria-current={s.cle === etape ? "step" : undefined}><span className="rang">{i + 1}</span>{s.court}{fait[s.cle] && <span className="sr"> (fait)</span>}</Link>
        </li>
      ))}
    </ol></nav>
  );
}

/* Renvoi vers l'étape suivante, en bas d'un résultat */
export function Suite({ cle, children }) {
  const s = ETAPES.find((x) => x.cle === cle);
  return (
    <section className="suite noprint">
      <div><h3>{s.titre}</h3><p>{children || s.texte}</p></div>
      <Link className="btn gold" to={s.to}>{s.action}</Link>
    </section>
  );
}
