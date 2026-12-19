/* ============================================================================
   src/data/ventes.js — Ventes réalisées (preuves)
   N'y inscrire que des ventes signées chez le notaire, avec l'accord du vendeur
   pour tout détail qui permettrait de l'identifier. Jamais de nom ni d'adresse.
   La page /ventes entre dans le menu à partir de MIN_MENU ventes ; en dessous,
   elles apparaissent seulement sur l'accueil.
   Champs : titre, lieu, surface (m²), etat ("libre" | "loué"), prix (affiché,
   facultatif), annee (facultatif), note (facultatif).
   ========================================================================== */
export const MIN_MENU = 3;
export const VENTES = [
  { titre: "Local commercial", lieu: "Rennes, République", surface: 63, etat: "libre", prix: 303500, note: "Rez-de-chaussée et sous-sol, dans un immeuble en pierre de taille." },
];
