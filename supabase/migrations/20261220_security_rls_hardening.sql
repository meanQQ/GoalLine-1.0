-- ============================================================================
-- GoalLine Security & RLS Hardening Migration
-- File: supabase/migrations/20261220_security_rls_hardening.sql
--
-- Goals:
--   1. Lock down private account rows in public.profiles so only the row owner
--      (auth.uid() = id) can read, insert, or update their own record.
--   2. Separate public profile / leaderboard read access into read-only views
--      (public.public_profiles and public.public_leaderboard) exposing strictly
--      non-sensitive display columns — never email, cooldown timestamps, or
--      future billing fields.
--   3. Provide a minimal SECURITY DEFINER RPC (public.is_username_available)
--      returning only a boolean so signup / username checks never need table-
--      wide SELECT on public.profiles.
--   4. Enforce read-only public access on public.players and validated
--      insert-only access on public.data_reports.
--   5. Reserve schema notes for future server-side Stripe billing tables
--      (service_role only; zero card numbers, CVVs, or expiry dates stored).
--
-- Safe to run multiple times (idempotent). Review column names against your
-- live Supabase schema before executing in Production SQL Editor.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. public.profiles — strictly owner-only RLS
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;

-- Remove overly permissive legacy policies if present
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Anyone can read profiles" on public.profiles;
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can delete own profile" on public.profiles;

-- Explicitly revoke anonymous direct access to the base profiles table
revoke all on table public.profiles from anon;
revoke delete, truncate on table public.profiles from authenticated;

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;

-- Owner-only SELECT
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Owner-only INSERT (cannot create profile rows for another user)
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

-- Owner-only UPDATE (cannot reassign row ownership)
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Case-insensitive unique username constraint (safe index creation)
create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null and length(trim(username)) > 0;

-- Optional server-side guard: prevent tampering with protected columns when
-- non-service roles update their own profile. (Extend this list if you add
-- columns like is_verified, role, stripe_customer_id, or subscription_tier.)
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if current_setting('role', true) = 'service_role' then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Cannot change profile ownership id';
  end if;

  -- Enforce 30-day username change cooldown server-side
  if new.username is distinct from old.username
     and old.last_username_change_at is not null
     and now() - old.last_username_change_at < interval '30 days' then
    raise exception 'Username can only be changed once every 30 days';
  end if;

  -- Stamp cooldown timestamp automatically when username changes
  if new.username is distinct from old.username then
    new.last_username_change_at := now();
  end if;

  -- Basic non-negative XP floor
  if new.total_xp is not null and new.total_xp < 0 then
    new.total_xp := 0;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_columns();

-- ----------------------------------------------------------------------------
-- 2. Separated Public Read-Only Views (no private columns exposed)
-- ----------------------------------------------------------------------------
-- Note: Deliberately owned by migration role (not security_invoker) so anon and
-- authenticated callers can read ONLY this fixed projection of public columns
-- while public.profiles itself stays strictly owner-only under RLS.
create or replace view public.public_profiles as
select
  p.id,
  p.username,
  p.avatar_url,
  p.favorite_club,
  p.favorite_player,
  p.bio,
  p.country_region,
  coalesce(p.total_xp, 0) as total_xp,
  p.recent_modes
from public.profiles p
where p.username is not null
  and length(trim(p.username)) >= 2;

grant select on public.public_profiles to anon, authenticated;

create or replace view public.public_leaderboard as
select
  p.id,
  p.username,
  p.favorite_club,
  p.country_region,
  coalesce(p.total_xp, 0) as total_xp,
  rank() over (order by coalesce(p.total_xp, 0) desc) as leaderboard_rank
from public.profiles p
where p.username is not null
  and length(trim(p.username)) >= 2
order by coalesce(p.total_xp, 0) desc;

grant select on public.public_leaderboard to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Minimal Username Availability RPC (returns boolean only — zero row leaks)
-- ----------------------------------------------------------------------------
create or replace function public.is_username_available(
  candidate text,
  exclude_user_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select not exists (
    select 1
    from public.profiles p
    where lower(p.username) = lower(trim(candidate))
      and (exclude_user_id is null or p.id <> exclude_user_id)
  );
$$;

revoke all on function public.is_username_available(text, uuid) from public;
grant execute on function public.is_username_available(text, uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. public.players — public read-only catalog (writes restricted to service_role)
-- ----------------------------------------------------------------------------
alter table if exists public.players enable row level security;

drop policy if exists "Players catalog is publicly readable" on public.players;
create policy "Players catalog is publicly readable"
  on public.players
  for select
  to anon, authenticated
  using (true);

revoke insert, update, delete, truncate on table public.players from anon, authenticated;
grant select on table public.players to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. public.data_reports — validated insert-only submissions (no public reads)
-- ----------------------------------------------------------------------------
alter table if exists public.data_reports enable row level security;

drop policy if exists "Anyone can submit validated data reports" on public.data_reports;
drop policy if exists "No public read access on data reports" on public.data_reports;

revoke select, update, delete, truncate on table public.data_reports from anon, authenticated;
grant insert on table public.data_reports to anon, authenticated;

create policy "Anyone can submit validated data reports"
  on public.data_reports
  for insert
  to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and length(trim(player_name)) between 1 and 100
    and length(trim(comment)) between 3 and 500
  );

-- ----------------------------------------------------------------------------
-- 6. Future Card Payments (Stripe) — Schema Skeleton (uncomment when enabled)
-- ----------------------------------------------------------------------------
-- ZERO card numbers, CVVs, or expiration dates are ever stored in GoalLine.
-- All writes happen strictly via server-side Stripe webhook handler using
-- SUPABASE_SERVICE_ROLE_KEY.
--
-- create table if not exists public.billing_customers (
--   user_id uuid primary key references auth.users(id) on delete cascade,
--   stripe_customer_id text unique not null,
--   plan_tier text not null default 'free' check (plan_tier in ('free', 'pro')),
--   subscription_status text not null default 'none',
--   current_period_end timestamptz,
--   updated_at timestamptz not null default now()
-- );
-- alter table public.billing_customers enable row level security;
-- revoke all on table public.billing_customers from anon;
-- revoke insert, update, delete, truncate on table public.billing_customers from authenticated;
-- grant select on table public.billing_customers to authenticated;
-- create policy "Users can read own billing status"
--   on public.billing_customers for select to authenticated
--   using (auth.uid() = user_id);
--
-- create table if not exists public.stripe_webhook_events (
--   event_id text primary key,
--   event_type text not null,
--   processed_at timestamptz not null default now()
-- );
-- alter table public.stripe_webhook_events enable row level security;
-- revoke all on table public.stripe_webhook_events from anon, authenticated;

commit;
