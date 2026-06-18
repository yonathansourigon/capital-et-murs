/* ============================================================================
   src/pages/Accueil.jsx — Page d'accueil
   Hero + deux portes (cédant / investisseur) + méthode. Registre investisseurs.
   ========================================================================== */

import { Link } from "react-router-dom";
import { usePageMeta } from "../lib/seo";
import { C, serif, ui } from "../theme";

const mono = { fontFamily: "'IBM Plex Mono',ui-monospace,monospace", fontVariantNumeric: "tabular-nums" };

function Door({ dark, tag, title, points, cta, to }) {
  return (
    <div style={{ background: dark ? C.navy : "#fff", color: dark ? "#fff" : C.ink, border: `1px solid ${dark ? C.navy : C.line}`, borderRadius: 16, padding: 26, display: "flex", flexDirection: "column" }}>
      <span style={{ alignSelf: "flex-start", background: dark ? "#f0ead9" : C.blueSoft, color: dark ? C.bronzeDeep : C.blue, fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 99 }}>{tag}</span>
      <h3 style={{ ...serif, fontWeight: 400, fontSize: 23, margin: "14px 0 16px", lineHeight: 1.15 }}>{title}</h3>
      <ul style={{ listStyle: "none", padding: 0, margin: "0 0 22px", display: "grid", gap: 10, flex: 1 }}>
        {points.map((p) => <li key={p} style={{ display: "flex", gap: 10, fontSize: 14.5, lineHeight: 1.4, color: dark ? "#cdd6e6" : C.inkSoft }}><span style={{ color: C.bronze, fontWeight: 800 }}>›</span>{p}</li>)}
      </ul>
      <Link to={to} style={{ textAlign: "center", background: dark ? C.bronze : C.blue, color: dark ? C.navy : "#fff", padding: "13px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>{cta}</Link>
    </div>
  );
}

export default function Accueil() {
  usePageMeta(
    "Immobilier d'entreprise à Rennes — estimation au rendement",
    "Plateforme d'investissement en immobilier d'entreprise sur Rennes Métropole : estimation au rendement, arbitrage, fiscalité de cession, dataroom et conseil expert. Honoraires cédant 0 €."
  );

  return (
    <div style={{ background: C.paper, color: C.ink, fontFamily: "'DM Sans',system-ui,sans-serif" }}>
      <section style={{ background: `linear-gradient(160deg,${C.navy} 0%,${C.navy2} 100%)`, color: "#fff", padding: "64px 0 72px" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "0 20px" }}>
          <span style={{ color: C.bronze, fontSize: 12.5, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>Murs commerciaux · Bureaux · Activité · Entrepôts · Foncier · Immeubles</span>
          <h1 style={{ ...serif, fontSize: "clamp(30px,5vw,52px)", lineHeight: 1.06, margin: "18px 0", fontWeight: 400 }}>La valeur d'un actif d'entreprise<br /><span style={{ color: C.bronze }}>ne s'improvise pas. Elle s'établit.</span></h1>
          <p style={{ fontSize: 18, color: "#c4cee0", maxWidth: 640, lineHeight: 1.55, margin: "0 0 30px" }}>La première plateforme rennaise dédiée à l'investissement tertiaire : valorisation <strong style={{ color: "#fff" }}>au rendement</strong>, croisement de la DVF et des références de marché, dataroom sécurisée, et l'accompagnement d'un conseiller fort de 800 transactions.</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/estimer" style={{ background: C.bronze, color: C.navy, padding: "14px 22px", borderRadius: 10, textDecoration: "none", fontWeight: 700, fontSize: 16 }}>Estimer mon actif</Link>
            <Link to="/investisseurs" style={{ background: "transparent", color: "#fff", border: "1.5px solid #3a4c6e", padding: "14px 22px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>Je recherche un actif</Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 14, marginTop: 44, maxWidth: 760 }}>
            {[["6,25 %", "taux prime activité Rennes 2025"], ["220 €", "loyer prime bureaux /m²/an"], ["800+", "transactions accompagnées"], ["0 €", "honoraires à la charge du cédant"]].map(([n, l]) => (
              <div key={l} style={{ borderLeft: `2px solid ${C.bronze}`, paddingLeft: 12 }}><div style={{ ...mono, fontSize: 24, fontWeight: 700, color: "#fff" }}>{n}</div><div style={{ fontSize: 12, color: "#92a1bd", marginTop: 3, lineHeight: 1.3 }}>{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "52px 20px 20px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
          <Door dark tag="Vous cédez" title="Cédez au juste prix, sans honoraires de vendeur"
            points={["Estimation au rendement, croisée avec les comparables DVF", "Produit net : capital restant dû, plus-value, mainlevée", "Dataroom sécurisée : bail, états locatifs, diagnostics", "Un conseiller pour la visite et la négociation"]}
            cta="Estimer et déposer mon actif" to="/estimer" />
          <Door tag="Vous investissez" title="Accédez aux actifs avant leur mise sur le marché"
            points={["Formalisez votre mandat de recherche", "Ciblez un rendement, un budget, une typologie", "Accès aux opportunités off-market et en avant-première", "Analyse du rendement conduite par un expert"]}
            cta="Déposer ma recherche" to="/investisseurs" />
        </div>
      </section>

      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "30px 20px 64px" }}>
        <h2 style={{ ...serif, fontSize: 28, fontWeight: 400, margin: "0 0 6px" }}>Une méthode de valorisation rigoureuse</h2>
        <p style={{ color: C.inkSoft, maxWidth: 640, margin: "0 0 26px" }}>Un actif tertiaire ne vaut pas son prix au mètre carré : il vaut le revenu qu'il produit, divisé par le rendement qu'attend un investisseur. C'est cette logique — et non un comparable résidentiel — qui pilote notre moteur.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
          {[["Capitalisation du revenu", "Valeur = loyer annuel ÷ taux de capitalisation, la référence des investisseurs et des experts."], ["Comparables & DVF", "Croisement des mutations réelles (DGFiP/DVF) et des références de marché par typologie."], ["Arbitrage par un expert", "Les deux méthodes sont pondérées selon l'occupation, puis arbitrées par un conseiller rennais."]].map(([t, d], i) => (
            <div key={t} style={ui.card}><div style={{ ...mono, color: C.bronzeDeep, fontWeight: 700, fontSize: 13 }}>0{i + 1}</div><div style={{ fontWeight: 700, fontSize: 16, margin: "8px 0 6px" }}>{t}</div><div style={{ color: C.inkSoft, fontSize: 14, lineHeight: 1.5 }}>{d}</div></div>
          ))}
        </div>
      </section>

      <footer style={{ background: C.navy, color: "#8395b3", padding: "28px 0" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "0 20px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 13 }}>
          <div><strong style={{ color: "#fff" }}>Capital & murs</strong> · 3 rue de Robien, 35000 Rennes · Carte T CPI 3502 2018 000 036 145</div>
          <div>Estimations indicatives · Honoraires cédant 0 €</div>
        </div>
      </footer>
    </div>
  );
}
