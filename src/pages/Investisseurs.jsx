/* ============================================================================
   src/pages/Investisseurs.jsx — Mandat de recherche investisseur
   Soumission → capture lead (liste investisseurs Brevo) + conversion GTM.
   ========================================================================== */

import { useState } from "react";
import { captureLead } from "../lib/lead";
import { ASSETS, SECTEURS } from "../lib/referentiel";
import { fmtE } from "../lib/format";
import { C, serif, ui } from "../theme";

function Field({ label, children }) { return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}</div>; }

const SEEDS = [
  { t: "Murs commerciaux loués", s: "Centre Rennes · 95 m²", r: "5,8 %", p: "420 000 €", note: "Bail 3/6/9, enseigne nationale, 6 ans fermes restants" },
  { t: "Plateau de bureaux", s: "ViaSilva · 240 m²", r: "6,7 %", p: "615 000 €", note: "Neuf, DPE B, divisible, stationnement" },
  { t: "Local d'activité", s: "Saint-Jacques · 540 m²", r: "7,9 %", p: "690 000 €", note: "Mixte bureau/atelier, réserve foncière" },
];

export default function Investisseurs() {
  const [r, setR] = useState({ type: "murs", budget: 500000, rendement: 6.5, secteur: "centre", email: "", tel: "" });
  const [sent, setSent] = useState(false);
  const up = (k, v) => setR((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (!r.email) return;
    await captureLead({ type: "investisseur", email: r.email, tel: r.tel, payload: { TYPOLOGIE: ASSETS[r.type].label, BUDGET: r.budget, RENDEMENT_CIBLE: r.rendement, SECTEUR: r.secteur } });
    setSent(true);
  };

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ background: `linear-gradient(160deg,${C.navy},${C.navy2})`, color: "#fff", padding: "34px 20px 40px" }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <span style={{ color: C.bronze, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Espace investisseur · mandat de recherche</span>
          <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,38px)", margin: "10px 0 4px" }}>Précisez votre mandat de recherche</h1>
          <p style={{ color: "#c4cee0", maxWidth: 600, fontSize: 15.5, margin: 0 }}>Nous vous adressons les actifs correspondants avant leur mise sur le marché ; notre conseiller qualifie le rendement réel.</p>
        </div>
      </div>

      <div style={{ maxWidth: 1020, margin: "0 auto", padding: "26px 20px 70px", display: "grid", gridTemplateColumns: "minmax(280px,360px) 1fr", gap: 22, alignItems: "start" }}>
        <div style={ui.card}>
          {sent ? (
            <div style={{ textAlign: "center", padding: "20px 6px" }}>
              <div style={{ fontSize: 40 }}>✓</div>
              <h3 style={{ margin: "8px 0" }}>Mandat enregistré</h3>
              <p style={{ color: C.inkSoft, fontSize: 14 }}>Vous recevrez les actifs correspondants en avant-première. Un conseiller vous contacte pour préciser vos critères.</p>
              <button onClick={() => setSent(false)} style={{ border: `1.5px solid ${C.blue}`, background: "transparent", color: C.blue, borderRadius: 10, padding: "10px 18px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Nouveau mandat</button>
            </div>
          ) : (
            <>
              <Field label="Typologie recherchée"><select style={ui.input} value={r.type} onChange={(e) => up("type", e.target.value)}>{Object.entries(ASSETS).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}</select></Field>
              <Field label={`Budget maximum : ${fmtE(r.budget)}`}><input type="range" min="100000" max="3000000" step="50000" value={r.budget} onChange={(e) => up("budget", +e.target.value)} style={{ width: "100%", accentColor: C.blue }} /></Field>
              <Field label={`Rendement net visé : ${r.rendement.toString().replace(".", ",")} %`}><input type="range" min="3" max="10" step="0.1" value={r.rendement} onChange={(e) => up("rendement", +e.target.value)} style={{ width: "100%", accentColor: C.blue }} /></Field>
              <Field label="Secteur"><select style={ui.input} value={r.secteur} onChange={(e) => up("secteur", e.target.value)}>{Object.entries(SECTEURS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Adresse e-mail"><input style={ui.input} value={r.email} onChange={(e) => up("email", e.target.value)} placeholder="vous@societe.fr" /></Field>
              <Field label="Téléphone"><input style={ui.input} value={r.tel} onChange={(e) => up("tel", e.target.value)} placeholder="06 …" /></Field>
              <button onClick={submit} disabled={!r.email} style={{ width: "100%", border: "none", borderRadius: 10, padding: "13px", background: C.blue, color: "#fff", fontWeight: 700, fontSize: 15, cursor: r.email ? "pointer" : "default", opacity: r.email ? 1 : 0.6, fontFamily: "inherit" }}>Recevoir les actifs correspondants</button>
            </>
          )}
        </div>

        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.inkSoft, marginBottom: 10 }}>APERÇU — actifs en portefeuille</div>
          <div style={{ display: "grid", gap: 12 }}>
            {SEEDS.map((s) => (
              <div key={s.t} style={{ ...ui.card, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontWeight: 700 }}>{s.t}</div><div style={{ fontSize: 13, color: C.inkSoft }}>{s.s} · {s.note}</div></div>
                <div style={{ textAlign: "right" }}><div style={{ fontFamily: "'IBM Plex Mono',monospace", fontWeight: 800, fontSize: 18 }}>{s.p}</div><div style={{ fontFamily: "'IBM Plex Mono',monospace", color: C.bronzeDeep, fontWeight: 700, fontSize: 13 }}>rendt {s.r}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
