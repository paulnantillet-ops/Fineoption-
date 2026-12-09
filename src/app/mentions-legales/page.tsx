import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Mentions légales | Fineoption" };

export default function MentionsLegales() {
  return (
    <LegalPage title="Mentions légales" updated="9 décembre 2026">
      <h2>Éditeur du site</h2>
      <p>
        Le site Fineoption est édité par <Todo>prénom et nom</Todo>, entrepreneur individuel (micro-entreprise).
        <br />
        Adresse&nbsp;: <Todo>adresse de domiciliation de l’entreprise</Todo>
        <br />
        SIRET&nbsp;: <Todo>numéro SIRET</Todo>
        <br />
        E-mail&nbsp;: <Todo>adresse e-mail de contact</Todo>
        <br />
        Directeur de la publication&nbsp;: <Todo>prénom et nom</Todo>
      </p>

      <h2>Hébergement</h2>
      <p>
        Le site est hébergé par Vercel Inc., <Todo>adresse postale indiquée sur vercel.com/legal</Todo>. Les comptes et
        les données sont hébergés par Supabase, <Todo>adresse postale indiquée sur supabase.com</Todo>.
      </p>

      <h2>Médiation de la consommation</h2>
      <p>
        En cas de litige, tu peux recourir gratuitement au médiateur de la consommation suivant&nbsp;:{" "}
        <Todo>nom et site web du médiateur choisi</Todo>.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>Les textes, le logo et le design de Fineoption sont protégés. Toute reproduction sans autorisation est interdite.</p>

      <h2>Informations fournies</h2>
      <p>
        Fineoption donne des informations indicatives pour aider à choisir. Les prix et les disponibilités sont fixés par
        les vendeurs et peuvent changer à tout moment. Fineoption ne vend aucun des produits ou services proposés.
      </p>
    </LegalPage>
  );
}
