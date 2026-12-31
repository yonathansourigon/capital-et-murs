/* ============================================================================
   src/lib/documents.js — Prépare les fichiers du bail avant l'envoi
   L'envoi est limité à 6 Mo encodés. Les photos sont réduites ; un PDF trop lourd (scan)
   est converti en images, page par page, sur l'appareil du visiteur.
   ========================================================================== */
const LIMITE = 5.6e6; // caractères base64, marge comprise
const MAX_PAGES = 40;
export class ErreurDocument extends Error { constructor(code) { super(code); this.code = code; } }

const lire64 = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = () => ko(new ErreurDocument("illisible")); r.readAsDataURL(blob); });
const estPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

function toile(l, h, dessiner) {
  const c = document.createElement("canvas"); c.width = Math.round(l); c.height = Math.round(h);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return Promise.resolve(dessiner(x, c)).then(() => c);
}
const jpeg = (c, q) => c.toDataURL("image/jpeg", q).split(",")[1];

/* Baisse la qualité, puis la définition, jusqu'à tenir dans la place réservée à la page */
async function reduire(rendre, place) {
  for (const [cote, q] of [[1800, 0.75], [1600, 0.6], [1500, 0.45], [1300, 0.4], [1100, 0.35]]) {
    const data = jpeg(await rendre(cote), q);
    if (data.length <= place) return { type: "image/jpeg", data };
  }
  throw new ErreurDocument("trop_lourd");
}

async function image(f) {
  const url = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = url; await i.decode();
    return (cote) => { const k = Math.min(1, cote / Math.max(i.naturalWidth, i.naturalHeight)); return toile(i.naturalWidth * k, i.naturalHeight * k, (x, c) => x.drawImage(i, 0, 0, c.width, c.height)); };
  } catch (_) { throw new ErreurDocument("format"); } finally { setTimeout(() => URL.revokeObjectURL(url), 60e3); }
}

async function pagesPdf(f) {
  const [pdfjs, w] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = w.default;
  let doc; try { doc = await pdfjs.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise; } catch (_) { throw new ErreurDocument("illisible"); }
  if (doc.numPages > MAX_PAGES) throw new ErreurDocument("trop_long_doc");
  return Array.from({ length: doc.numPages }, (_, n) => async (cote) => {
    const p = await doc.getPage(n + 1), v = p.getViewport({ scale: 1 }), vue = p.getViewport({ scale: cote / Math.max(v.width, v.height) });
    return toile(vue.width, vue.height, (x) => p.render({ canvasContext: x, viewport: vue }).promise);
  });
}

/** @param {File[]} fichiers @returns {Promise<{type:string,data:string}[]>} */
export async function preparer(fichiers) {
  if (fichiers.some((f) => !estPdf(f) && !f.type.startsWith("image/"))) throw new ErreurDocument("format");
  if (fichiers.some((f) => f.size > 60e6)) throw new ErreurDocument("trop_lourd");
  const tel = [], rendus = [], pdfs = fichiers.filter(estPdf), legers = pdfs.reduce((s, f) => s + f.size, 0) * 4 / 3 <= (pdfs.length < fichiers.length ? LIMITE / 2 : LIMITE);
  for (const f of fichiers) {
    if (!estPdf(f)) rendus.push(await image(f));
    else if (legers) tel.push({ type: "application/pdf", data: await lire64(f) });
    else rendus.push(...await pagesPdf(f));
  }
  if (tel.length + rendus.length > MAX_PAGES) throw new ErreurDocument("trop_long_doc");
  const place = (LIMITE - tel.reduce((s, x) => s + x.data.length, 0)) / Math.max(1, rendus.length);
  for (const r of rendus) tel.push(await reduire(r, place));
  return tel;
}
