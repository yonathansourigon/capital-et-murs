/* ============================================================================
   src/lib/cession.js — Diagnostic de cession (source unique)
   Répond aux trois questions qu'une simple estimation laisse ouvertes :
   1. le loyer est-il au niveau du marché ?
   2. le locataire est-il prioritaire (C. com., art. L. 145-46-1) ?
   3. que faut-il régler avant de présenter l'actif ?
   Diagnostic indicatif : ne remplace ni la lecture du bail ni un conseil juridique.
   ========================================================================== */

/* ---- 1. Loyer en place / loyer de marché ---- */
export function analyseLoyer(bien, estim) {
  if (!bien.occupe || estim.mode !== "income" || !(+bien.loyerHTHC > 0) || !(estim.loyerMarche > 0)) return null;
  const ecart = +bien.loyerHTHC / estim.loyerMarche - 1;
  const base = { ecart, loyerMarche: estim.loyerMarche, valeurMarche: estim.loyerMarche / estim.tauxAjuste };
  if (ecart > 0.15) return { ...base, niveau: "haut", titre: "Loyer supérieur à la référence", texte: "Un investisseur averti craindra une baisse au renouvellement ou au départ du locataire. Attendez-vous à ce que ce point soit négocié." };
  if (ecart < -0.15) return { ...base, niveau: "bas", titre: "Loyer inférieur à la référence", texte: "Le bien recèle une réserve de valeur. Selon la date du bail, il peut être plus avantageux de traiter le renouvellement avant la cession." };
  return { ...base, niveau: "marche", titre: "Loyer cohérent avec la référence", texte: "C'est un argument de vente : le revenu paraît durable aux yeux d'un investisseur." };
}

/* ---- 2. Droit de préférence du locataire ---- */
const PROCEDURE = [
  ["Notifier l'offre au locataire", "Prix et conditions de la vente, sans y inclure d'honoraires de négociation, avec reproduction des quatre premiers alinéas de l'article L. 145-46-1."],
  ["Attendre sa réponse : un mois", "L'offre ne peut pas être rétractée pendant ce délai."],
  ["S'il accepte : deux mois pour signer", "Quatre mois s'il recourt à un prêt. Passé ce délai, son acceptation est sans effet."],
];

export function droitPreference(bien) {
  const r = (statut, titre, texte, procedure = null) => ({ statut, titre, texte, procedure });
  if (!bien.occupe) return r("non", "Sans objet", "Le local est vide : aucun locataire ne dispose d'un droit de préférence.");
  if (bien.cession === "famille") return r("non", "Locataire en principe non prioritaire", "La vente au conjoint, à un ascendant ou à un descendant est exclue du dispositif. Attention : cette exception vise des personnes physiques, pas une société civile constituée avec vos enfants.");
  if (bien.cession === "immeuble") return r("verifier", "Locataire en principe non prioritaire", "La vente de l'immeuble entier est exclue du dispositif, même s'il ne comprend qu'un seul local commercial (Cour de cassation, 19 juin 2025, n° 23-19.292). Faites confirmer par le notaire que la vente porte bien sur tout l'immeuble.");
  if (bien.cession === "plusieurs") return r("verifier", "Locataire en principe non prioritaire", "La cession unique de plusieurs locaux est exclue du dispositif. La composition exacte de l'ensemble vendu doit être vérifiée.");
  if (bien.bail === "derogatoire" || bien.bail === "sans_bail") return r("verifier", "À vérifier sur pièces", "Le dispositif vise les baux commerciaux. Un bail dérogatoire ou une convention précaire en est exclu, sauf s'il s'est transformé en bail commercial avec le temps.");
  if (bien.asset === "entrepot") return r("verifier", "Locataire en principe non prioritaire", "Les entrepôts et locaux à usage industriel sont exclus. C'est la destination prévue au bail qui compte, non l'activité exercée.");
  if (bien.asset === "bureaux") return r("verifier", "Locataire en principe non prioritaire", "Depuis la loi du 26 mai 2026, les locaux à usage exclusif de bureau sont expressément exclus du dispositif. Si le bail prévoit aussi un commerce ou un atelier, faites vérifier la situation par le notaire avant de vendre.");
  if (bien.asset === "activite") return r("verifier", "Situation à vérifier", "Pour ce type de bien, l'application du dispositif dépend de la destination prévue au bail. La prudence conseille de notifier le locataire.", PROCEDURE);
  return r("oui", "Votre locataire est prioritaire", "Avant toute vente à un tiers, l'offre doit lui être notifiée. À défaut, la vente encourt la nullité. Il ne peut pas négocier le prix : il accepte ou renonce.", PROCEDURE);
}

/* ---- 3. Points à régler avant commercialisation ---- */
export function pointsVigilance(bien, estim, loyer) {
  const p = [];
  const add = (titre, texte) => p.push({ titre, texte });
  if (estim.mode === "foncier") {
    add("Faire confirmer la constructibilité", "Un certificat d'urbanisme opérationnel donne une base de prix vérifiable aux acquéreurs.");
    return p;
  }
  if (!bien.occupe) add("Décider : relouer ou vendre libre", "Un bail signé avant la vente élargit le cercle des investisseurs. Vendre libre s'adresse plutôt aux utilisateurs.");
  else {
    if (bien.bail === "sans_bail") add("Formaliser l'occupation", "Sans bail écrit, l'investisseur ne peut ni chiffrer ni financer son revenu. C'est le premier point à régler.");
    if (bien.bail === "derogatoire") add("Sécuriser le bail", "Un bail précaire limite le financement bancaire de l'acquéreur. Étudiez la signature d'un bail commercial.");
    if (bien.bail !== "sans_bail" && (+bien.bailFerme || 0) < 3) add("Traiter l'échéance du bail", `Il reste ${+bien.bailFerme || 0} an(s) ferme(s). Un renouvellement ou un engagement écrit du locataire soutient directement le prix.`);
    if (bien.covenant === "fragile") add("Documenter la solidité du locataire", "Trois ans de quittancement sans incident et un dépôt de garantie à jour rassurent davantage qu'un argumentaire.");
    if (loyer?.niveau === "bas") add("Calculer la marge de revalorisation", "Faites vérifier l'indexation et les conditions de déplafonnement avant de fixer le prix.");
    if (bien.charges === "bailleur") add("Chiffrer les charges non récupérables", "L'acquéreur raisonne en revenu net : présentez le montant exact sur trois ans.");
  }
  if (bien.vetuste === "vieillissant" || bien.vetuste === "obsolete") add("Faire chiffrer les travaux", "Un devis évite que l'acquéreur retienne l'hypothèse la plus défavorable.");
  if (bien.risques !== "aucun") add("Anticiper l'état des risques", "Réunissez les diagnostics et, le cas échéant, l'étude de pollution avant la première visite.");
  add("Réunir le dossier de vente", "Bail et avenants, quittancements, taxe foncière, diagnostics et règlement de copropriété. Un dossier complet raccourcit la négociation.");
  return p;
}
