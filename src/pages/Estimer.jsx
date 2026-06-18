/* ============================================================================
   src/pages/Estimer.jsx — Page d'estimation (premier maillon du dossier)
   Lit/écrit le `bien` dans le dossier, interroge la DVF, calcule l'estimation
   et la stocke. La valeur produite alimentera l'arbitrage et la fiscalité.
   (Primitives UI inline ; à extraire vers components/ui.jsx en Phase 2.)
   ========================================================================== */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { estimate } from "../lib/estimation";
import { fetchDvf } from "../lib/dvf";
import {
  ASSETS, SECTEURS, ETATS, EMPLACEMENT, EMPL_SENS, COVENANT, BAIL, VETUSTE, CHARGES, RISQUES, COMMUNES,
} from "../lib/referentiel";
import { fmtE, fmtPct, fmtBps, fmtNum } from "../lib/format";
import { C, mono, serif, ui } from "../theme";

const CONF = { elevee: { c: C.good, l: "Confiance élevée" }, moyenne: { c: C.warn, l: "Confiance moyenne" }, faible: { c: C.bad, l: "Confiance faible" } };

function Field({ label, children, hint }) {
  return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}{hint && <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 3, lineHeight: 1.4 }}>{hint}</div>}</div>;
}
function Btn({ children, onClick, variant = "primary", disabled, full }) {
  const v = variant === "primary" ? { background: C.blue, color: "#fff" } : variant === "dark" ? { background: C.navy, color: "#fff" } : { background: "transparent", color: C.blue, border: `1.5px solid ${C.blue}` };
  return <button onClick={onClick} disabled={disabled} style={{ border: "none", borderRadius: 10, padding: "12px 18px", fontWeight: 700, fontSize: 14.5, cursor: disabled ? "default" : "pointer", fontFamily: "inherit", width: full ? "100%" : "auto", opacity: disabled ? 0.6 : 1, ...v }}>{children}</button>;
}

export default function Estimer() {
  const { dossier, setBien, setEstimation } = useDossier();
  const navigate = useNavigate();
  const f = dossier.bien;
  const r = dossier.estimation;
  const [loading, setLoading] = useState(false);
  const up = (k, v) => setBien({ [k]: v });
  const sensLow = (EMPL_SENS[f.asset] ?? 1) < 0.5;
  const income = ASSETS[f.asset].income;

  const run = async () => {
    setLoading(true);
    const dvf = income ? await fetchDvf(f.asset, f.secteur, f.commune) : null;
    setEstimation(estimate(f, dvf));
    setLoading(false);
  };

  const dvf = r?.dvf;
  const conf = dvf && CONF[dvf.confiance];
  const ecartBps = r && r.mode === "income" ? Math.round((r.tauxAjuste - r.tauxBase) * 10000) : 0;

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ background: `linear-gradient(160deg,${C.navy},${C.navy2})`, color: "#fff", padding: "34px 20px 40px" }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <span style={{ color: C.bronze, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Estimation au rendement · immobilier d'entreprise</span>
          <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,38px)", margin: "10px 0 6px", lineHeight: 1.1 }}>Une valorisation conduite comme en expertise</h1>
          <p style={{ color: "#c4cee0", maxWidth: 640, fontSize: 15.5, lineHeight: 1.5, margin: 0 }}>Renseignez l'actif. Le moteur établit la valeur, restitue le taux point de base par point de base, et la conserve pour l'arbitrage et la fiscalité.</p>
        </div>
      </div>

      <div style={{ maxWidth: 1020, margin: "0 auto", padding: "26px 20px 70px", display: "grid", gridTemplateColumns: "minmax(300px,400px) 1fr", gap: 24, alignItems: "start" }}>
        {/* Formulaire (lié au dossier) */}
        <div style={{ display: "grid", gap: 14 }}>
          <div style={ui.card}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.bronzeDeep, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>L'actif</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Field label="Classe d'actif"><select style={ui.input} value={f.asset} onChange={(e) => up("asset", e.target.value)}>{Object.entries(ASSETS).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}</select></Field>
              <Field label="Secteur"><select style={ui.input} value={f.secteur} onChange={(e) => up("secteur", e.target.value)}>{Object.entries(SECTEURS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Commune (DVF)"><select style={ui.input} value={f.commune} onChange={(e) => up("commune", e.target.value)}>{Object.entries(COMMUNES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Surface (m²)"><input style={ui.input} type="number" value={f.surface} onChange={(e) => up("surface", +e.target.value)} /></Field>
              <Field label="État"><select style={ui.input} value={f.etat} onChange={(e) => up("etat", e.target.value)}>{Object.entries(ETATS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></Field>
            </div>
            <Field label="Emplacement" hint={sensLow ? "Facteur secondaire pour cette classe d'actif : effet amorti." : "Déterminant en commerce : artère piétonne ≠ rue de report."}>
              <select style={ui.input} value={f.emplacement} onChange={(e) => up("emplacement", e.target.value)}>{Object.entries(EMPLACEMENT).map(([k, e2]) => <option key={k} value={k}>{e2.label}</option>)}</select>
            </Field>
          </div>

          {income && (
            <div style={ui.card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.bronzeDeep, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Situation locative</div>
              <Field label="Statut"><select style={ui.input} value={f.occupe ? "1" : "0"} onChange={(e) => up("occupe", e.target.value === "1")}><option value="1">Loué</option><option value="0">Vacant</option></select></Field>
              {f.occupe && (
                <>
                  <Field label="Loyer annuel HT HC (€)"><input style={ui.input} type="number" value={f.loyerHTHC} onChange={(e) => up("loyerHTHC", +e.target.value)} /></Field>
                  <Field label="Qualité de la signature locative"><select style={ui.input} value={f.covenant} onChange={(e) => up("covenant", e.target.value)}>{Object.entries(COVENANT).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></Field>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <Field label="Type de bail"><select style={ui.input} value={f.bail} onChange={(e) => up("bail", e.target.value)}>{Object.entries(BAIL).map(([k, b]) => <option key={k} value={k}>{b.short}</option>)}</select></Field>
                    <Field label="Durée ferme (ans)"><input style={ui.input} type="number" value={f.bailFerme} onChange={(e) => up("bailFerme", +e.target.value)} /></Field>
                  </div>
                  <Field label="Répartition des charges"><select style={ui.input} value={f.charges} onChange={(e) => up("charges", e.target.value)}>{Object.entries(CHARGES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></Field>
                </>
              )}
            </div>
          )}

          {income && (
            <div style={ui.card}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.bronzeDeep, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>État technique & risques</div>
              <Field label="Vétusté technique"><select style={ui.input} value={f.vetuste} onChange={(e) => up("vetuste", e.target.value)}>{Object.entries(VETUSTE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
              <Field label="État des risques (ERP)"><select style={ui.input} value={f.risques} onChange={(e) => up("risques", e.target.value)}>{Object.entries(RISQUES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            </div>
          )}

          <Btn full onClick={run} disabled={loading}>{loading ? "Estimation en cours…" : "Estimer l'actif"}</Btn>
        </div>

        {/* Résultat */}
        <div style={{ display: "grid", gap: 16 }}>
          {!r ? (
            <div style={{ ...ui.card, textAlign: "center", padding: "60px 24px", color: C.inkSoft }}>
              <div style={{ ...mono, fontSize: 26, color: C.line }}>loyer ÷ taux · comparables DVF</div>
              <p style={{ marginTop: 14 }}>Renseignez l'actif, puis lancez l'estimation.</p>
            </div>
          ) : (
            <>
              <div style={{ background: C.navy, color: "#fff", borderRadius: 16, padding: 24 }}>
                <div style={{ fontSize: 12, color: "#92a1bd", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>Valeur vénale estimée — {ASSETS[f.asset].label}</div>
                <div style={{ ...mono, fontSize: "clamp(26px,5vw,40px)", fontWeight: 700, lineHeight: 1 }}>{fmtE(r.low)} <span style={{ color: C.bronze, fontWeight: 400 }}>–</span> {fmtE(r.high)}</div>
                <div style={{ ...mono, fontSize: 13.5, color: "#92a1bd", marginTop: 8 }}>centrale {fmtE(r.central)}{r.mode === "income" && <> · taux implicite <span style={{ color: C.bronze }}>{fmtPct(r.rendementImplicite)}</span></>}</div>
              </div>

              {r.mode === "income" && (
                <div style={ui.card}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Construction du taux de capitalisation</div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
                    <span style={{ fontSize: 13.5, color: C.inkSoft }}>Taux de référence</span>
                    <span style={{ ...mono, fontSize: 14, fontWeight: 700 }}>{fmtPct(r.tauxBase)}</span>
                  </div>
                  {r.adj.map((a, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
                      <span style={{ fontSize: 13.5, color: C.inkSoft, textTransform: "capitalize" }}>{a.label}</span>
                      <span style={{ ...mono, fontSize: 14, fontWeight: 700, color: a.bps < 0 ? C.good : C.bad }}>{fmtBps(a.bps)}</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0 2px" }}>
                    <span style={{ fontSize: 14.5, fontWeight: 800 }}>Taux retenu</span>
                    <span style={{ ...mono, fontSize: 20, fontWeight: 800, color: C.blue }}>{fmtPct(r.tauxAjuste)}</span>
                  </div>
                  {ecartBps !== 0 && <div style={{ marginTop: 10, fontSize: 12.5, color: C.inkSoft, lineHeight: 1.5, background: C.paper, borderRadius: 8, padding: "10px 12px" }}>{ecartBps < 0 ? `Profil compressant le taux de ${Math.abs(ecartBps)} pb : valorisation au-dessus de la référence du secteur.` : `Profil de risque élargissant le taux de ${ecartBps} pb : décote par rapport à la référence.`}</div>}
                </div>
              )}

              {dvf && (
                <div style={ui.card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Comparables DVF — {COMMUNES[f.commune]}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <span style={{ background: conf.c, color: "#fff", fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99 }}>{conf.l}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: dvf.source === "demo" ? "#f0ead9" : "#e3f1ea", color: dvf.source === "demo" ? C.bronzeDeep : C.good }}>{dvf.source === "demo" ? "démonstration" : "DGFiP"}</span>
                    </div>
                  </div>
                  <div style={{ ...mono, fontSize: 13, color: C.inkSoft }}>médiane <b style={{ color: C.ink }}>{fmtNum(dvf.prixM2.median)} €/m²</b> · Q1–Q3 {fmtNum(dvf.prixM2.q1)}–{fmtNum(dvf.prixM2.q3)} · {dvf.echantillon.retenu} mutations · pondérée {Math.round(r.wDvf * 100)} %</div>
                </div>
              )}

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Btn variant="dark" onClick={() => navigate("/arbitrage")}>Analyser l'arbitrage →</Btn>
                <Btn variant="outline" onClick={() => navigate("/fiscalite")}>Simuler la fiscalité de cession →</Btn>
              </div>
              <p style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.5 }}>La valeur est conservée dans votre dossier : l'arbitrage et la fiscalité s'appuient sur cette estimation, sans ressaisie.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
