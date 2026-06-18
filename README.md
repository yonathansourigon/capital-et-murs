# Capital & murs

Plateforme d'investissement en immobilier d'entreprise (Rennes Métropole) :
estimation au rendement, arbitrage patrimonial, fiscalité de cession, dataroom,
comparables DVF et assistant d'expertise.

## Démarrage

```bash
npm install
cp .env.example .env        # renseigner VITE_DVF_WORKER_URL
npm run dev                 # http://localhost:5173
```

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | build Vite → `dist/` |
| `npm run build:ssg` | build + prerender SSG (Puppeteer) |
| `npm run preview` | prévisualise le build |

## Structure

```
src/
├── theme.js              tokens de design
├── lib/                  SOURCE UNIQUE : referentiel, config, estimation,
│                          arbitrage, fiscalite, dvf, format, seo, lead
├── store/dossier.jsx     dossier partagé (la valeur circule sans ressaisie)
├── pages/                Accueil, Estimer, Arbitrage, Fiscalite, Deposer,
│                          Investisseurs, Assistant, RendezVous
├── App.jsx               routeur + DossierProvider
└── main.jsx
netlify/functions/        assistant (proxy API Claude), lead (Brevo)
prerender.js              SSG post-build
```

## Principe

Une estimation produit une valeur (`estimation.central`) **verrouillée**, qui
alimente l'arbitrage et la fiscalité sans nouvelle saisie. Tout le référentiel
marché, les barèmes et la calibration vivent dans `src/lib/` : une correction
s'y propage partout.

## Déploiement (Netlify)

1. Variables d'environnement : `ANTHROPIC_API_KEY`, `BREVO_API_KEY`,
   `BREVO_LIST_ENTREPRISE`, `BREVO_LIST_RDV`, `VITE_DVF_WORKER_URL`.
2. Build configuré dans `netlify.toml` (build + prerender, fonctions, redirections).
3. Worker DVF : déployer `dvf-commercial-worker.js` sur la route `/commercial`.
4. GTM : remplacer `GTM-XXXXXXX` dans `index.html`, marquer `lead_email_soumis`
   et `rdv_pris` en conversions.

## Avertissement

Estimations, indices d'arbitrage et simulations fiscales sont **indicatifs**.
Un avis de valeur signé et la validation d'un notaire / expert-comptable
restent requis avant toute cession.
