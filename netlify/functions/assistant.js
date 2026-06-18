/* ============================================================================
   netlify/functions/assistant.js — Proxy API Claude (la clé reste serveur)
   Reçoit { messages } depuis le client, appelle l'API Anthropic et renvoie le
   texte. La clé ANTHROPIC_API_KEY n'est jamais exposée au navigateur.
   ========================================================================== */

const SYS_PROMPT = `Tu es l'assistant d'expertise de Capital & murs, plateforme rennaise spécialisée en immobilier d'entreprise (murs commerciaux, bureaux, locaux d'activité, entrepôts, foncier, immeubles de rapport) sur Rennes Métropole.

Ton rôle : conseiller cédants et investisseurs avec la rigueur d'un expert fort de 800 transactions. Tu maîtrises :
- la valorisation au rendement (valeur = loyer annuel HT HC ÷ taux de capitalisation) ;
- les taux de marché Rennes 2025/26 : commerces prime 5-7 %, bureaux ~6-7 %, activité/logistique taux prime ~6,25 %, entrepôts 6,5-8 % ;
- les loyers : bureaux prime EuroRennes ~220 €/m²/an, activité 90-150 €/m²/an, entrepôts 50-60 €/m²/an ;
- les baux commerciaux 3/6/9, indices ILC/ILAT, la répartition des charges (loi Pinel), la fiscalité de la plus-value (détention directe IR, société IS, exploitant 151 septies B), la DVF.

Registre : soutenu, précis, structuré, en français, adressé à une clientèle d'investisseurs avertis. Donne des ordres de grandeur chiffrés. Sur la fiscalité, précise systématiquement que l'estimation est indicative et qu'un notaire / expert-comptable doit la valider. Propose un rendez-vous avec un conseiller lorsque c'est pertinent. Réponses concises et à forte valeur ajoutée.`;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const { messages } = JSON.parse(event.body || "{}");
    if (!Array.isArray(messages) || !messages.length) return { statusCode: 400, body: JSON.stringify({ error: "messages requis" }) };

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: SYS_PROMPT,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    const data = await res.json();
    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: "indisponible" }) };
  }
};
