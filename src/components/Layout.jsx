/* src/components/Layout.jsx — En-tête, pied de page, consentement */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { IDENTITE } from "../lib/identite";
import { GTM_ID, chargerGtm, enregistrerConsentement, lireConsentement } from "../lib/tracking";
import { MIN_MENU, VENTES } from "../data/ventes";
import logo from "../assets/logo.png";

const NAV = [["/estimer", "Valeur de mes murs"], ["/diagnostic-bail", "Mon bail"], ["/conserver-ou-vendre", "Conserver ou vendre"], ["/investisseurs", "Acheter"], ...(VENTES.length >= MIN_MENU ? [["/ventes", "Ventes réalisées"]] : []), ["/actualites", "Actualités"], ["/rendez-vous", "Contact"]];

export function Header() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  return (
    <header className="top"><div className="wrap">
      <Link to="/"><img src={logo} alt="Capital & murs, accueil" width="178" height="46" /></Link>
      <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Fermer" : "Menu"}</button>
      <nav id="nav" className={open ? "open" : ""}>{NAV.map(([to, l]) => <NavLink key={to} to={to}>{l}</NavLink>)}</nav>
    </div></header>
  );
}

export function Footer() {
  return (
    <footer className="foot"><div className="wrap">
      <p><strong style={{ color: "#fff" }}>Capital & murs</strong>, murs commerciaux et immeubles à Rennes. Une marque de {IDENTITE.societe} ({IDENTITE.enseigne}) · {IDENTITE.adresse} · <a href={"tel:" + IDENTITE.telLien}>{IDENTITE.tel}</a></p>
      <p style={{ marginTop: 6 }}>Carte professionnelle T {IDENTITE.carteT}. Estimations et simulations indicatives.</p>
      <div className="row"><Link to="/deposer">Présenter mes murs</Link><Link to="/conserver-ou-vendre">Conserver ou vendre</Link><Link to="/immeuble">Vendre un immeuble</Link><Link to="/local-vide">Local vide</Link><Link to="/diagnostic-bail">Diagnostic de bail</Link><Link to="/prix-murs-commerciaux-rennes">Prix à Rennes</Link><Link to="/barometre-murs-commerciaux-rennes">Baromètre</Link><Link to="/actualites">Actualités</Link><Link to="/simulateur">Simulateur</Link><Link to="/assistant">Assistant</Link><Link to="/honoraires">Honoraires</Link><Link to="/mentions-legales">Mentions légales</Link><Link to="/confidentialite">Confidentialité</Link></div>
    </div></footer>
  );
}

export function Consentement() {
  const [voir, setVoir] = useState(false);
  useEffect(() => { if (!GTM_ID) return; const c = lireConsentement(); if (c === "oui") chargerGtm(); else if (!c) setVoir(true); }, []);
  if (!voir) return null;
  const choisir = (v) => { enregistrerConsentement(v); setVoir(false); };
  return (
    <div className="consent" role="dialog" aria-label="Mesure d'audience">
      <p className="small">Acceptez-vous la mesure d'audience ? Elle nous aide à savoir quelles pages sont utiles. Le site fonctionne de la même façon si vous refusez.</p>
      <div className="row" style={{ marginTop: 12 }}><button className="btn line" onClick={() => choisir("non")}>Refuser</button><button className="btn line" onClick={() => choisir("oui")}>Accepter</button></div>
    </div>
  );
}
