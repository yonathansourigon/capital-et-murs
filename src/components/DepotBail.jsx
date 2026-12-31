/* ============================================================================
   src/components/DepotBail.jsx — Dépôt du bail, lecture par IA, constats
   Le résultat remplit le formulaire du diagnostic ; le visiteur reste maître des données.
   ========================================================================== */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { preparer } from "../lib/documents";
import { NIVEAUX, THEMES, nettoyerLecture } from "../lib/lecture";

const PREVIEW = import.meta.env?.VITE_PREVIEW === "1";
const ERREURS = {
  format: "Ce format n'est pas pris en charge. Déposez un PDF ou des photos JPEG ou PNG.",
  trop_lourd: "Le document est trop lourd. Déposez seulement les pages du bail, sans les annexes.",
  trop_long_doc: "Le document dépasse 40 pages. Déposez seulement le bail et ses avenants, sans les annexes.",
  trop_long: "La lecture a pris trop de temps. Réessayez avec le bail seul, sans les annexes.",
  illisible: "Le document n'a pas pu être lu. Vérifiez qu'il est net et qu'il n'est pas protégé par un mot de passe.",
  pas_un_bail: "Ce document ne semble pas être un bail. Vérifiez le fichier choisi.",
  limite: "Plusieurs lectures viennent d'être demandées. Réessayez dans quelques minutes.",
  indisponible: "La lecture automatique est momentanément indisponible. Réessayez, ou remplissez le formulaire ci-dessous.",
};
const COULEUR = { favorable: "good", attention: "warn", verifier: "" };

export default function DepotBail({ onLecture }) {
  const [fichiers, setFichiers] = useState([]);
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState("choix"); // choix | preparation | lecture | lu
  const [erreur, setErreur] = useState("");
  const [lu, setLu] = useState(null);
  const champ = useRef(null), resultat = useRef(null);
  const occupe = etat === "preparation" || etat === "lecture";
  useEffect(() => { if (etat === "lu") resultat.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [etat]);

  const analyser = async () => {
    setErreur("");
    if (PREVIEW) return setErreur("Aperçu : la lecture est désactivée ici.");
    try {
      setEtat("preparation");
      const documents = await preparer(fichiers);
      setEtat("lecture");
      const r = await fetch("/api/bail", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accord, fichiers: documents }) });
      if (r.status === 429) throw { code: "limite" };
      if (r.status === 413) throw { code: "trop_lourd" };
      const d = await r.json();
      const lecture = d.lecture && nettoyerLecture(d.lecture);
      if (!lecture) throw { code: d.erreur };
      setLu(lecture); setEtat("lu"); onLecture(lecture);
    } catch (e) { setEtat("choix"); setErreur(ERREURS[e?.code] || ERREURS.indisponible); }
  };
  const recommencer = () => { setLu(null); setFichiers([]); setEtat("choix"); onLecture(null); };

  if (etat === "lu") return (
    <div className="card" ref={resultat} style={{ scrollMarginTop: 80 }}>
      <h3>Ce que dit votre bail</h3>
      <p className="soft" style={{ marginBottom: 16 }}>Les données ont été reportées dans le formulaire. Comparez-les à votre document : une lecture automatique peut se tromper.</p>
      <ul className="todo">{lu.constats.map((c, i) => <li key={i}><strong>{THEMES[c.theme]} <span className={"tag " + COULEUR[c.niveau]} style={{ marginLeft: 6 }}>{NIVEAUX[c.niveau]}</span></strong><span className="soft">{c.texte}{c.article && ` (${c.article})`}</span></li>)}</ul>
      <div style={{ marginTop: 18 }}><button type="button" className="btn line" onClick={recommencer}>Déposer un autre bail</button></div>
    </div>
  );

  return (
    <div className="card">
      <h3>Déposez votre bail, l'IA le lit pour vous</h3>
      <p className="soft" style={{ marginBottom: 14 }}>PDF ou photos, avec les avenants. L'analyse relève le loyer, l'indexation, les échéances et les clauses qui comptent pour une vente.</p>
      <input ref={champ} type="file" multiple accept="application/pdf,image/*" hidden aria-label="Fichiers du bail" onChange={(e) => { setErreur(""); setFichiers(Array.from(e.target.files)); e.target.value = ""; }} />
      <button type="button" className="depot" disabled={occupe} onClick={() => champ.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!occupe) { setErreur(""); setFichiers(Array.from(e.dataTransfer.files)); } }}>
        {fichiers.length ? <><strong>{fichiers.length === 1 ? fichiers[0].name : `${fichiers.length} fichiers choisis`}</strong><span>Changer de fichier</span></> : <><strong>Choisir un PDF ou des photos</strong><span>40 pages au plus</span></>}
      </button>
      <label className="check"><input type="checkbox" checked={accord} disabled={occupe} onChange={(e) => setAccord(e.target.checked)} /><span>J'accepte que ce document soit transmis à Anthropic, notre prestataire d'intelligence artificielle, pour être lu. Capital & murs n'en conserve pas de copie. <Link to="/confidentialite">Confidentialité</Link></span></label>
      <button type="button" className="btn gold full" disabled={!fichiers.length || !accord || occupe} onClick={analyser}>{etat === "preparation" ? "Préparation du document…" : etat === "lecture" ? "Lecture en cours, jusqu'à une minute…" : "Analyser mon bail"}</button>
      <div role="alert">{erreur && <div className="note bad" style={{ marginTop: 14 }}>{erreur}</div>}</div>
    </div>
  );
}
