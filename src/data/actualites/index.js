/* ============================================================================
   src/data/actualites/index.js — Articles de la rubrique Actualités
   Un fichier par article, importé ici ; l'ordre d'affichage suit la date.
   Mode d'emploi et règles éditoriales : docs/Actualites.md.
   Importé aussi par prerender.js (Node) : garder les extensions .js.
   ========================================================================== */
import indices from "./2027-01-01-indices-ilc-ilat-3e-trimestre-2026.js";
import taux from "./2027-01-01-taux-credit-murs-commerciaux-janvier-2027.js";
import loi from "./2027-01-01-loi-simplification-bail-commercial-vente-murs.js";
import taxe from "./2027-01-01-taxe-fonciere-locataire-loyer-renouvellement.js";
import dpe from "./2027-01-01-bail-commercial-dpe-inventaire-charges-nullite.js";
import marche from "./2027-01-01-marche-murs-commerciaux-rendements-2026.js";

export const RUBRIQUES = ["Indices", "Taux", "Loi", "Jurisprudence", "Marché", "Fiscalité", "Rennes"];
/* À date égale, l'ordre de cette liste est conservé : placer le plus récent en tête. */
export const ACTUALITES = [loi, taux, indices, taxe, dpe, marche].sort((a, b) => b.date.localeCompare(a.date));
