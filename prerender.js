/* ============================================================================
   prerender.js — SSG post-build (Puppeteer)
   Sert `dist/` localement, visite chaque route publique et écrit son HTML
   statique pour le SEO. Lancé après `vite build` (voir netlify.toml).
   Dépendance dev : puppeteer.

   Les routes dépendant de l'état de session (/bilan, /fiscalite) ne sont
   pas pré-rendues : elles s'affichent côté client après l'estimation.
   ========================================================================== */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";
import { ACTUALITES } from "./src/data/actualites/index.js";
import { CHEMIN, EDITIONS, cheminEdition } from "./src/data/barometre/index.js";
import { IDENTITE } from "./src/lib/identite.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, "dist");
const PORT = 4317;

const ROUTES = ["/", "/estimer", "/immeuble", "/local-vide", "/diagnostic-bail", "/conserver-ou-vendre", "/ventes", "/prix-murs-commerciaux-rennes", "/investisseurs", "/simulateur", "/deposer", "/assistant", "/rendez-vous", "/honoraires", "/mentions-legales", "/confidentialite", ...EDITIONS.map(cheminEdition), "/actualites", ...ACTUALITES.map((a) => "/actualites/" + a.slug)];

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".ico": "image/x-icon" };

function serve() {
  return http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    let file = path.join(DIST, url);
    if (!path.extname(file)) file = path.join(DIST, "app.html"); // coquille vierge
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end("404"); }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  });
}

(async () => {
  // Coquille neutre pour les pages non pré-rendues (évite d'afficher l'accueil une fraction de seconde)
  fs.copyFileSync(path.join(DIST, "index.html"), path.join(DIST, "app.html"));
  const server = serve().listen(PORT);
  const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"] });
  const page = await browser.newPage();

  for (const route of ROUTES) {
    try {
      await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: "networkidle0", timeout: 30000 });
      const html = await page.content();
      const dir = route === "/" ? DIST : path.join(DIST, route);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "index.html"), html);
      console.log(`✓ pré-rendu ${route}`);
    } catch (e) {
      console.warn(`⚠ échec ${route}: ${e.message}`);
    }
  }

  // Garde-fou : rappelle les mentions encore manquantes avant mise en ligne
  for (const r of ["/honoraires", "/mentions-legales"]) {
    if (fs.readFileSync(path.join(DIST, r, "index.html"), "utf8").includes("À compléter")) console.warn(`⚠ ${r} : mentions à compléter dans src/lib/identite.js`);
  }

  // Plan du site, robots.txt et llms.txt : générés d'après les pages réellement indexables
  const pages = ROUTES.map((route) => {
    const html = fs.readFileSync(path.join(DIST, route, "index.html"), "utf8");
    const lire = (re) => (re.exec(html)?.[1] || "").replaceAll("&amp;", "&").replaceAll("&nbsp;", " ");
    const article = ACTUALITES.find((a) => "/actualites/" + a.slug === route);
    return { url: IDENTITE.site + route, article, date: article ? article.miseAJour || article.date : route === "/actualites" ? ACTUALITES[0].date : route.startsWith(CHEMIN) ? EDITIONS.find((e) => cheminEdition(e) === route).date : null, noindex: /name="robots" content="noindex/.test(html), titre: lire(/<title>([^<]*)/), description: lire(/<meta name="description" content="([^"]*)/) };
  }).filter((p) => !p.noindex);
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${p.url}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
  fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${IDENTITE.site}/sitemap.xml\n`);
  const ligne = (p) => `- [${p.titre}](${p.url}) : ${p.description}`;
  fs.writeFileSync(path.join(DIST, "llms.txt"), `# ${IDENTITE.marque}\n\n> Murs commerciaux, bureaux et immeubles à Rennes et dans sa métropole : estimation, bail commercial, vente et achat. Une marque de ${IDENTITE.societe} (${IDENTITE.enseigne}), ${IDENTITE.adresse}.\n\n## Services et outils\n\n${pages.filter((p) => !p.article).map(ligne).join("\n")}\n\n## Actualités\n\n${pages.filter((p) => p.article).map(ligne).join("\n")}\n`);

  await browser.close();
  server.close();
  console.log(`SSG terminé — ${ROUTES.length} routes.`);
})();
