# Fineoption

**L'IA qui trouve la meilleure option pour chaque dépense.** Tu dis ce que tu veux faire, ton budget et ta ville. Fineoption cherche les prix du jour sur internet, compare trois options, te montre où aller sur la carte et ce qu'il te restera.

## Ce que fait le site

- **Recherche en direct** : l'IA Claude cherche sur internet les prix du moment et les vrais lieux près de la ville indiquée. Elle classe trois options face au budget.
- **Sources vérifiées** : un prix est marqué « Prix vérifié » seulement s'il vient d'une page vraiment trouvée pendant la recherche, avec le lien vers cette page. Sinon il est marqué « Prix estimé ». Une adresse n'est affichée que si elle vient d'une page trouvée.
- **Détail ligne par ligne** : une vraie liste de courses, produit par produit, avec la quantité, le magasin et le prix ; pour un voyage, le vol aller, le vol retour, l'hôtel, la chambre et les dates précises. Le total est toujours la somme exacte des lignes, et chaque prix lu sur une page est distingué des prix estimés (« ≈ »).
- **Réservation aux bonnes dates** : un champ « Quand ? » pour donner ses dates, et des liens Google Flights et Booking déjà remplis avec les dates, le nombre de personnes et de chambres.
- **Lieu précis** : chaque option s'ouvre sur Google Maps, avec l'itinéraire depuis la ville de la personne quand c'est près.
- **Comptes sans mot de passe** : connexion par lien envoyé par e-mail (Supabase).
- **Quotas** : 3 recherches gratuites par mois, 60 avec Fineoption+ (réglables).
- **Abonnement Fineoption+ à 4,99 € par mois** avec Stripe, résiliable en ligne en quelques clics.
- **Bons plans du moment**, page tarifs, questions fréquentes, et modèles de pages légales à compléter.

## Ce que ça coûte

| Service | Prix | Pour quoi |
| --- | --- | --- |
| Claude (Anthropic) | À l'usage, 5 $ minimum pour commencer | L'IA et les recherches web |
| Supabase | Gratuit pour démarrer | Comptes et base de données |
| Vercel | Gratuit pour tester, plan Pro à 20 $ par mois | Mettre le site en ligne |
| Stripe | 1,5 % + 0,25 € par paiement par carte européenne, plus 0,7 % pour les abonnements | Encaisser les abonnements |

**Coût d'une recherche Fineoption.** Chaque recherche web coûte 1 centime de dollar (10 $ les 1 000), et une demande en fait au plus 4. Avec le modèle par défaut, Claude Haiku 5.5, le texte coûte très peu (0,10 $ par million de jetons en entrée, 0,50 $ en sortie). Compte donc **quelques centimes par demande**, surtout à cause des recherches web. Claude Sonnet 5.5 donne des réponses plus fines, mais coûte environ 20 fois plus cher en texte.

**Rentabilité.** Si un abonné fait ses 60 recherches du mois, il peut coûter jusqu'à environ 3 €. La plupart en feront beaucoup moins. N'oublie pas les frais Stripe et les cotisations URSSAF sur ce que tu encaisses. Pour réduire les coûts, baisse `WEB_SEARCH_MAX_USES` ou `NEXT_PUBLIC_PLUS_MONTHLY_LIMIT`.

**Vercel.** L'offre gratuite est faite pour les projets personnels. Avant d'encaisser des abonnements, vérifie leurs conditions d'utilisation : il faudra sans doute passer au plan Pro.

## Mettre le site en ligne, étape par étape

Tu peux faire les étapes 1 à 3 tout de suite. L'étape 4 (Stripe) se fait quand tu as ton numéro SIRET.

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
3. Dans **Environment Variables**, ajoute chaque ligne du fichier [`.env.example`](.env.example) avec tes vraies valeurs (laisse celles de Stripe vides pour l'instant).
4. Clique sur **Deploy**. Vercel te donne une adresse, par exemple `https://fineoption.vercel.app`.
5. Mets cette adresse dans `NEXT_PUBLIC_SITE_URL` sur Vercel, et dans **Site URL** sur Supabase (étape 1.3). Puis, sur Vercel, relance le déploiement (**Deployments > Redeploy**).

### 4. Stripe : l'abonnement (quand tu as ton SIRET)

1. Crée un compte sur [stripe.com](https://stripe.com) et active-le (SIRET, pièce d'identité, IBAN).
2. **Commence en mode test** : tu peux tout essayer sans vrai paiement, avec la carte `4242 4242 4242 4242`.
3. Dans **Catalogue de produits**, crée le produit « Fineoption+ » avec un prix récurrent de 4,99 € par mois. Copie l'identifiant du prix (il commence par `price_`) dans `STRIPE_PRICE_ID`.
4. Dans **Développeurs > Clés API**, copie la clé secrète dans `STRIPE_SECRET_KEY`.
5. Dans **Développeurs > Webhooks**, ajoute l'adresse `https://ton-site/api/stripe/webhook` avec ces événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Copie le secret (il commence par `whsec_`) dans `STRIPE_WEBHOOK_SECRET`.
6. Dans **Paramètres > Facturation > Portail client**, active le portail et la résiliation des abonnements.
7. Ajoute ces trois variables sur Vercel, puis relance le déploiement.

### 5. Avant d'ouvrir au public

- **Pages légales** : complète chaque passage entre crochets dans `src/app/mentions-legales/page.tsx`, `src/app/cgv/page.tsx` et `src/app/confidentialite/page.tsx` (tu peux les modifier directement sur GitHub, avec le crayon). Fais-les relire si tu as un doute, surtout la partie sur le droit de rétractation.
- **Médiateur de la consommation** : c'est obligatoire pour vendre à des particuliers. Choisis-en un et indique-le dans les pages légales.
- **Bons plans** : mets-les à jour dans `src/content/bons-plans.ts`.
- **Prix affiché** : si tu changes le prix dans Stripe, change aussi « 4,99 € » dans `src/components/Pricing.tsx` et dans les conditions générales.

## Sécurité

- **Ce projet GitHub est public** : tout le monde peut lire le code. Tu peux le passer en privé dans **Settings > General > Danger Zone > Change visibility**.
- Ne mets **jamais** tes clés dans le code ni sur GitHub : seulement dans les variables d'environnement de Vercel, ou dans un fichier `.env.local` sur ton ordi (il est ignoré par Git).
- La clé secrète Supabase et la clé Stripe donnent accès à tout : ne les montre à personne.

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
- `src/app/api/checkout`, `portal` et `stripe/webhook` : l'abonnement.
- `supabase/schema.sql` : la base de données.
- Les polices sont hébergées sur le site lui-même : aucune donnée n'est envoyée à Google Fonts.
