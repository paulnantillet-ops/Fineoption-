-- Fineoption : base de données.
-- À coller dans Supabase > SQL Editor > New query, puis cliquer sur Run.
-- Tu peux le relancer sans risque : il ne casse rien de ce qui existe déjà.

-- Un profil par compte : formule (gratuite ou Fineoption+) et abonnement payé par SumUp.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  subscription_status text,
  created_at timestamptz not null default now()
);

-- Abonnement SumUp (ajouté sans rien casser si la table existe déjà).
alter table public.profiles add column if not exists current_period_end timestamptz;
alter table public.profiles add column if not exists cancel_at_period_end boolean not null default false;
alter table public.profiles add column if not exists sumup_customer_created boolean not null default false;
alter table public.profiles add column if not exists sumup_payment_token text;
alter table public.profiles add column if not exists card_last4 text;
alter table public.profiles add column if not exists failed_attempts integer not null default 0;
alter table public.profiles add column if not exists next_retry_at timestamptz;

-- Une ligne par paiement SumUp : premier paiement, renouvellements, nouvelles tentatives.
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  checkout_id text not null unique,
  checkout_reference text not null unique,
  kind text not null check (kind in ('setup', 'first', 'renewal')),
  amount numeric(10, 2) not null,
  status text not null default 'PENDING',
  transaction_code text,
  created_at timestamptz not null default now()
);

create index if not exists payments_user_created on public.payments (user_id, created_at desc);
create index if not exists profiles_renewal on public.profiles (subscription_status, current_period_end);

-- Une ligne par recherche réussie : sert à compter les recherches du mois.
create table if not exists public.searches (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  besoin text not null,
  budget integer not null,
  ville text,
  web_searches integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists searches_user_created on public.searches (user_id, created_at desc);

-- Chacun ne peut lire que ses propres données. Le serveur du site écrit avec la clé secrète.
alter table public.profiles enable row level security;
alter table public.searches enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Lire son profil" on public.profiles;
create policy "Lire son profil" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Lire ses recherches" on public.searches;
create policy "Lire ses recherches" on public.searches
  for select using (auth.uid() = user_id);

drop policy if exists "Lire ses paiements" on public.payments;
create policy "Lire ses paiements" on public.payments
  for select using (auth.uid() = user_id);

-- Crée automatiquement le profil quand quelqu'un s'inscrit.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
