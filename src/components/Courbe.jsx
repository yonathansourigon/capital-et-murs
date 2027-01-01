/* src/components/Courbe.jsx — Courbe d'une seule série, avec lecture point par point (souris, doigt ou clavier) */
import { useState } from "react";

const L = 720, H = 300, G = 84, D = 20, HT = 34, B = 34;
export default function Courbe({ points, format, titre }) {
  const [i, setI] = useState(null);
  const v = points.map((p) => p.valeur), pas = 5000, min = Math.floor(Math.min(...v) / pas) * pas, max = Math.ceil(Math.max(...v) / pas) * pas;
  const x = (k) => G + (k * (L - G - D)) / (points.length - 1), y = (n) => HT + ((max - n) * (H - HT - B)) / (max - min);
  const grad = []; for (let n = min; n <= max; n += pas) grad.push(n);
  const actif = i ?? points.length - 1, p = points[actif];
  const viser = (e) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(points.length - 1, Math.round((((e.clientX - r.left) / r.width) * L - G) / ((L - G - D) / (points.length - 1)))))); };
  const clavier = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setI(Math.max(0, Math.min(points.length - 1, actif + d))); } };
  return (
    <figure className="courbe">
      <figcaption><strong>{titre}</strong><span aria-live="polite">{p.libelle} : <b>{format(p.valeur)}</b>{p.detail && <>, {p.detail}</>}</span></figcaption>
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={`${titre}. De ${format(v[0])} à ${format(v.at(-1))}.`} tabIndex={0} onPointerMove={viser} onPointerDown={viser} onPointerLeave={() => setI(null)} onKeyDown={clavier} onBlur={() => setI(null)}>
        {grad.map((n) => <g key={n}><line className="grille" x1={G} x2={L - D} y1={y(n)} y2={y(n)} /><text x={G - 10} y={y(n) + 4} textAnchor="end">{new Intl.NumberFormat("fr-FR").format(n / 1000)} k€</text></g>)}
        {points.map((q, k) => q.repere && <text key={k} x={x(k)} y={H - 8} textAnchor="middle">{q.repere}</text>)}
        <line className="viseur" x1={x(actif)} x2={x(actif)} y1={HT} y2={H - B} />
        <polyline points={points.map((q, k) => `${x(k)},${y(q.valeur)}`).join(" ")} />
        <circle cx={x(actif)} cy={y(p.valeur)} r="6" />
      </svg>
    </figure>
  );
}
