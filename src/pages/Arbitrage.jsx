/* ============================================================================
   src/pages/Arbitrage.jsx — Décision conserver / arbitrer
   Lit la valeur estimée (VERROUILLÉE) depuis le dossier ; collecte la
   situation patrimoniale ; calcule l'indice. Aucune ressaisie de la valeur.
   ========================================================================== */

import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { computeArbitrage, BUCKETS } from "../lib/arbitrage";
import { ARBITRAGE_CONFIG } from "../lib/config";
import { ASSETS, DPE } from "../lib/referentiel";
import { fmtE, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { C, mono, serif, ui } from "../theme";

function Field({ label, children }) { return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}</div>; }

function Gauge({ indice, bucket, th }) {
  const col = BUCKETS[bucket].color, cx = 130, cy = 124, r = 104;
  const a = Math.PI * (1 - indice / 100), x = cx + r * Math.cos(a), y = cy - r * Math.sin(a);
  const arc = (from, to, color) => {
    const a0 = Math.PI * (1 - from / 100), a1 = Math.PI * (1 - to / 100);
    return <path d={`M ${cx + r * Math.cos(a0)} ${cy - r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy - r * Math.sin(a1)}`} stroke={color} strokeWidth="13" fill="none" strokeLinecap="round" />;
  };
  return (
    <svg width="260" height="150" viewBox="0 0 260 150" aria-label={`Indice ${indice}`}>
      {arc(0, th.conserver, "#1f7a4d")}{arc(th.conserver, th.arbitrer, "#b5611f")}{arc(th.arbitrer, 100, "#a4341f")}
      <line x1={cx} y1={cy} x2={x} y2={y} stroke={col} strokeWidth="3" strokeLinecap="round" /><circle cx={cx} cy={cy} r="7" fill={col} />
      <text x={cx} y={cy - 34} textAnchor="middle" style={{ ...mono, fontSize: 40, fontWeight: 700, fill: C.navy }}>{indice}</text>
      <text x={cx} y={cy - 16} textAnchor="middle" style={{ fontSize: 11, fill: C.inkSoft, letterSpacing: 1 }}>/ 100</text>
    </svg>
  );
}
function DimBar({ d }) {
  const col = d.score >= 65 ? "#a4341f" : d.score >= 40 ? "#b5611f" : "#1f7a4d";
  return (
    <div style={{ padding: "13px 0", borderBottom: `1px solid ${C.line}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 14.5 }}>{d.label}</div>
        <div style={{ ...mono, fontSize: 13, color: col, fontWeight: 700 }}>{Math.round(d.score)}<span style={{ color: C.inkSoft, fontWeight: 400 }}> · {Math.round(d.w * 100)}%</span></div>
      </div>
      <div style={{ height: 6, background: "#eee7db", borderRadius: 99, margin: "8px 0 9px", overflow: "hidden" }}><div style={{ width: `${d.score}%`, height: "100%", background: col, borderRadius: 99 }} /></div>
      <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.5 }}>{d.reason}</div>
    </div>
  );
}

export default function Arbitrage() {
  usePageMeta("Conserver ou vendre", "Indice d'arbitrage de votre actif.", { path: "/arbitrage", noindex: true });
  const { dossier, setSituation } = useDossier();
  const { bien, estimation: estim, situation } = dossier;
  const up = (k, v) => setSituation({ [k]: v });

  if (!estim) {
    return (
      <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "80px 20px", textAlign: "center", color: C.inkSoft }}>
          <h1 style={{ ...serif, fontWeight: 400, color: C.ink }}>Estimez d'abord l'actif</h1>
          <p>L'arbitrage s'appuie sur la valeur produite par le moteur d'estimation.</p>
          <Link to="/estimer" style={{ display: "inline-block", marginTop: 12, background: C.blue, color: "#fff", padding: "12px 18px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>Aller à l'estimation →</Link>
        </div>
      </div>
    );
  }

  const res = computeArbitrage(bien, situation, estim, ARBITRAGE_CONFIG);
  const b = BUCKETS[res.bucket];
  const th = ARBITRAGE_CONFIG.thresholds;
  const top = [...res.dims].sort((a, c) => c.score * c.w - a.score * a.w).slice(0, 3);

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ background: `linear-gradient(160deg,${C.navy},${C.navy2})`, color: "#fff", padding: "34px 20px 40px" }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <span style={{ color: C.bronze, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Décision patrimoniale · arbitrage d'actif</span>
          <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,38px)", margin: "10px 0 6px" }}>Conserver cet actif, ou procéder à son arbitrage ?</h1>
          <p style={{ color: "#c4cee0", maxWidth: 600, fontSize: 15.5, margin: 0 }}>La valeur provient de votre estimation ({fmtE(estim.central)}). Complétez votre situation patrimoniale.</p>
        </div>
      </div>

      <div style={{ maxWidth: 1020, margin: "0 auto", padding: "26px 20px 70px" }} className="cols">
        <div style={ui.card}>
          <div style={{ background: C.navy, color: "#fff", borderRadius: 11, padding: "13px 15px", marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: "#b9c7d4", letterSpacing: 1, textTransform: "uppercase" }}>Valeur du dossier</div>
            <div style={{ ...mono, fontSize: 24, fontWeight: 700 }}>{fmtE(estim.central)}</div>
            <div style={{ ...mono, fontSize: 11.5, color: "#b9c7d4" }}>{ASSETS[bien.asset].label} · taux implicite {fmtPct(estim.rendementImplicite)}</div>
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.bronzeDeep, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>Votre situation</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, alignItems: "end" }}>
            <Field label="Régime"><select style={ui.input} value={situation.regime} onChange={(e) => up("regime", e.target.value)}><option value="particulier">Détention directe (IR)</option><option value="is">Société (IS)</option></select></Field>
            <Field label="Détention (ans)"><input style={ui.input} type="number" value={situation.annees} onChange={(e) => up("annees", +e.target.value)} /></Field>
            <Field label="Prix d'acquisition (€)"><input style={ui.input} type="number" value={situation.prixAchat} onChange={(e) => up("prixAchat", +e.target.value)} /></Field>
            <Field label="Capital restant dû (€)"><input style={ui.input} type="number" value={situation.crd} onChange={(e) => up("crd", +e.target.value)} /></Field>
            {situation.regime === "is" && <Field label="Amortissements (€)"><input style={ui.input} type="number" value={situation.amort} onChange={(e) => up("amort", +e.target.value)} /></Field>}
            <Field label="DPE"><select style={ui.input} value={situation.dpe ?? "D"} onChange={(e) => up("dpe", e.target.value)}>{Object.keys(DPE).map((k) => <option key={k} value={k}>{k}</option>)}</select></Field>
            <Field label="Capex < 3 ans (€)"><input style={ui.input} type="number" value={situation.capex} onChange={(e) => up("capex", +e.target.value)} /></Field>
            <Field label="Réemploi visé (%)"><input style={ui.input} type="number" step="0.1" value={situation.remploi} onChange={(e) => up("remploi", +e.target.value)} /></Field>
          </div>
          <Link to="/fiscalite" style={{ display: "block", textAlign: "center", marginTop: 8, background: "transparent", color: C.blue, border: `1.5px solid ${C.blue}`, padding: "11px", borderRadius: 10, textDecoration: "none", fontWeight: 700, fontSize: 14 }}>Simuler la fiscalité de cession →</Link>
        </div>

        <div className="stack">
          <div style={{ ...ui.card, borderTop: `4px solid ${b.color}`, display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
            <Gauge indice={res.indice} bucket={res.bucket} th={th} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase", color: C.inkSoft }}>Indice d'arbitrage</div>
              <div style={{ ...serif, fontSize: 30, color: b.color, margin: "2px 0 4px" }}>{b.label}</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.5 }}>{b.lead}</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(105px,1fr))", gap: 1, background: C.line, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
            {[["Valeur", fmtE(estim.central)], ["Valorisation acquise", +situation.prixAchat ? fmtPct(res.diag.gain, 1) : "—"], ["LTV", fmtPct(res.diag.ltv, 1)], ["Rendt f. propres", fmtPct(res.diag.roe, 1)], ["Rendt net", fmtPct(res.diag.yieldNet, 1)]].map(([l, v]) => (
              <div key={l} style={{ background: "#fff", padding: "12px 13px" }}><div style={{ fontSize: 11, color: C.inkSoft, marginBottom: 4 }}>{l}</div><div style={{ ...mono, fontSize: 15, fontWeight: 700 }}>{v}</div></div>
            ))}
          </div>

          <div style={{ background: C.navy, color: "#fff", borderRadius: 14, padding: 20 }}>
            <div style={{ color: C.bronze, fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 700, marginBottom: 10 }}>Les principaux déterminants</div>
            <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
              {top.map((d) => <li key={d.key} style={{ fontSize: 14, color: "#d3dcea", lineHeight: 1.5 }}><strong style={{ color: "#fff" }}>{d.label}</strong> — {d.reason}</li>)}
            </ol>
          </div>

          <div style={{ ...ui.card, padding: "6px 20px 18px" }}>
            <div style={{ fontWeight: 700, fontSize: 15, margin: "14px 0 2px" }}>Les six signaux en détail</div>
            {res.dims.map((d) => <DimBar key={d.key} d={d} />)}
          </div>

          <p style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.5 }}>Indice indicatif. La fiscalité doit être validée par votre notaire et votre expert-comptable.</p>
        </div>
      </div>
    </div>
  );
}
