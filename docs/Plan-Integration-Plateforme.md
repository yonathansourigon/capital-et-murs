# Plan d'intégration — Plateforme Capital & murs
### Consolidation des modules dans une application React/Vite unique
*Document d'architecture · workflow patches Terminal · déploiement Netlify + Cloudflare*

---

## Principe directeur

Aujourd'hui, chaque module est autonome et **redéfinit ses propres données** (référentiel marché, config d'arbitrage, barèmes fiscaux). Le risque : une correction de taux dans l'estimation n'est pas répercutée dans l'arbitrage. La consolidation repose sur deux décisions structurantes :

1. **Source unique de vérité** — le référentiel marché, la config d'arbitrage et les barèmes fiscaux vivent dans `src/lib/`, importés partout. On ne duplique plus rien.
2. **Un dossier qui circule** — une estimation produit une valeur qui alimente le net vendeur, l'arbitrage et la fiscalité **sans ressaisie**, via un contexte React partagé.

> Recommandation suivie : dépôt et domaine **dédiés** (`capital-et-murs`, domaine `capitaletmurs.fr`), distincts de maisonavendre.bzh. L'audience (investisseurs) et la marque diffèrent ; la stack proven (Vite/Netlify/SSG) est clonée à l'identique.

---

## 1. Architecture cible

```
src/
├── theme.js                 # tokens C{}, polices DM Sans/Serif/Mono, primitives de style
├── lib/
│   ├── referentiel.js       # ASSETS, SECTEURS, ETATS, EMPLACEMENT, COVENANT,
│   │                         #   BAIL, VETUSTE, CHARGES, RISQUES, COMMUNES (audité)
│   ├── config.js            # ARBITRAGE_CONFIG (sortie console de calibration),
│   │                         #   barèmes fiscaux, paramètres de valorisation
│   ├── format.js            # fmtE, fmtPct, fmtBps, fmtNum
│   ├── estimation.js        # estimate(bien)  → valeur + décomposition du taux
│   ├── arbitrage.js         # computeArbitrage(bien, situation, estim, config)
│   ├── fiscalite.js         # abattementsIR, surtaxe, calcIR / calcIS / calcExploitant
│   └── dvf.js               # fetchDvf(asset, secteur, commune) → client Worker
├── store/
│   └── dossier.jsx          # DossierProvider + useDossier (état partagé + sessionStorage)
├── components/
│   ├── ui.jsx               # Field, Btn, Pill, Row, Gauge, MethodCard…
│   └── Header.jsx, Footer.jsx
├── pages/
│   ├── Accueil.jsx
│   ├── Estimer.jsx          # écrit bien + estimation dans le dossier
│   ├── Arbitrage.jsx        # lit bien + estimation.central (verrouillé)
│   ├── Fiscalite.jsx        # lit estimation.central comme prix de cession
│   ├── Deposer.jsx          # pré-rempli depuis le dossier + dataroom
│   ├── Investisseurs.jsx
│   ├── Assistant.jsx        # API Claude
│   └── RendezVous.jsx
├── App.jsx                  # Router 6 + DossierProvider
└── main.jsx
prerender.js                 # routes publiques pour le SSG
netlify/functions/           # capture lead → Brevo/Resend (réutilise tes patterns)
```

---

## 2. Le dossier qui circule (cœur de la consolidation)

`store/dossier.jsx` expose un contexte unique. Trois blocs, une seule valeur de référence : `estimation.central`.

```js
const initial = {
  bien:       { asset, secteur, emplacement, surface, etat, occupe,
                loyerHTHC, charges, covenant, bail, bailFerme, vetuste, risques, commune },
  estimation: null,   // { central, low, high, tauxAjuste, valRevenu, valComp,
                       //   rendementImplicite, adj[], dvf } — produit par estimate()
  situation:  { regime, prixAchat, annees, crd, amort, capex, remploi, frais, travaux },
};
```

**Flux :**

```
/estimer    saisit `bien` → estimate(bien) → stocke `estimation`
   │
   ├─► /arbitrage   lit bien + estimation.central (VERROUILLÉ) ; demande `situation`
   │                 → computeArbitrage → indice + verdict
   │
   ├─► /fiscalite   lit estimation.central comme prix de cession + `situation`
   │                 → calcIR / calcIS / calcExploitant → produit net
   │
   └─► /deposer     pré-remplit l'annonce + la dataroom depuis `bien` + `estimation`
```

`useDossier()` hydrate depuis `sessionStorage` au montage et y resync à chaque mise à jour — la valeur survit à un changement de page sans back-end. Aucune ressaisie : le cédant estime une fois.

---

## 3. Carte d'extraction (artefact → fichiers cibles)

| Artefact livré | Destination dans le dépôt |
|---|---|
| `EstimationEntreprise-v3` | logique → `lib/estimation.js` + `lib/referentiel.js` ; UI → `pages/Estimer.jsx` |
| `ModuleArbitrage-v4` | logique → `lib/arbitrage.js` ; config → `lib/config.js` ; UI → `pages/Arbitrage.jsx` |
| `SimulateurFiscalCession-v2` | logique → `lib/fiscalite.js` ; UI → `pages/Fiscalite.jsx` |
| `EstimationDVF` | client → `lib/dvf.js` ; intégré à `lib/estimation.js` (comparaison pondérée) |
| `dvf-commercial-worker.js` | route `/commercial` du Worker `dvf-proxy` |
| `CalibrationConsole` | outil interne hors-app ; sa sortie alimente `ARBITRAGE_CONFIG` dans `config.js` |
| `PlateformeEntreprise-v2` | coquille, navigation, Accueil, Investisseurs, Assistant, RDV, dataroom |

Les valeurs **auditées** (taux/loyers/prix corrigés) deviennent la version unique dans `referentiel.js`.

---

## 4. Séquence de déploiement (workflow patches)

Chaque phase = un lot de patches Python heredoc depuis le dépôt, build, `git push`, déploiement Netlify auto.

**Phase 0 — Socle.** Cloner le template Vite proven, poser `theme.js`, puis `lib/referentiel.js`, `lib/config.js`, `lib/format.js`. Aucune UI : on valide d'abord la source unique.

**Phase 1 — Estimation + dossier.** `lib/estimation.js` + `lib/dvf.js`, `store/dossier.jsx`, `pages/Estimer.jsx`. À l'issue : une estimation est calculée et **persistée** dans le dossier.

**Phase 2 — Chaînage de la valeur.** `lib/arbitrage.js`, `lib/fiscalite.js`, `pages/Arbitrage.jsx`, `pages/Fiscalite.jsx`. Test clé : estimer un actif, naviguer vers Arbitrage puis Fiscalité — la valeur circule, verrouillée, sans ressaisie.

**Phase 3 — Conversion.** `pages/Deposer.jsx` (+ dataroom), `Investisseurs.jsx`, `Assistant.jsx`, `RendezVous.jsx`. Branchement capture lead.

**Phase 4 — DVF en production.** Déployer le Worker sur `/commercial`, basculer `lib/dvf.js` sur l'URL réelle, vérifier les codes INSEE, caler `drift`.

**Phase 5 — SEO, tracking, mise en ligne.** `prerender.js` (routes publiques), GTM/GA4, fonctions Netlify Brevo/Resend, conversions, domaine.

---

## 5. Capture lead & CRM (réutilisation de tes patterns)

- **Événements** : `lead_email_soumis` (mandat investisseur, net vendeur révélé) et `rdv_pris` poussés au `dataLayer` GTM, en conversions principales — comme sur maisonavendre.bzh.
- **Brevo** : nouvelle liste dédiée entreprise (env `BREVO_LIST_ENTREPRISE`) via fonction Netlify, séquence de nurturing adaptée aux investisseurs (pédagogie rendement, off-market, arbitrage).
- **Passerelle rentable.bzh** : le CTA « réemploi du capital » de l'arbitrage et les opportunités investisseurs pointent vers ta place de marché — l'arbitrage alimente le sourcing.

---

## 6. Variables d'environnement

| Variable | Usage |
|---|---|
| (aucune) | ventes réelles intégrées au site : src/data/dvf.js, produit par outils/genere-dvf.py |
| `BREVO_API_KEY`, `BREVO_LIST_ENTREPRISE` | capture lead investisseurs/cédants |
| `RESEND_API_KEY` | e-mails transactionnels (confirmations RDV, rapport) |
| `ANTHROPIC_API_KEY` | assistant IA (via fonction Netlify proxy, jamais côté client en prod) |

> Note sécurité : en production, l'appel à l'API Claude passe par une **fonction Netlify** qui détient la clé, et non par le navigateur. L'aperçu artefact utilise l'appel direct ; à proxifier lors de la Phase 3.

---

## 7. Prochain livrable concret

Je peux générer dès maintenant le **socle Phase 0 + Phase 1** prêt à patcher : `theme.js`, `lib/referentiel.js`, `lib/config.js`, `lib/format.js`, `lib/estimation.js`, `lib/dvf.js`, `store/dossier.jsx` et `pages/Estimer.jsx` — c'est-à-dire la source unique de vérité et le premier maillon du dossier qui circule.
