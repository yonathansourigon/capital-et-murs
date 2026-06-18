/* ============================================================================
   src/pages/Assistant.jsx — Assistant d'expertise
   Appelle la fonction Netlify /assistant (la clé API reste serveur).
   ========================================================================== */

import { useState, useRef, useEffect } from "react";
import { C, serif, ui } from "../theme";

const HELLO = "Bonjour. Je suis l'assistant d'expertise de Capital & murs. Interrogez-moi sur la valorisation d'un actif, un taux de rendement, un bail commercial ou la fiscalité d'une cession.";
const SUGG = [
  "Comment valorise-t-on un local loué 24 000 €/an en centre-ville ?",
  "Quel taux de rendement viser sur un entrepôt à Rennes ?",
  "En quoi un bail 3/6/9 ferme influence-t-il la valeur ?",
  "Détention directe ou société à l'IS : quelle différence à la cession ?",
];

export default function Assistant() {
  const [msgs, setMsgs] = useState([{ role: "assistant", content: HELLO }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const next = [...msgs, { role: "user", content: text }];
    setMsgs(next); setInput(""); setLoading(true);
    try {
      const r = await fetch("/.netlify/functions/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.content })) }),
      });
      const data = await r.json();
      setMsgs((m) => [...m, { role: "assistant", content: data.text || "Je n'ai pas pu formuler de réponse ; reformulez votre question." }]);
    } catch (_) {
      setMsgs((m) => [...m, { role: "assistant", content: "Connexion momentanément indisponible. Réessayez, ou sollicitez un rendez-vous avec un conseiller." }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ background: C.paper, minHeight: "100vh", fontFamily: "'DM Sans',system-ui,sans-serif", color: C.ink }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "28px 20px 40px" }}>
        <span style={{ color: C.bronzeDeep, fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 700 }}>Assistant d'expertise · immobilier d'entreprise</span>
        <h1 style={{ ...serif, fontWeight: 400, fontSize: "clamp(22px,4vw,32px)", margin: "10px 0 16px" }}>Un conseil disponible en continu</h1>

        <div style={{ ...ui.card, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", height: "62vh", minHeight: 420 }}>
          <div style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 12, background: C.paper }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
                <div style={{ padding: "11px 14px", borderRadius: 13, fontSize: 14.5, lineHeight: 1.5, whiteSpace: "pre-wrap", background: m.role === "user" ? C.blue : "#fff", color: m.role === "user" ? "#fff" : C.ink, border: m.role === "user" ? "none" : `1px solid ${C.line}` }}>{m.content}</div>
              </div>
            ))}
            {loading && <div style={{ alignSelf: "flex-start", padding: "11px 14px", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 13, color: C.inkSoft, fontSize: 14 }}>Analyse en cours…</div>}
            <div ref={endRef} />
          </div>
          {msgs.length <= 1 && (
            <div style={{ display: "flex", gap: 8, padding: "10px 12px", flexWrap: "wrap", borderTop: `1px solid ${C.line}`, background: "#fff" }}>
              {SUGG.map((s) => <button key={s} onClick={() => setInput(s)} style={{ fontSize: 12.5, padding: "7px 11px", borderRadius: 99, border: `1px solid ${C.line}`, background: C.paper, color: C.inkSoft, cursor: "pointer", fontFamily: "inherit" }}>{s}</button>)}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, padding: 12, borderTop: `1px solid ${C.line}`, background: "#fff" }}>
            <input style={{ ...ui.input, flex: 1 }} value={input} placeholder="Votre question…" onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
            <button onClick={send} disabled={loading || !input.trim()} style={{ border: "none", borderRadius: 10, padding: "10px 18px", background: C.blue, color: "#fff", fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit", opacity: loading || !input.trim() ? 0.6 : 1 }}>Envoyer</button>
          </div>
        </div>
        <p style={{ fontSize: 12, color: C.inkSoft, marginTop: 12 }}>Réponses générées par intelligence artificielle, à titre indicatif. Pour un avis de valeur signé ou un conseil fiscal, sollicitez un rendez-vous avec un conseiller.</p>
      </div>
    </div>
  );
}
