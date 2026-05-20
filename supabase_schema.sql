-- ── Supabase Database Schema ──────────────────────────────────────
-- Copy and paste this script into the Supabase SQL Editor to set up
-- the tables, indexes, triggers, and Row Level Security (RLS) rules.

-- 1. PROFILES TABLE
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  display_name text,
  avatar_url text,
  total_wins integer default 0 not null,
  total_games integer default 0 not null,
  best_score integer default 0 not null,
  total_score integer default 0 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

create policy "Allow public read access to profiles" 
  on public.profiles for select using (true);

create policy "Allow users to update their own profile" 
  on public.profiles for update using (auth.uid() = id);

-- Trigger to automatically create a profile record when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
declare
  default_username text;
begin
  default_username := coalesce(new.raw_user_meta_data->>'name', 'player_' || substr(new.id::text, 1, 8));
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    default_username,
    default_username,
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. GAME ROOMS TABLE
create table public.rooms (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  name text not null,
  host_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'waiting'::text not null check (status in ('waiting', 'in_progress', 'finished')),
  max_players integer default 4 not null check (max_players >= 2 and max_players <= 4),
  grid_size integer default 20 not null check (grid_size >= 10 and grid_size <= 50),
  game_speed text default 'normal'::text not null check (game_speed in ('slow', 'normal', 'fast')),
  is_private boolean default false not null,
  winner_id uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  started_at timestamp with time zone,
  ended_at timestamp with time zone
);

-- Enable RLS on rooms
alter table public.rooms enable row level security;

create policy "Allow authenticated users to read rooms" 
  on public.rooms for select to authenticated using (true);

create policy "Allow authenticated users to insert rooms" 
  on public.rooms for insert to authenticated with check (auth.uid() = host_id);

create policy "Allow room hosts to update their rooms" 
  on public.rooms for update to authenticated using (auth.uid() = host_id);

create policy "Allow room hosts to delete their rooms" 
  on public.rooms for delete to authenticated using (auth.uid() = host_id);


-- 3. ROOM PLAYERS JOIN TABLE
create table public.room_players (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.rooms(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  slot integer not null check (slot >= 1 and slot <= 4),
  is_ready boolean default false not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (room_id, user_id),
  unique (room_id, slot)
);

-- Enable RLS on room_players
alter table public.room_players enable row level security;

create policy "Allow authenticated users to view room players" 
  on public.room_players for select to authenticated using (true);

create policy "Allow authenticated users to join rooms" 
  on public.room_players for insert to authenticated with check (auth.uid() = user_id);

create policy "Allow players to update their own slot status" 
  on public.room_players for update to authenticated using (auth.uid() = user_id);

create policy "Allow players to leave rooms" 
  on public.room_players for delete to authenticated using (auth.uid() = user_id);


-- 4. SCORES / MATCH HISTORY TABLE
create table public.scores (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  room_id uuid references public.rooms(id) on delete set null,
  score integer not null check (score >= 0),
  food_eaten integer default 0 not null check (food_eaten >= 0),
  survival_time_seconds integer default 0 not null check (survival_time_seconds >= 0),
  is_winner boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on scores
alter table public.scores enable row level security;

create policy "Allow public read access to scores" 
  on public.scores for select using (true);

create policy "Allow authenticated users to log match scores" 
  on public.scores for insert to authenticated with check (auth.uid() = user_id);

-- 5. REALTIME REPLICATION RULES
-- Enable realtime for the tables we want to sync (rooms, room_players)
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.room_players;


-- ── PROGRESSION & COSMETIC SYSTEM (PHASE 1) ───────────────────────

-- Alter profiles to add level, xp, coins and equipped items
alter table public.profiles 
  add column if not exists coins integer default 100 not null,
  add column if not exists level integer default 1 not null,
  add column if not exists xp integer default 0 not null,
  add column if not exists equipped_skin text default 'default' not null,
  add column if not exists display_name text;

update public.profiles set display_name = username where display_name is null;

-- Create cosmetics table
create table if not exists public.cosmetics (
  id text primary key,
  name text not null,
  rarity text not null,
  category text not null,
  cost_coins integer not null,
  body_style text not null,
  color text not null
);

-- Enable RLS on cosmetics
alter table public.cosmetics enable row level security;

create policy "Allow public read access to cosmetics"
  on public.cosmetics for select using (true);

-- Create user_cosmetics inventory table
create table if not exists public.user_cosmetics (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  cosmetic_id text references public.cosmetics(id) on delete cascade not null,
  acquired_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, cosmetic_id)
);

-- Enable RLS on user_cosmetics
alter table public.user_cosmetics enable row level security;

create policy "Allow public read access to user_cosmetics"
  on public.user_cosmetics for select using (true);

create policy "Allow users to insert their own cosmetics"
  on public.user_cosmetics for insert to authenticated with check (auth.uid() = user_id);

-- Seed initial cosmetics
insert into public.cosmetics (id, name, rarity, category, cost_coins, body_style, color)
values
  ('pixel_worm', 'Pixel Worm', 'Common', 'Pixel', 200, 'pixel', '#94a3b8'),
  ('slime_goo', 'Toxic Slime', 'Uncommon', 'Slime', 200, 'slime', '#22c55e'),
  ('robo_snake', 'Mecha Serpent', 'Epic', 'Mechanical', 200, 'mechanical', '#ec4899'),
  ('cyber_serpent', 'Cyber Dragon', 'Epic', 'Mechanical', 200, 'mechanical', '#6366f1'),
  ('cosmic_dragon', 'Celestial Hydra', 'Legendary', 'Cosmic', 200, 'cosmic', '#fbbf24')
on conflict (id) do update set
  name = excluded.name,
  rarity = excluded.rarity,
  category = excluded.category,
  cost_coins = excluded.cost_coins,
  body_style = excluded.body_style,
  color = excluded.color;

