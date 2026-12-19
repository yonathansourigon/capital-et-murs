/* ============================================================================
   src/lib/seo.js — Métadonnées par page
   Titre, description et adresse canonique propres à chaque page ; le prerender
   les fige dans le HTML statique.
   ========================================================================== */

import { useEffect } from "react";
import { IDENTITE } from "./identite";

const SUFFIX = " · Capital & murs";

function balise(sel, tag, attrs) {
  let el = document.querySelector(sel);
  if (!el) { el = document.createElement(tag); document.head.appendChild(el); }
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
}

export function usePageMeta(title, description, { path = "/", noindex = false } = {}) {
  useEffect(() => {
    const url = IDENTITE.site + path;
    document.title = title + SUFFIX;
    balise('meta[name="description"]', "meta", { name: "description", content: description });
    balise('link[rel="canonical"]', "link", { rel: "canonical", href: url });
    balise('meta[property="og:title"]', "meta", { property: "og:title", content: title + SUFFIX });
    balise('meta[property="og:description"]', "meta", { property: "og:description", content: description });
    balise('meta[property="og:url"]', "meta", { property: "og:url", content: url });
    balise('meta[name="robots"]', "meta", { name: "robots", content: noindex ? "noindex" : "index,follow" });
  }, [title, description, path, noindex]);
}
