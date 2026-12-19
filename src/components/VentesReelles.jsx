/* Prix réels des locaux vendus dans le secteur (données : src/data/locaux.js) */
import { SURFACES, ventesComparables } from "../data/locaux";
import { arrondi, fmtE, fmtNum } from "../lib/format";
import { Lignes } from "./ui";

export default function VentesReelles({ bien }) {
  const v = ventesComparables(bien);
  if (!v) return null;
  return (
    <section className="card">
      <h3>Les locaux vendus {v.lieu}</h3>
      <Lignes rows={[["Prix au m² le plus courant", `${fmtNum(v.q1)} à ${fmtNum(v.q3)} €`], ["Prix médian au m²", `${fmtNum(v.med)} €`], ["Soit, pour votre surface", `${fmtE(arrondi(v.low, 5000))} à ${fmtE(arrondi(v.high, 5000))}`]]} />
      <p className="small soft" style={{ marginTop: 10 }}>{v.n} locaux professionnels de {SURFACES.min} à {SURFACES.max} m², de {v.periode} (source DGFiP). Boutiques et bureaux, loués ou libres, y sont mélangés : c'est un repère, à rapprocher de l'emplacement et du loyer.</p>
    </section>
  );
}
