# Baromètre et suivi trimestriel

## Publier une édition (janvier, avril, juillet, octobre, avant le 20)
1. Mettre à jour `src/data/credit.js` (Banque de France du trimestre écoulé) et `src/data/indices.js`. En avril et octobre, intégrer les nouvelles ventes DGFiP dans `outils/ventes-dgfip.csv`.
2. `npm run barometre -- 2027-T2` écrit `src/data/barometre/2027-T2.chiffres.js`. Ces chiffres sont ensuite figés. Ne jamais les saisir à la main.
3. Créer `2027-T2.js` sur le modèle du précédent (numéro suivant, trois phrases de lecture exactes au regard des chiffres) et le placer en tête de `index.js`.
4. `npm test`, aperçu, accord de Yonathan, puis mise en ligne. Les éditions précédentes gardent leur page.

## Suivi par e-mail
- Inscription sur le bilan (un local) ou le baromètre. Confirmation obligatoire par e-mail.
- `suivi-trimestriel` tourne chaque jour à 8 h UTC : il efface les inscriptions non confirmées après 7 jours et les abonnements de plus de 3 ans. Du 20 au 28 du premier mois du trimestre, il envoie un message par abonnement, 60 par jour au plus.
- Rien ne part si l'édition du trimestre n'est pas en ligne ou si le crédit du trimestre écoulé manque dans `credit.js` : une alerte est envoyée à NOTIFY_EMAIL.
- Stockage : Netlify Blobs, magasin `suivi` (Netlify, projet, Blobs). Effacer un enregistrement suffit à désinscrire une personne.
- L'historique garde la valeur et le crédit de chaque envoi, pour expliquer l'écart dans le message suivant.
