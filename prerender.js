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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, "dist");
const PORT = 4317;

const ROUTES = ["/", "/estimer", "/immeuble", "/local-vide", "/diagnostic-bail", "/conserver-ou-vendre", "/ventes", "/prix-murs-commerciaux-rennes", "/investisseurs", "/simulateur", "/deposer", "/assistant", "/rendez-vous", "/honoraires", "/mentions-legales", "/confidentialite"];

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

  await browser.close();
  server.close();
  console.log(`SSG terminé — ${ROUTES.length} routes.`);
})();
