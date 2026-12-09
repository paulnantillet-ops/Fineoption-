import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Confidentialité | Fineoption" };

export default function Confidentialite() {
  return (
    <LegalPage title="Politique de confidentialité" updated="9 décembre 2026">
      <h2>Qui est responsable de tes données&nbsp;?</h2>
      <p>
        <Todo>prénom et nom</Todo>, éditeur de Fineoption. Contact&nbsp;: <Todo>adresse e-mail de contact</Todo>.
      </p>

      <h2>Quelles données&nbsp;?</h2>
      <ul>
        <li>Ton adresse e-mail, pour ton compte et ta connexion.</li>
        <li>Tes recherches&nbsp;: le texte de ta demande, ton budget, ta ville et la date.</li>
        <li>Ton abonnement&nbsp;: sa formule, son statut, ses dates, l’historique des paiements et les 4 derniers chiffres de ta carte.</li>
      </ul>
      <p>Ton numéro de carte bancaire est traité et conservé uniquement par SumUp. Fineoption n’y a jamais accès et ne garde qu’un jeton qui permet à SumUp de débiter l’abonnement.</p>

      <h2>Pourquoi&nbsp;?</h2>
      <ul>
        <li>Te fournir le service et compter tes recherches du mois (exécution du contrat).</li>
        <li>Gérer ton abonnement et la facturation (contrat et obligations comptables).</li>
        <li>Protéger le service contre les abus (intérêt légitime).</li>
      </ul>

      <h2>Qui y a accès&nbsp;?</h2>
      <ul>
        <li>Supabase&nbsp;: base de données et connexion.</li>
        <li>Vercel&nbsp;: hébergement du site.</li>
        <li>
          Anthropic&nbsp;: l’intelligence artificielle qui traite ta recherche. Le texte de ta demande, ton budget et ta
          ville lui sont transmis, pas ton e-mail.
        </li>
        <li>SumUp&nbsp;: paiement de l’abonnement.</li>
      </ul>
      <p>
        Certains de ces prestataires peuvent traiter des données hors de l’Union européenne, notamment aux États-Unis.
        Ces transferts sont encadrés par les clauses contractuelles types de la Commission européenne ou par le Data
        Privacy Framework. <Todo>vérifier ce point dans les conditions de chaque prestataire</Todo>
      </p>

      <h2>Combien de temps&nbsp;?</h2>
      <p>
        Ton compte et tes recherches sont gardés tant que ton compte existe, et supprimés avec lui. Les données de
        facturation sont gardées 10&nbsp;ans, comme la loi l’exige.
      </p>

      <h2>Tes droits</h2>
      <p>
        Tu peux demander l’accès, la correction, la suppression ou la copie de tes données, et t’opposer à leur
        utilisation, en écrivant à <Todo>adresse e-mail de contact</Todo>. Pour supprimer ton compte, écris à la même
        adresse. Si tu n’es pas satisfait de la réponse, tu peux saisir la CNIL (cnil.fr).
      </p>

      <h2>Cookies et stockage</h2>
      <p>
        Fineoption garde seulement ta session de connexion dans ton navigateur, pour que tu restes connecté. Il n’y a ni
        publicité ni mesure d’audience. Les polices de caractères sont hébergées sur le site lui-même.
      </p>
    </LegalPage>
  );
}
