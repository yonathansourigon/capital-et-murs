/* src/components/Facade.jsx — Élévation d'une rue rennaise, au trait.
   Un seul rez-de-chaussée est en or : les murs dont il est question.
   Décoratif : masqué aux lecteurs d'écran. */
const SOL = 220;
const IMMEUBLES = [
  // x, largeur, hauteur des étages, étages, travées, toit, type
  { x: 0, l: 118, e: 34, n: 4, t: 3, toit: 26 },
  { x: 118, l: 92, e: 30, n: 3, t: 3, toit: 34, pans: true },
  { x: 210, l: 150, e: 35, n: 3, t: 4, toit: 24 },
  { x: 360, l: 176, e: 36, n: 4, t: 5, toit: 28, or: true },
  { x: 536, l: 84, e: 30, n: 4, t: 2, toit: 32, pans: true },
  { x: 620, l: 140, e: 34, n: 3, t: 4, toit: 26 },
  { x: 760, l: 112, e: 33, n: 5, t: 3, toit: 0 },
  { x: 872, l: 168, e: 35, n: 3, t: 5, toit: 26 },
  { x: 1040, l: 88, e: 30, n: 4, t: 3, toit: 34, pans: true },
  { x: 1128, l: 152, e: 34, n: 4, t: 4, toit: 26 },
];
const RDC = 46;

function Immeuble({ x, l, e, n, t, toit, pans, or }) {
  const haut = SOL - RDC - n * e, pas = l / t, traits = [];
  for (let i = 0; i < n; i++) {
    const y = haut + i * e;
    if (i) traits.push(`M${x} ${y}H${x + l}`);
    for (let k = 0; k < t; k++) {
      const c = x + pas * (k + 0.5), lf = Math.min(13, pas * 0.42);
      traits.push(`M${c - lf / 2} ${y + 8}h${lf}v${e - 14}h${-lf}zM${c} ${y + 8}v${e - 14}`);
      if (pans && k < t - 1) { const g = x + pas * (k + 1); traits.push(`M${g} ${y}V${y + e}`); }
    }
    if (pans) traits.push(`M${x} ${y + e}L${x + pas * 0.24} ${y}M${x + l} ${y + e}L${x + l - pas * 0.24} ${y}`);
  }
  const vit = Math.max(1, Math.round(l / 60)), pv = (l - 12) / vit;
  const vitrines = Array.from({ length: vit }, (_, k) => `M${x + 9 + k * pv} ${SOL - 32}h${pv - 6}V${SOL - 8}h${-(pv - 6)}z`).join("");
  return (
    <g>
      <path d={`M${x} ${SOL}V${haut}H${x + l}V${SOL}${toit ? `M${x} ${haut}L${x + (pans ? l / 2 : 14)} ${haut - toit}${pans ? "" : `H${x + l - 14}`}L${x + l} ${haut}` : ""}`} />
      <path d={traits.join("")} opacity=".55" />
      {or ? <g className="or"><rect x={x + 1} y={SOL - RDC} width={l - 2} height={RDC} /><path d={vitrines} /></g>
        : <path d={`M${x} ${SOL - RDC}H${x + l}M${x + 6} ${SOL - 37}H${x + l - 6}${vitrines}`} opacity=".8" />}
    </g>
  );
}

export default function Facade() {
  return (
    <svg className="facade" viewBox="0 0 1280 222" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {IMMEUBLES.map((i) => <Immeuble key={i.x} {...i} />)}
      <path d={`M0 ${SOL}H1280`} />
    </svg>
  );
}
