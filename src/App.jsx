/* ============================================================================
   src/App.jsx — Routeur + dossier global
   DossierProvider enveloppe toute l'application : la valeur estimée circule
   d'une page à l'autre. Routes Phase 2 actives ; Phase 3 en placeholder.
   ========================================================================== */

import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { DossierProvider } from "./store/dossier";
import Accueil from "./pages/Accueil";
import Estimer from "./pages/Estimer";
import Arbitrage from "./pages/Arbitrage";
import Fiscalite from "./pages/Fiscalite";
import Deposer from "./pages/Deposer";
import Investisseurs from "./pages/Investisseurs";
import Assistant from "./pages/Assistant";
import RendezVous from "./pages/RendezVous";
import { C, serif } from "./theme";

const NAV = [
  ["/estimer", "Estimer"],
  ["/arbitrage", "Arbitrage"],
  ["/fiscalite", "Fiscalité"],
  ["/deposer", "Déposer"],
  ["/investisseurs", "Investisseurs"],
  ["/assistant", "Assistant"],
  ["/rendez-vous", "Rendez-vous"],
];

function Header() {
  const { pathname } = useLocation();
  return (
    <header style={{ background: C.navy, position: "sticky", top: 0, zIndex: 30 }}>
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "0 20px", display: "flex", alignItems: "center", gap: 16, height: 60 }}>
        <Link to="/estimer" style={{ display: "flex", alignItems: "center", textDecoration: "none" }}>
          <img src="/logo.png" alt="Capital & murs — Investissements immobiliers" style={{ height: 32, width: "auto" }} />
        </Link>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 3, overflowX: "auto" }}>
          {NAV.map(([to, label]) => {
            const active = pathname === to;
            return <Link key={to} to={to} style={{ color: active ? "#fff" : "#b9c4d6", background: active ? C.blue : "transparent", borderRadius: 8, padding: "7px 12px", fontSize: 13.5, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap" }}>{label}</Link>;
          })}
        </nav>
      </div>
    </header>
  );
}

function Placeholder({ title }) {
  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "80px 20px", textAlign: "center", fontFamily: "'DM Sans',system-ui,sans-serif" }}>
      <h1 style={{ ...serif, fontWeight: 400, color: C.ink }}>{title}</h1>
      <p style={{ color: C.inkSoft }}>Module livré en Phase 3.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <DossierProvider>
        <Header />
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/estimer" element={<Estimer />} />
          <Route path="/arbitrage" element={<Arbitrage />} />
          <Route path="/fiscalite" element={<Fiscalite />} />
          <Route path="/deposer" element={<Deposer />} />
          <Route path="/investisseurs" element={<Investisseurs />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/rendez-vous" element={<RendezVous />} />
          <Route path="*" element={<Navigate to="/estimer" replace />} />
        </Routes>
      </DossierProvider>
    </BrowserRouter>
  );
}
