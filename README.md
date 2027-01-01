# Capital & murs

Bilan de cession et vente de murs commerciaux et d'immeubles à Rennes Métropole : valeur au
rendement, niveau du loyer, droit de préférence du locataire, produit net.

## Avant la mise en ligne

1. **`src/lib/identite.js`** : mentions complètes (directeur de la publication, barème
   et médiateur confirmés le 19/12/2026). À mettre à jour si rivedroite.immo change.
2. **Netlify → Environment variables** : `BREVO_API_KEY`, `BREVO_LIST_ENTREPRISE`,
   `BREVO_LIST_RDV`, `NOTIFY_EMAIL`, `SENDER_EMAIL` (expéditeur validé dans Brevo),
   `ANTHROPIC_API_KEY`. Facultatif : `VITE_GTM_ID`.
3. **Brevo → attributs de contact** : créer `TYPE_LEAD`, `SOURCE`, `REF_COURRIER`,
   `ADRESSE`, `ACTIF`, `COMMUNE`, `SURFACE`, `LOYER`, `VALEUR` pour les retrouver
   dans la fiche. L'e-mail d'alerte contient tout, même sans ces attributs.
4. **Domaine** : capitaletmurs.fr reste à réserver, puis à relier à Netlify. Remplacer ensuite `site` dans `src/lib/identite.js`. Ne pas diffuser les adresses en capitaletmurs.fr ci-dessous avant.
5. Envoyer une demande réelle depuis chaque formulaire et vérifier la réception.

## Liens à placer dans les courriers

`https://capitaletmurs.fr/estimer?ref=A123&type=murs&commune=35238&secteur=centre&surface=95&loyer=24000`

Le parcours est prérempli et la référence `A123` revient dans l'alerte. Tous les
paramètres sont facultatifs. Ne jamais y mettre de nom ni d'adresse.

Diagnostic de bail (dépôt du document et lecture par IA, ou saisie) :
`https://capitaletmurs.fr/diagnostic-bail?ref=A123`

Immeuble entier :
`https://capitaletmurs.fr/immeuble?ref=A123&secteur=centre&logements=4&loyerlogements=24000&locaux=2&loyerlocaux=25000&surface=325`

## Caler l'estimation

Copier `outils/references-modele.csv` en `prive/references.csv` (dossier jamais
envoyé sur GitHub), y saisir vos ventes et loyers réels, puis `npm run calage`.
L'outil affiche les écarts et suggère les taux et l'effet de surface à régler dans
`src/lib/config.js` et `src/lib/referentiel.js`. L'effet de surface des murs
est calé sur 36 loyers affichés à Rennes en décembre 2026. Actualiser aussi `src/data/marche.js` chaque trimestre, et surtout `src/data/credit.js` : le taux
de crédit fixe le rendement plancher acte en mains (crédit + 2,5 points pour un actif ordinaire, jusqu'à + 2 points pour les meilleurs)
et fait évoluer toutes les estimations (`SENSIBILITE_CREDIT` dans `src/lib/config.js`).

Chaque trimestre aussi : ajouter les nouveaux indices ILC et ILAT dans
`src/data/indices.js`, utilisés par le diagnostic de bail.

Après modification de `worker/dvf-commercial-worker.js`, redéployer le Worker
Cloudflare `capitaletmurs-dvf`.

## Ajouter une vente réalisée

Compléter `src/data/ventes.js` (ventes signées uniquement). À partir de trois ventes,
la page « Ventes réalisées » entre automatiquement dans le menu : ajouter alors
`/ventes` à `public/sitemap.xml`.

## Publier un actif

Ajouter une fiche dans `src/data/actifs.js` (modèle en tête de fichier), uniquement
pour un actif sous mandat écrit.

## Démarrage

```bash
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | build Vite → `dist/` |
| `npm run build:ssg` | build + prerender SSG (Puppeteer) |
| `npm run preview` | prévisualise le build |
| `npm test` | vérifie calculs, diagnostic et formulaires |

## Structure

```
src/
├── theme.js, global.css  tokens et styles
├── components/           mise en page, champs, formulaire de contact unique
├── data/actifs.js        actifs publiés (sous mandat uniquement)
├── lib/                  SOURCE UNIQUE : referentiel, config, estimation,
│                          cession, arbitrage, fiscalite, dvf, identite, format,
│                          seo, lead, tracking
├── store/dossier.jsx     dossier partagé (la valeur circule sans ressaisie)
├── pages/                Accueil, Estimer, Bilan, Arbitrage, Fiscalite, Deposer,
│                          Investisseurs (Acheter), Immeuble, LocalVide, DiagnosticBail, Ventes, Simulateur,
│                          Assistant, RendezVous, Legal
├── App.jsx               routeur + DossierProvider
└── main.jsx
netlify/functions/        assistant (proxy API Claude), bail (lecture d'un bail par IA), lead (Brevo)
prerender.js              SSG post-build
```

## Principe

Une estimation produit une valeur (`estimation.central`) **verrouillée**, qui
alimente l'arbitrage et la fiscalité sans nouvelle saisie. Tout le référentiel
marché, les barèmes et la calibration vivent dans `src/lib/` : une correction
s'y propage partout.

## Déploiement (Netlify)

1. Variables d'environnement : `ANTHROPIC_API_KEY`, `BREVO_API_KEY`,
   `BREVO_LIST_ENTREPRISE`, `BREVO_LIST_RDV`.
2. Build configuré dans `netlify.toml` (build + prerender, fonctions, redirections).
3. Worker DVF : déployer `dvf-commercial-worker.js` sur la route `/commercial`.
4. GTM : renseigner `VITE_GTM_ID` ; chargé uniquement après consentement.

## Avertissement

Estimations, indices d'arbitrage et simulations fiscales sont **indicatifs**.
Un avis de valeur signé et la validation d'un notaire / expert-comptable
restent requis avant toute cession.
