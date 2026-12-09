-- Fineoption : base de données.
-- À coller dans Supabase > SQL Editor > New query, puis cliquer sur Run.
-- Tu peux le relancer sans risque : il ne casse rien de ce qui existe déjà.

-- Un profil par compte : formule (gratuite ou Fineoption+) et liens avec Stripe.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  stripe_customer_id text unique,
  stripe_subscription_id text,
  subscription_status text,
  created_at timestamptz not null default now()
);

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

drop policy if exists "Lire son profil" on public.profiles;
create policy "Lire son profil" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Lire ses recherches" on public.searches;
create policy "Lire ses recherches" on public.searches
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
