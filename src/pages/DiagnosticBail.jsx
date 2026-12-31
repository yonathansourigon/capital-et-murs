/* ============================================================================
   src/pages/DiagnosticBail.jsx — Le loyer est-il à jour, et que dit le calendrier ?
   Lien pour les courriers : /diagnostic-bail?ref=A123
   Calculs sur l'appareil du visiteur (lib/bail). Le loyer saisi alimente /estimer.
   ========================================================================== */
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { ILC } from "../data/ilc";
import { echeances, effetValeur, fmtDate, indexer, jour, libTrimestre, pointsBail, resumeEcart } from "../lib/bail";
import { PRIME_FINANCEMENT } from "../lib/config";
import { arrondiBas, fmtE, fmtPct } from "../lib/format";
import { memoriserRef } from "../lib/lead";
import { usePageMeta } from "../lib/seo";
import { Bouton, Choix, Field, Hero, Lignes, Nombre } from "../components/ui";
import LeadForm from "../components/LeadForm";

const CLAUSE = { oui: "Oui, sur l'ILC (loyers commerciaux)", verifier: "Je ne sais pas", non: "Non" };
const PME = { oui: "Oui, moins de 250 salariés", non: "Non, grande entreprise" };
const TRIMESTRES = [["", "Choisir…"], ...Object.keys(ILC).map((k) => [k, libTrimestre(k)])];
const RENDEMENT = PRIME_FINANCEMENT.credit + PRIME_FINANCEMENT.central;

export default function DiagnosticBail() {
  usePageMeta("Bail commercial : votre loyer est-il à jour ?", "Propriétaire d'un local commercial : calculez le loyer après indexation ILC, le rappel possible et les échéances de votre bail. Gratuit, sans inscription.", { path: "/diagnostic-bail" });
  const { dossier, setBien } = useDossier();
  const [params] = useSearchParams();
  const naviguer = useNavigate();
  const [f, setF] = useState({ effet: "", clause: "oui", derniere: "", loyer: "", trimestre: "", encaisse: dossier.bien.loyerHTHC || "", pme: "oui" });
  const [adresse, setAdresse] = useState("");
  const up = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  useState(() => memoriserRef(params.get("ref"))); // avant le premier rendu du formulaire, qui affiche la référence

  const effet = jour(f.effet), derniere = jour(f.derniere) || effet, maintenant = new Date();
  const futur = effet > maintenant || derniere > maintenant;
  const ok = effet && derniere && !futur && +f.loyer > 0 && +f.encaisse > 0 && f.trimestre;
  const r = ok && indexer({ loyer: +f.loyer, encaisse: +f.encaisse, derniere, trimestre: f.trimestre, pme: f.pme === "oui" }, maintenant);
  const e = ok && echeances(effet, maintenant), points = ok && pointsBail({ clause: f.clause, loyer: +f.loyer }, r, e.prolonge);
  const max = ok && Math.max(...r.etapes.map((x) => x.loyer));
  const rappel = f.clause === "oui" ? r?.rappel : 0;
  const estimer = () => { setBien({ occupe: true, loyerHTHC: +f.encaisse }); naviguer("/estimer"); };

  return (
    <>
      <Hero titre={<>Votre bail commercial : <span className="gold">le loyer est-il à jour ?</span></>}>
        <p>Calculez le loyer après indexation, le rappel possible et les prochaines échéances. Gratuit, sans inscription.</p>
      </Hero>
      <div className="wrap body stack" style={{ gap: 34 }}>
        <section className="cols">
          <div className="card">
            <h3>Votre bail</h3>
            <Field label="Date d'effet du bail"><input type="date" value={f.effet} onChange={(x) => up("effet")(x.target.value)} /></Field>
            <Choix label="Le bail prévoit-il une indexation chaque année ?" options={CLAUSE} value={f.clause} onChange={up("clause")} />
            <Field label="Dernière indexation appliquée" hint="Laissez vide si le loyer n'a jamais été indexé."><input type="date" value={f.derniere} onChange={(x) => up("derniere")(x.target.value)} /></Field>
            <Nombre label="Loyer annuel à cette date (€)" hint="Hors taxes et hors charges. Loyer de départ si aucune indexation." value={f.loyer} onChange={up("loyer")} placeholder="Ex. : 24 000" />
            <Field label="Indice utilisé à cette date" hint="Il figure dans le bail ou sur le dernier avis d'indexation."><select value={f.trimestre} onChange={(x) => up("trimestre")(x.target.value)}>{TRIMESTRES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Nombre label="Loyer annuel encaissé aujourd'hui (€)" hint="Hors taxes et hors charges." value={f.encaisse} onChange={up("encaisse")} placeholder="Ex. : 24 000" />
            <Choix label="Votre locataire est-il une petite ou moyenne entreprise ?" hint="La hausse annuelle a été limitée à 3,5 % pour elles entre 2022 et 2024." options={PME} value={f.pme} onChange={up("pme")} />
          </div>

          {!ok ? <div className="card" aria-live="polite"><h3>{futur ? "Vérifiez les dates" : "Votre résultat s'affichera ici"}</h3><p className="soft">{futur ? "La date d'effet et la dernière indexation doivent être passées." : "Il manque la date d'effet, les deux loyers ou l'indice. Munissez-vous du bail et du dernier avis d'échéance."}</p><p className="soft" style={{ marginTop: 10 }}>Le calcul couvre les indices depuis 2019. Pour une indexation plus ancienne, <a href="#avis">demandez-nous de lire votre bail</a>.</p></div> : (
            <div className="stack" aria-live="polite">
              <div className="value">
                <div className="sub">{f.clause === "non" ? "Loyer après révision à demander, indicatif" : "Loyer annuel après indexation"}</div>
                <div className="big num">{fmtE(r.loyer)}</div>
                <div className="sub">{resumeEcart(r.ecart)}</div>
              </div>
              <div className="card">
                <Lignes rows={[
                  ["Rappel possible, cinq ans au plus", f.clause === "verifier" ? "à vérifier" : fmtE(rappel), "total"],
                  r.ecart > 1 && ["Effet possible sur la valeur, acte en mains", "+ " + fmtE(arrondiBas(effetValeur(r.ecart, RENDEMENT)))],
                  ...e.dates.map(([l, d]) => [l, fmtDate(d)]),
                ]} />
                <p className="small soft" style={{ margin: "10px 0 16px" }}>Montants hors taxes. Le rappel suppose un loyer encaissé constant depuis la dernière indexation. Effet sur la valeur au rendement de {fmtPct(RENDEMENT, 1)}. Échéances d'un bail de neuf ans, non renouvelé.{r.incomplet && " Le dernier indice nécessaire n'est pas encore intégré : le calcul s'arrête à l'année précédente."}</p>
                <Bouton kind="navy" full onClick={estimer}>Estimer mes murs avec ce loyer</Bouton>
              </div>
            </div>
          )}
        </section>

        {ok && <section className="cols even">
          <div className="card">
            <h3>Le loyer, année par année</h3>
            <div className="annees">{r.etapes.map((x, i) => (
              <div key={x.trimestre}><span>{x.date.getFullYear()}</span><div className="barre" aria-hidden="true"><i style={{ width: (x.loyer / max) * 100 + "%" }} /></div><b className="num">{fmtE(x.loyer)}</b>
                <small>{i ? `${x.variation >= 0 ? "+" : ""}${fmtPct(x.variation)}, ${libTrimestre(x.trimestre)}${x.plafonne ? ", plafonné" : ""}` : `Point de départ, ${libTrimestre(x.trimestre)}`}</small></div>
            ))}</div>
          </div>
          <div className="card">
            <h3>Points à vérifier</h3>
            <ul className="todo">{points.map((p) => <li key={p.titre}><strong>{p.titre}</strong><span className="soft">{p.texte}</span></li>)}</ul>
          </div>
        </section>}

        <section className="cols even" id="avis">
          <div>
            <h2>Faites lire votre bail</h2>
            <p className="soft" style={{ marginTop: 10 }}>Le calcul dépend de ce que le bail prévoit réellement. Nous vérifions l'indexation, les échéances, la répartition des charges et les garanties, puis nous vous disons ce que ces points changent pour la valeur de vos murs.</p>
            <p className="soft" style={{ marginTop: 10 }}>Cette lecture est gratuite et ne vous engage pas à vendre. Votre locataire n'est pas contacté.</p>
            <p className="small soft" style={{ marginTop: 14 }}>Diagnostic indicatif, qui ne constitue pas une consultation juridique. Indices : <a href="https://www.insee.fr/fr/statistiques/9192818">INSEE</a>. Loi du 26 mai 2026 : <a href="https://entreprendre.service-public.gouv.fr/actualites/A18929">Service Public</a>.</p>
          </div>
          <div className="card">
            <LeadForm type="diagnostic_bail" bouton="Demander la lecture de mon bail" succes="Nous vous répondons pour convenir de la transmission de votre bail."
              payload={{ ADRESSE: adresse, ACTIF: "Murs commerciaux", LOYER: f.encaisse, DATE_BAIL: f.effet, INDEXATION: CLAUSE[f.clause], ...(ok ? { LOYER_INDEXE: Math.round(r.loyer), RAPPEL_POSSIBLE: f.clause === "verifier" ? "à vérifier" : Math.round(rappel) } : {}) }}>
              <Field label="Adresse du local"><input value={adresse} onChange={(x) => setAdresse(x.target.value)} autoComplete="off" /></Field>
            </LeadForm>
          </div>
        </section>
      </div>
    </>
  );
}
