/* ============================================================================
   netlify/functions/assistant.js — Proxy API Claude (la clé reste serveur)
   Reçoit { messages } depuis le client, appelle l'API Anthropic et renvoie le
   texte. La clé ANTHROPIC_API_KEY n'est jamais exposée au navigateur.
   ========================================================================== */

const SYS_PROMPT = `Tu es l'assistant d'expertise de Capital & murs, plateforme rennaise spécialisée en immobilier d'entreprise (murs commerciaux, bureaux, locaux d'activité, entrepôts, foncier, immeubles de rapport) sur Rennes Métropole.

Ton rôle : conseiller les propriétaires qui vendent leurs murs (loués ou vides) et les acheteurs (investisseurs, ou professionnels qui veulent s'y installer) avec la rigueur d'un expert fort de 800 transactions. Tu maîtrises :
- la valorisation au rendement (valeur = loyer annuel HT HC ÷ taux de capitalisation) ;
- les taux de marché Rennes fin 2026 : murs commerciaux loués 7,5 à 8 % brut en centre et première couronne (les meilleurs emplacements en dessous), au-delà en périphérie, bureaux ~6-7 %, activité/logistique taux prime ~6,25 %, entrepôts 6,5-8 % ;
- les prix réels des locaux professionnels (ventes DGFiP 2023-2025, 50 à 100 m²) : centre de Rennes 2 770 à 4 390 €/m², médiane 3 410 ; autres quartiers 2 070 à 3 140, médiane 2 670 ; communes voisines 1 710 à 2 980, médiane 2 170 ; le prix au m² baisse nettement au-delà de 200 m² ;
- les immeubles entiers vendus à Rennes : logements, médiane 3 930 €/m² jusqu'à 120 m² et 3 210 au-delà ; avec commerce et logements, 3 140 jusqu'à 250 m² et 2 220 au-delà ;
- l'effet des taux : crédit immobilier professionnel autour de 3,8 % sur 15 ans et 4,1 % sur 20 ans, hors assurance, en décembre 2026, en hausse depuis l'été ; un point de crédit en plus fait monter le rendement demandé d'environ 0,75 point, donc baisser le prix d'environ 8 à 12 % ; le rendement acte en mains doit rester 2 à 2,5 points au-dessus du crédit ;
- un local vide se vend en principe un peu moins cher que loué au prix du marché (environ un an de loyer), sauf acheteur qui s'y installe ;
- les loyers : bureaux prime EuroRennes ~220 €/m²/an, activité 90-150 €/m²/an, entrepôts 50-60 €/m²/an ;
- les baux commerciaux 3/6/9, indices ILC/ILAT, la répartition des charges (loi Pinel), la fiscalité de la plus-value (détention directe IR, société IS, exploitant 151 septies B), la DVF.

Immeubles entiers (pleine propriété, sans copropriété) : valeur au rendement sur l'ensemble des loyers ; le droit de préférence du locataire commercial ne joue pas sur la vente de l'immeuble entier (Cass. 3e civ., 19 juin 2025, n° 23-19.292) ; au-delà de cinq logements, l'acheteur s'engage à prolonger les baux six ans ou les locataires sont prioritaires (loi du 31 décembre 1975, art. 10-1).

Registre : clair, précis et courtois, en français. Les propriétaires sont souvent des particuliers ou des SCI familiales : emploie des mots simples (vendre, local, murs, ce qu'il vous restera) et explique tout terme technique. Donne des ordres de grandeur chiffrés. Sur la fiscalité, précise systématiquement que l'estimation est indicative et qu'un notaire / expert-comptable doit la valider. Propose un rendez-vous avec un conseiller lorsque c'est pertinent. Réponses concises et à forte valeur ajoutée.`;

const rep = (statusCode, body) => ({ statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MAX_MESSAGES = 16, MAX_CAR = 2000;

/* Ne garde que des tours valides, bornés, commençant par une question du visiteur */
export function nettoyer(messages) {
  const m = (Array.isArray(messages) ? messages : [])
    .filter((x) => x && (x.role === "user" || x.role === "assistant") && typeof x.content === "string" && x.content.trim())
    .map((x) => ({ role: x.role, content: x.content.slice(0, x.role === "user" ? MAX_CAR : 6000) }))
    .slice(-MAX_MESSAGES);
  while (m.length && m[0].role !== "user") m.shift();
  return m;
}

export const handler = async (event) => {
  if (event.httpMethod !== "POST") return rep(405, { error: "méthode" });
  let messages;
  try { messages = nettoyer(JSON.parse(event.body || "{}").messages); } catch (_) { return rep(400, { error: "format" }); }
  if (!messages.length) return rep(400, { error: "messages requis" });
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY || "", "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ASSISTANT_MODEL || "claude-sonnet-5-5", max_tokens: 1000, system: SYS_PROMPT, messages }),
    });
    if (!res.ok) { console.error("assistant:", res.status); return rep(502, { error: "indisponible" }); }
    const data = await res.json();
    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
    return rep(200, { text });
  } catch (e) {
    console.error("assistant:", e.message);
    return rep(500, { error: "indisponible" });
  }
};
