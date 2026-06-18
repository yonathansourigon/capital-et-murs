/* ============================================================================
   src/pages/RendezVous.jsx — Prise de rendez-vous
   Soumission → capture lead (liste RDV Brevo) + conversion GTM rdv_pris.
   ========================================================================== */

import { useState } from "react";
import { captureLead } from "../lib/lead";
import { C, serif, ui } from "../theme";

function Field({ label, children }) { return <div style={{ marginBottom: 12 }}><label style={ui.label}>{label}</label>{children}</div>; }

export default function RendezVous() {
  const [f, setF] = useState({ nom: "", email: "", tel: "", type: "estimation", msg: "" });
  const [sent, setSent] = useState(false);
  const up = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (!f.email) return;
    await captureLead({ type: "rdv", email: f.email, nom: f.nom, tel: f.tel, payload: { OBJET: f.type, MESSAGE: f.msg } });
    setSent(true);
  };

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "34px 20px 70px" }}>
        <span style={{ color: C.bronzeDeep, fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 700 }}>Expertise humaine</span>
        <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(24px,4vw,34px)", margin: "10px 0 6px" }}>Rencontrez un conseiller</h1>
        <p style={{ color: C.inkSoft, margin: "0 0 22px" }}>Vingt ans de marché, 800 transactions. Une partie représentée à la fois — jamais les deux. Bureau au 3 rue de Robien, 35000 Rennes.</p>

        <div style={ui.card}>
          {sent ? (
            <div style={{ textAlign: "center", padding: "24px 6px" }}>
              <div style={{ fontSize: 44 }}>✓</div>
              <h3 style={{ margin: "8px 0" }}>Demande transmise</h3>
              <p style={{ color: C.inkSoft }}>Un conseiller vous recontacte sous 24 heures ouvrées pour convenir du rendez-vous.</p>
              <button onClick={() => setSent(false)} style={{ border: `1.5px solid ${C.blue}`, background: "transparent", color: C.blue, borderRadius: 10, padding: "10px 18px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Nouvelle demande</button>
            </div>
          ) : (
            <>
              <Field label="Vous êtes">
                <select style={ui.input} value={f.type} onChange={(e) => up("type", e.target.value)}>
                  <option value="estimation">Cédant — je souhaite une estimation / un avis de valeur</option>
                  <option value="visite">Cédant — je souhaite une visite de l'actif</option>
                  <option value="acheteur">Investisseur — je recherche un actif</option>
                </select>
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Nom"><input style={ui.input} value={f.nom} onChange={(e) => up("nom", e.target.value)} /></Field>
                <Field label="Téléphone"><input style={ui.input} value={f.tel} onChange={(e) => up("tel", e.target.value)} /></Field>
              </div>
              <Field label="Adresse e-mail"><input style={ui.input} value={f.email} onChange={(e) => up("email", e.target.value)} /></Field>
              <Field label="Votre projet"><textarea style={{ ...ui.input, minHeight: 80, resize: "vertical" }} value={f.msg} onChange={(e) => up("msg", e.target.value)} placeholder="Adresse, typologie, échéance…" /></Field>
              <button onClick={submit} disabled={!f.email} style={{ width: "100%", border: "none", borderRadius: 10, padding: "13px", background: C.blue, color: "#fff", fontWeight: 700, fontSize: 15, cursor: f.email ? "pointer" : "default", opacity: f.email ? 1 : 0.6, fontFamily: "inherit" }}>Demander un rendez-vous</button>
              <p style={{ fontSize: 12, color: C.inkSoft, marginTop: 10, textAlign: "center" }}>Réponse sous 24 h · Honoraires cédant 0 €</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
