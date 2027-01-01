/* ============================================================================
   src/data/barometre/index.js — Éditions du baromètre, la plus récente en tête
   Nouvelle édition : npm run barometre -- AAAA-TX, puis créer AAAA-TX.js (textes)
   et l'ajouter ici. Mode d'emploi : docs/Barometre-et-suivi.md.
   Importé aussi par prerender.js (Node) : garder les extensions .js.
   ========================================================================== */
import t1_2027 from "./2027-T1.js";

export const EDITIONS = [t1_2027];
export const DERNIERE = EDITIONS[0];
export const CHEMIN = "/barometre-murs-commerciaux-rennes";
export const cheminEdition = (e) => (e === DERNIERE ? CHEMIN : `${CHEMIN}/${e.edition.toLowerCase()}`);
export const trimestreDe = (d) => `${d.getUTCFullYear()}-T${Math.floor(d.getUTCMonth() / 3) + 1}`;
export const libTrim = (t) => { const [a, n] = t.split("-T"); return `${n === "1" ? "1er" : n + "e"} trimestre ${a}`; };
