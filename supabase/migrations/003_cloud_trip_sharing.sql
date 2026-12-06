-- Nuvyu Cloud Trip Sharing & Access Control (Supabase RLS)
-- Allows trip owners to grant specific emails 'editor' or 'viewer' access
-- to a private trip without exposing it to guests or other accounts.

create table if not exists public.trip_members (
  owner_id uuid not null references auth.users(id) on delete cascade,
  trip_id text not null,
  member_email text not null,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  owner_email text not null default '',
  owner_name text not null default '',
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (owner_id, trip_id, member_email),
  foreign key (owner_id, trip_id) references public.trips(owner_id, id) on delete cascade
);

create index if not exists idx_trip_members_email_lower
  on public.trip_members (lower(member_email));

alter table public.trip_members enable row level security;

-- Trip owners can view, add, update, and remove invited members on their own trips
drop policy if exists "Owners manage trip members" on public.trip_members;
create policy "Owners manage trip members"
  on public.trip_members
  for all
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Invited users can view their own membership rows
drop policy if exists "Members see their invitations" on public.trip_members;
create policy "Members see their invitations"
  on public.trip_members
  for select
  using (lower(member_email) = lower(coalesce((select auth.jwt()) ->> 'email', '')));

-- Invited users can leave a shared trip (delete only their own membership row)
drop policy if exists "Members can leave shared trips" on public.trip_members;
create policy "Members can leave shared trips"
  on public.trip_members
  for delete
  using (lower(member_email) = lower(coalesce((select auth.jwt()) ->> 'email', '')));

-- Invited collaborators (editor or viewer) can read shared trips in public.trips
drop policy if exists "Collaborators can read shared trips" on public.trips;
create policy "Collaborators can read shared trips"
  on public.trips
  for select
  using (
    exists (
      select 1 from public.trip_members m
      where m.owner_id = trips.owner_id
        and m.trip_id = trips.id
        and lower(m.member_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    )
  );

-- Invited editors can update shared trips in public.trips
drop policy if exists "Editors can update shared trips" on public.trips;
create policy "Editors can update shared trips"
  on public.trips
  for update
  using (
    exists (
      select 1 from public.trip_members m
      where m.owner_id = trips.owner_id
        and m.trip_id = trips.id
        and lower(m.member_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
        and m.role = 'editor'
    )
  )
  with check (
    exists (
      select 1 from public.trip_members m
      where m.owner_id = trips.owner_id
        and m.trip_id = trips.id
        and lower(m.member_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
        and m.role = 'editor'
    )
  );

grant select, insert, update, delete on table public.trip_members to authenticated, service_role;
