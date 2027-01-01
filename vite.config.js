import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { IDENTITE } from "./src/lib/identite.js";

export default defineConfig({
  plugins: [react(), { name: "adresse-site", transformIndexHtml: { order: "pre", handler: (html) => html.replaceAll("%SITE%", IDENTITE.site) } }],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
