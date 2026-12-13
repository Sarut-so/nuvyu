-- Nuvyu Cross-Device Cloud Sync Migration
-- 1. Adds updated_at tracking on public.trips
-- 2. Creates public.user_profiles for full per-account cross-device sync
--    (nickname, avatar look & photo, bio/homeCity/styles, companions, saved destinations)
-- 3. Enables Supabase Realtime on trips, trip_members, and user_profiles
-- 4. Allows invited collaborators to read trip attachments from the owner's storage folder

-- 1. Track updated_at on public.trips
alter table public.trips
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.nuvyu_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_trips_touch_updated_at on public.trips;
create trigger trg_trips_touch_updated_at
  before update on public.trips
  for each row
  execute function public.nuvyu_touch_updated_at();

-- 2. Create public.user_profiles for account-level cross-device sync
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  nickname text not null default '',
  look jsonb not null default '{}'::jsonb,
  avatar_photo text not null default '',
  meta jsonb not null default '{}'::jsonb,
  companions jsonb not null default '{}'::jsonb,
  saved_destinations jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_profiles_touch_updated_at on public.user_profiles;
create trigger trg_user_profiles_touch_updated_at
  before update on public.user_profiles
  for each row
  execute function public.nuvyu_touch_updated_at();

alter table public.user_profiles enable row level security;

drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile"
  on public.user_profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users insert own profile" on public.user_profiles;
create policy "Users insert own profile"
  on public.user_profiles
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users update own profile" on public.user_profiles;
create policy "Users update own profile"
  on public.user_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users delete own profile" on public.user_profiles;
create policy "Users delete own profile"
  on public.user_profiles
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on table public.user_profiles to authenticated, service_role;

-- 3. Enable Realtime replication for cross-device instant sync
alter table public.trips replica identity full;
alter table public.trip_members replica identity full;
alter table public.user_profiles replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'trips'
  ) then
    alter publication supabase_realtime add table public.trips;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'trip_members'
  ) then
    alter publication supabase_realtime add table public.trip_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_profiles'
  ) then
    alter publication supabase_realtime add table public.user_profiles;
  end if;
end $$;

-- 4. Allow invited collaborators to read attachments stored under the trip owner's folder
drop policy if exists "Collaborators can read shared trip documents" on storage.objects;
create policy "Collaborators can read shared trip documents"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'trip-documents'
    and exists (
      select 1 from public.trip_members m
      where m.owner_id::text = (storage.foldername(name))[1]
        and lower(m.member_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    )
  );
