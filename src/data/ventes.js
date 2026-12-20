/* ============================================================================
   src/data/ventes.js — Ventes réalisées (preuves)
   N'y inscrire que des ventes signées chez le notaire, avec l'accord du vendeur
   pour tout détail qui permettrait de l'identifier. Jamais de nom ni d'adresse.
   La page /ventes entre dans le menu à partir de MIN_MENU ventes ; en dessous,
   elles apparaissent seulement sur l'accueil.
   Champs : titre, lieu, surface (m²), etat ("libre" | "loué"), prix (net
   vendeur, facultatif), annee (facultatif), note (facultatif).
   ========================================================================== */
export const MIN_MENU = 3;
export const VENTES = [
  { titre: "Deux bâtiments commerciaux", lieu: "Cesson-Sévigné", surface: 890, etat: "loué", prix: 1250000, annee: 2025, note: "Deux locataires en place, sur un terrain de plus de 2 000 m²." },
  { titre: "Local commercial", lieu: "Rennes, République et les Quais", surface: 57, etat: "libre", prix: 285000, note: "Vitrine sur axe passant, avec un sous-sol, dans un immeuble en pierre de taille." },
  { titre: "Petit immeuble commercial", lieu: "Rennes, centre historique", surface: 21, etat: "loué", annee: 2025, note: "Vendu en pleine propriété, avec son locataire en place." },
  { titre: "Plateau de bureaux", lieu: "Cesson-Sévigné", surface: 670, etat: "libre", prix: 1000000, note: "Rez-de-chaussée, avec 32 places de stationnement." },
  { titre: "Bureaux sur cour", lieu: "Rennes, République", surface: 55, etat: "libre", prix: 200000, note: "Dans la cour intérieure d'un immeuble en pierre de taille. Prix avec un garage." },
  { titre: "Bureaux", lieu: "Cesson-Sévigné, centre", surface: 88, etat: "libre", note: "Premier étage, travaux à prévoir." },
];
