/* src/components/ui.jsx — Primitives partagées */
import { useId, cloneElement } from "react";
import { Link } from "react-router-dom";

export function Hero({ sur, titre, children, large }) {
  return (
    <section className="hero"><div className={"wrap" + (large ? "" : "")}>
      {sur && <p className="small gold" style={{ margin: "0 0 10px", fontWeight: 600 }}>{sur}</p>}
      <h1>{titre}</h1>
      {children}
    </div></section>
  );
}

export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, "aria-describedby": hint ? id + "h" : undefined })}
      {hint && <div className="hint" id={id + "h"}>{hint}</div>}
    </div>
  );
}

/* Liste déroulante depuis un objet { clé: { label } } ou { clé: "libellé" } */
export function Choix({ label, hint, options, value, onChange }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([k, o]) => <option key={k} value={k}>{typeof o === "string" ? o : o.label}</option>)}
      </select>
    </Field>
  );
}

/* Montant ou nombre : reste vide tant que rien n'est saisi */
export function Nombre({ label, hint, value, onChange, placeholder, step, min = 0 }) {
  return (
    <Field label={label} hint={hint}>
      <input type="number" inputMode="decimal" min={min} step={step || "any"} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? "" : +e.target.value)} />
    </Field>
  );
}

export function Lignes({ rows }) {
  return <dl className="lines">{rows.filter(Boolean).map(([k, v, cls]) => <div key={k} className={cls || ""}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>;
}

export function Bouton({ to, kind = "navy", full, children, ...p }) {
  const cls = `btn ${kind}${full ? " full" : ""}`;
  return to ? <Link className={cls} to={to} {...p}>{children}</Link> : <button type="button" className={cls} {...p}>{children}</button>;
}

/* Bloc de contenu : section ouverte, ou repliable (le bilan l'ouvre à l'impression) */
export function Bloc({ titre, replie, ouvert, children }) {
  if (!replie) return <section className="card"><h3>{titre}</h3>{children}</section>;
  return <details className="card detail" open={ouvert}><summary><h3>{titre}</h3></summary>{children}</details>;
}
