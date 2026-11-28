-- CET Navigator: initial schema
-- Run in the Supabase SQL editor (or `supabase db push`). Safe to re-run.

-- ---------------------------------------------------------------------------
-- Colleges (one row per KEA college code, e.g. E001)
-- ---------------------------------------------------------------------------
create table if not exists public.colleges (
  code        text primary key,
  name        text not null,
  city        text,
  type        text check (type in ('Government', 'Aided', 'Private', 'University', 'Autonomous')),
  website     text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Cutoffs: closing rank for a college + branch + category in one round of one year.
-- Mirrors the KEA "cutoff ranks" sheets (one column per category).
-- ---------------------------------------------------------------------------
create table if not exists public.cutoffs (
  id            bigint generated always as identity primary key,
  year          smallint not null check (year between 2000 and 2100),
  round         text not null,                 -- e.g. 'R1', 'R2', 'R3', 'EXT'
  college_code  text not null references public.colleges(code) on delete cascade,
  branch_code   text not null,                 -- KEA course code, e.g. 'CS'
  branch_name   text not null,                 -- e.g. 'Computer Science and Engineering'
  category      text not null,                 -- KEA code, e.g. 'GM', '2AG', 'SCR', 'GMH'
  closing_rank  integer not null check (closing_rank > 0),
  created_at    timestamptz not null default now(),
  unique (year, round, college_code, branch_code, category)
);
create index if not exists idx_cutoffs_lookup on public.cutoffs (year, round, category, closing_rank);
create index if not exists idx_cutoffs_college on public.cutoffs (college_code);

-- ---------------------------------------------------------------------------
-- Student profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  full_name           text,
  kcet_rank           integer check (kcet_rank > 0),
  category            text,
  preferred_branches  text[] not null default '{}',
  is_admin            boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Create the profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Students can't make themselves admin: is_admin is only changeable with the service role / SQL editor.
create or replace function public.protect_admin_flag()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.is_admin is distinct from old.is_admin and auth.role() <> 'service_role' and current_user <> 'postgres' then
    new.is_admin := old.is_admin;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_protect_admin on public.profiles;
create trigger profiles_protect_admin
  before update on public.profiles
  for each row execute function public.protect_admin_flag();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------------
-- Saved / shortlisted options
-- ---------------------------------------------------------------------------
create table if not exists public.saved_options (
  user_id       uuid not null references auth.users(id) on delete cascade,
  college_code  text not null references public.colleges(code) on delete cascade,
  branch_code   text not null,
  note          text,
  created_at    timestamptz not null default now(),
  primary key (user_id, college_code, branch_code)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.colleges      enable row level security;
alter table public.cutoffs       enable row level security;
alter table public.profiles      enable row level security;
alter table public.saved_options enable row level security;

-- Public reference data: anyone can read, only admins can change.
drop policy if exists "colleges readable" on public.colleges;
create policy "colleges readable" on public.colleges for select using (true);
drop policy if exists "colleges admin write" on public.colleges;
create policy "colleges admin write" on public.colleges for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "cutoffs readable" on public.cutoffs;
create policy "cutoffs readable" on public.cutoffs for select using (true);
drop policy if exists "cutoffs admin write" on public.cutoffs;
create policy "cutoffs admin write" on public.cutoffs for all using (public.is_admin()) with check (public.is_admin());

-- Profiles: each student sees and edits only their own row.
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Saved options: own rows only.
drop policy if exists "own saved options" on public.saved_options;
create policy "own saved options" on public.saved_options for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Helper view for the predictor and the colleges page: which years/rounds exist.
-- ---------------------------------------------------------------------------
create or replace view public.cutoff_rounds with (security_invoker = true) as
  select year, round, count(*)::int as rows
  from public.cutoffs
  group by year, round
  order by year desc, round desc;

grant select on public.cutoff_rounds to anon, authenticated;

-- To make yourself admin after signing up, run once in the SQL editor:
--   update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');
