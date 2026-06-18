/* ============================================================================
   netlify/functions/lead.js — Capture lead → Brevo
   Crée ou met à jour le contact et l'affecte à la liste selon le type.
   Variables : BREVO_API_KEY, BREVO_LIST_ENTREPRISE (investisseurs/cédants),
   BREVO_LIST_RDV (rendez-vous). Repli sur BREVO_LIST_ENTREPRISE.
   ========================================================================== */

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const { type, email, nom = "", tel = "", payload = {} } = JSON.parse(event.body || "{}");
    if (!email) return { statusCode: 400, body: JSON.stringify({ error: "email requis" }) };

    const listRdv = parseInt(process.env.BREVO_LIST_RDV, 10);
    const listEnt = parseInt(process.env.BREVO_LIST_ENTREPRISE, 10);
    const listId = type === "rdv" && listRdv ? listRdv : listEnt;

    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": process.env.BREVO_API_KEY, accept: "application/json" },
      body: JSON.stringify({
        email,
        attributes: { NOM: nom, SMS: tel, SOURCE: "capital-et-murs", TYPE_LEAD: type, ...payload },
        listIds: listId ? [listId] : undefined,
        updateEnabled: true,
      }),
    });

    if (!res.ok && res.status !== 204) {
      const detail = await res.text();
      return { statusCode: 502, body: JSON.stringify({ error: "brevo", detail }) };
    }
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: "indisponible" }) };
  }
};
