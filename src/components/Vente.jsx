/* src/components/Vente.jsx — Fiche d'une vente réalisée */
import { fmtE, fmtNum } from "../lib/format";

export default function Vente({ v }) {
  return (
    <article className="card">
      <p className="row" style={{ marginBottom: 10 }}><span className="tag good">Vendu</span><span className="tag">{v.etat === "loué" ? "Local loué" : "Local libre"}</span></p>
      <h3>{v.titre}, {fmtNum(v.surface)} m²</h3>
      <p className="soft">{v.lieu}{v.annee ? ` · ${v.annee}` : ""}</p>
      {v.prix && <p style={{ marginTop: 8 }}><strong className="num">{fmtE(v.prix)}</strong> <span className="small soft">prix affiché, honoraires inclus</span></p>}
      {v.note && <p className="small soft" style={{ marginTop: 8 }}>{v.note}</p>}
    </article>
  );
}
