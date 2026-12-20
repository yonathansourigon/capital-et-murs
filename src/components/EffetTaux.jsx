/* Ce que devient la valeur si le crédit monte ou baisse (règle des taux : src/lib/config.js) */
import { PRIME_FINANCEMENT } from "../lib/config";
import { arrondiBas, fmtE, fmtPct } from "../lib/format";
import { Lignes } from "./ui";

const CAS = [[-0.01, "Baisse d'un point"], [-0.005, "Baisse d'un demi-point"], [0, "Crédit actuel"], [0.005, "Hausse d'un demi-point"], [0.01, "Hausse d'un point"]];

export default function EffetTaux({ valeur, children }) {
  const c = PRIME_FINANCEMENT.credit, base = valeur(c);
  return (
    <section className="card">
      <h3>Si les taux de crédit évoluent</h3>
      <Lignes rows={CAS.map(([d, l]) => {
        const v = valeur(c + d), e = v / base - 1;
        return [`${l} (${fmtPct(c + d, 1)})`, fmtE(arrondiBas(v)) + (d ? ` · ${e > 0 ? "+" : "−"}${fmtPct(Math.abs(e), 0)}` : ""), d === 0 ? "total" : undefined];
      })} />
      <p className="small soft" style={{ marginTop: 10 }}>{children}</p>
    </section>
  );
}
