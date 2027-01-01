/* src/App.jsx — Routeur + dossier partagé */
import { BrowserRouter, MemoryRouter, Routes, Route, Navigate } from "react-router-dom";
import { DossierProvider } from "./store/dossier";
import { Consentement, Footer, Header } from "./components/Layout";
import Accueil from "./pages/Accueil";
import Estimer from "./pages/Estimer";
import Bilan from "./pages/Bilan";
import Arbitrage from "./pages/Arbitrage";
import Fiscalite from "./pages/Fiscalite";
import Deposer from "./pages/Deposer";
import Investisseurs from "./pages/Investisseurs";
import Simulateur from "./pages/Simulateur";
import Assistant from "./pages/Assistant";
import Immeuble from "./pages/Immeuble";
import LocalVide from "./pages/LocalVide";
import DiagnosticBail from "./pages/DiagnosticBail";
import Ventes from "./pages/Ventes";
import Prix from "./pages/Prix";
import RendezVous from "./pages/RendezVous";
import Actualites, { Actualite } from "./pages/Actualites";
import Barometre from "./pages/Barometre";
import Suivi from "./pages/Suivi";
import { Confidentialite, Honoraires, MentionsLegales } from "./pages/Legal";

const Router = import.meta.env?.VITE_PREVIEW === "1" ? MemoryRouter : BrowserRouter;

export default function App() {
  return (
    <Router>
      <DossierProvider>
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Accueil />} />
            <Route path="/estimer" element={<Estimer />} />
            <Route path="/bilan" element={<Bilan />} />
            <Route path="/conserver-ou-vendre" element={<Arbitrage />} />
            <Route path="/arbitrage" element={<Navigate to="/conserver-ou-vendre" replace />} />
            <Route path="/fiscalite" element={<Fiscalite />} />
            <Route path="/deposer" element={<Deposer />} />
            <Route path="/investisseurs" element={<Investisseurs />} />
            <Route path="/simulateur" element={<Simulateur />} />
            <Route path="/immeuble" element={<Immeuble />} />
            <Route path="/local-vide" element={<LocalVide />} />
            <Route path="/diagnostic-bail" element={<DiagnosticBail />} />
            <Route path="/ventes" element={<Ventes />} />
            <Route path="/prix-murs-commerciaux-rennes" element={<Prix />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/rendez-vous" element={<RendezVous />} />
            <Route path="/actualites" element={<Actualites />} />
            <Route path="/actualites/:slug" element={<Actualite />} />
            <Route path="/barometre-murs-commerciaux-rennes" element={<Barometre />} />
            <Route path="/barometre-murs-commerciaux-rennes/:edition" element={<Barometre />} />
            <Route path="/suivi" element={<Suivi />} />
            <Route path="/honoraires" element={<Honoraires />} />
            <Route path="/mentions-legales" element={<MentionsLegales />} />
            <Route path="/confidentialite" element={<Confidentialite />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
        <Consentement />
      </DossierProvider>
    </Router>
  );
}
