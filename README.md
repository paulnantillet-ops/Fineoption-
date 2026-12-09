# FinOptim — SaaS d'agent IA financier par abonnement

Application web complète : landing page + tarifs, inscription/connexion, abonnement mensuel payé par SumUp,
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
- **Abonnement par SumUp** : la carte est enregistrée au premier paiement (widget SumUp, 3-D Secure),
  puis débitée chaque mois par une tâche quotidienne. Relances automatiques en cas de refus (J+1, J+3, J+5),
  résiliation et changement d'offre depuis le compte, historique des paiements.
- **Quotas mensuels** par offre (Essentiel 150 questions, Premium 1 000), remboursés si une question échoue.
- **Repli automatique** côté serveur si une requête est refusée par un classifieur de sécurité (`fallbacks: "default"`).

## Stack

Next.js 15 (App Router) · TypeScript · Prisma (SQLite en local, PostgreSQL en prod) ·
SDK `@anthropic-ai/sdk` · SumUp (`@sumup/sdk`) · sessions JWT (`jose`) + mots de passe `bcryptjs`.

## Démarrage local

```bash
npm install
cp .env.example .env          # puis remplissez les valeurs
npx prisma db push            # crée la base SQLite
npm run dev                   # http://localhost:3000
```

Clé Claude : créez une clé API sur https://platform.claude.com et mettez-la dans `ANTHROPIC_API_KEY`
(ou, en local, `ant auth login`, que le SDK détecte automatiquement).

Pour tester l'agent sans paiement en local : `DEV_BYPASS_SUBSCRIPTION="true"` (ignoré en production).

## Configurer SumUp

1. **Clé API** : dans votre tableau de bord SumUp, section Développeurs, créez une clé secrète (`sup_sk_...`)
   et mettez-la dans `SUMUP_API_KEY`. Mettez votre **code marchand** dans `SUMUP_MERCHANT_CODE`.
2. **Paiements récurrents** : demandez au support SumUp d'activer les paiements en ligne et les
   paiements récurrents (cartes enregistrées) sur votre compte.
3. **Renouvellements** : `vercel.json` lance `/api/cron/renew` chaque jour à 6 h 17 (UTC). Définissez
   `CRON_SECRET` dans Vercel ; Vercel l'envoie automatiquement. Ailleurs, appelez cette URL une fois par jour
   avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.
4. **Notifications** : SumUp prévient `APP_URL/api/billing/webhook` quand un paiement change d'état ;
   l'application revérifie toujours le paiement auprès de SumUp.

**À tester avec une clé de test SumUp avant d'ouvrir au public** (non vérifiable sans compte) :
- le widget de paiement SumUp s'affiche et enregistre la carte ;
- après ce premier paiement, SumUp conserve-t-il le montant ou le rembourse-t-il ? L'application gère les deux
  cas (si remboursé, elle débite le premier mois aussitôt) ; vérifiez dans l'historique que l'abonné n'est débité qu'une fois ;
- un renouvellement : mettez une date passée dans `currentPeriodEnd` (`npx prisma studio`) puis appelez `/api/cron/renew`.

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
app/                 pages (accueil, connexion, inscription, dashboard, compte, abonnement) et routes API
components/          Chat (interface de l'agent), cartes de tarifs, formulaires
lib/agent/           prompt système, outils (schémas Zod), calculs financiers, boucle agentique
lib/                 auth, base de données, paiements SumUp (billing.ts), offres, quotas
prisma/schema.prisma modèle de données
```
