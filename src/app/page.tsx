import { AuthProvider } from "@/components/AuthProvider";
import { Footer } from "@/components/Footer";
import { StepAskIcon, StepCompareIcon, StepPlaceIcon } from "@/components/icons";
import { Pricing } from "@/components/Pricing";
import { SearchApp } from "@/components/SearchApp";
import { BONS_PLANS_VERIFIES_LE, bonsPlans } from "@/content/bons-plans";
import { fr } from "@/lib/format";

const etapes = [
  {
    icon: <StepAskIcon />,
    titre: "Tu dis ce que tu veux",
    texte: "Une sortie, un voyage, tes courses ou un cadeau : écris-le comme à un pote, avec ton budget et ta ville.",
  },
  {
    icon: <StepCompareIcon />,
    titre: "Fineoption cherche pour toi",
    texte:
      "Il cherche les prix du jour sur internet, compte les frais cachés et classe trois options de la meilleure à la moins bonne face à ton budget.",
  },
  {
    icon: <StepPlaceIcon />,
    titre: "Tu sais où aller",
    texte: "Chaque option s’ouvre sur la carte, avec l’itinéraire et les sources pour vérifier le prix.",
  },
];

const questions = [
  {
    q: "D’où viennent les prix ?",
    r: "Fineoption cherche sur internet au moment de ta demande. Quand un prix a été lu sur une page, il est marqué « Prix vérifié » avec sa source. Sinon, c’est une estimation, marquée comme telle. Vérifie toujours le prix final avant d’acheter.",
  },
  {
    q: "Comment sont classées les options ?",
    r: "Uniquement selon leur rapport qualité-prix et ton budget. Fineoption n’est payé par aucune enseigne et ne met personne en avant contre de l’argent.",
  },
  {
    q: "Fineoption peut-il m’aider à placer mon argent ?",
    r: "Non. Fineoption t’aide à dépenser moins au quotidien. Pour l’épargne, la bourse ou un crédit, adresse-toi à un conseiller agréé.",
  },
  {
    q: "Je peux résilier quand je veux ?",
    r: "Oui. L’abonnement est sans engagement et se résilie en ligne, en quelques clics, depuis « Mon compte ».",
  },
];

export default function Home() {
  return (
    <AuthProvider>
      <SearchApp>
        <section className="band sec deals" id="bons-plans">
          <div className="wrap">
            <h2>Bons plans du moment</h2>
            <p className="intro">
              {fr(`Ce qui peut te faire économiser en ce moment. Infos vérifiées le ${BONS_PLANS_VERIFIES_LE}, avec leurs sources.`)}
            </p>
            <div className="grid3">
              {bonsPlans.map((plan) => (
                <article className="deal" key={plan.titre}>
                  <span className="big">{plan.chiffre}</span>
                  <h3>{plan.titre}</h3>
                  <p>{fr(plan.texte)}</p>
                  <div className="src">
                    <span>{fr(plan.sources.length > 1 ? "Sources :" : "Source :")}</span>
                    {plan.sources.map((source) => (
                      <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">
                        {source.titre}
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band sec" id="comment">
          <div className="wrap">
            <h2>Comment ça marche</h2>
            <p className="intro">Trois étapes, environ une minute.</p>
            <div className="steps">
              {etapes.map((etape) => (
                <div className="step" key={etape.titre}>
                  {etape.icon}
                  <h3>{etape.titre}</h3>
                  <p>{fr(etape.texte)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Pricing />

        <section className="band sec deals" id="questions">
          <div className="wrap">
            <h2 className="spaced">Questions fréquentes</h2>
            <dl className="qa">
              {questions.map((item) => (
                <div key={item.q}>
                  <dt>{fr(item.q)}</dt>
                  <dd>{fr(item.r)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="band cta">
          <div className="wrap">
            <h2>Ta prochaine dépense, au meilleur prix.</h2>
            <a className="btn lime" href="#outil">
              Essayer maintenant
            </a>
          </div>
        </section>
      </SearchApp>
      <Footer />
    </AuthProvider>
  );
}
