/* ============================================================================
   src/data/ventes.js — Ventes réalisées (preuves)
   N'y inscrire que des ventes signées chez le notaire, avec l'accord du vendeur
   pour tout détail qui permettrait de l'identifier. Jamais de nom ni d'adresse.
   La page /ventes entre dans le menu à partir de MIN_MENU ventes ; en dessous,
   elles apparaissent seulement sur l'accueil.
   Champs : titre, lieu, surface (m²), etat ("libre" | "loué"), prix (net
   vendeur, facultatif), note (facultatif). Les dates de vente ne sont pas affichées.
   ========================================================================== */
export const MIN_MENU = 3;
export const VENTES = [
  { titre: "Deux bâtiments commerciaux", lieu: "Cesson-Sévigné", surface: 890, etat: "loué", prix: 1250000, note: "Deux locataires en place, sur un terrain de plus de 2 000 m²." },
  { titre: "Local commercial", lieu: "Rennes, République et les Quais", surface: 57, etat: "libre", prix: 285000, note: "Vitrine sur axe passant, avec un sous-sol, dans un immeuble en pierre de taille." },
  { titre: "Petit immeuble commercial", lieu: "Rennes, centre historique", surface: 21, etat: "loué", prix: 120000, note: "Vendu en pleine propriété, avec son locataire en place." },
  { titre: "Deux hôtels particuliers", lieu: "Rennes, centre", surface: 500, etat: "libre", prix: 1700000, note: "Ensemble vendu en pleine propriété. Surface habitable, pour environ 750 m² utiles. Prix avec quatre garages." },
  { titre: "Hôtel particulier", lieu: "Rennes, centre historique", surface: 310, etat: "libre", prix: 1300000, note: "Vendu en pleine propriété. Surface habitable, pour environ 400 m² utiles. Prix avec deux garages." },
  { titre: "Murs de restaurant", lieu: "Rennes, centre", surface: 42, etat: "loué", prix: 135000, note: "Vendus avec le restaurant en place." },
  { titre: "Local commercial", lieu: "Rennes, centre", surface: 53, etat: "libre", prix: 220000, note: "Sur deux niveaux, avec vitrine. Prix avec un parking intérieur sécurisé." },
  { titre: "Plateau de bureaux", lieu: "Cesson-Sévigné", surface: 670, etat: "libre", prix: 1000000, note: "Rez-de-chaussée, avec 32 places de stationnement." },
  { titre: "Bureaux sur cour", lieu: "Rennes, République", surface: 55, etat: "libre", prix: 200000, note: "Dans la cour intérieure d'un immeuble en pierre de taille. Prix avec un garage." },
  { titre: "Bureaux", lieu: "Cesson-Sévigné, centre", surface: 88, etat: "libre", prix: 160000, note: "Premier étage, travaux à prévoir." },
];
