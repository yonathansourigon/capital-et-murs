/* ============================================================================
   src/lib/seo.js — Métadonnées par page
   usePageMeta règle <title> et meta description au montage ; le prerender
   les capture dans le HTML statique pour le SEO.
   ========================================================================== */

import { useEffect } from "react";

const SUFFIX = " · Capital & murs";

export function usePageMeta(title, description) {
  useEffect(() => {
    if (title) document.title = title + SUFFIX;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.setAttribute("name", "description"); document.head.appendChild(m); }
      m.setAttribute("content", description);
    }
  }, [title, description]);
}
