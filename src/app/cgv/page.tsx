import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";
import { FREE_LIMIT, PLUS_LIMIT } from "@/lib/limits";

export const metadata: Metadata = { title: "Conditions générales | Fineoption" };

export default function Cgv() {
  return (
    <LegalPage title="Conditions générales d’utilisation et de vente" updated="9 décembre 2026">
      <h2>1. Objet</h2>
      <p>
        Ces conditions encadrent l’utilisation de Fineoption et l’abonnement Fineoption+, proposés par{" "}
        <Todo>prénom et nom</Todo> (voir les mentions légales). Créer un compte ou s’abonner implique de les accepter.
      </p>

      <h2>2. Le service</h2>
      <p>
        Fineoption est un assistant d’aide au choix qui utilise l’intelligence artificielle. À partir de ta demande, de
        ton budget et de ta ville, il cherche des informations publiques sur internet et propose trois options classées.
      </p>
      <p>
        Les résultats sont indicatifs. Un « prix vérifié » a été lu sur une page web au moment de la recherche, dont la
        source est indiquée. Un « prix estimé » est calculé d’après les tarifs habituels. Les vendeurs peuvent changer
        leurs prix à tout moment&nbsp;: vérifie toujours le prix final avant d’acheter. Fineoption ne donne aucun conseil
        financier, juridique ou en investissement.
      </p>

      <h2>3. Compte</h2>
      <p>
        Le compte se crée avec une adresse e-mail. Il est personnel. La création d’un compte est réservée aux personnes
        d’au moins 15 ans, et l’abonnement payant aux personnes majeures.
      </p>

      <h2>4. Formules et prix</h2>
      <p>
        La formule Découverte est gratuite et comprend {FREE_LIMIT} recherche{FREE_LIMIT > 1 ? "s" : ""} par mois.
        L’abonnement Fineoption+ coûte 4,99&nbsp;€ par mois (TVA non applicable, article 293&nbsp;B du CGI) et comprend
        jusqu’à {PLUS_LIMIT} recherches par mois. Les recherches non utilisées ne sont pas reportées au mois suivant.
      </p>

      <h2>5. Paiement et renouvellement</h2>
      <p>
        Le paiement se fait par carte bancaire via SumUp. Fineoption n’a jamais accès à ton numéro de carte : SumUp
        l’enregistre avec ton accord pour les paiements suivants. L’abonnement se renouvelle automatiquement chaque mois,
        à la date de ta souscription. Si un paiement est refusé, il est retenté jusqu’à trois fois dans les jours qui
        suivent ; sans paiement, l’abonnement s’arrête et ton compte repasse à la formule Découverte.
      </p>

      <h2>6. Résiliation</h2>
      <p>
        Tu peux résilier à tout moment, sans frais, depuis «&nbsp;Mon compte&nbsp;» puis «&nbsp;Gérer mon
        abonnement&nbsp;» et «&nbsp;Résilier&nbsp;». La résiliation prend effet à la fin du mois déjà payé.
      </p>

      <h2>7. Droit de rétractation</h2>
      <p>
        Tu disposes de 14&nbsp;jours à compter de ta souscription pour te rétracter. En cochant la case prévue avant le
        paiement, tu demandes à profiter du service tout de suite. Si tu te rétractes ensuite, tu paies seulement le
        montant correspondant au service déjà fourni (article L221-25 du Code de la consommation). Pour te rétracter,
        écris à <Todo>adresse e-mail de contact</Todo>.
      </p>

      <h2>8. Classement des options</h2>
      <p>
        Les options sont classées uniquement selon leur rapport qualité-prix et le budget indiqué. Fineoption n’est
        rémunéré par aucune enseigne et ne met aucun vendeur en avant contre rémunération.
      </p>

      <h2>9. Responsabilité</h2>
      <p>
        Fineoption ne vend aucun des produits ou services proposés. Les achats se font directement auprès des vendeurs,
        selon leurs propres conditions. Fineoption ne peut pas garantir l’exactitude des informations publiées par des
        tiers.
      </p>

      <h2>10. Données personnelles</h2>
      <p>
        Voir la <a href="/confidentialite">politique de confidentialité</a>.
      </p>

      <h2>11. Litiges</h2>
      <p>
        Ces conditions sont soumises au droit français. En cas de litige, tu peux recourir gratuitement au médiateur de
        la consommation&nbsp;: <Todo>nom et site web du médiateur choisi</Todo>.
      </p>

      <h2>12. Modifications</h2>
      <p>Si ces conditions changent, tu seras prévenu par e-mail avant leur entrée en vigueur.</p>
    </LegalPage>
  );
}
