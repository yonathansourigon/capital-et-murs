/* ============================================================================
   src/pages/Arbitrage.jsx — /conserver-ou-vendre
   Compare en euros « conserver » et « vendre » (lib/decision). La valeur vient
   de l'estimation du dossier. Les six signaux (lib/arbitrage) complètent.
   ========================================================================== */
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { computeArbitrage } from "../lib/arbitrage";
import { comparer, reperes, seuilPlacement } from "../lib/decision";
import { ANNEE_DECISION } from "../lib/identite";
import { DPE } from "../lib/referentiel";
import { arrondi, arrondiBas, fmtE, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Bloc, Bouton, Choix, Hero, Lignes, Nombre } from "../components/ui";
import Parcours, { Suite } from "../components/Parcours";
import PremiereValeur from "../components/PremiereValeur";

const REGIMES = { particulier: "En nom propre ou SCI à l'impôt sur le revenu", is: "Société à l'impôt sur les sociétés", exploitant: "Murs inscrits à l'actif de mon entreprise" };
const TMI = { 0: "0 %", 11: "11 %", 30: "30 %", 41: "41 %", 45: "45 %" };
const HORIZONS = { 3: "3 ans", 5: "5 ans", 10: "10 ans" };
const k = (n) => fmtE(arrondi(n, 1000));

const VERDICT = {
  conserver: (r) => [`Sur ${r.horizon} ans, conserver rapporte environ ${k(r.ecart)} de plus`, "Avec ces hypothèses, rien ne presse. Vérifiez que le bail est à jour et refaites ce calcul chaque année."],
  vendre: (r) => [`Sur ${r.horizon} ans, vendre rapporte environ ${k(-r.ecart)} de plus`, `Avec ces hypothèses, ${ANNEE_DECISION} mérite d'être étudiée. Préparez le dossier avant d'en parler autour de vous.`],
  equilibre: (r) => [`Sur ${r.horizon} ans, les deux choix se valent`, "L'écart est trop faible pour décider à lui seul. Votre besoin de trésorerie, votre succession et le temps que vous y consacrez comptent davantage."],
};

export default function Arbitrage() {
  usePageMeta(`Murs commerciaux : conserver ou vendre en ${ANNEE_DECISION} ?`, "Comparez en euros deux scénarios pour vos murs commerciaux à Rennes : continuer à percevoir les loyers, ou vendre et replacer le capital, après impôt et remboursement du prêt.", { path: "/conserver-ou-vendre" });
  const { dossier, setSituation } = useDossier();
  const { bien, estimation: estim, situation: s, bail } = dossier;
  const us = (c) => (v) => setSituation({ [c]: v });
  const revenu = estim?.mode === "income";
  const r = revenu ? comparer(bien, estim, s) : null, seuil = r && seuilPlacement(bien, estim, s);
  const max = r && Math.max(r.conserver, r.vendre, 1);
  const [titre, conseil] = r ? VERDICT[r.verdict](r) : [];

  return (
    <>
      <Hero titre={`Conserver ou vendre vos murs en ${ANNEE_DECISION} ?`}><p>{revenu ? `Valeur retenue : ${fmtE(arrondiBas(estim.central))}. Ajoutez votre prix d'achat et votre prêt : la comparaison se met à jour.` : "D'un côté, les loyers et une revente plus tard. De l'autre, le prix d'aujourd'hui, replacé. Comparez ce que chaque choix vous laisse."}</p></Hero>
      <Parcours etape="decision" />
      {!revenu ? (
        <div className="wrap body cols even">
          <PremiereValeur titre="D'abord, la valeur de vos murs" vers="ici" bouton="Comparer les deux scénarios" />
          <div>
            <h2>Ce que le calcul prend en compte</h2>
            <ul className="todo" style={{ marginTop: 18 }}>
              <li><strong>Si vous conservez</strong><span className="soft">Les loyers après charges et mensualités, les travaux à venir, puis une revente à l'horizon choisi.</span></li>
              <li><strong>Si vous vendez</strong><span className="soft">Le prix après impôt et remboursement du prêt, replacé au taux que vous indiquez.</span></li>
              <li><strong>Le temps qui passe</strong><span className="soft">En nom propre ou en SCI à l'impôt sur le revenu, l'impôt sur la plus-value baisse avec les années. En société à l'IS, il augmente.</span></li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="wrap body cols">
          <div className="card">
            <h3>Votre situation</h3>
            <Nombre label="Prix d'achat (€)" value={s.prixAchat} onChange={us("prixAchat")} placeholder="Ex. : 150 000" />
            <Nombre label="Durée de détention (années)" value={s.annees} onChange={us("annees")} />
            <Choix label="Mode de détention" options={REGIMES} value={s.regime} onChange={us("regime")} />
            {s.regime !== "is" && <Choix label="Tranche d'imposition" options={TMI} value={s.tmi ?? 30} onChange={(v) => us("tmi")(+v)} />}
            {s.regime !== "particulier" && <Nombre label="Amortissements pratiqués (€)" value={s.amort} onChange={us("amort")} />}
            <Nombre label="Capital restant dû (€)" value={s.crd} onChange={us("crd")} placeholder="0 si aucun prêt" />
            {+s.crd > 0 && <Nombre label="Années de prêt restantes" value={s.dureePret} onChange={us("dureePret")} placeholder="8" />}
            <Nombre label="Travaux prévus d'ici trois ans (€)" value={s.capex} onChange={us("capex")} placeholder="0" />
            <h3 style={{ marginTop: 22 }}>Vos hypothèses</h3>
            <Choix label="Horizon" options={HORIZONS} value={s.horizon ?? 5} onChange={(v) => us("horizon")(+v)} />
            <Nombre label="Rendement du capital replacé (% par an)" hint="Avant impôt. Le prélèvement de 31,4 % est déduit." step="0.1" value={s.remploi} onChange={us("remploi")} />
            <Nombre label="Évolution du loyer et de la valeur (% par an)" hint="Peut être négative." min={-10} step="0.5" value={s.evolution ?? 1} onChange={us("evolution")} />
            <p className="small soft">Ces montants restent sur votre appareil.</p>
          </div>

          <div className="stack" aria-live="polite">
            {!r ? <div className="value"><p className="big" style={{ margin: 0 }}>Il manque votre prix d'achat</p><p className="sub" style={{ marginTop: 8 }}>Sans lui, l'impôt sur la vente ne peut pas être calculé honnêtement.</p></div> : <>
              <section className="value">
                <h2 className="verdict">{titre}</h2>
                <p className="sub">{conseil}</p>
                <div className="duel">
                  {[["Conserver", r.conserver, "loyers placés, puis revente"], ["Vendre", r.vendre, "capital replacé"]].map(([l, v, d]) => (
                    <div key={l} className={v === Math.max(r.conserver, r.vendre) ? "tete" : ""}><p><b>{l}</b><span>{d}</span><strong className="num">{k(v)}</strong></p><i style={{ width: Math.max(2, (v / max) * 100) + "%" }} /></div>
                  ))}
                </div>
                <p className="small sub">Capital disponible dans {r.horizon} ans, après impôt sur les loyers, sur la vente et sur le placement.</p>
              </section>
              <section className="card">
                <h3>Ce qui fait la différence</h3>
                <Lignes rows={[
                  ["Net de la vente aujourd'hui", k(r.netAujourdhui)], [`Net de la vente dans ${r.horizon} ans`, k(r.netHorizon)],
                  ["Loyers d'ici là, après charges et impôt", k(r.loyers)],
                  ["Impôt si vous vendez aujourd'hui", k(r.impotAujourdhui)], [`Impôt si vous vendez dans ${r.horizon} ans`, k(r.impotHorizon)],
                  seuil && ["Vendre l'emporte si vous replacez à plus de", fmtPct(seuil, 1), "total"],
                ]} />
                <p style={{ marginTop: 12 }}><Link to="/fiscalite">Détailler l'impôt selon le mode de détention</Link></p>
              </section>
            </>}
            {reperes(bien, s, bail).length > 0 && <section className="card"><h3>Ce qui peut changer la date</h3><ul className="todo">{reperes(bien, s, bail).map((p) => <li key={p.titre}><strong>{p.titre}</strong><span className="soft">{p.texte}</span></li>)}</ul></section>}
            {r && <Signaux bien={bien} s={s} estim={estim} us={us} />}
            {r && (r.verdict === "conserver"
              ? (bail ? <section className="suite"><div><h3>Faites relire cette décision</h3><p>Un conseiller vérifie le bail, la valeur et les hypothèses avec vous. Gratuit, sans engagement de vendre.</p></div><Bouton to="/rendez-vous" kind="gold">Prendre rendez-vous</Bouton></section> : <Suite cle="bail">Si vous conservez, chaque euro de loyer compte. Vérifiez que l'indexation a bien été appliquée.</Suite>)
              : <Suite cle="acheteurs" />)}
            <p className="small soft">Simulation indicative, à valider avec votre notaire et votre expert-comptable. Prêt recalculé au taux du jour, à mensualités constantes. Impôt sur les loyers au régime réel, simplifié.{!bien.occupe && " Local vide : un an de relocation, puis loyer de marché."}</p>
          </div>
        </div>
      )}
    </>
  );
}

function Signaux({ bien, s, estim, us }) {
  const a = computeArbitrage(bien, s, estim);
  return (
    <Bloc replie titre="Les six signaux d'arbitrage">
      <p className="soft" style={{ marginBottom: 14 }}>Une seconde lecture, sur 100. Plus un signal est élevé, plus il plaide pour une vente. Indice d'ensemble : <strong>{a.indice}</strong>.</p>
      <div className="notes">{a.dims.map((d) => <div key={d.key}><div className="notes-l"><span>{d.label}</span><span className="num">{Math.round(d.score)}</span></div><div className="jauge" aria-hidden="true"><i style={{ width: d.score + "%" }} /></div><p className="small soft">{d.reason}</p></div>)}</div>
      <div style={{ marginTop: 16, maxWidth: 220 }}><Choix label="Classe énergétique (DPE)" options={Object.fromEntries(Object.keys(DPE).map((x) => [x, x]))} value={s.dpe ?? "D"} onChange={us("dpe")} /></div>
    </Bloc>
  );
}
