/* ============================================================================
   src/lib/immeuble.js — Immeuble entier (monopropriété) : valeur et locataires
   Valeur au rendement, acte en mains, avec la même règle que les murs : le
   rendement dépasse le crédit de 2,5 points, jusqu'à 2 points quand le revenu est
   réparti entre plusieurs occupants, et davantage hors du centre de Rennes. Les travaux s'ajoutent au coût de l'acheteur.
   ========================================================================== */
import { REPERES } from "../data/immeubles";
import { acteEnMains, prixPourBudget } from "./acquisition";
import { PRIME_FINANCEMENT } from "./config";
import { effetSurface } from "./estimation";
import { clamp } from "./format";
import { ASSETS } from "./referentiel";

export const IMMEUBLE = {
  lotsMin: 2, lotsPlein: 6,  // marge de 2,5 points jusqu'à 2 lots, 2 points dès 6 lots (hypothèse à ajuster)
  // Hors du centre, l'écart demandé augmente, du même pas que les taux des murs. Calé sur une vente de
  // l'agence signée en 2025 à Cesson : deux bâtiments loués, 7,0 % acte en mains, soit 3,2 points.
  supplement: { centre: 0, secondaire: 0.005, peripherie: 0.010 },
  potentielVide: 0.85,       // part du loyer possible retenue pour un lot vide (délai et frais de relocation)
  fourchette: 0.08, incertitude: 0.04, // élargie s'il y a des lots vides ou des travaux
};
const n = (v) => Math.max(0, +v || 0);

/** f : { commune, secteur, nbLogements, loyerLogements, nbLocaux, loyerLocaux, videLogements, videLocaux, surface, travaux } */
export function estimerImmeuble(f, credit = PRIME_FINANCEMENT.credit) {
  const loyers = n(f.loyerLogements) + n(f.loyerLocaux);
  const possible = n(f.videLogements) * ASSETS.immeuble.loyer[f.secteur]
    + n(f.videLocaux) * ASSETS.murs.loyer[f.secteur] * (n(f.videLocaux) ? effetSurface("murs", n(f.videLocaux)) : 0);
  const revenu = loyers + possible * IMMEUBLE.potentielVide;
  const lots = n(f.nbLogements) + n(f.nbLocaux), travaux = n(f.travaux);
  if (!(revenu > 0)) return null;

  const part = clamp((lots - IMMEUBLE.lotsMin) / (IMMEUBLE.lotsPlein - IMMEUBLE.lotsMin), 0, 1);
  const plus = IMMEUBLE.supplement[f.secteur] ?? 0;
  const prime = PRIME_FINANCEMENT.central - (PRIME_FINANCEMENT.central - PRIME_FINANCEMENT.minimum) * part + plus;
  const prix = (p) => prixPourBudget(Math.max(0, revenu / (credit + p) - travaux));
  const central = prix(prime);
  if (!(central > 0)) return { impossible: true, revenu, travaux };

  const f2 = IMMEUBLE.fourchette + (possible > 0 || travaux > 0 ? IMMEUBLE.incertitude : 0);
  const surface = n(f.surface), ref = n(f.nbLocaux) > 0 ? REPERES.mixte : REPERES.logements;
  return {
    central, low: central * (1 - f2), high: Math.max(central, Math.min(central * (1 + f2), prix(PRIME_FINANCEMENT.minimum + plus))),
    loyers, possible, revenu, travaux, lots, prime,
    rendementActe: revenu / (acteEnMains(central) + travaux), rendement: revenu / central,
    m2: surface ? central / surface : null,
    repere: surface && f.commune === REPERES.commune ? { ...ref, low: ref.q1 * surface, high: ref.q3 * surface, mixte: ref === REPERES.mixte } : null,
  };
}

/* Qui peut être prioritaire lors de la vente de l'immeuble entier ? */
export function prioritesImmeuble({ nbLogements, nbLocaux }) {
  const r = [];
  if (n(nbLocaux) > 0) r.push({ statut: "non", titre: "Commerçants : pas de priorité", texte: "Le droit de préférence du locataire commercial ne joue pas quand l'immeuble est vendu en entier, même s'il ne comprend qu'un seul local commercial. La Cour de cassation l'a confirmé le 19 juin 2025 (n° 23-19.292)." });
  if (n(nbLogements) > 5) r.push({ statut: "oui", titre: "Logements : un choix à faire avec l'acheteur", texte: "Au-delà de cinq logements, soit l'acheteur s'engage à prolonger les baux d'habitation en cours pour six ans, soit les locataires sont prioritaires et doivent être informés avant la vente (loi du 31 décembre 1975, article 10-1)." });
  else if (n(nbLogements) > 0) r.push({ statut: "non", titre: "Logements : pas de priorité sur l'immeuble entier", texte: "Jusqu'à cinq logements, la vente en bloc n'ouvre pas de priorité aux locataires. Les baux se poursuivent avec le nouveau propriétaire. Ce serait différent si vous vendiez les appartements un par un." });
  r.push({ statut: "verifier", titre: "Commune : à interroger", texte: "Selon le secteur, la commune peut se porter acquéreur en priorité. Le notaire lui adresse une déclaration avant la vente." });
  return r;
}
