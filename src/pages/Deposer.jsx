/* ============================================================================
   src/pages/Deposer.jsx — Dépôt d'actif + dataroom
   Pré-rempli depuis le dossier (bien + estimation). Checklist dataroom.
   Transmission à un conseiller → capture lead cédant.
   ========================================================================== */

import { useState } from "react";
import { useDossier } from "../store/dossier";
import { captureLead } from "../lib/lead";
import { ASSETS } from "../lib/referentiel";
import { fmtE } from "../lib/format";
import { C, serif, ui } from "../theme";

const DOCS = [
  ["titre", "Titre de propriété", true], ["bail", "Bail commercial 3/6/9 et avenants", true], ["etat_locatif", "État locatif / quittancements", true],
  ["tf", "Avis de taxe foncière", true], ["dpe", "DPE tertiaire / audit énergétique", true], ["amiante", "Diagnostic amiante (DTA)", false],
  ["erp", "État des risques (ERP)", false], ["plans", "Plans et attestation de surface", false], ["charges", "Charges et budget prévisionnel", false], ["urba", "PLU / certificat d'urbanisme", false],
];
function Field({ label, children }) { return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}</div>; }

export default function Deposer() {
  const { dossier } = useDossier();
  const b = dossier.bien, estim = dossier.estimation;
  const [form, setForm] = useState({
    adresse: "", email: "", tel: "",
    asset: b.asset, surface: b.surface, prix: estim ? Math.round(estim.central) : "", loyer: b.occupe ? b.loyerHTHC : "", desc: "",
  });
  const [dataroom, setDataroom] = useState({ titre: true, bail: b.occupe });
  const [sent, setSent] = useState(false);
  const up = (k, v) => setForm((s) => ({ ...s, [k]: v }));
  const toggle = (k) => setDataroom((d) => ({ ...d, [k]: !d[k] }));
  const filled = DOCS.filter((d) => dataroom[d[0]]).length;

  const submit = async () => {
    if (!form.email) return;
    await captureLead({ type: "cedant", email: form.email, nom: form.adresse, tel: form.tel, payload: { ASSET: ASSETS[form.asset].label, PRIX: form.prix, DATAROOM: `${filled}/${DOCS.length}` } });
    setSent(true);
  };

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ background: `linear-gradient(160deg,${C.navy},${C.navy2})`, color: "#fff", padding: "34px 20px 40px" }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <span style={{ color: C.bronze, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Espace cédant · dépôt et dataroom</span>
          <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,38px)", margin: "10px 0 4px" }}>Déposez votre actif et sa dataroom</h1>
          <p style={{ color: "#c4cee0", maxWidth: 600, fontSize: 15.5, margin: 0 }}>{estim ? `Pré-rempli depuis votre estimation (${fmtE(estim.central)}).` : "Renseignez votre actif ; une estimation préalable le pré-remplit automatiquement."}</p>
        </div>
      </div>

      <div style={{ maxWidth: 1020, margin: "0 auto", padding: "26px 20px 70px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, alignItems: "start" }}>
        <div style={ui.card}>
          <h3 style={{ marginTop: 0, fontSize: 17 }}>L'actif</h3>
          <Field label="Adresse"><input style={ui.input} value={form.adresse} onChange={(e) => up("adresse", e.target.value)} placeholder="12 rue de Nantes, Rennes" /></Field>
          <Field label="Type"><select style={ui.input} value={form.asset} onChange={(e) => up("asset", e.target.value)}>{Object.entries(ASSETS).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}</select></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Surface (m²)"><input style={ui.input} type="number" value={form.surface} onChange={(e) => up("surface", e.target.value)} /></Field>
            <Field label="Prix souhaité (€)"><input style={ui.input} type="number" value={form.prix} onChange={(e) => up("prix", e.target.value)} /></Field>
          </div>
          <Field label="Loyer annuel si loué (€)"><input style={ui.input} type="number" value={form.loyer} onChange={(e) => up("loyer", e.target.value)} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Adresse e-mail"><input style={ui.input} value={form.email} onChange={(e) => up("email", e.target.value)} /></Field>
            <Field label="Téléphone"><input style={ui.input} value={form.tel} onChange={(e) => up("tel", e.target.value)} /></Field>
          </div>
          <Field label="Précisions"><textarea style={{ ...ui.input, minHeight: 64, resize: "vertical" }} value={form.desc} onChange={(e) => up("desc", e.target.value)} placeholder="Bail, locataire, travaux récents…" /></Field>
          {sent ? (
            <div style={{ background: "#eef6f1", border: `1px solid #cfe3d6`, borderRadius: 10, padding: 14, color: C.good, fontWeight: 700, textAlign: "center" }}>✓ Transmis. Un conseiller vous recontacte sous 24 h.</div>
          ) : (
            <button onClick={submit} disabled={!form.email} style={{ width: "100%", border: "none", borderRadius: 10, padding: "13px", background: C.blue, color: "#fff", fontWeight: 700, fontSize: 15, cursor: form.email ? "pointer" : "default", opacity: form.email ? 1 : 0.6, fontFamily: "inherit" }}>Transmettre à un conseiller</button>
          )}
        </div>

        <div style={ui.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Dataroom sécurisée</h3>
            <span style={{ background: filled >= 5 ? "#e3f1ea" : C.blueSoft, color: filled >= 5 ? C.good : C.blue, fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 99 }}>{filled}/{DOCS.length} pièces</span>
          </div>
          <p style={{ fontSize: 13, color: C.inkSoft, margin: "0 0 14px" }}>Une dataroom complète accélère la vente et sécurise la négociation. Cochez les pièces disponibles.</p>
          <div style={{ display: "grid", gap: 7 }}>
            {DOCS.map(([k, label, req]) => {
              const done = dataroom[k];
              return (
                <button key={k} onClick={() => toggle(k)} style={{ display: "flex", alignItems: "center", gap: 11, textAlign: "left", cursor: "pointer", padding: "10px 12px", borderRadius: 9, fontFamily: "inherit", width: "100%", border: `1px solid ${done ? C.good : C.line}`, background: done ? "#eef6f1" : "#fff" }}>
                  <span style={{ width: 20, height: 20, borderRadius: 5, flexShrink: 0, display: "grid", placeItems: "center", background: done ? C.good : "#fff", border: `1.5px solid ${done ? C.good : C.line}`, color: "#fff", fontSize: 13, fontWeight: 800 }}>{done ? "✓" : ""}</span>
                  <span style={{ flex: 1, fontSize: 13.5 }}>{label}</span>
                  {req && !done && <span style={{ fontSize: 11, color: C.warn, fontWeight: 700 }}>requis</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
