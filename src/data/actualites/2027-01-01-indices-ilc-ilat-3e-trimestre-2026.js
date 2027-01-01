export default {
  slug: "ilc-ilat-3e-trimestre-2026",
  date: "2027-01-01",
  rubrique: "Indices",
  titre: "ILC et ILAT du 3e trimestre 2026 : de combien indexer le loyer ?",
  titreSeo: "ILC et ILAT 3e trimestre 2026 : indexation du loyer",
  description: "ILC à 138,50 (+1,03 %) et ILAT à 138,82 (+1,28 %) au 3e trimestre 2026. Calcul sur un loyer de 24 000 € et erreurs à éviter pour le bailleur.",
  essentiel: [
    "L'indice des loyers commerciaux (ILC) du 3e trimestre 2026 s'établit à 138,50, en hausse de 1,03 % sur un an.",
    "L'indice des loyers des activités tertiaires (ILAT) s'établit à 138,82, en hausse de 1,28 % sur un an.",
    "Pour un loyer de 24 000 € par an, l'indexation annuelle représente 247 € avec l'ILC et 306 € avec l'ILAT.",
  ],
  corps: [
    { h2: "Les valeurs publiées par l'Insee", p: ["L'Insee a publié les deux indices le 16 décembre 2026. Après un début d'année en légère baisse, l'ILC repart à la hausse : il reculait encore de 0,45 % sur un an au premier trimestre."],
      tableau: { tetes: ["Trimestre", "ILC", "Sur un an", "ILAT", "Sur un an"], lignes: [["1er trim. 2026", "135,26", "-0,45 %", "137,42", "+0,09 %"], ["2e trim. 2026", "137,16", "+0,26 %", "138,01", "+0,63 %"], ["3e trim. 2026", "138,50", "+1,03 %", "138,82", "+1,28 %"]] } },
    { h2: "Comment calculer le nouveau loyer", p: ["Le calcul tient en une ligne : loyer actuel, multiplié par le nouvel indice, divisé par l'indice du même trimestre de l'année précédente. Le trimestre à retenir est celui que fixe votre bail, pas forcément le dernier paru."],
      tableau: { tetes: ["Loyer de 24 000 €", "Calcul", "Nouveau loyer", "Écart annuel"], lignes: [["Avec l'ILC", "24 000 × 138,50 / 137,09", "24 247 €", "+247 €"], ["Avec l'ILAT", "24 000 × 138,82 / 137,07", "24 306 €", "+306 €"]] } },
    { h2: "Trois ans sans indexation : l'écart se creuse", p: ["Une seule année oubliée semble négligeable. Sur trois ans, du 3e trimestre 2023 au 3e trimestre 2026, l'ILC a gagné 3,6 % et l'ILAT 5,0 %. Le même loyer de 24 000 € serait aujourd'hui de 24 869 € avec le premier et de 25 211 € avec le second.", "L'enjeu dépasse le loyer. Un investisseur achète un revenu : un loyer resté trop bas se retrouve, multiplié, dans le prix de vente."] },
    { h2: "ILC ou ILAT : lequel s'applique à votre bail ?", p: ["L'ILC vise les activités commerciales et artisanales. L'ILAT vise les autres activités, comme les bureaux et les professions libérales. L'indice écrit dans le bail doit correspondre à l'activité exercée : c'est l'un des premiers points à relire avant une vente.", "Notre [diagnostic de bail](/diagnostic-bail) recalcule le loyer échéance par échéance avec ces indices."] },
  ],
  faq: [
    ["Quand paraîtra le prochain ILC ?", "L'Insee publie l'ILC vers la fin du troisième mois qui suit le trimestre concerné. L'indice du 4e trimestre 2026 est donc attendu vers la fin du mois de mars 2027."],
    ["L'indexation est-elle automatique ?", "Cela dépend du bail. Une clause d'indexation automatique s'applique aux dates qu'elle prévoit. Sans cette clause, la révision du loyer doit être demandée, en principe tous les trois ans."],
  ],
  action: { to: "/diagnostic-bail", texte: "Vérifier l'indexation de mon bail" },
  sources: [
    ["Insee, Informations rapides n° 302, ILC du 3e trimestre 2026", "https://www.insee.fr/fr/statistiques/9192818"],
    ["Insee, Informations rapides n° 303, ILAT du 3e trimestre 2026", "https://www.insee.fr/fr/statistiques/9192835"],
    ["Service Public Entreprendre, indices du 3e trimestre 2026", "https://entreprendre.service-public.gouv.fr/actualites/A18980"],
  ],
};
