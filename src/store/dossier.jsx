/* ============================================================================
   src/store/dossier.jsx — Le dossier qui circule
   Un seul état partagé : le bien estimé une fois alimente l'arbitrage et la
   fiscalité sans ressaisie. Persisté en sessionStorage (survit aux navigations).
   ========================================================================== */

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { DEFAULT_BIEN, DEFAULT_SITUATION } from "../lib/referentiel";

const KEY = "cm_dossier_v2";
const DossierContext = createContext(null);

function load() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { bien: { ...DEFAULT_BIEN, ...d.bien }, estimation: d.estimation || null, bail: d.bail || null, situation: { ...DEFAULT_SITUATION, ...d.situation } };
    }
  } catch (_) {}
  return { bien: DEFAULT_BIEN, estimation: null, bail: null, situation: DEFAULT_SITUATION };
}

export function DossierProvider({ children }) {
  const [dossier, setDossier] = useState(load);

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify(dossier)); } catch (_) {}
  }, [dossier]);

  const setBien = useCallback((patch) => setDossier((d) => ({ ...d, bien: { ...d.bien, ...patch }, estimation: null })), []);
  const setEstimation = useCallback((estimation) => setDossier((d) => ({ ...d, estimation })), []);
  const setSituation = useCallback((patch) => setDossier((d) => ({ ...d, situation: { ...d.situation, ...patch } })), []);
  /* Résultat du diagnostic de bail : { loyer, ecart, rappel, clause } */
  const setBail = useCallback((bail) => setDossier((d) => ({ ...d, bail })), []);
  const reset = useCallback(() => setDossier({ bien: DEFAULT_BIEN, estimation: null, bail: null, situation: DEFAULT_SITUATION }), []);

  return (
    <DossierContext.Provider value={{ dossier, setBien, setEstimation, setSituation, setBail, reset }}>
      {children}
    </DossierContext.Provider>
  );
}

export function useDossier() {
  const ctx = useContext(DossierContext);
  if (!ctx) throw new Error("useDossier doit être utilisé dans <DossierProvider>");
  return ctx;
}
