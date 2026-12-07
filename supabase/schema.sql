-- =============================================================================
-- Larga — Supabase Postgres Schema & Row-Level Security (RLS)
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> New Query
-- and click "Run" once.
-- =============================================================================

-- 1. Traveler Profiles (linked 1:1 with Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  username text not null,
  home_city text not null default 'Manila',
  avatar_url text,
  passport_id text,
  wallet_address text,
  auth_provider text not null default 'email',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Cloud-Synced Traveler State (trips, tickets, map stamps, SHA-256 chain, settings)
create table if not exists public.traveler_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_json jsonb not null,
  ledger_head_hash text,
  blocks_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_traveler_states_ledger_head
  on public.traveler_states (ledger_head_hash);

-- 3. Automatic updated_at trigger
create or replace function public.larga_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.larga_set_updated_at();

drop trigger if exists trg_traveler_states_updated_at on public.traveler_states;
create trigger trg_traveler_states_updated_at
  before update on public.traveler_states
  for each row execute function public.larga_set_updated_at();

-- 4. Strict Row-Level Security (users can only read/write their own rows)
alter table public.profiles enable row level security;
alter table public.traveler_states enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

drop policy if exists "Users can view own traveler_state" on public.traveler_states;
create policy "Users can view own traveler_state"
  on public.traveler_states for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own traveler_state" on public.traveler_states;
create policy "Users can insert own traveler_state"
  on public.traveler_states for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own traveler_state" on public.traveler_states;
create policy "Users can update own traveler_state"
  on public.traveler_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own traveler_state" on public.traveler_states;
create policy "Users can delete own traveler_state"
  on public.traveler_states for delete
  using (auth.uid() = user_id);
