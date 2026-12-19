/* ============================================================================
   src/pages/Fiscalite.jsx — Fiscalité de cession
   Prix de cession = valeur du dossier (VERROUILLÉE). Situation partagée avec
   l'arbitrage. Comparateur trois régimes + détail + produit net.
   ========================================================================== */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { calcIR, calcIS, calcExploitant } from "../lib/fiscalite";
import { FISCAL } from "../lib/config";
import { fmtE, fmtPct, clamp } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { C, mono, serif, ui } from "../theme";

const REG = {
  ir: { color: C.good, label: "Détention directe / SCI à l'IR", short: "IR" },
  is: { color: C.bad, label: "Société à l'IS", short: "IS" },
  exp: { color: C.blue, label: "Murs inscrits à l'actif d'exploitation", short: "Exploitation" },
};
function Field({ label, children, hint }) { return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}{hint && <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 3 }}>{hint}</div>}</div>; }
function Row({ l, v, col, strong }) {
  return <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: strong ? 14.5 : 13.5, padding: strong ? "4px 0" : "2px 0" }}><span style={{ color: strong ? C.ink : C.inkSoft, fontWeight: strong ? 700 : 400, flex: 1 }}>{l}</span><span style={{ ...mono, color: col || C.ink, fontWeight: strong ? 800 : 600, whiteSpace: "nowrap" }}>{v}</span></div>;
}

export default function Fiscalite() {
  usePageMeta("Fiscalité de cession", "Produit net selon votre mode de détention.", { path: "/fiscalite", noindex: true });
  const { dossier, setSituation } = useDossier();
  const { estimation: estim, situation } = dossier;
  const up = (k, v) => setSituation({ [k]: v });
  const [opt, setOpt] = useState({ tmi: 0.30, psPro: FISCAL.psPro, distribuer: true });
  const upOpt = (k, v) => setOpt((s) => ({ ...s, [k]: v }));
  const [detail, setDetail] = useState("ir");

  if (!estim) {
    return (
      <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "80px 20px", textAlign: "center", color: C.inkSoft }}>
          <h1 style={{ ...serif, fontWeight: 400, color: C.ink }}>Estimez d'abord l'actif</h1>
          <p>Le prix de cession est repris de votre estimation.</p>
          <Link to="/estimer" style={{ display: "inline-block", marginTop: 12, background: C.blue, color: "#fff", padding: "12px 18px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>Aller à l'estimation →</Link>
        </div>
      </div>
    );
  }

  const prixVente = estim.central;
  const p = { prixVente, prixAchat: +situation.prixAchat || 0, frais: +situation.frais || 0, travaux: +situation.travaux || 0, annees: +situation.annees || 0, amort: +situation.amort || 0, tmi: opt.tmi, bati: estim.mode !== "foncier", distribuer: opt.distribuer };
  const all = { ir: calcIR(p), is: calcIS(p), exp: calcExploitant({ ...p, psRate: opt.psPro }) };
  const mainlevee = (+situation.crd || 0) > 0 ? FISCAL.mainleveeForfait : 0;
  const produitNet = (r) => r.net - (+situation.crd || 0) - mainlevee;
  const maxNet = Math.max(all.ir.net, all.is.net, all.exp.net, 1);
  const ecart = maxNet - Math.min(all.ir.net, all.is.net, all.exp.net);
  const d = all[detail];

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ background: `linear-gradient(160deg,${C.navy},${C.navy2})`, color: "#fff", padding: "34px 20px 40px" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto" }}>
          <span style={{ color: C.bronze, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Fiscalité de cession · immobilier d'entreprise</span>
          <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,38px)", margin: "10px 0 6px" }}>Quel produit net selon votre structure ?</h1>
          <p style={{ color: "#c4cee0", maxWidth: 620, fontSize: 15.5, margin: 0 }}>Prix de cession repris de votre estimation : {fmtE(prixVente)}.</p>
        </div>
      </div>

      <div style={{ maxWidth: 1040, margin: "0 auto", padding: "26px 20px 70px" }} className="cols">
        <div style={ui.card}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.bronzeDeep, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>L'opération</div>
          <Field label="Prix de cession (€)" hint="Verrouillé — issu de l'estimation"><input style={{ ...ui.input, background: C.paper, color: C.inkSoft }} value={Math.round(prixVente)} readOnly /></Field>
          <Field label="Prix d'acquisition (€)"><input style={ui.input} type="number" value={situation.prixAchat} onChange={(e) => up("prixAchat", +e.target.value)} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, alignItems: "end" }}>
            <Field label="Frais d'acq. (€)"><input style={ui.input} type="number" value={situation.frais} onChange={(e) => up("frais", +e.target.value)} /></Field>
            <Field label="Travaux (€)"><input style={ui.input} type="number" value={situation.travaux} onChange={(e) => up("travaux", +e.target.value)} /></Field>
            <Field label="Détention (ans)"><input style={ui.input} type="number" value={situation.annees} onChange={(e) => up("annees", +e.target.value)} /></Field>
            <Field label="Amortissements (€)"><input style={ui.input} type="number" value={situation.amort} onChange={(e) => up("amort", +e.target.value)} /></Field>
          </div>
          <div style={{ borderTop: `1px solid ${C.line}`, margin: "4px 0 12px" }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, alignItems: "end" }}>
            <Field label="TMI (court terme)"><select style={ui.input} value={opt.tmi} onChange={(e) => upOpt("tmi", +e.target.value)}>{[0, 0.11, 0.30, 0.41, 0.45].map((t) => <option key={t} value={t}>{Math.round(t * 100)} %</option>)}</select></Field>
            <Field label="Prélèv. sociaux (exploitation)"><select style={ui.input} value={opt.psPro} onChange={(e) => upOpt("psPro", +e.target.value)}><option value={0.172}>17,2 %</option><option value={0.186}>18,6 %</option></select></Field>
          </div>
          <Field label="Capital restant dû (€)"><input style={ui.input} type="number" value={situation.crd} onChange={(e) => up("crd", +e.target.value)} /></Field>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}><input type="checkbox" checked={opt.distribuer} onChange={(e) => upOpt("distribuer", e.target.checked)} style={{ accentColor: C.blue, width: 16, height: 16 }} />IS : distribution en dividendes (PFU 31,4 %)</label>
        </div>

        <div className="stack">
          {!p.prixAchat && <div className="note warn">Indiquez votre prix d'acquisition : sans lui, la totalité du prix est traitée comme une plus-value.</div>}
          <div style={ui.card}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>Produit net après impôt — les trois régimes</div>
            <div style={{ display: "grid", gap: 14 }}>
              {["ir", "exp", "is"].map((k) => {
                const r = all[k], reg = REG[k], isIS = k === "is";
                return (
                  <div key={k}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700 }}>{reg.label}{isIS && opt.distribuer ? " · après distribution" : ""}</span>
                      <span style={{ ...mono, fontSize: 16, fontWeight: 800, color: reg.color }}>{fmtE(r.net)}</span>
                    </div>
                    <div style={{ height: 26, background: "#f0ece3", borderRadius: 7, overflow: "hidden" }}>
                      <div style={{ width: `${clamp((r.net / maxNet) * 100, 4, 100)}%`, height: "100%", background: reg.color, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}><span style={{ ...mono, fontSize: 11, color: "#fff", fontWeight: 700 }}>imposition {fmtE(r.impot)}</span></div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 16, padding: "12px 14px", background: C.blueSoft, borderRadius: 10, fontSize: 13, lineHeight: 1.5 }}>Un écart de <strong>{fmtE(ecart)}</strong> sépare les régimes. La détention longue favorise la détention directe (exonération à 22 et 30 ans) ; la société à l'IS, très efficiente en détention, devient la plus coûteuse à la cession dès lors que l'actif est largement amorti.</div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(REG).map(([k, reg]) => <button key={k} onClick={() => setDetail(k)} style={{ flex: 1, minWidth: 110, border: `1.5px solid ${detail === k ? reg.color : C.line}`, background: detail === k ? reg.color : "#fff", color: detail === k ? "#fff" : C.inkSoft, borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{reg.short}</button>)}
          </div>

          <div style={{ ...ui.card, borderTop: `4px solid ${REG[detail].color}` }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Détail — {REG[detail].label}</div>
            {detail === "ir" && (<div style={{ display: "grid", gap: 3 }}>
              <Row l={`Frais d'acquisition retenus${d.fraisRetenus > (+situation.frais || 0) ? " (forfait 7,5 %)" : ""}`} v={fmtE(d.fraisRetenus)} />
              <Row l={`Travaux retenus${d.travauxRetenus > (+situation.travaux || 0) ? " (forfait 15 %)" : ""}`} v={fmtE(d.travauxRetenus)} />
              <Row l="Plus-value brute" v={fmtE(d.base)} strong />
              <Row l={`Abattement IR (${Math.round(d.abIR * 100)} %)`} v={"− " + fmtE(d.base * d.abIR)} col={C.good} />
              <Row l="Imposition IR 19 %" v={fmtE(d.ir)} col={C.warn} />
              <Row l={`PS ${fmtPct(FISCAL.psRate, 1)} (abatt. ${Math.round(d.abPS * 100)} %)`} v={fmtE(d.ps)} col={C.warn} />
              <Row l="Surtaxe (> 50 000 €)" v={d.sur > 0 ? "− " + fmtE(d.sur) : "—"} col={C.warn} />
              <div style={{ borderTop: `1px solid ${C.line}`, margin: "8px 0" }} />
              <Row l="Imposition totale" v={fmtE(d.impot)} col={C.bad} strong /><Row l="Taux effectif" v={fmtPct(d.taux, 1)} />
            </div>)}
            {detail === "is" && (<div style={{ display: "grid", gap: 3 }}>
              <Row l="Valeur nette comptable" v={fmtE(d.vnc)} /><Row l="Plus-value (prix − VNC)" v={fmtE(d.base)} strong />
              <Row l="IS (15 % ≤ 42 500 €, 25 % au-delà)" v={"− " + fmtE(d.is)} col={C.warn} /><Row l="Net conservé en société" v={fmtE(d.netSociete)} strong />
              <div style={{ borderTop: `1px solid ${C.line}`, margin: "8px 0" }} />
              <Row l="Distribution — PFU 31,4 %" v={opt.distribuer ? "− " + fmtE(d.pfu) : "non distribué"} col={C.warn} />
              <Row l="Produit net pour l'associé" v={fmtE(d.netPersonnel)} col={C.bad} strong /><Row l="Taux effectif global" v={fmtPct(d.taux, 1)} />
            </div>)}
            {detail === "exp" && (<div style={{ display: "grid", gap: 3 }}>
              <Row l="Valeur nette comptable" v={fmtE(d.vnc)} /><Row l="Plus-value totale" v={fmtE(d.base)} strong />
              <Row l={`PV court terme → TMI ${Math.round(opt.tmi * 100)} %`} v={"− " + fmtE(d.impotCT)} col={C.warn} />
              <Row l={`PV long terme — abatt. 151 septies B (${Math.round(d.abLT * 100)} %)`} v={fmtE(d.pvLT * (1 - d.abLT))} />
              <Row l="Imposition PV LT (12,8 % + PS)" v={"− " + fmtE(d.impotLT)} col={C.warn} />
              <div style={{ borderTop: `1px solid ${C.line}`, margin: "8px 0" }} />
              <Row l="Imposition totale" v={fmtE(d.impot)} col={C.bad} strong /><Row l="Taux effectif" v={fmtPct(d.taux, 1)} />
            </div>)}

            <div style={{ marginTop: 16, background: C.navy, color: "#fff", borderRadius: 11, padding: "16px 18px" }}>
              <div style={{ fontSize: 11.5, color: "#b9c7d4", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>Produit net de cession — {REG[detail].label}</div>
              <Row l="Prix de cession" v={fmtE(prixVente)} col="#cdd8ea" /><Row l="− Imposition" v={"− " + fmtE(d.impot)} col="#e3a89b" />
              <Row l="− Capital restant dû" v={"− " + fmtE(+situation.crd || 0)} col="#e3a89b" /><Row l="− Mainlevée" v={mainlevee ? "− " + fmtE(mainlevee) : "—"} col="#e3a89b" />
              <div style={{ borderTop: "1px solid #1d2d49", margin: "8px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><strong style={{ fontSize: 15 }}>Produit net de cession</strong><span style={{ ...mono, fontSize: 26, fontWeight: 800, color: C.bronze }}>{fmtE(produitNet(d))}</span></div>
            </div>
          </div>

          <p style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.5 }}>Barèmes 2026. Estimation indicative : cotisations sociales du court terme, apport-cession (150-0 B ter), démembrement et régimes d'exonération non intégrés. À valider par votre notaire et votre expert-comptable.</p>
        </div>
      </div>
    </div>
  );
}
