/* ============================================================================
   src/lib/investissement.js — Simulation d'investissement (avant impôt)
   Flux annuels, fin d'année. Revente au même taux de rendement net qu'à
   l'achat, sauf choix contraire. Aucune hypothèse de hausse des prix cachée.
   ========================================================================== */

/* Taux de rentabilité interne, par dichotomie. null si non défini. */
export function tri(flux) {
  const van = (r) => flux.reduce((s, f, t) => s + f / Math.pow(1 + r, t), 0);
  let a = -0.99, b = 10;
  if (!(van(a) > 0 && van(b) < 0)) return null;
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (van(m) > 0) a = m; else b = m; }
  return (a + b) / 2;
}

export function mensualite(capital, taux, annees) {
  const n = annees * 12, r = taux / 12;
  if (!(capital > 0) || !(n > 0)) return 0;
  return r === 0 ? capital / n : (capital * r) / (1 - Math.pow(1 + r, -n));
}
export function capitalRestant(capital, taux, annees, apres) {
  const n = annees * 12, k = Math.min(apres * 12, n), r = taux / 12;
  if (!(capital > 0) || k >= n) return 0;
  return r === 0 ? capital * (1 - k / n) : (capital * (Math.pow(1 + r, n) - Math.pow(1 + r, k))) / (Math.pow(1 + r, n) - 1);
}

/** p : { prix, frais, loyer, charges, vacance, indexation, apport, taux, duree, tauxSortie? } (taux en décimal) */
export function simuler(p) {
  const cout = p.prix * (1 + p.frais);
  const apport = Math.min(Math.max(p.apport, 0), cout), emprunt = cout - apport;
  const net = (t) => (p.loyer * (1 - p.vacance) - p.charges) * Math.pow(1 + p.indexation, t - 1);
  const annuite = mensualite(emprunt, p.taux, p.duree) * 12;
  const sortie = p.tauxSortie || net(1) / p.prix;

  const horizon = (H) => {
    const revente = Math.max(0, net(H + 1) / sortie), crd = capitalRestant(emprunt, p.taux, p.duree, H);
    const projet = [-cout], propres = [-apport];
    for (let t = 1; t <= H; t++) {
      const fin = t === H ? 1 : 0, dette = t <= p.duree ? annuite : 0;
      projet.push(net(t) + fin * revente);
      propres.push(net(t) - dette + fin * (revente - crd));
    }
    return { H, revente, crd, triProjet: tri(projet), triPropres: apport > 0 ? tri(propres) : null };
  };
  return {
    cout, apport, emprunt, annuite, revenuNet: net(1), tauxSortie: sortie,
    brut: p.loyer / p.prix, brutActe: p.loyer / cout, prime: p.loyer / cout - p.taux, netActe: net(1) / cout,
    tresorerie: net(1) - annuite, couverture: annuite > 0 ? net(1) / annuite : null,
    horizons: [5, 10, 15].map(horizon),
  };
}
