/* ============================================================================
   src/theme.js — Tokens de design partagés (source unique)
   Bleu marine et or relevés sur le logo (#0D1E2E / #B28911).
   Les mêmes valeurs sont exposées en variables CSS dans src/global.css.
   ========================================================================== */

export const C = {
  navy: "#0d1e2e",
  navy2: "#142c42",
  blue: "#1d4468",
  blueSoft: "#e9eff5",
  bronze: "#d3a82c",      // or clair, sur fond marine
  bronzeDeep: "#80620a",  // or foncé, lisible sur fond blanc
  paper: "#f5f7f9",
  paper2: "#ffffff",
  line: "#d9e0e7",
  ink: "#14222f",
  inkSoft: "#51616f",
  good: "#1f7a4d",
  warn: "#9a4f12",
  bad: "#a4341f",
};

export const mono = {
  fontFamily: "'IBM Plex Mono',ui-monospace,monospace",
  fontVariantNumeric: "tabular-nums",
};

export const serif = { fontFamily: "'DM Serif Display',Georgia,serif" };

export const ui = {
  input: { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 8, border: `1px solid ${C.line}`, background: "#fff", fontSize: 16, color: C.ink, fontFamily: "inherit" },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: C.inkSoft, marginBottom: 5 },
  card: { background: C.paper2, border: `1px solid ${C.line}`, borderRadius: 12, padding: 20 },
};
