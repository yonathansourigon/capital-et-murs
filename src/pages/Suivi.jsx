/* src/pages/Suivi.jsx — Confirmation et arrêt du suivi, depuis les liens reçus par e-mail.
   Un bouton est nécessaire : les messageries ouvrent parfois les liens d'elles-mêmes. */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CHEMIN } from "../data/barometre";
import { usePageMeta } from "../lib/seo";
import { appelSuivi } from "../components/Abonnement";
import { Bouton, Hero } from "../components/ui";

export default function Suivi() {
  usePageMeta("Votre suivi trimestriel", "Confirmer ou arrêter le suivi trimestriel.", { path: "/suivi", noindex: true });
  const [q] = useSearchParams(), jeton = q.get("jeton") || "", arret = q.get("action") === "arreter";
  const [r, setR] = useState(null), [envoi, setEnvoi] = useState(false);
  const agir = async () => { setEnvoi(true); setR(await appelSuivi({ action: arret ? "arreter" : "confirmer", jeton })); setEnvoi(false); };
  return (
    <>
      <Hero titre={arret ? "Arrêter le suivi" : "Confirmer votre suivi"}>
        <p>{!jeton ? "Ouvrez cette page depuis le lien reçu par e-mail." : arret ? "Vous ne recevrez plus de message et vos données seront effacées." : "Vous recevrez un message par trimestre, quatre par an."}</p>
      </Hero>
      <div className="wrap body" style={{ maxWidth: 760, marginInline: 0 }}><div role="status">
        {r?.ok ? <div className="note good"><strong>{arret ? "C'est fait." : "Votre suivi est actif."}</strong> {arret ? "Vos données sont effacées." : "Le premier message arrivera lors de la prochaine édition trimestrielle."}</div>
          : r ? <div className="note bad">{r.erreur === "lien" ? "Ce lien a expiré ou n'est plus valable. Inscrivez-vous à nouveau depuis le site." : "Une erreur est survenue. Réessayez dans quelques minutes."}</div> : null}</div>
        <div className="row" style={{ marginTop: 20 }}>{jeton && !r?.ok && <Bouton kind={arret ? "navy" : "gold"} onClick={agir} disabled={envoi}>{envoi ? "Un instant…" : arret ? "Arrêter et effacer mes données" : "Confirmer mon suivi"}</Bouton>}
          {(!jeton || r?.ok) && <Bouton to={CHEMIN} kind="line">Lire le baromètre du trimestre</Bouton>}</div>
      </div>
    </>
  );
}
