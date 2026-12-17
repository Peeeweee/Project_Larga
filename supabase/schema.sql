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

-- =============================================================================
-- 5. Phase 5: Multi-User Social Tables (Directory, Friendships & Shared Trips)
-- =============================================================================

-- Allow signed-in travelers to search public profile directory by @username / name
drop policy if exists "Authenticated users can search traveler profiles" on public.profiles;
create policy "Authenticated users can search traveler profiles"
  on public.profiles for select
  to authenticated
  using (true);

-- Friendships (bi-directional connection requests between real Supabase Auth users)
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id),
  constraint friendships_unique_pair unique (requester_id, addressee_id)
);

create index if not exists idx_friendships_requester on public.friendships (requester_id);
create index if not exists idx_friendships_addressee on public.friendships (addressee_id);

drop trigger if exists trg_friendships_updated_at on public.friendships;
create trigger trg_friendships_updated_at
  before update on public.friendships
  for each row execute function public.larga_set_updated_at();

-- Shared Group Trips
create table if not exists public.shared_trips (
  id text primary key,
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  destination_id text not null,
  destination_name text not null,
  trip_date text not null,
  mode text not null default 'bus',
  estimated_cost_php numeric not null default 0,
  participant_ids text[] not null default '{}',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shared_trips_creator on public.shared_trips (creator_id);

drop trigger if exists trg_shared_trips_updated_at on public.shared_trips;
create trigger trg_shared_trips_updated_at
  before update on public.shared_trips
  for each row execute function public.larga_set_updated_at();

-- Per-Trip Shared Expenses (for fare splitting)
create table if not exists public.trip_expenses (
  id uuid primary key default gen_random_uuid(),
  shared_trip_id text not null references public.shared_trips(id) on delete cascade,
  paid_by uuid not null references auth.users(id) on delete cascade,
  label text not null,
  amount_php numeric not null default 0,
  split_between text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.friendships enable row level security;
alter table public.shared_trips enable row level security;
alter table public.trip_expenses enable row level security;

drop policy if exists "Users can view own friendships" on public.friendships;
create policy "Users can view own friendships"
  on public.friendships for select
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Users can send friend requests" on public.friendships;
create policy "Users can send friend requests"
  on public.friendships for insert
  with check (auth.uid() = requester_id);

drop policy if exists "Users can respond to friendships" on public.friendships;
create policy "Users can respond to friendships"
  on public.friendships for update
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Users can remove friendships" on public.friendships;
create policy "Users can remove friendships"
  on public.friendships for delete
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Users can view own or joined shared trips" on public.shared_trips;
create policy "Users can view own or joined shared trips"
  on public.shared_trips for select
  using (auth.uid() = creator_id or auth.uid()::text = any(participant_ids));

drop policy if exists "Users can create shared trips" on public.shared_trips;
create policy "Users can create shared trips"
  on public.shared_trips for insert
  with check (auth.uid() = creator_id);

drop policy if exists "Creators can update shared trips" on public.shared_trips;
create policy "Creators can update shared trips"
  on public.shared_trips for update
  using (auth.uid() = creator_id);

drop policy if exists "Creators can delete shared trips" on public.shared_trips;
create policy "Creators can delete shared trips"
  on public.shared_trips for delete
  using (auth.uid() = creator_id);

drop policy if exists "Trip participants can view expenses" on public.trip_expenses;
create policy "Trip participants can view expenses"
  on public.trip_expenses for select
  using (
    exists (
      select 1 from public.shared_trips st
      where st.id = shared_trip_id
        and (st.creator_id = auth.uid() or auth.uid()::text = any(st.participant_ids))
    )
  );

drop policy if exists "Users can insert own trip expenses" on public.trip_expenses;
create policy "Users can insert own trip expenses"
  on public.trip_expenses for insert
  with check (auth.uid() = paid_by);
