/* Prix réels des locaux vendus dans le secteur (données : src/data/locaux.js) */
import { PERIODE, ventesComparables } from "../data/locaux";
import { PRIME_FINANCEMENT, SENSIBILITE_CREDIT } from "../lib/config";
import { arrondi, fmtE, fmtNum, fmtPct } from "../lib/format";
import { Link } from "react-router-dom";
import { Bloc, Lignes } from "./ui";

export default function VentesReelles({ bien, replie }) {
  const v = ventesComparables(bien);
  if (!v) return null;
  return (
    <Bloc replie={replie} titre={`Les locaux vendus ${v.lieu}`}>
      <Lignes rows={[["Prix au m² le plus courant", `${fmtNum(v.q1)} à ${fmtNum(v.q3)} €`], ["Prix médian au m²", `${fmtNum(v.med)} €`], ["Soit, pour votre surface", `${fmtE(arrondi(v.low, 5000))} à ${fmtE(arrondi(v.high, 5000))}`]]} />
      <p className="small soft" style={{ marginTop: 10 }}>{v.n} ventes de {v.min} à {v.max} m², de {PERIODE} (source DGFiP). Boutiques, bureaux et locaux d'activité, loués ou libres, y sont mélangés : c'est un repère, à rapprocher de l'emplacement et du loyer. Le crédit était alors à {fmtPct(SENSIBILITE_CREDIT.creditCalage, 1)} en moyenne, contre {fmtPct(PRIME_FINANCEMENT.credit, 1)} aujourd'hui. <Link to="/prix-murs-commerciaux-rennes">Tous les prix par secteur</Link></p>
    </Bloc>
  );
}
