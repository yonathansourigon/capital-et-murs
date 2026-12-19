/* ============================================================================
   outils/calage.js — Compare l'estimation à vos références réelles
   Usage : npm run calage            (lit prive/references.csv, jamais publié)
   Colonnes : voir outils/references-modele.csv. loyer_annuel et/ou prix_vente.
   ========================================================================== */
import fs from "node:fs";
import { estimate } from "../src/lib/estimation";
import { ASSETS, DEFAULT_BIEN, EMPLACEMENT, SECTEURS } from "../src/lib/referentiel";
import { SURFACE } from "../src/lib/config";

const fichier = process.argv[2] || "prive/references.csv";
if (!fs.existsSync(fichier)) { console.log(`Créez ${fichier} à partir de outils/references-modele.csv.`); process.exit(1); }
const [tete, ...lignes] = fs.readFileSync(fichier, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map((l) => l.split(/[;,\t]/).map((x) => x.trim()));
const nb = (v) => parseFloat(String(v || "").replace(/[^\d.]/g, "")) || 0;
const med = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
const pct = (x) => (x > 0 ? "+" : "") + Math.round(x * 100) + " %";

const ecL = [], ecP = [], taux = {}, pente = [];
lignes.forEach((l, i) => {
  const o = Object.fromEntries(tete.map((k, j) => [k, l[j]]));
  if (!ASSETS[o.type]?.income || !SECTEURS[o.secteur] || !(nb(o.surface) > 0)) return console.log(`ligne ${i + 2} ignorée : type, secteur ou surface`);
  const loyer = nb(o.loyer_annuel), prix = nb(o.prix_vente);
  const b = { ...DEFAULT_BIEN, asset: o.type, secteur: o.secteur, emplacement: EMPLACEMENT[o.emplacement] ? o.emplacement : "n2", etat: o.etat || "bon", surface: nb(o.surface), occupe: loyer > 0, loyerHTHC: loyer };
  const r = estimate(b), out = [`${i + 2}. ${o.type} ${o.secteur} ${b.surface} m²`];
  if (loyer) { const e = r.loyerMarche / loyer - 1; ecL.push(e); out.push(`loyer estimé ${pct(e)}`); pente.push([Math.log(b.surface / SURFACE.ref), Math.log(loyer / b.surface / (r.loyerM2 / Math.pow(b.surface / SURFACE.ref, SURFACE.exposant[o.type] || 0)))]); }
  if (prix) { const e = r.central / prix - 1; ecP.push(e); out.push(`valeur estimée ${pct(e)}`); if (loyer) (taux[`${o.type}/${o.secteur}`] ??= []).push(loyer / prix); }
  console.log(out.join(" · "));
});
console.log("\nÉcart médian :", ecL.length ? `loyers ${pct(med(ecL))}` : "", ecP.length ? `valeurs ${pct(med(ecP))}` : "");
Object.entries(taux).forEach(([k, l]) => console.log(`Taux brut observé ${k} : ${(med(l) * 100).toFixed(2)} % (${l.length} vente(s)) ; référence ${(ASSETS[k.split("/")[0]].taux[k.split("/")[1]] * 100).toFixed(2)} %`));
if (pente.length >= 5) {
  const mx = pente.reduce((s, p) => s + p[0], 0) / pente.length, my = pente.reduce((s, p) => s + p[1], 0) / pente.length;
  const d = pente.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  if (d > 0.5) console.log(`Exposant de surface suggéré : ${(pente.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / d).toFixed(2)} (actuel ${SURFACE.exposant.murs} pour les murs)`);
}
if (ecP.length + ecL.length < 10) console.log("Moins de dix mesures : utilisez ces écarts comme un signal, pas comme un réglage.");
