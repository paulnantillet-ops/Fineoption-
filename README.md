# FinOptim — SaaS d'agent IA financier par abonnement

Application web complète : landing page + tarifs, inscription/connexion, abonnement mensuel Stripe,
et un agent IA (Claude Opus 5.5) qui optimise chaque décision financière de l'utilisateur.

## Fonctionnalités

- **Agent IA financier** (`lib/agent/`) : boucle agentique avec outils de calcul déterministes,
  pour que chaque chiffre vienne d'un calcul exact et non d'une estimation du modèle :
  - `projection_epargne` : intérêts composés, versements, frais, inflation, fiscalité
  - `simulation_pret` : mensualité, coût total, remboursement anticipé
  - `comparer_options` : VAN / TRI de N options (LOA vs achat, rembourser vs investir…)
  - `strategie_dettes` : avalanche vs boule de neige
  - `analyse_budget` : 50/30/20, taux d'épargne, taux d'endettement, épargne de précaution
  - `acheter_ou_louer` : patrimoine net acheteur vs locataire à horizon donné
  - `lire/mettre_a_jour_profil_financier` : mémoire persistante de la situation de l'utilisateur
  - `web_search` (côté Anthropic) : taux et barèmes à jour, avec sources
- **Réponses en streaming**, historique des conversations, rendu Markdown (tableaux).
- **Abonnement Stripe** : Checkout, portail client (changement d'offre, factures, résiliation),
  webhook de synchronisation du statut.
- **Quotas mensuels** par offre (Essentiel 150 questions, Premium 1 000), remboursés si une question échoue.
- **Repli automatique** côté serveur si une requête est refusée par un classifieur de sécurité (`fallbacks: "default"`).

## Stack

Next.js 15 (App Router) · TypeScript · Prisma (SQLite en local, PostgreSQL en prod) ·
SDK `@anthropic-ai/sdk` · Stripe · sessions JWT (`jose`) + mots de passe `bcryptjs`.

## Démarrage local

```bash
npm install
cp .env.example .env          # puis remplissez les valeurs
npx prisma db push            # crée la base SQLite
npm run dev                   # http://localhost:3000
```

Clé Claude : créez une clé API sur https://platform.claude.com et mettez-la dans `ANTHROPIC_API_KEY`
(ou, en local, `ant auth login`, que le SDK détecte automatiquement).

Pour tester l'agent sans Stripe en local : `DEV_BYPASS_SUBSCRIPTION="true"` (ignoré en production).

## Configurer Stripe

1. Dans le tableau de bord Stripe, créez un produit « FinOptim » avec deux **prix récurrents mensuels**
   (9,90 € et 24,90 €) ; copiez leurs IDs dans `STRIPE_PRICE_ESSENTIEL` et `STRIPE_PRICE_PREMIUM`.
2. Activez le **portail client** (Paramètres → Facturation → Portail client) et autorisez le changement d'offre
   entre ces deux prix.
3. Webhook vers `https://votre-domaine/api/stripe/webhook` avec les événements
   `checkout.session.completed`, `customer.subscription.created|updated|deleted`.
   En local : `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Mise en production

- Passez `provider = "postgresql"` dans `prisma/schema.prisma` (Neon, Supabase, RDS…).
- Hébergez sur Vercel, Railway, Fly.io… (`maxDuration` de `/api/chat` = 300 s : les analyses complexes prennent du temps).
- `AUTH_SECRET` long et aléatoire, `APP_URL` = votre domaine.
- Coûts : chaque question consomme des tokens Claude (outils + éventuelles recherches web). Surveillez
  le coût moyen par question dans la console Anthropic et ajustez `AGENT_EFFORT` (`medium` = moins cher)
  ou les quotas dans `lib/plans.ts` pour garder votre marge.

## Avant de lancer commercialement (France)

- **Réglementation** : un conseil en investissement personnalisé relève du statut de CIF (immatriculation ORIAS,
  adhésion à une association agréée par l'AMF). L'application est positionnée comme outil d'information et
  d'aide à la décision (prompt, interface, pied de page). Faites valider ce positionnement par un juriste.
- **RGPD** : politique de confidentialité, CGU/CGV, registre des traitements, droit à l'effacement
  (supprimer le compte supprime conversations et profil en cascade), hébergement UE recommandé.
- **Sécurité** : ajoutez une limitation de débit sur `/api/auth/*`, la vérification d'email et la réinitialisation
  de mot de passe.

## Structure

```
app/                 pages (accueil, connexion, inscription, dashboard, compte) et routes API
components/          Chat (interface de l'agent), cartes de tarifs, formulaires
lib/agent/           prompt système, outils (schémas Zod), calculs financiers, boucle agentique
lib/                 auth, base de données, Stripe, offres, quotas
prisma/schema.prisma modèle de données
```
