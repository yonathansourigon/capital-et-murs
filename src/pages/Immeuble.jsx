/* ============================================================================
   src/pages/Immeuble.jsx — Vendre un immeuble entier, en pleine propriété
   Adresse pré-remplissable depuis un courrier :
   /immeuble?ref=A123&commune=35238&secteur=centre&logements=4&loyerlogements=24000&locaux=2&loyerlocaux=25000&surface=325
   (ne jamais y placer de nom ni d'adresse)
   ========================================================================== */
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDossier } from "../store/dossier";
import { estimerImmeuble, prioritesImmeuble } from "../lib/immeuble";
import { produitNet } from "../lib/fiscalite";
import { PRIME_FINANCEMENT } from "../lib/config";
import { MARCHE } from "../data/marche";
import { memoriserRef } from "../lib/lead";
import { COMMUNES, SECTEURS } from "../lib/referentiel";
import { arrondi, arrondiBas, fmtE, fmtNum, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";
import { Choix, Field, Hero, Lignes, Nombre } from "../components/ui";
import EffetTaux from "../components/EffetTaux";
import LeadForm from "../components/LeadForm";

const REGIMES = { particulier: "En nom propre ou SCI à l'impôt sur le revenu", is: "Société à l'impôt sur les sociétés" };
const PIECES = [
  ["État locatif", "Occupant, surface, loyer, charges et échéance de chaque bail."],
  ["Baux et quittances", "Baux d'habitation, baux commerciaux, dépôts de garantie et retards éventuels."],
  ["Charges réelles", "Taxe foncière, assurance, entretien et contrats sur trois ans."],
  ["Diagnostics et travaux", "DPE de chaque logement, amiante, plomb, toiture, façade et réseaux."],
];
const pts = (x) => (x * 100).toFixed(2).replace(/0$/, "").replace(/\.0?$/, "").replace(".", ",");

export default function Immeuble() {
  usePageMeta("Vendre un immeuble entier à Rennes", "Immeuble de rapport ou mixte, commerces et logements, détenu en pleine propriété à Rennes : estimation au rendement, droits des locataires et montant qu'il vous restera.", { path: "/immeuble" });
  const { dossier, setSituation } = useDossier();
  const s = dossier.situation;
  const [params] = useSearchParams();
  const [f, setF] = useState({ commune: "35238", secteur: "centre", surface: "", nbLogements: "", loyerLogements: "", nbLocaux: "", loyerLocaux: "", videLogements: "", videLocaux: "", travaux: "" });
  const [adresse, setAdresse] = useState("");
  const up = (k) => (v) => setF((x) => ({ ...x, [k]: v })), us = (k) => (v) => setSituation({ [k]: v });

  useEffect(() => {
    memoriserRef(params.get("ref"));
    const p = {}, num = (k, c) => { if (+params.get(c) > 0) p[k] = +params.get(c); };
    if (COMMUNES[params.get("commune")]) p.commune = params.get("commune");
    if (SECTEURS[params.get("secteur")]) p.secteur = params.get("secteur");
    num("surface", "surface"); num("nbLogements", "logements"); num("loyerLogements", "loyerlogements"); num("nbLocaux", "locaux"); num("loyerLocaux", "loyerlocaux");
    if (Object.keys(p).length) setF((x) => ({ ...x, ...p }));
  }, []); // eslint-disable-line

  const r = estimerImmeuble(f), ok = r && !r.impossible;
  const droits = prioritesImmeuble(f), net = ok ? produitNet({ ...s, regime: s.regime === "is" ? "is" : "particulier" }, arrondiBas(r.central)) : null;
  const composition = [+f.nbLogements > 0 && `${f.nbLogements} logement(s)`, +f.nbLocaux > 0 && `${f.nbLocaux} local(aux) commercial(aux)`].filter(Boolean).join(", ");

  return (
    <>
      <Hero titre={<>Vendre un immeuble entier : <span className="gold">sa valeur, et ce qu'il vous restera.</span></>}>
        <p>Immeuble de rapport ou mixte, avec commerces et logements, détenu en pleine propriété. Reprenez les loyers de votre état locatif : le résultat s'affiche aussitôt.</p>
      </Hero>
      <div className="wrap body stack" style={{ gap: 34 }}>
        <section className="cols even">
          <div className="card">
            <h3>Votre immeuble</h3>
            <div className="pair">
              <Choix label="Commune" options={COMMUNES} value={f.commune} onChange={up("commune")} />
              <Choix label="Secteur" options={SECTEURS} value={f.secteur} onChange={up("secteur")} />
              <Nombre label="Nombre de logements" value={f.nbLogements} onChange={up("nbLogements")} placeholder="Ex. : 4" step="1" />
              <Nombre label="Loyers des logements par an, hors charges (€)" value={f.loyerLogements} onChange={up("loyerLogements")} placeholder="Ex. : 28 000" />
              <Nombre label="Nombre de locaux commerciaux" value={f.nbLocaux} onChange={up("nbLocaux")} placeholder="Ex. : 1" step="1" />
              <Nombre label="Loyers commerciaux par an, hors taxes (€)" value={f.loyerLocaux} onChange={up("loyerLocaux")} placeholder="Ex. : 18 000" />
            </div>
            <Nombre label="Surface totale des lots (m², facultatif)" hint="Pour comparer avec les immeubles vendus à Rennes." value={f.surface} onChange={up("surface")} />
            <details style={{ marginBottom: 10 }}><summary>Lots vides et travaux</summary><div className="pair" style={{ paddingTop: 10 }}>
              <Nombre label="Logements vides (m²)" value={f.videLogements} onChange={up("videLogements")} />
              <Nombre label="Locaux vides (m²)" value={f.videLocaux} onChange={up("videLocaux")} />
              <Nombre label="Travaux à prévoir (€)" value={f.travaux} onChange={up("travaux")} />
            </div></details>
            <details><summary>Calculer ce qu'il vous restera</summary><div style={{ paddingTop: 10 }}>
              <p className="small soft" style={{ marginBottom: 12 }}>Ces informations restent sur votre appareil : elles ne nous sont pas transmises.</p>
              <Choix label="Mode de détention" options={REGIMES} value={s.regime === "is" ? "is" : "particulier"} onChange={us("regime")} />
              <div className="pair">
                <Nombre label="Prix d'achat (€)" value={s.prixAchat} onChange={us("prixAchat")} />
                <Nombre label="Durée de détention (années)" value={s.annees} onChange={us("annees")} />
                <Nombre label="Capital restant dû (€)" value={s.crd} onChange={us("crd")} />
                {s.regime === "is" && <Nombre label="Amortissements pratiqués (€)" value={s.amort} onChange={us("amort")} />}
              </div>
            </div></details>
          </div>

          <div className="stack" aria-live="polite">
            {!r && <div className="card"><h3>Indiquez au moins un loyer</h3><p className="soft">Ou, dans « Lots vides et travaux », la surface des lots à louer. La valeur d'un immeuble se déduit d'abord de son revenu.</p></div>}
            {r?.impossible && <div className="note warn">Les travaux indiqués dépassent ce que ce revenu permet de financer. Un prix fondé sur le rendement n'a pas de sens ici : parlons-en directement.</div>}
            {ok && <>
              <section className="value">
                <div className="sub">Valeur estimée</div>
                <div className="big num"><span className="nw">{fmtE(arrondi(r.low, 1000))}</span> à <span className="nw">{fmtE(arrondiBas(r.high))}</span></div>
                <div className="sub">Prix net vendeur · valeur retenue {fmtE(arrondiBas(r.central))}{r.m2 && <> · {fmtNum(r.m2)} €/m²</>}</div>
              </section>
              {!(r.loyers > 0) && <div className="note warn">Votre immeuble est entièrement libre : cette valeur est celle d'un investisseur qui devra le louer. Un acheteur qui veut s'y installer ou le diviser peut payer nettement plus, surtout pour un bien de caractère ou avec du terrain.{" "}{r.repere ? "Regardez surtout les prix des immeubles vendus à Rennes, ci-dessous." : f.commune === "35238" ? "Indiquez la surface totale pour comparer avec les immeubles vendus à Rennes." : "Un avis sur place est indispensable."}</div>}
              <section className="card">
                <h3>Comment cette valeur est construite</h3>
                <Lignes rows={[["Loyers en place", fmtE(r.loyers)], r.possible > 0 && ["Loyer possible des lots vides", fmtE(r.possible)], r.possible > 0 && ["Revenu retenu", fmtE(r.revenu)], r.travaux > 0 && ["Travaux à la charge de l'acheteur", fmtE(r.travaux)], ["Rendement acte en mains" + (r.travaux > 0 ? ", travaux compris" : ""), fmtPct(r.rendementActe), "total"], [`Écart avec le crédit (${fmtPct(PRIME_FINANCEMENT.credit, 1)})`, `+${pts(r.prime)} points`]]} />
                <p className="small soft" style={{ marginTop: 10 }}>Plus le revenu est réparti entre plusieurs occupants, plus l'écart demandé par un investisseur se réduit : de 2,5 points jusqu'à deux lots à 2 points dès six lots. Hors du centre de Rennes, il augmente d'un demi-point en première couronne et d'un point en périphérie.{r.possible > 0 ? " Le loyer des lots vides est compté à 85 %, le temps de les relouer." : ""}</p>
              </section>
              <EffetTaux valeur={(c) => estimerImmeuble(f, c)?.central || 0}>
                L'acheteur d'un immeuble entier demande un rendement au-dessus de son crédit. Si le crédit monte, il paie moins cher le même revenu ; s'il baisse, il peut payer plus. Taux retenu : {fmtPct(PRIME_FINANCEMENT.credit, 1)} sur 15 ans, hors assurance ({MARCHE.credit.source}).
              </EffetTaux>
              {r.repere && <section className="card">
                <h3>Les immeubles vendus à Rennes</h3>
                <Lignes rows={[["Prix au m² le plus courant", `${fmtNum(r.repere.q1)} à ${fmtNum(r.repere.q3)} €`], ["Prix médian au m²", `${fmtNum(r.repere.med)} €`], ["Soit, pour votre surface", `${fmtE(arrondi(r.repere.low, 10000))} à ${fmtE(arrondi(r.repere.high, 10000))}`]]} />
                <p className="small soft" style={{ marginTop: 10 }}>{r.repere.n} immeubles {r.repere.label}, vendus entiers, de {r.repere.periode} (source DGFiP). Ces prix ne tiennent compte ni des loyers ni de l'état de chaque immeuble{r.repere.low > r.high ? ". Ils dépassent ici la valeur au rendement : vos loyers sont peut-être inférieurs au marché, et c'est un point à étudier avant de fixer le prix" : ""}.</p>
              </section>}
              {net && <section className="card">
                <h3>Ce qu'il vous restera</h3>
                <Lignes rows={[["Prix retenu", fmtE(arrondiBas(r.central))], ["Impôt estimé", "− " + fmtE(net.impot)], net.crd > 0 && ["Capital restant dû", "− " + fmtE(net.crd)], net.mainlevee > 0 && ["Mainlevée (forfait)", "− " + fmtE(net.mainlevee)], ["Montant net", fmtE(net.produit), "total"]]} />
                <p className="small soft" style={{ marginTop: 10 }}>{s.regime === "is" ? "Société à l'impôt sur les sociétés, après distribution" : "Détention directe ou SCI à l'impôt sur le revenu"}, {s.annees || 0} ans de détention. À valider par votre notaire ou votre expert-comptable.</p>
              </section>}
            </>}
          </div>
        </section>

        <section>
          <h2>Qui est prioritaire pour acheter ?</h2>
          {!composition && <p className="soft" style={{ marginTop: 8 }}>Indiquez le nombre de logements et de locaux pour une réponse adaptée à votre immeuble.</p>}
          <div className="tiles" style={{ marginTop: 18 }}>
            {droits.map((d) => <div className="card" key={d.titre}><span className={"tag " + (d.statut === "non" ? "good" : "warn")} style={{ marginBottom: 10 }}>{{ oui: "À traiter avant la vente", non: "Pas d'obligation repérée", verifier: "À vérifier" }[d.statut]}</span><h3>{d.titre}</h3><p className="soft">{d.texte}</p></div>)}
          </div>
          <p className="small soft" style={{ marginTop: 12 }}>Diagnostic indicatif, à confirmer par votre notaire sur lecture des baux.</p>
        </section>

        <section>
          <h2>Vendre en bloc ou lot par lot</h2>
          <div className="tiles deux" style={{ marginTop: 18 }}>
            <div className="card"><h3>En bloc</h3><ul className="todo">
              <li><strong>Une seule vente, un seul acheteur</strong><span className="soft">Vous cédez tout en une fois, sans créer de copropriété.</span></li>
              <li><strong>Un prix fondé sur le revenu</strong><span className="soft">L'acheteur compare le rendement à son crédit et aux travaux.</span></li>
              <li><strong>À privilégier si</strong><span className="soft">vous voulez une sortie simple, ou si l'immeuble appartient à une SCI familiale.</span></li>
            </ul></div>
            <div className="card"><h3>Lot par lot</h3><ul className="todo">
              <li><strong>Un total souvent plus élevé</strong><span className="soft">Surtout si plusieurs logements sont libres.</span></li>
              <li><strong>Plus long et plus lourd</strong><span className="soft">Copropriété à créer, diagnostics, droits des locataires et plusieurs ventes successives. La fiscalité est à vérifier avant de commencer.</span></li>
              <li><strong>À privilégier si</strong><span className="soft">vous avez du temps et si des lots se libèrent.</span></li>
            </ul></div>
          </div>
        </section>

        <section className="cols even" id="avis">
          <div>
            <h2>Faire confirmer cette valeur</h2>
            <p className="soft" style={{ margin: "10px 0 18px" }}>Nous visitons l'immeuble, lisons les baux et vous remettons un avis de valeur argumenté. Vos locataires ne sont pas contactés. À préparer :</p>
            <ul className="todo">{PIECES.map(([t, d]) => <li key={t}><strong>{t}</strong><span className="soft">{d}</span></li>)}</ul>
          </div>
          <div className="card">
            <LeadForm type="cedant" bouton="Demander l'avis de valeur" succes="Nous étudions votre immeuble et vous rappelons."
              payload={{ SITUATION: "Immeuble entier", ADRESSE: adresse, ACTIF: "Immeuble entier", COMMUNE: COMMUNES[f.commune], COMPOSITION: composition, SURFACE: f.surface, LOYER: ok ? Math.round(r.loyers) : "", TRAVAUX: f.travaux, VALEUR: ok ? Math.round(r.central) : "" }}>
              <Field label="Adresse de l'immeuble"><input value={adresse} onChange={(e) => setAdresse(e.target.value)} autoComplete="off" /></Field>
            </LeadForm>
          </div>
        </section>
      </div>
    </>
  );
}
