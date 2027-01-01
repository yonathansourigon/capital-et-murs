/* ============================================================================
   outils/barometre.js — Calcule les chiffres d'une édition du baromètre
   Usage : npm run barometre -- 2027-T2
   Écrit src/data/barometre/<édition>.chiffres.js. Ces chiffres sont figés : une édition
   publiée ne change plus quand les taux du site évoluent. Avant de lancer : mettre à jour
   src/data/credit.js, src/data/indices.js et, en avril et octobre, outils/ventes-dgfip.csv.
   Option --credit 2026-T4=0.0457 : ajoute un trimestre absent de credit.js.
   ========================================================================== */
import fs from "node:fs";
import { estimate } from "../src/lib/estimation";
import { DEFAULT_BIEN } from "../src/lib/referentiel";
import { CREDIT_ACTUEL, DEPUIS, FRAIS, SERIE } from "../src/data/credit";
import { ILAT, ILC } from "../src/data/indices";

const [edition, ...args] = process.argv.slice(2);
if (!/^\d{4}-T[1-4]$/.test(edition || "")) { console.error("Préciser l'édition, par exemple 2027-T2"); process.exit(1); }
const ajouts = args.filter((a) => a.includes("=")).map((a) => a.split("=")).map(([t, v]) => [t, +v]);

/* Local type : boutique de 80 m² en rue commerçante ordinaire, indépendant établi, bail 3/6/9, loyer de marché */
const valeur10000 = (secteur, credit) => {
  const r = estimate({ ...DEFAULT_BIEN, secteur, surface: 80 }, null, credit);
  return { valeur: Math.round(r.central / r.loyerRetenu * 100) * 100, rendement: +r.rendementImplicite.toFixed(4), acte: +r.rendementActe.toFixed(4) };
};
const bdf = [...Object.entries(SERIE).flatMap(([a, l]) => l.map((x, i) => [`${a}-T${i + 1}`, x])), ...ajouts].filter(([t]) => t < edition).sort(([a], [b]) => a.localeCompare(b));
if (new Set(bdf.map(([t]) => t)).size !== bdf.length) { console.error("Trimestre en double : retirer l'option --credit"); process.exit(1); }
const serie = bdf.map(([t, x]) => [t, +(x - FRAIS).toFixed(4), valeur10000("centre", x - FRAIS).valeur]);

const q = (l, p) => { const k = (l.length - 1) * p, b = Math.floor(k); return l[b] + (k - b) * ((l[b + 1] ?? l[b]) - l[b]); };
const ventes = {};
for (const l of fs.readFileSync("outils/ventes-dgfip.csv", "utf8").trim().split("\n").slice(1)) {
  const [an, commune, zone, type, s, p] = l.split(";");
  if (type !== "local" || +s < 20 || +s > 200) continue;
  const z = zone === "centre" ? "centre" : commune === "35238" ? "quartiers" : "communes";
  ((ventes[z] ??= {})[an] ??= []).push(+p / +s);
}
for (const z of Object.values(ventes)) for (const an of Object.keys(z)) { const l = z[an].sort((a, b) => a - b), d = (x) => Math.round(x / 10) * 10; z[an] = [l.length, d(q(l, 0.25)), d(q(l, 0.5)), d(q(l, 0.75))]; }

const indice = (s) => { const k = Object.keys(s).sort().at(-1), [a, t] = k.split("-"); return { trimestre: k, valeur: s[k], annuel: +(s[k] / s[`${a - 1}-${t}`] - 1).toFixed(4) }; };
const chiffres = {
  credit: { jour: CREDIT_ACTUEL, releve: DEPUIS.releve, banqueDeFrance: bdf.at(-1), unAn: bdf.at(-5) },
  secteurs: Object.fromEntries(["centre", "secondaire", "peripherie"].map((s) => [s, { ...valeur10000(s, CREDIT_ACTUEL), avant: valeur10000(s, bdf.at(-5)[1] - FRAIS).valeur }])),
  serie, ventes, indices: { ilc: indice(ILC), ilat: indice(ILAT) },
};
const f = `src/data/barometre/${edition}.chiffres.js`;
fs.writeFileSync(f, `/* Produit par outils/barometre.js : ne pas modifier à la main */\nexport default ${JSON.stringify(chiffres, null, 1)};\n`);
console.log(f); console.log(JSON.stringify(chiffres.secteurs), JSON.stringify(ventes), JSON.stringify(chiffres.credit));
