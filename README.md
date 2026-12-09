# Fineoption

**L'IA qui trouve la meilleure option pour chaque dépense.** Tu dis ce que tu veux faire, ton budget et ta ville. Fineoption cherche les prix du jour sur internet, compare trois options, te montre où aller sur la carte et ce qu'il te restera.

## Ce que fait le site

- **Recherche en direct** : l'IA Claude cherche sur internet les prix du moment et les vrais lieux près de la ville indiquée. Elle classe trois options face au budget.
- **Sources vérifiées** : un prix est marqué « Prix vérifié » seulement s'il vient d'une page vraiment trouvée pendant la recherche, avec le lien vers cette page. Sinon il est marqué « Prix estimé ». Une adresse n'est affichée que si elle vient d'une page trouvée.
- **Lieu précis** : chaque option s'ouvre sur Google Maps, avec l'itinéraire depuis la ville de la personne quand c'est près.
- **Comptes sans mot de passe** : connexion par lien envoyé par e-mail (Supabase).
- **Quotas** : 3 recherches gratuites par mois, 60 avec Fineoption+ (réglables).
- **Abonnement Fineoption+ à 4,99 € par mois** payé par carte avec SumUp, renouvelé automatiquement chaque mois, résiliable en ligne en quelques clics.
- **Bons plans du moment**, page tarifs, questions fréquentes, et modèles de pages légales à compléter.

## Ce que ça coûte

| Service | Prix | Pour quoi |
| --- | --- | --- |
| Claude (Anthropic) | À l'usage, 5 $ minimum pour commencer | L'IA et les recherches web |
| Supabase | Gratuit pour démarrer | Comptes et base de données |
| Vercel | Gratuit pour tester, plan Pro à 20 $ par mois | Mettre le site en ligne |
| SumUp | Commission par paiement en ligne, selon ton contrat SumUp (vérifie-la dans ton compte) | Encaisser les abonnements |

**Coût d'une recherche Fineoption.** Chaque recherche web coûte 1 centime de dollar (10 $ les 1 000), et une demande en fait au plus 4. Avec le modèle par défaut, Claude Haiku 5.5, le texte coûte très peu (0,10 $ par million de jetons en entrée, 0,50 $ en sortie). Compte donc **quelques centimes par demande**, surtout à cause des recherches web. Claude Sonnet 5.5 donne des réponses plus fines, mais coûte environ 20 fois plus cher en texte.

**Rentabilité.** Si un abonné fait ses 60 recherches du mois, il peut coûter jusqu'à environ 3 €. La plupart en feront beaucoup moins. N'oublie pas la commission SumUp et les cotisations URSSAF sur ce que tu encaisses. Pour réduire les coûts, baisse `WEB_SEARCH_MAX_USES` ou `NEXT_PUBLIC_PLUS_MONTHLY_LIMIT`.

**Vercel.** L'offre gratuite est faite pour les projets personnels. Avant d'encaisser des abonnements, vérifie leurs conditions d'utilisation : il faudra sans doute passer au plan Pro.

## Mettre le site en ligne, étape par étape

Tu peux faire les étapes 1 à 3 tout de suite. L'étape 4 (SumUp) se fait quand tu as ton numéro SIRET.

### 1. Supabase : les comptes et la base de données

1. Crée un compte sur [supabase.com](https://supabase.com), puis un projet. Choisis une région en Europe.
2. Va dans **SQL Editor**, clique sur **New query**, colle tout le fichier [`supabase/schema.sql`](supabase/schema.sql), puis clique sur **Run**.
3. Va dans **Authentication > URL Configuration**. Mets l'adresse de ton site dans **Site URL** (tu l'auras à l'étape 3). Ajoute aussi la même adresse dans **Redirect URLs**.
4. Va dans **Project Settings > API Keys** et note trois choses : l'adresse du projet, la clé publique (« publishable » ou « anon ») et la clé secrète (« secret » ou « service_role »).
5. **Important avant d'ouvrir au public** : l'envoi d'e-mails inclus dans Supabase est limité à 2 messages par heure, et seulement vers les membres de ton équipe Supabase. Pour que tout le monde puisse se connecter, branche un service d'envoi d'e-mails dans **Authentication > Emails > SMTP Settings** (par exemple Brevo ou Resend, qui ont des offres gratuites).

### 2. Claude : l'IA

1. Crée un compte sur [platform.claude.com](https://platform.claude.com).
2. Dans **Billing**, ajoute des crédits (5 $ minimum).
3. Dans **Limits**, fixe une limite de dépense par mois. Comme ça, pas de mauvaise surprise.
4. Dans **API Keys**, crée une clé et garde-la de côté.

### 3. Vercel : mettre le site en ligne

1. Crée un compte sur [vercel.com](https://vercel.com) avec ton compte GitHub.
2. Clique sur **Add New > Project** et choisis le projet **Fineoption-**.
3. Dans **Environment Variables**, ajoute chaque ligne du fichier [`.env.example`](.env.example) avec tes vraies valeurs (laisse celles de SumUp vides pour l'instant).
4. Clique sur **Deploy**. Vercel te donne une adresse, par exemple `https://fineoption.vercel.app`.
5. Mets cette adresse dans `NEXT_PUBLIC_SITE_URL` sur Vercel, et dans **Site URL** sur Supabase (étape 1.3). Puis, sur Vercel, relance le déploiement (**Deployments > Redeploy**).

### 4. SumUp : l'abonnement (quand tu as ton SIRET)

SumUp n'a pas d'abonnements tout faits : c'est le site qui les gère. Au premier paiement, SumUp enregistre la carte de la personne (avec son accord), puis le site la débite de 4,99 € chaque mois.

1. **Demande au support SumUp** d'activer sur ton compte les **paiements en ligne** et les **paiements récurrents** (cartes enregistrées). Sans ça, le premier paiement marchera mais pas les renouvellements.
2. Dans ton tableau de bord SumUp, section **Développeurs**, crée une **clé API** (elle commence par `sup_sk_`) et copie-la dans `SUMUP_API_KEY`.
3. Copie ton **code marchand** (dans ton profil SumUp) dans `SUMUP_MERCHANT_CODE`.
4. Invente un mot de passe long et au hasard et mets-le dans `CRON_SECRET`. Vercel s'en sert pour lancer chaque matin la tâche qui renouvelle les abonnements (fichier `vercel.json`).
5. Ajoute ces trois variables sur Vercel, puis relance le déploiement.
6. Dans Supabase, relance le fichier [`supabase/schema.sql`](supabase/schema.sql) (SQL Editor > New query > Run) : il ajoute ce qu'il faut pour les abonnements, sans rien effacer.

**À tester avant d'ouvrir au public, avec une petite carte à toi :**
- abonne-toi : le formulaire de carte SumUp doit s'afficher et ton compte doit passer à Fineoption+ ;
- regarde dans SumUp combien tu as été débité. Selon SumUp, le premier paiement est soit gardé, soit remboursé tout de suite (simple vérification de la carte). Le site gère les deux cas : s'il est remboursé, il débite aussitôt le premier mois. Vérifie que tu n'as payé qu'une fois 4,99 € ;
- résilie puis reprends ton abonnement depuis « Mon compte » > « Gérer mon abonnement » ;
- tu peux te rembourser ensuite depuis ton compte SumUp.

**Si un paiement est refusé**, le site réessaie 1, 3 puis 5 jours plus tard. La personne garde l'accès en attendant, et peut payer avec une autre carte depuis « Gérer mon abonnement ». Après le dernier refus, elle repasse à la formule gratuite.

### 5. Avant d'ouvrir au public

- **Pages légales** : complète chaque passage entre crochets dans `src/app/mentions-legales/page.tsx`, `src/app/cgv/page.tsx` et `src/app/confidentialite/page.tsx` (tu peux les modifier directement sur GitHub, avec le crayon). Fais-les relire si tu as un doute, surtout la partie sur le droit de rétractation.
- **Médiateur de la consommation** : c'est obligatoire pour vendre à des particuliers. Choisis-en un et indique-le dans les pages légales.
- **Bons plans** : mets-les à jour dans `src/content/bons-plans.ts`.
- **Prix** : il est réglé dans `src/lib/billing-rules.ts` (`PLUS_PRICE_EUR`). Si tu le changes, change aussi « 4,99 € » dans `src/components/Pricing.tsx`, `src/components/Billing.tsx` et les conditions générales.

## Sécurité

- **Ce projet GitHub est public** : tout le monde peut lire le code. Tu peux le passer en privé dans **Settings > General > Danger Zone > Change visibility**.
- Ne mets **jamais** tes clés dans le code ni sur GitHub : seulement dans les variables d'environnement de Vercel, ou dans un fichier `.env.local` sur ton ordi (il est ignoré par Git).
- La clé secrète Supabase et la clé API SumUp donnent accès à tout : ne les montre à personne.

## Pour les curieux : lancer le site sur son ordi

Il faut [Node.js](https://nodejs.org) version 20.9 ou plus.

```bash
npm install
cp .env.example .env.local   # puis remplis les valeurs
npm run dev                  # le site tourne sur http://localhost:3000
npm test                     # lance les tests
npm run build                # vérifie que le site se construit
```

## Comment c'est construit

- **Next.js** (React) pour le site et les routes `/api`.
- `src/lib/search.ts` : la recherche. Claude utilise l'outil de recherche web d'Anthropic, puis rend son résultat par un outil au format strict (`src/lib/prompt.ts`).
- `src/lib/sources.ts` : garde seulement les sources vraiment trouvées pendant la recherche, et enlève les adresses non sourcées.
- `src/app/api/search/route.ts` : vérifie le compte et le quota, puis envoie les étapes de la recherche au fur et à mesure.
- `src/lib/billing.ts` et `src/lib/billing-rules.ts` : l'abonnement SumUp (premier paiement, renouvellements, relances).
- `src/app/api/checkout`, `subscription`, `sumup/webhook` et `cron/renew` : les routes de l'abonnement.
- `supabase/schema.sql` : la base de données.
- Les polices sont hébergées sur le site lui-même : aucune donnée n'est envoyée à Google Fonts.
