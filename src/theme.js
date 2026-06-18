/* ============================================================================
   src/theme.js — Tokens de design partagés (source unique)
   Importé par toutes les pages et composants. Aucune dépendance.
   ========================================================================== */

export const C = {
  navy: "#0a1628",
  navy2: "#101f38",
  blue: "#0048a8",
  blueSoft: "#e8eef7",
  bronze: "#b4a890",
  bronzeDeep: "#8a7a5c",
  paper: "#f6f4ef",
  paper2: "#ffffff",
  line: "#dfdcd4",
  ink: "#1a2230",
  inkSoft: "#5a6477",
  good: "#1f7a4d",
  warn: "#b5611f",
  bad: "#a4341f",
};

export const mono = {
  fontFamily: "'IBM Plex Mono',ui-monospace,monospace",
  fontVariantNumeric: "tabular-nums",
};

export const serif = { fontFamily: "'DM Serif Display',serif" };

/* À déclarer une fois dans index.html (ou un global.css) :
   <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet"> */
export const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap";

/* Styles de base réutilisables */
export const ui = {
  input: { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 9, border: `1px solid ${C.line}`, background: "#fff", fontSize: 14.5, color: C.ink, fontFamily: "inherit" },
  label: { display: "block", fontSize: 12, fontWeight: 600, color: C.inkSoft, marginBottom: 5 },
  card: { background: C.paper2, border: `1px solid ${C.line}`, borderRadius: 14, padding: 20 },
};
