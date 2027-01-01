import { EDITIONS } from "../src/data/barometre";
import { nettoyerBien, valeurDuJour } from "../src/lib/suivi";
import { arreter, confirmer, donneesAJour, inscrire, messageTrimestre, passage, periodeEnvoi } from "../netlify/outils/suivi";
import { traiter } from "../netlify/functions/suivi";
import { ACTUALITES, RUBRIQUES } from "../src/data/actualites";
import { INDICES as INDICES_ACTU } from "../src/data/indices";
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { estimate } from "../src/lib/estimation";
import { calcIR, calcIS, produitNet, abattementsIR } from "../src/lib/fiscalite";
import { analyseLoyer, droitPreference, pointsVigilance } from "../src/lib/cession";
import { fetchDvf } from "../src/lib/dvf";
import { ASSETS, BAIL, CESSION, COVENANT, DEFAULT_BIEN, DEFAULT_SITUATION, EMPLACEMENT, SECTEURS } from "../src/lib/referentiel";
import { acteEnMains, honorairesTTC, prixPourBudget } from "../src/lib/acquisition";
import { PRIME_FINANCEMENT, SENSIBILITE_CREDIT } from "../src/lib/config";
import { CREDIT_ACTUEL, CREDIT_CALAGE, SERIE, VENTES_CALAGE, creditAnnee, creditSelonDuree } from "../src/data/credit";
import { estimerImmeuble, prioritesImmeuble } from "../src/lib/immeuble";
import { VENTES_LOCAUX, ventesComparables } from "../src/data/locaux";
import { dvfLocal } from "../src/lib/dvf";
import { handler as lead, telE164, bilanEmail } from "../netlify/functions/lead";
import { handler as assistant, nettoyer } from "../netlify/functions/assistant";

const bien = (p) => ({ ...DEFAULT_BIEN, surface: 95, loyerHTHC: 24000, ...p });
const proche = (a, b, t = 1) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);

test("estimation : 90 % rendement, 10 % comparaison, sans DVF", () => {
  const formule = (l) => (l / 0.075) * 0.9 + 95 * 3250 * effetSurface("murs", 95) * 0.1, C = SENSIBILITE_CREDIT.creditCalage;
  proche(estimate(bien({ loyerHTHC: 36000 }), null, C).central, formule(36000));
  const r = estimate(bien(), null, C);
  proche(r.central, formule(24000));
  assert.equal(r.wDvf, 0);
});
test("ventes réelles absentes : null, jamais de données inventées", async () => assert.equal(await fetchDvf("99999", { surface: 60 }), null));
test("plus-value : calcul de contrôle posé à la main", () => {
  const r = calcIR({ prixVente: 399700, prixAchat: 220000, annees: 12 });
  proche(r.base, 399700 - 220000 - 16500 - 33000);
  proche(r.impot, 130200 * 0.58 * 0.19 + 130200 * (1 - 7 * 0.0165) * 0.172 + 130200 * 0.58 * 0.02);
});
test("plus-value : exonérations à 22 et 30 ans", () => {
  proche(abattementsIR(22).abIR, 1, 1e-9); proche(abattementsIR(30).abPS, 1, 1e-9); proche(abattementsIR(22).abPS, 0.28, 1e-9);
  assert.equal(abattementsIR(5).abIR, 0);
  proche(calcIR({ prixVente: 5e5, prixAchat: 1e5, annees: 30 }).impot, 0);
});
test("forfait travaux : seulement après 5 ans et pour du bâti", () => {
  assert.equal(calcIR({ prixVente: 2e5, prixAchat: 1e5, annees: 5 }).travauxRetenus, 0);
  assert.equal(calcIR({ prixVente: 2e5, prixAchat: 1e5, annees: 9, bati: false }).travauxRetenus, 0);
  assert.equal(calcIR({ prixVente: 2e5, prixAchat: 1e5, annees: 9, travaux: 30000 }).travauxRetenus, 30000);
});
test("IS puis dividendes à 31,4 %", () => {
  const r = calcIS({ prixVente: 300000, prixAchat: 200000, amort: 50000 });
  const is = 42500 * 0.15 + (150000 - 42500) * 0.25;
  proche(r.is, is); proche(r.pfu, (150000 - is) * 0.314);
});
test("produit net : rien sans prix d'acquisition", () => {
  assert.equal(produitNet(DEFAULT_SITUATION, 400000), null);
  const r = produitNet({ ...DEFAULT_SITUATION, prixAchat: 220000, crd: 40000 }, 399700);
  proche(r.produit, r.net - 40800);
});
test("loyer : seuils de 15 %", () => {
  const n = (l) => { const b = bien({ loyerHTHC: l }); return analyseLoyer(b, estimate(b)).niveau; };
  assert.equal(n(23750), "marche"); assert.equal(n(30000), "haut"); assert.equal(n(18000), "bas");
});
test("droit de préférence : cas principaux", () => {
  assert.equal(droitPreference(bien()).statut, "oui");
  assert.equal(droitPreference(bien({ occupe: false })).statut, "non");
  assert.equal(droitPreference(bien({ cession: "famille" })).statut, "non");
  assert.equal(droitPreference(bien({ cession: "immeuble" })).statut, "verifier");
  assert.equal(droitPreference(bien({ bail: "derogatoire" })).statut, "verifier");
  assert.equal(droitPreference(bien({ asset: "bureaux" })).statut, "verifier");
});
test("toutes les combinaisons produisent un bilan valide", () => {
  for (const asset of Object.keys(ASSETS)) for (const occupe of [true, false]) for (const bail of Object.keys(BAIL)) for (const cession of Object.keys(CESSION)) {
    const b = bien({ asset, occupe, bail, cession }), r = estimate(b);
    assert.ok(r.central > 0 && r.low < r.high); assert.ok(pointsVigilance(b, r, analyseLoyer(b, r)).length); assert.ok(droitPreference(b).titre);
  }
});
test("téléphone : format international", () => {
  assert.equal(telE164("06 12 34 56 78"), "+33612345678"); assert.equal(telE164("0033612345678"), "+33612345678"); assert.equal(telE164("12"), "");
});

const post = (o) => ({ httpMethod: "POST", body: JSON.stringify(o) });
async function avec(fetchMock, f) { const o = globalThis.fetch, e = console.error; globalThis.fetch = fetchMock; console.error = () => {}; try { return await f(); } finally { globalThis.fetch = o; console.error = e; } }

test("formulaire : succès, alerte complète et HTML neutralisé", async () => {
  process.env.NOTIFY_EMAIL = "a@x.fr"; process.env.SENDER_EMAIL = "b@x.fr"; process.env.BREVO_LIST_ENTREPRISE = "12";
  const appels = [];
  const r = await avec(async (u, o) => { appels.push([u, JSON.parse(o.body)]); return new Response("{}", { status: 201 }); },
    () => lead(post({ type: "bilan", email: "c@d.fr", nom: "<b>Z</b>", tel: "0612345678", ref: "A12", payload: { ADRESSE: "1 rue X" } })));
  assert.equal(r.statusCode, 200); assert.equal(appels.length, 2);
  const mail = appels.find(([u]) => u.includes("smtp"))[1], ct = appels.find(([u]) => u.includes("contacts"))[1];
  assert.ok(mail.htmlContent.includes("&lt;b&gt;Z") && mail.htmlContent.includes("1 rue X") && mail.htmlContent.includes("A12"));
  assert.equal(ct.attributes.SMS, "+33612345678"); assert.deepEqual(ct.listIds, [12]);
});
test("formulaire : panne signalée, jamais de faux succès", async () => {
  const r = await avec(async () => new Response("{}", { status: 500 }), () => lead(post({ type: "rdv", email: "c@d.fr" })));
  assert.equal(r.statusCode, 502);
  assert.equal((await lead(post({ email: "nul" }))).statusCode, 400);
});
test("assistant : entrées bornées, commence par le visiteur", async () => {
  const m = nettoyer([{ role: "assistant", content: "Bonjour" }, { role: "user", content: "x".repeat(9000) }, { role: "system", content: "non" }]);
  assert.equal(m.length, 1); assert.equal(m[0].content.length, 2000);
  assert.equal((await assistant(post({ messages: [] }))).statusCode, 400);
});

// ---- Surface, DVF, notation, investissement ----
import { effetSurface } from "../src/lib/estimation";
import { capitalRestant, mensualite, simuler, tri } from "../src/lib/investissement";
import { noterActif } from "../src/lib/notation";
import worker from "../worker/dvf-commercial-worker";

test("surface : le loyer au m² décroît, et vaut 1 à 100 m²", () => {
  assert.equal(effetSurface("murs", 100), 1);
  assert.ok(effetSurface("murs", 30) > 1.15 && effetSurface("murs", 600) < 0.8);
  assert.equal(effetSurface("immeuble", 600), 1);
  // Médianes relevées à Rennes (déc. 2026) : 40-60 m² 351 €, 60-120 m² 267 €, 120-600 m² 150 €
  for (const [s, m] of [[50, 351], [80, 267], [243, 150]]) { const l = 250 * effetSurface("murs", s); assert.ok(Math.abs(l / m - 1) < 0.25, `${s} m² : ${l}`); }
});
test("DVF : une médiane aberrante est écartée, une médiane proche compte", () => {
  const d = (m) => ({ confiance: "elevee", prixM2: { median: m } });
  const loin = estimate(bien({ surface: 100 }), d(1700)), pres = estimate(bien({ surface: 100 }), d(3500));
  assert.equal(loin.wDvf, 0); assert.ok(loin.dvfEcartee); proche(loin.central, estimate(bien({ surface: 100 })).central);
  proche(pres.wDvf, 0.8, 1e-9); assert.ok(pres.marge < loin.marge);
});
test("crédit : mensualité et capital restant connus", () => {
  proche(mensualite(200000, 0.038, 15), 1459.4, 0.5); // 200 000 € à 3,8 % sur 15 ans
  proche(capitalRestant(200000, 0.038, 15, 15), 0, 0.01); proche(capitalRestant(120000, 0, 10, 5), 60000, 0.01);
  let c = 200000; const m = mensualite(200000, 0.038, 15); for (let i = 0; i < 60; i++) c = c * (1 + 0.038 / 12) - m;
  proche(capitalRestant(200000, 0.038, 15, 5), c, 0.01);
});
test("TRI : cas exacts", () => {
  proche(tri([-100, 10, 10, 110]), 0.1, 1e-9); proche(tri([-100, 0, 121]), 0.1, 1e-9); assert.equal(tri([-100, -5, -5]), null);
});
test("simulation : sans frais ni crédit ni indexation, le TRI égale le rendement net", () => {
  const p = { prix: 100000, frais: 0, loyer: 7000, charges: 1000, vacance: 0, indexation: 0, apport: 100000, taux: 0.04, duree: 15 };
  simuler(p).horizons.forEach((h) => { proche(h.triProjet, 0.06, 1e-6); proche(h.triPropres, 0.06, 1e-6); proche(h.revente, 100000, 0.01); });
  const bon = simuler({ ...p, apport: 30000, taux: 0.03 }), mauvais = simuler({ ...p, apport: 30000, taux: 0.08 });
  assert.ok(bon.horizons[1].triPropres > 0.06 && mauvais.horizons[1].triPropres < 0.06);
});
test("notation : bornée, et rendement non noté sans prix", () => {
  const a = { type: "murs", emplacement: "n1", etat: "neuf", vetuste: "recent", risques: "pollution", covenant: "institutionnel", bail: "ferme_long", bailFerme: 9 };
  assert.ok(!noterActif(a).notes.some((n) => n.cle === "rendement"));
  noterActif({ ...a, prix: 100000, loyer: 20000 }).notes.forEach((n) => assert.ok(n.note >= 1 && n.note <= 5));
  assert.ok(!noterActif({ type: "entrepot", emplacement: "n1" }).notes.some((n) => n.cle === "emplacement"));
});
test("Worker DVF : doublons, ventes mixtes et surfaces comparables", async () => {
  const T = "Local industriel. commercial ou assimilé";
  const tete = "id_mutation,date_mutation,numero_disposition,nature_mutation,valeur_fonciere,code_commune,id_parcelle,lot1_numero,type_local,surface_reelle_bati,longitude,latitude";
  const l = (id, v, s, t = T, parc = "P1") => `${id},2024-05-02,000001,Vente,${v},35238,${parc},1,${t},${s},-1.67,48.11`;
  const lignes = [l("A", 200000, 100), l("A", 200000, 100), l("B", 500000, 100), l("B", 500000, 70, "Appartement", "P2")];
  for (let i = 0; i < 5; i++) lignes.push(l("C" + i, 300000, 100));
  lignes.push(l("D", 900000, 900));
  const csv = [tete, ...lignes].join("\n");
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  const r = await avec(async (u) => String(u).includes("/2024/") ? new Response(csv) : new Response("", { status: 404 }),
    async () => (await worker.fetch(new Request("https://x.dev/commercial?codes=35238&smin=50&smax=200"))).json());
  assert.equal(r.bande, true); assert.equal(r.echantillon.brut, 6); // A + 5 C ; B mixte et D trop grand écartés
  assert.ok(r.comparables.some((c) => c.prixM2 === 2000), "doublon de A compté une seule fois");
  assert.ok(!r.comparables.some((c) => c.valeur === 500000));
});

test("calage : annonces et ventes rennaises, écart moyen sous 10 %", () => {
  const refs = [
    [{ surface: 20, loyerHTHC: 8914 }, 130000], [{ surface: 40, loyerHTHC: 15700 }, 210000], [{ surface: 34, loyerHTHC: 9500 }, 120000],
    [{ surface: 220, loyerHTHC: 29000, covenant: "national" }, 390000],
    [{ surface: 890, loyerHTHC: 99000, secteur: "secondaire", commune: "35051", cession: "plusieurs" }, 1325000 / 1.054],
  ].map(([b, p]) => estimate(bien(b)).central / p - 1);
  console.log("ecarts", refs.map((x) => Math.round(x * 100) + " %").join(" "));
  assert.ok(Math.abs(refs.reduce((a, b) => a + b) / refs.length) < 0.10); refs.forEach((e) => assert.ok(Math.abs(e) < 0.25));
});

test("règle : rendement toujours supérieur au crédit de 2 à 2,5 points, acte en mains", () => {
  const C = PRIME_FINANCEMENT.credit; let n = 0, plancher = 0;
  for (const asset of Object.keys(ASSETS).filter((k) => ASSETS[k].income)) for (const secteur of Object.keys(SECTEURS)) for (const emplacement of Object.keys(EMPLACEMENT))
    for (const covenant of Object.keys(COVENANT)) for (const bail of Object.keys(BAIL)) for (const bailFerme of [0, 4, 12]) for (const surface of [20, 100, 900]) for (const loyerHTHC of [4000, 30000, 200000])
      for (const dvf of [null, { confiance: "elevee", prixM2: { median: 6000 } }]) {
        const r = estimate(bien({ asset, secteur, emplacement, covenant, bail, bailFerme, surface, loyerHTHC, charges: "net", vetuste: "recent", etat: "neuf" }), dvf);
        assert.ok(loyerHTHC / acteEnMains(r.central) >= C + r.primeExigee - 1e-9 && r.primeExigee >= 0.02 - 1e-9 && r.primeExigee <= 0.025 + 1e-9 && loyerHTHC / acteEnMains(r.high) >= C + 0.02 - 1e-9 && r.tauxAjuste >= C + r.primeExigee - 1e-9 && r.low < r.central && r.central <= r.high);
        n++; if (r.adj.some((x) => x.label.startsWith("plancher"))) plancher++;
      }
  console.log("combinaisons", n, "plancher actif", plancher);
});

test("les estimations suivent le taux de crédit, sans jamais passer sous l'écart exigé", () => {
  for (const occupe of [true, false]) for (const secteur of Object.keys(SECTEURS)) for (const emplacement of Object.keys(EMPLACEMENT)) {
    const b = bien({ asset: "murs", occupe, secteur, emplacement, surface: 80, loyerHTHC: 20000 });
    const v = [0.02, 0.03, PRIME_FINANCEMENT.credit, 0.05, 0.06].map((c) => {
      const r = estimate(b, null, c);
      assert.ok(r.tauxAjuste >= c + r.primeExigee - 1e-9);
      if (occupe) assert.ok(20000 / acteEnMains(r.central) >= c + r.primeExigee - 1e-9);
      return r.central;
    });
    for (let i = 1; i < v.length; i++) assert.ok(v[i] < v[i - 1]);
    assert.equal(estimate(b).central, v[2]);
  }
});

test("acte en mains : frais d'acte et honoraires du barème, réciproque exacte", () => {
  assert.equal(Math.round(honorairesTTC(100000)), 10800);
  assert.equal(Math.round(acteEnMains(400000)), 456400); // 7,5 % + 6,6 %
  for (let t = 20000; t < 3e6; t += 3777) {
    const p = prixPourBudget(t);
    for (const k of [1, 0.999, 0.97, 0.8]) assert.ok(acteEnMains(p * k) <= t + 1e-6);
    assert.ok(prixPourBudget(t + 1) > p);
  }
});

test("marge exigée : 2,5 points pour un actif ordinaire, 2 pour les meilleurs, progressive entre les deux", () => {
  const m = (x) => estimate(bien({ asset: "murs", secteur: "centre", surface: 80, loyerHTHC: 30000, emplacement: "n2", covenant: "bon_indep", bail: "classique", bailFerme: 3, charges: "standard", vetuste: "standard", risques: "aucun", ...x }));
  const ordinaire = m({}), moyen = m({ emplacement: "n1bis", covenant: "national" }), n1 = m({ emplacement: "n1" }), meilleur = m({ emplacement: "n1", covenant: "national" });
  proche(ordinaire.primeExigee, 0.025, 1e-9); proche(moyen.primeExigee, 0.0225, 1e-9); proche(meilleur.primeExigee, 0.02, 1e-9);
  assert.ok(ordinaire.central < moyen.central && moyen.central < n1.central && n1.central < meilleur.central);
  proche(m({ emplacement: "n1", covenant: "national", risques: "pollution" }).primeExigee, 0.0245, 1e-9); // un défaut annule l'avantage
  proche(m({ covenant: "fragile" }).primeExigee, 0.025, 1e-9);
});

test("immeuble entier : annonce rennaise retrouvée, marge de 2 à 2,5 points, travaux et lots vides", () => {
  const C = PRIME_FINANCEMENT.credit, i = (x) => estimerImmeuble({ commune: "35238", secteur: "centre", nbLogements: 4, loyerLogements: 24352, nbLocaux: 2, loyerLocaux: 24648, surface: 325, ...x });
  const a = i({}), taux = (c) => estimerImmeuble({ commune: "35238", secteur: "centre", nbLogements: 4, loyerLogements: 24352, nbLocaux: 2, loyerLocaux: 24648, surface: 325 }, c), o = taux(0.038); // annonce retrouvée avec un crédit à 3,8 % : 49 000 € de loyers, 786 000 € honoraires inclus
  assert.ok(Math.abs((o.central + honorairesTTC(o.central)) / 786000 - 1) < 0.02 && taux(0.041).central < o.central);
  for (const l of [1, 2, 3, 4, 8, 20]) for (const v of [0, 60]) for (const t of [0, 50000]) for (const loyer of [12000, 60000, 250000]) {
    const r = i({ nbLogements: l, nbLocaux: 0, loyerLocaux: 0, loyerLogements: loyer, videLogements: v, travaux: t });
    if (r.impossible) continue;
    const y = (p) => r.revenu / (acteEnMains(p) + t);
    proche(r.prime, i({ nbLogements: l, nbLocaux: 0, loyerLocaux: 0, loyerLogements: loyer, secteur: "secondaire" }).prime - 0.005, 1e-9);
    assert.ok(y(r.central) >= C + r.prime - 1e-9 && y(r.high) >= C + 0.02 - 1e-9 && r.prime >= 0.02 - 1e-9 && r.prime <= 0.025 + 1e-9 && r.low < r.central && r.central <= r.high);
  }
  assert.ok(i({ travaux: 80000 }).central < a.central && i({ videLogements: 50 }).central > a.central);
  assert.equal(i({ loyerLogements: "", loyerLocaux: "" }), null);
  assert.ok(i({ travaux: 5e6 }).impossible);
  assert.equal(i({ commune: "35051" }).repere, null);
});
test("immeuble entier : priorités des locataires", () => {
  const s = (nbLogements, nbLocaux) => prioritesImmeuble({ nbLogements, nbLocaux }).map((x) => x.statut).join();
  assert.equal(s(6, 1), "non,oui,verifier"); assert.equal(s(5, 0), "non,verifier"); assert.equal(s("", ""), "verifier");
});

test("prix réels : les valeurs au centre de Rennes tombent dans les ventes DGFiP", () => {
  // médianes des ventes de 2024-2025 à moins de 900 m de République, par surface
  for (const [surface, med] of [[40, 3630], [65, 3430], [95, 3330]]) {
    const v = estimate(bien({ surface, occupe: false, emplacement: "n2" })), m2 = v.valeurLouee / surface;
    assert.ok(Math.abs(m2 / med - 1) < 0.12, `${surface} m² : ${Math.round(m2)} pour ${med}`);
    assert.ok(v.central / surface > 2770 && m2 < 4390);
  }
});
test("local vide : jamais plus cher que le même loué au prix du marché", () => {
  for (const asset of Object.keys(ASSETS).filter((k) => ASSETS[k].income)) for (const secteur of Object.keys(SECTEURS)) for (const emplacement of Object.keys(EMPLACEMENT)) for (const surface of [20, 60, 150, 800]) for (const dvf of [null, { confiance: "elevee", prixM2: { median: 4000 } }]) {
    const b = bien({ asset, secteur, emplacement, surface }), v = estimate({ ...b, occupe: false }, dvf), l = estimate({ ...b, loyerHTHC: v.loyerMarche }, dvf);
    assert.ok(v.central < l.central && v.central > l.central * 0.78 && v.low < v.central && v.central <= v.high && v.high <= l.high + 1e-6);
    proche(v.valeurLouee, l.central, 0.01); proche(l.central - v.central, v.loyerMarche, 0.01);
  }
  const bas = estimate(bien({ loyerHTHC: 12000 })); // loyer deux fois sous le marché : le vide vaut davantage
  assert.ok(estimate(bien({ occupe: false })).central > bas.central);
});
test("ventes comparables : la tranche de surface et la zone décident", () => {
  const v = (x) => ventesComparables({ asset: "murs", commune: "35238", secteur: "centre", surface: 80, ...x });
  assert.equal(v({}).high, 351200); assert.equal(v({ surface: 100 }).max, 100); assert.equal(v({ surface: 101 }).min, 100);
  assert.equal(v({ surface: 600 }), null); assert.equal(v({ asset: "entrepot" }), null); assert.equal(v({ surface: 10 }), null);
  assert.equal(v({ commune: "35051" }).med, 2170); assert.equal(v({ secteur: "secondaire", surface: 600 }).med, 1280);
  for (const z of Object.values(VENTES_LOCAUX)) z.tranches.forEach(([, n, a, b, c]) => assert.ok(n >= 8 && a < b && b < c));
});

test("bureaux : trois ventes de l'agence retrouvées à 10 % près", () => {
  for (const [b, net] of [[{ secteur: "secondaire", surface: 670 }, 1000000], [{ secteur: "secondaire", surface: 88, etat: "renover" }, 160000], [{ secteur: "centre", surface: 55 }, 175000]]) {
    const v = estimate(bien({ asset: "bureaux", emplacement: "n2", occupe: false, ...b })).central;
    assert.ok(Math.abs(v / net - 1) < 0.1, `${b.surface} m² : ${Math.round(v)} pour ${net}`);
  }
});

test("vente louée de Cesson (signée en 2025) : les deux calculs la retrouvent à 5 % près", () => {
  const net = 1250000, loyer = 99000;
  const murs = estimate(bien({ asset: "murs", commune: "35051", secteur: "secondaire", emplacement: "n2", surface: 890, loyerHTHC: loyer, cession: "plusieurs" })).central;
  const bloc = estimerImmeuble({ commune: "35051", secteur: "secondaire", nbLocaux: 2, loyerLocaux: loyer }).central;
  for (const v of [murs, bloc]) assert.ok(Math.abs(v / net - 1) < 0.05, String(Math.round(v)));
  console.log("cesson", Math.round(murs), Math.round(bloc));
});

test("hôtels particuliers libres : prix de l'agence proches des ventes réelles", () => {
  for (const [surface, prix] of [[500, 1600000], [310, 1250000]]) {
    const r = estimerImmeuble({ commune: "35238", secteur: "centre", nbLogements: 4, videLogements: surface, surface });
    assert.ok(r.loyers === 0 && prix >= r.repere.low && prix <= r.repere.high * 1.2, `${surface} m²`);
  }
});
test("contrôle sur les ventes DGFiP : pas de biais médian au-delà de 20 % pour les boutiques jusqu'à 200 m²", () => {
  const med = (x) => [...x].sort((a, b) => a - b)[x.length >> 1], zones = { centre: "centre", proche: "secondaire", loin: "secondaire", commune: "peripherie" }, e = {};
  for (const l of fs.readFileSync("outils/ventes-dgfip.csv", "utf8").trim().split("\n").slice(1)) {
    const [an, commune, zone, type, surface, prix] = l.trim().split(";");
    if (!["local", "immeuble-commercial"].includes(type) || +surface < 25 || +surface > 200 || +an < 2023) continue;
    const secteur = commune === "35051" ? "secondaire" : zones[zone], v = estimate(bien({ asset: "murs", secteur, surface: +surface, occupe: false, emplacement: "n2" }), null, creditAnnee(an));
    (e[secteur] ??= []).push((v.central + v.valeurLouee) / 2 / +prix - 1);
  }
  for (const [s, x] of Object.entries(e)) { console.log("biais", s, x.length, "ventes", Math.round(med(x) * 100) + " %", "écart type", Math.round(med(x.map(Math.abs)) * 100) + " %"); assert.ok(x.length > 60 && Math.abs(med(x)) < 0.2); }
});

test("règle des taux : hausse du crédit, baisse du prix, dans les deux sens et sans saut", () => {
  const b = bien({ asset: "murs", secteur: "centre", emplacement: "n2", surface: 80, loyerHTHC: 20900 }), v = (c) => estimate(b, null, c).central;
  // au taux des ventes de référence, aucun correctif ; au-delà, 0,75 point de rendement par point de crédit
  assert.ok(!estimate(b, null, CREDIT_CALAGE).adj.some((x) => x.label.startsWith("évolution")));
  proche(estimate(b, null, CREDIT_CALAGE - 0.01).tauxAjuste, 0.075 - 0.0075, 1e-9);
  assert.ok(v(CREDIT_ACTUEL) < v(creditAnnee(2025)) && v(CREDIT_ACTUEL) > v(creditAnnee(2024)));
  for (let c = 0.02; c < 0.07; c += 0.0005) { const e = v(c + 0.0005) / v(c) - 1; assert.ok(e < 0 && e > -0.012, `${c} ${e}`); }
  // les prix de comparaison et les ventes DVF suivent aussi
  const dvf = { confiance: "elevee", prixM2: { median: 3300 } }, r = (c) => estimate(b, dvf, c);
  assert.ok(r(0.05).prixTheo < r(0.03).prixTheo && r(0.05).valComp < r(0.03).valComp);
});
test("série du crédit : effectifs conformes aux ventes, niveaux plausibles", () => {
  const n = {};
  for (const l of fs.readFileSync("outils/ventes-dgfip.csv", "utf8").trim().split("\n").slice(1)) { const [an, , , type] = l.split(";"); if (["local", "immeuble-commercial"].includes(type)) n[an] = (n[an] || 0) + 1; }
  assert.deepEqual(n, VENTES_CALAGE);
  for (const t of Object.values(SERIE)) assert.ok(t.length <= 4 && t.every((x) => x > 0.005 && x < 0.1));
  assert.ok(CREDIT_ACTUEL > 0.03 && CREDIT_ACTUEL < 0.06);
});

test("taux du crédit selon la durée : 3,8 % sur 15 ans, 4,1 % sur 20 ans", () => {
  assert.deepEqual([10, 15, "", 20, 25].map(creditSelonDuree), [0.038, 0.038, 0.038, 0.041, 0.041]);
  proche(creditSelonDuree(18), 0.0398, 1e-9); assert.equal(PRIME_FINANCEMENT.credit, 0.038);
});

test("bilan par e-mail : modèle fixe, seulement des montants vérifiés", async () => {
  process.env.NOTIFY_EMAIL = "a@x.fr"; process.env.SENDER_EMAIL = "b@x.fr";
  const bilan = { asset: "murs", commune: "35238", secteur: "centre", surface: 60, occupe: true, loyer: 15000, low: 179000, high: 218000, central: 198000, rendement: 0.0758, loyerRef: 16613, pref: "oui", net: 151234, taux1: 179000 };
  const m = bilanEmail(bilan, "<b>Ana</b>");
  assert.ok(m.subject === "Votre bilan : Murs commerciaux, 60 m² à Rennes" && m.html.includes("&lt;b&gt;Ana") && !m.html.includes("<b>Ana"));
  assert.ok(m.html.includes("198") && m.html.includes("prioritaire") && m.html.includes("/estimer?type=murs&commune=35238&secteur=centre&surface=60&loyer=15000"));
  for (const x of [{ asset: "<script>" }, { commune: "75056" }, { low: "abc" }, { central: 500000 }, { surface: 0 }, { secteur: "x" }]) assert.equal(bilanEmail({ ...bilan, ...x }), null);
  assert.ok(!bilanEmail({ ...bilan, pref: "<img>" }).html.includes("<img>"));
  const appels = [];
  const r = await avec(async (u, o) => { appels.push([u, JSON.parse(o.body)]); return new Response("{}", { status: 201 }); },
    () => lead(post({ type: "envoi_bilan", email: "proprio@d.fr", nom: "Ana", bilan, payload: { VALEUR: 198000 } })));
  assert.equal(r.statusCode, 200);
  const mails = appels.filter(([u]) => u.includes("smtp")).map(([, b]) => b);
  assert.equal(mails.length, 2); assert.ok(mails.some((x) => x.to[0].email === "proprio@d.fr" && x.replyTo.email === "a@x.fr") && mails.some((x) => x.to[0].email === "a@x.fr"));
  // une seule fois par quart d'heure, et refus d'un bilan incomplet
  assert.equal((await avec(async () => new Response("{}", { status: 201 }), () => lead(post({ type: "envoi_bilan", email: "proprio@d.fr", bilan })))).statusCode, 429);
  assert.equal((await lead(post({ type: "envoi_bilan", email: "autre@d.fr", bilan: { asset: "murs" } }))).statusCode, 400);
  // envoi au visiteur en panne : échec annoncé, même si le contact est enregistré
  const r2 = await avec(async (u) => new Response("{}", { status: u.includes("smtp") ? 500 : 201 }), () => lead(post({ type: "envoi_bilan", email: "x@d.fr", bilan })));
  assert.equal(r2.statusCode, 502);
});

test("ventes réelles : échantillon local, sans appel réseau", () => {
  const c = dvfLocal("35238", { surface: 60, secteur: "centre" });
  assert.ok(c && c.bande && c.echantillon.retenu >= 15 && c.confiance === "elevee" && c.prixM2.median > 2500 && c.prixM2.median < 4500);
  const h = dvfLocal("35238", { surface: 60, secteur: "secondaire" });
  assert.ok(h && h.prixM2.median < c.prixM2.median);
  assert.equal(dvfLocal("99999", { surface: 60 }), null);
  const b = { ...DEFAULT_BIEN, asset: "murs", surface: 60, occupe: true, loyerHTHC: 15000 };
  const r0 = estimate(b), r1 = estimate(b, c);
  assert.ok(r1.wDvf > 0 && Math.abs(r1.central / r0.central - 1) < 0.03);
});

// ---- Diagnostic de bail ----
import { ILAT, ILC, PLAFOND_PME } from "../src/data/indices";
import { decaler, echeances, indexer, jour, pointsBail } from "../src/lib/bail";
const LE = new Date(2026, 11, 31);
const bail = (p) => indexer({ loyer: 24000, encaisse: 24000, derniere: jour("2020-10-01"), trimestre: "2020-2", pme: true, ...p }, LE);

test("bail : exemple officiel du plafonnement, 500 € deviennent 517,50 €", () => {
  const r = indexer({ loyer: 500, encaisse: 500, derniere: jour("2021-10-01"), trimestre: "2021-2", pme: true }, new Date(2022, 9, 2));
  proche(r.loyer, 517.5, 1e-9); assert.ok(r.etapes[1].plafonne);
});
test("bail : sans plafond, l'indexation annuelle égale le rapport des indices", () => {
  proche(bail({ pme: false }).loyer, 24000 * ILC["2026-2"] / ILC["2020-2"], 1e-6);
  const r = bail(); proche(r.loyer, 27446, 1); assert.equal(r.etapes.filter((e) => e.plafonne).length, 2); assert.equal(r.incomplet, false);
});
test("bail : rappel borné à cinq ans, nul si le loyer est à jour ou supérieur", () => {
  const r = bail(); assert.ok(r.rappel > 0 && r.rappel < 5 * r.ecart);
  assert.equal(bail({ encaisse: 40000 }).rappel, 0);
  assert.equal(indexer({ loyer: 24000, encaisse: 24000, derniere: jour("2026-10-01"), trimestre: "2026-2", pme: true }, LE).rappel, 0);
});
test("bail : indice manquant signalé, sans inventer la suite", () => {
  const r = bail({ derniere: jour("2024-12-15"), trimestre: "2024-4" }); assert.equal(r.incomplet, true); assert.equal(r.etapes.length, 2);
});
test("bail : dates et échéances", () => {
  assert.equal(jour(""), null); assert.equal(decaler(new Date(2027, 7, 31), 0, -6).getDate(), 28);
  const e = echeances(jour("2020-10-01"), LE); assert.equal(e.prolonge, false); assert.equal(+e.dates[0][1], +new Date(2029, 9, 1)); assert.equal(+e.dates[1][1], +new Date(2029, 3, 1));
  assert.equal(echeances(jour("2024-03-01"), LE).dates[0][0], "Prochaine échéance triennale"); assert.equal(echeances(jour("2012-03-01"), LE).prolonge, true);
  for (const clause of ["oui", "non", "verifier"]) assert.ok(pointsBail({ clause, loyer: 24000 }, bail(), true).length >= 3);
});
test("ILC et ILAT : séries continues et complètes, plafond de huit trimestres", () => {
  assert.deepEqual(Object.keys(ILAT), Object.keys(ILC)); assert.ok(Object.values(ILAT).every((x) => x > 98 && x < 200));
  proche(ILAT["2026-3"] / ILAT["2025-3"] - 1, 0.0128, 5e-5); proche(ILC["2026-3"] / ILC["2025-3"] - 1, 0.0103, 5e-5); proche(ILAT["2023-1"] / ILAT["2022-1"] - 1, 0.0651, 5e-5);
  const k = Object.keys(ILC); k.forEach((x, i) => { if (i) { const [a, t] = k[i - 1].split("-").map(Number); assert.equal(x, t === 4 ? `${a + 1}-1` : `${a}-${t + 1}`); } assert.ok(ILC[x] >= 100 && ILC[x] < 200); if (i) for (const t of [ILC, ILAT]) assert.ok(Math.abs(t[x] / t[k[i - 1]] - 1) < 0.03, x); });
  assert.equal(PLAFOND_PME.trimestres.length, 8);
});
test("diagnostic de bail : la demande arrive avec son objet et sa référence", async () => {
  const appels = [];
  const r = await avec(async (u, o) => { appels.push([u, JSON.parse(o.body)]); return new Response("{}", { status: 201 }); },
    () => lead(post({ type: "diagnostic_bail", email: "c@d.fr", nom: "Ana", ref: "B7", payload: { LOYER: 24000 } })));
  const m = appels.find(([u]) => u.includes("smtp"))[1]; assert.equal(r.statusCode, 200); assert.ok(m.subject.startsWith("Diagnostic de bail") && m.htmlContent.includes("B7"));
});
test("bail : l'ILAT s'applique sans plafond PME, et adapte les points à vérifier", () => {
  const r = bail({ indice: "ilat", pme: true });
  proche(r.loyer, 24000 * ILAT["2026-2"] / ILAT["2020-2"], 1e-6); assert.ok(!r.etapes.some((e) => e.plafonne));
  const titres = (indice) => pointsBail({ clause: "oui", loyer: 24000, indice }, r, false).map((p) => p.titre);
  assert.ok(titres("ilat").some((t) => t.includes("ILAT")) && !titres("ilat").includes("Paiement mensuel du loyer") && titres("ilc").includes("Paiement mensuel du loyer"));
});

// ---- Lecture du bail par IA ----
import { nettoyerLecture, SCHEMA, versFormulaire } from "../src/lib/lecture";
import lireBail from "../netlify/functions/bail";
const LU = { document: "bail", date_effet: "2020-10-01", duree_annees: 9, loyer_annuel: 24000, article_loyer: "Article 5", clause: "oui", indice: "ilc", trimestre: "2020-2", article_indexation: "Article 6", destination: "Boulangerie", depot_garantie: 6000, taxe_fonciere: "locataire", constats: [{ theme: "indexation", niveau: "attention", texte: "La clause ne joue qu'à la hausse.", article: "Article 6" }] };

test("lecture : seules des valeurs connues et plausibles passent", () => {
  assert.deepEqual(nettoyerLecture(LU), LU);
  const n = nettoyerLecture({ ...LU, date_effet: "2020-13-45", loyer_annuel: -5, clause: "x", indice: "y", trimestre: "1999-9", duree_annees: 400, constats: [...Array(20).fill(LU.constats[0]), { texte: "" }] });
  assert.equal(n.date_effet, ""); assert.equal(n.loyer_annuel, 0); assert.equal(n.clause, "incertain"); assert.equal(n.indice, "inconnu"); assert.equal(n.trimestre, ""); assert.equal(n.duree_annees, 0); assert.equal(n.constats.length, 8);
  assert.equal(nettoyerLecture(null), null);
});
test("lecture : report dans le formulaire, sans deviner l'indice ni le loyer encaissé", () => {
  assert.deepEqual(versFormulaire(LU), { effet: "2020-10-01", derniere: "", clause: "oui", loyer: 24000, indice: "ilc", trimestre: "2020-2" });
  const icc = versFormulaire({ ...LU, indice: "icc" }); assert.equal(icc.clause, "verifier"); assert.equal(icc.trimestre, "");
  assert.ok(!("encaisse" in versFormulaire(LU)));
});
test("lecture : schéma strict, tous les champs requis", () => { assert.equal(SCHEMA.additionalProperties, false); assert.deepEqual(SCHEMA.required, Object.keys(SCHEMA.properties)); });

const depot = (o, h = {}) => new Request("https://capitaletmurs.fr/api/bail", { method: "POST", headers: { origin: "https://capitaletmurs.fr", ...h }, body: JSON.stringify(o) });
const PDF = { type: "application/pdf", data: Buffer.from("%PDF-1.4 test").toString("base64") };
test("lecture : dépôts refusés avant tout appel à l'IA", async () => {
  let appels = 0; const f = async () => { appels++; return new Response("{}"); };
  await avec(f, async () => {
    assert.equal((await lireBail(new Request("https://capitaletmurs.fr/api/bail"))).status, 405);
    assert.equal((await lireBail(depot({ accord: true, fichiers: [PDF] }, { origin: "https://autre.fr" }))).status, 403);
    assert.equal((await lireBail(depot({ fichiers: [PDF] }))).status, 400);
    assert.equal((await lireBail(depot({ accord: true, fichiers: [] }))).status, 400);
    assert.equal((await lireBail(depot({ accord: true, fichiers: [{ type: "text/html", data: PDF.data }] }))).status, 400);
    assert.equal((await lireBail(depot({ accord: true, fichiers: [{ ...PDF, data: Buffer.from("<html>").toString("base64") }] }))).status, 400);
  });
  assert.equal(appels, 0);
});
test("lecture : réponse nettoyée, pannes et refus annoncés", async () => {
  process.env.ANTHROPIC_API_KEY = "test";
  const reponse = (o, s = 200) => async (u, q) => { envoye = JSON.parse(q.body); return new Response(JSON.stringify(o), { status: s }); };
  let envoye; const lire = async (f) => JSON.parse(await avec(f, async () => (await lireBail(depot({ accord: true, fichiers: [PDF] }))).text()));
  const ok = await lire(reponse({ stop_reason: "end_turn", content: [{ type: "thinking" }, { type: "text", text: JSON.stringify(LU) }] }));
  assert.equal(ok.lecture.loyer_annuel, 24000); assert.equal(envoye.messages[0].content[0].type, "document"); assert.equal(envoye.messages[0].content.at(-1).type, "text");
  assert.equal((await lire(reponse({ stop_reason: "refusal", content: [] }))).erreur, "illisible");
  assert.equal((await lire(reponse({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ...LU, document: "autre" }) }] }))).erreur, "pas_un_bail");
  assert.equal((await lire(reponse({}, 400))).erreur, "illisible"); assert.equal((await lire(reponse({}, 529))).erreur, "indisponible");
});

// ---- Conserver ou vendre ----
import { annuite, comparer, impotLoyers, reperes, seuilPlacement } from "../src/lib/decision";
const SIT = { ...DEFAULT_SITUATION, prixAchat: 200000, annees: 12, crd: "", remploi: 5, evolution: 0, horizon: 5 };

test("décision : calcul posé à la main, sans prêt ni évolution", () => {
  const b = bien(), e = estimate(b), r = comparer(b, e, SIT), net = 24000 * 0.91 * (1 - 0.3 - 0.172), t = 0.05 * (1 - 0.314);
  const loyers = [0, 1, 2, 3, 4].reduce((s, i) => s + net * (1 + t) ** i, 0);
  proche(r.conserver, loyers + produitNet({ ...SIT, annees: 17 }, e.central).produit);
  proche(r.vendre, produitNet(SIT, e.central).produit * (1 + t) ** 5);
  assert.ok(r.impotHorizon < r.impotAujourdhui);
});
test("décision : rien sans prix d'achat ni pour un terrain", () => {
  assert.equal(comparer(bien(), estimate(bien()), { ...SIT, prixAchat: "" }), null);
  const t = bien({ asset: "foncier" }); assert.equal(comparer(t, estimate(t), SIT), null);
});
test("décision : au seuil de placement, les deux choix se valent, et le verdict s'inverse de part et d'autre", () => {
  const b = bien(), e = estimate(b), t = seuilPlacement(b, e, SIT);
  assert.ok(Math.abs(comparer(b, e, SIT, { remploi: t }).ecart) < 5);
  assert.equal(comparer(b, e, SIT, { remploi: t + 0.03 }).verdict, "vendre");
  assert.equal(comparer(b, e, SIT, { remploi: Math.max(0, t - 0.03) }).verdict, "conserver");
});
test("décision : le prêt s'éteint à son terme, les travaux pèsent sur la conservation", () => {
  const b = bien(), e = estimate(b), p = { ...SIT, crd: 60000, dureePret: 4 };
  assert.ok(comparer(b, e, p).crdHorizon < 1); assert.ok(comparer(b, e, { ...p, dureePret: 10 }).crdHorizon > 20000);
  proche(annuite(60000, 0, 4), 15000);
  assert.ok(comparer(b, e, { ...SIT, capex: 30000 }).conserver < comparer(b, e, SIT).conserver - 30000);
});
test("décision : impôt sur les loyers selon le régime", () => {
  proche(impotLoyers("particulier", 10000, 0, 0.3), 4720); proche(impotLoyers("particulier", -500, 0, 0.3), 0);
  proche(impotLoyers("is", 20000, 5000, 0.3), 2250 + 12750 * 0.314); proche(impotLoyers("exploitant", 20000, 5000, 0.3), 15000 * 0.486);
});
test("décision : local vide et société à l'IS restent calculables", () => {
  const v = bien({ occupe: false, loyerHTHC: "" }); assert.ok(Number.isFinite(comparer(v, estimate(v), SIT).ecart));
  const r = comparer(bien(), estimate(bien()), { ...SIT, regime: "is", amort: 60000 }); assert.ok(r.impotHorizon > r.impotAujourdhui);
  assert.ok(reperes(bien({ bailFerme: 1 }), SIT, null).length >= 2);
});

/* --- Actualités : un article incomplet ou mal chiffré bloque la mise en ligne --- */
const PAGES = ["/", "/estimer", "/immeuble", "/local-vide", "/diagnostic-bail", "/conserver-ou-vendre", "/ventes", "/prix-murs-commerciaux-rennes", "/investisseurs", "/simulateur", "/deposer", "/assistant", "/rendez-vous", "/honoraires", "/barometre-murs-commerciaux-rennes", "/actualites", ...ACTUALITES.map((a) => "/actualites/" + a.slug)];
test("actualités : adresses uniques, ordre par date", () => {
  assert.equal(new Set(ACTUALITES.map((a) => a.slug)).size, ACTUALITES.length);
  assert.equal(new Set(ACTUALITES.map((a) => a.titreSeo)).size, ACTUALITES.length);
  ACTUALITES.slice(1).forEach((a, i) => assert.ok(ACTUALITES[i].date >= a.date));
});
for (const a of ACTUALITES) test(`actualité « ${a.slug} » : complète et reliée`, () => {
  assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  for (const d of [a.date, a.miseAJour].filter(Boolean)) { assert.match(d, /^\d{4}-\d{2}-\d{2}$/); assert.ok(new Date(d) <= new Date(), "date future"); }
  assert.ok(RUBRIQUES.includes(a.rubrique));
  assert.ok(a.titreSeo.length <= 60, `titreSeo : ${a.titreSeo.length}`);
  assert.ok(a.description.length >= 90 && a.description.length <= 160, `description : ${a.description.length}`);
  assert.equal(a.essentiel.length, 3);
  assert.ok(a.corps.length >= 3 && a.faq.length >= 2);
  assert.ok(a.sources.length >= 2 && a.sources.every(([t, u]) => t && u.startsWith("https://")));
  if (a.rubrique !== "Marché") assert.ok(a.sources.some(([, u]) => /(legifrance\.gouv|service-public\.gouv|economie\.gouv|impots\.gouv|insee|banque-france|courdecassation|conseil-etat|rennes|metropole\.rennes)\.fr|ecb\.europa\.eu/.test(u)), "aucune source officielle");
  a.corps.forEach((s) => s.tableau?.lignes.forEach((l) => assert.equal(l.length, s.tableau.tetes.length, s.h2)));
  const liens = [a.action.to, ...[...JSON.stringify(a.corps).matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1])];
  assert.ok(liens.length >= 2, "aucun lien interne dans le texte");
  liens.forEach((l) => assert.ok(PAGES.includes(l), "lien cassé : " + l));
});
test("actualités : calculs publiés le 1er janvier 2027", () => {
  const { ilc, ilat } = { ilc: INDICES_ACTU.ilc.serie, ilat: INDICES_ACTU.ilat.serie }, r = Math.round;
  assert.deepEqual([r(24000 * ilc["2026-3"] / ilc["2025-3"]), r(24000 * ilat["2026-3"] / ilat["2025-3"])], [24247, 24306]);
  assert.deepEqual([r(24000 * ilc["2026-3"] / ilc["2023-3"]), r(24000 * ilat["2026-3"] / ilat["2023-3"])], [24869, 25211]);
  const m = (t) => 200000 * t / 12 / (1 - (1 + t / 12) ** -180);
  assert.deepEqual([r(m(0.0445)), r(m(0.0457))], [1525, 1537]);
});

/* --- Baromètre et suivi trimestriel --- */
test("baromètre : édition complète et cohérente avec le moteur", () => {
  const e = EDITIONS[0], c = e.chiffres, s = c.secteurs;
  assert.match(e.edition, /^\d{4}-T[1-4]$/); assert.ok(new Date(e.date) <= new Date()); assert.ok(e.lecture.length >= 2);
  assert.deepEqual(EDITIONS.map((x) => x.edition), EDITIONS.map((x) => x.edition).sort().reverse());
  assert.ok(s.centre.valeur > s.secondaire.valeur && s.secondaire.valeur > s.peripherie.valeur);
  for (const x of Object.values(s)) { proche(10000 / x.valeur, x.rendement, 0.0001); assert.ok(x.acte >= c.credit.jour + 0.02); }
  assert.ok(c.serie.every(([t], i) => t < e.edition && (!i || t > c.serie[i - 1][0])));
  for (const z of Object.values(c.ventes)) for (const [n, q1, m, q3] of Object.values(z)) assert.ok(n >= 15 && q1 <= m && m <= q3);
});
const magasin = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); }, delete: async (k) => { m.delete(k); }, list: async ({ prefix = "" } = {}) => ({ blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }) }; };
const LOCAL = { asset: "murs", secteur: "centre", commune: "35238", surface: 80, loyerHTHC: 20000, occupe: true, bailFerme: 3 };
const J = 864e5;
test("suivi : rien n'est envoyé sans confirmation, un seul message par trimestre, effacement complet", async () => {
  process.env.SENDER_EMAIL = "b@x.fr"; process.env.NOTIFY_EMAIL = "a@x.fr";
  const s = magasin(), mails = []; let statut = 201;
  await avec(async (u, o) => { if (statut < 300) mails.push(JSON.parse(o.body)); return new Response("{}", { status: statut }); }, async () => {
    const d0 = Date.UTC(2027, 1, 1);
    assert.equal((await inscrire(s, { email: "Ana@D.fr", bien: LOCAL }, d0)).statut, 200);
    const [k] = s.m.keys(); assert.ok(mails[0].to[0].email === "ana@d.fr" && mails[0].htmlContent.includes(`/suivi?jeton=${k}&action=confirmer`));
    assert.equal((await inscrire(s, { email: "ana@d.fr", bien: LOCAL }, d0 + 1000)).statut, 429);
    assert.equal((await confirmer(s, k, d0 + J)).statut, 200); assert.equal((await confirmer(s, k, d0 + J)).statut, 200);
    assert.equal(mails.length, 2); assert.equal(mails[1].to[0].email, "a@x.fr");
    await inscrire(s, { email: "sans@d.fr" }, Date.UTC(2027, 3, 18)); mails.length = 0;
    const d = new Date(Date.UTC(2027, 3, 20, 8));
    assert.deepEqual(await passage(s, d, false), { envoyes: 0, effaces: 0, echecs: 0, restants: 1, bloque: true }); assert.equal(mails.length, 0);
    statut = 500; assert.equal((await passage(s, d, true)).echecs, 1); statut = 201;
    assert.equal((await passage(s, d, true)).envoyes, 1); assert.equal((await passage(s, d, true)).envoyes, 0);
    assert.equal(mails.length, 1); assert.equal(mails[0].to[0].email, "ana@d.fr"); assert.match(mails[0].subject, /^Vos murs ce trimestre/);
    assert.ok(mails[0].htmlContent.includes("action=arreter") && mails[0].headers["List-Unsubscribe"].includes("/api/suivi?jeton=" + k));
    assert.equal((await passage(s, new Date(Date.UTC(2027, 3, 29)), true)).effaces, 1); // non confirmé au bout de sept jours
    assert.equal((await arreter(s, k)).statut, 200); assert.equal(s.m.size, 0);
  });
});
test("suivi : entrées bornées, panne annoncée, liens invalides refusés", async () => {
  const s = magasin();
  for (const x of [{ asset: "<b>" }, { asset: "foncier" }, { asset: "toString" }, { surface: -5 }, { commune: "75056" }]) assert.equal(nettoyerBien({ ...LOCAL, ...x }), null);
  assert.equal(nettoyerBien({ ...LOCAL, email: "x", loyerHTHC: "abc" }).email, undefined);
  assert.equal((await inscrire(s, { email: "nul" })).statut, 400); assert.equal((await confirmer(s, "../x")).statut, 404);
  const req = (corps, h = { origin: "https://s.fr" }, q = "") => new Request("https://s.fr/api/suivi" + q, { method: "POST", headers: h, body: JSON.stringify(corps) });
  const appel = (...a) => avec(async () => new Response("{}", { status: 500 }), () => traiter(req(...a), () => s));
  assert.equal((await appel({ action: "inscrire", email: "a@d.fr", bien: LOCAL })).status, 502); assert.equal(s.m.size, 0);
  assert.equal((await appel({ action: "inscrire", email: "a@d.fr" }, {})).status, 403);
  assert.equal((await appel({ action: "confirmer", jeton: "0".repeat(16) + "." + "0".repeat(32) })).status, 404);
  assert.equal((await appel({}, {}, "?jeton=" + "0".repeat(16) + "." + "0".repeat(32))).status, 200);
});
test("suivi : dates d'envoi et fraîcheur des données", () => {
  const d = (m, j, a = 2027) => new Date(Date.UTC(a, m - 1, j));
  assert.deepEqual([d(4, 20), d(4, 19), d(5, 20), d(1, 28), d(10, 29)].map(periodeEnvoi), [true, false, false, true, false]);
  assert.equal(donneesAJour(d(4, 20), { 2027: [0.04] }, "2027-T2"), true); assert.equal(donneesAJour(d(4, 20), { 2027: [] }, "2027-T2"), false);
  assert.equal(donneesAJour(d(4, 20), { 2027: [0.04] }, "2027-T1"), false); assert.equal(donneesAJour(d(1, 20), { 2026: [1, 1, 1] }, "2027-T1"), false);
});
test("suivi : même valeur que le bilan, et hausse du crédit expliquée", () => {
  const b = nettoyerBien(LOCAL), v = valeurDuJour(b);
  proche(v.central, estimate(bien(LOCAL), dvfLocal("35238", { surface: 80, secteur: "centre" })).central, 1);
  const m = messageTrimestre({ bien: b, valeurs: [{ central: v.central, credit: PRIME_FINANCEMENT.credit }] }, "k", PRIME_FINANCEMENT.credit + 0.005);
  assert.ok(/en baisse, −\d/.test(m.htmlContent) && m.htmlContent.includes("plus de rendement"));
});
