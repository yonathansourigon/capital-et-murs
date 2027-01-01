# Rubrique Actualités

Un article = un fichier `src/data/actualites/AAAA-MM-JJ-sujet.js`, importé et placé en tête de liste dans `index.js`. La page, le plan du site, `llms.txt` et les données structurées suivent automatiquement. `npm test` bloque un article incomplet.

## Règles
1. **Vérifier chaque chiffre, date et règle sur sa source d'origine** (Insee, Banque de France, BCE, Légifrance, Cour de cassation, Service Public, DGFiP). Un article de presse aide à trouver l'information, il ne suffit pas. Un fait non vérifié n'est pas publié.
2. Lire la décision de justice elle-même. Donner la formation, la date et le numéro de pourvoi, dire ce qu'elle ne tranche pas, ne pas nommer les parties.
3. Refaire chaque calcul par un script.
4. Écrire avec ses propres mots : pas de phrase reprise d'une source.
5. Un sujet par article, utile à un propriétaire ou à un investisseur, avec un exemple chiffré. Ne pas refaire un sujet déjà traité : mettre l'article à jour (`miseAJour: "AAAA-MM-JJ"`).
6. Rester simple : phrases courtes, pas de jargon non expliqué, pas de promesse ni de conseil personnalisé.

## Référencement (SEO et GEO)
- `titreSeo` : 60 caractères au plus, avec les mots recherchés. `description` : 90 à 160 caractères, avec le fait principal.
- `essentiel` : trois phrases qui se comprennent seules, chiffres et dates compris. Ce sont celles que reprennent les moteurs et les assistants.
- Sous-titres explicites, un tableau quand il y a des chiffres, deux questions fréquentes au moins, un lien interne au moins, deux sources au moins.

## Champs
`slug, date, miseAJour?, rubrique, titre, titreSeo, description, essentiel[], corps[{ h2, p[], liste?, tableau?{ tetes, lignes }, apres? }], faq[[question, réponse]], action{ to, texte }, sources[[intitulé, adresse]]`. Lien interne dans un texte : `[libellé](/page)`.
