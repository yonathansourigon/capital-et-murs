/* src/pages/Legal.jsx — Honoraires, mentions légales, confidentialité */
import { HONORAIRES, IDENTITE as I } from "../lib/identite";
import { fmtE, fmtPct } from "../lib/format";
import { usePageMeta } from "../lib/seo";

const AC = ({ children }) => <strong style={{ background: "#fbe8d3", color: "#7d3f0d", padding: "1px 7px", borderRadius: 4 }}>À compléter : {children}</strong>;
const Page = ({ titre, children }) => <div className="wrap narrow body legal" style={{ paddingTop: 40 }}><h1>{titre}</h1>{children}</div>;

const ttc = (v) => v > 1 ? fmtE(v * (1 + HONORAIRES.tva)) : fmtPct(v * (1 + HONORAIRES.tva), 1);
const ht = (v) => v > 1 ? fmtE(v) : fmtPct(v, 1);

export function Honoraires() {
  usePageMeta("Honoraires", "Barème des honoraires de transaction de Capital & murs pour les murs commerciaux, bureaux, locaux d'activité et immeubles entiers.", { path: "/honoraires" });
  return (
    <Page titre="Honoraires de transaction">
      <p style={{ marginTop: 14 }}>Prix maximums pratiqués pour la vente de murs commerciaux, de bureaux, de locaux d'activité et d'immeubles entiers, à la charge de l'{HONORAIRES.charge}. Ils sont dus à la signature de l'acte authentique.</p>
      {HONORAIRES.mandats.map((m) => (
        <section className="card" style={{ marginTop: 18 }} key={m.nom}>
          <h2 style={{ margin: "0 0 10px", fontSize: 21 }}>{m.nom}</h2>
          <table><thead><tr><th>Prix de vente</th><th>TTC</th><th>HT</th></tr></thead><tbody className="num">{HONORAIRES.tranches.map((t, i) => <tr key={t}><td>{t}</td><td>{ttc(m.valeurs[i])}</td><td>{ht(m.valeurs[i])}</td></tr>)}</tbody></table>
        </section>
      ))}
      <p className="soft" style={{ marginTop: 14 }}>TVA de 20 % incluse dans les montants TTC. Jusqu'à 150 000 €, les honoraires sont forfaitaires. Lorsque le locataire exerce son droit de préférence légal, l'offre qui lui est notifiée n'inclut pas d'honoraires de négociation.</p>
    </Page>
  );
}

export function MentionsLegales() {
  usePageMeta("Mentions légales", "Éditeur, hébergeur et informations professionnelles de Capital & murs.", { path: "/mentions-legales" });
  return (
    <Page titre="Mentions légales">
      <h2>Éditeur</h2>
      <p>{I.marque} est une marque exploitée par {I.societe}, sous l'enseigne {I.enseigne}, {I.forme} au capital de {I.capital}, dont le siège est situé {I.adresse}, immatriculée au RCS de {I.rcs} sous le numéro {I.siren}. TVA intracommunautaire {I.tva}.</p>
      <p>Téléphone : {I.tel}. E-mail : {I.email}.</p>
      <p>Directeur de la publication : {I.directeur || <AC>nom du gérant</AC>}</p>
      <h2>Activité réglementée</h2>
      <p>Carte professionnelle « Transactions sur immeubles et fonds de commerce » n° {I.carteT}, délivrée par la {I.carteAutorite}. L'agence ne reçoit aucun fonds, effet ou valeur. Assurance de responsabilité civile professionnelle : {I.rcp}.</p>
      <p>Médiateur de la consommation : {I.mediateur || <AC>nom, adresse et site du médiateur</AC>}</p>
      <h2>Hébergeur</h2><p>{I.hebergeur}.</p>
      <h2>Portée des estimations</h2>
      <p>Les valeurs, diagnostics et simulations fiscales sont calculés automatiquement à partir des données saisies. Ils sont indicatifs et ne constituent ni une expertise, ni un conseil juridique ou fiscal. Les ventes de référence proviennent des Demandes de valeurs foncières publiées par la DGFiP.</p>
    </Page>
  );
}

export function Confidentialite() {
  usePageMeta("Confidentialité", "Traitement des données personnelles par Capital & murs.", { path: "/confidentialite" });
  return (
    <Page titre="Confidentialité">
      <h2>Ce que nous recevons</h2>
      <p>Les calculs du bilan et du diagnostic de bail s'effectuent sur votre appareil. Seule la commune est transmise au service qui consulte les ventes publiques. Vos données de situation personnelle (prix d'acquisition, prêt) ne nous sont pas envoyées.</p>
      <p>Lorsque vous nous écrivez ou demandez votre bilan par e-mail, nous recevons vos coordonnées, les caractéristiques de l'actif et les montants du bilan, les données du bail saisies dans le diagnostic, ou vos critères de recherche. Le prix d'achat et le prêt n'en font pas partie : seul le montant net qui en résulte figure dans le bilan envoyé. Si vous utilisez l'assistant, vos questions sont transmises à Anthropic, qui produit la réponse : n'y inscrivez pas de données personnelles.</p>
      <p>Si vous déposez un bail pour analyse, le document est transmis à Anthropic, avec votre accord, le temps de le lire. Il transite par notre hébergeur et nous n'en conservons pas de copie. Anthropic supprime en principe ces données sous 30 jours et ne s'en sert pas pour entraîner ses modèles, sauf autorisation de notre part. Un bail contient des informations sur votre locataire : vous pouvez masquer les noms avant de le déposer. Si vous nous demandez ensuite une relecture, le résumé de l'analyse est joint à votre demande.</p>
      <p>Si vous demandez le suivi trimestriel, nous enregistrons votre adresse e-mail et, pour suivre un local, ses caractéristiques, son loyer et les valeurs calculées, sans adresse ni nom. L'envoi ne commence qu'après votre confirmation. Chaque message permet d'arrêter et d'effacer aussitôt ces données ; sans cela, elles le sont au bout de trois ans, et au bout de sept jours environ si vous ne confirmez pas.</p>
      <h2>Pourquoi et combien de temps</h2>
      <p>Ces informations servent à répondre à votre demande, sur la base des démarches précontractuelles que vous engagez. Le suivi trimestriel repose sur votre accord, que vous pouvez retirer à tout moment. Les autres informations sont conservées trois ans après notre dernier échange, sauf obligation légale plus longue liée à un mandat.</p>
      <h2>Qui y a accès</h2>
      <p>Le responsable du traitement est {I.societe}. Nos prestataires techniques sont Brevo (gestion des contacts et envoi d'e-mails), Anthropic (assistant et lecture des baux), Netlify (hébergement et enregistrement du suivi trimestriel) et Cloudflare (accès aux ventes publiques). Certains peuvent traiter des données hors de l'Union européenne, dans le cadre de garanties contractuelles.</p>
      <h2>Vos droits</h2>
      <p>Vous pouvez demander l'accès, la rectification ou l'effacement de vos données, vous opposer à leur utilisation ou refuser tout courrier de prospection en écrivant à {I.email}. Vous pouvez aussi saisir la CNIL.</p>
      <h2>Mesure d'audience</h2>
      <p>Aucun outil de mesure n'est chargé sans votre accord préalable.</p>
    </Page>
  );
}
