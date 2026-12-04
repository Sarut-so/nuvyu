-- Nuvyu Collaborative Trips Migration (Optional Supabase Cloud Multi-Device Sync)
-- Run this SQL in your Supabase SQL Editor when enabling VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.

create table if not exists public.trip_members (
  trip_id text not null references public.trips(id) on delete cascade,
  member_email text not null,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (trip_id, member_email)
);

alter table public.trip_members enable row level security;

-- Trip owners can manage members of their trips
create policy "Owners manage trip members"
  on public.trip_members
  for all
  using (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = auth.uid()
    )
  );

-- Invited users can view their own membership rows
create policy "Members see their invitations"
  on public.trip_members
  for select
  using (lower(member_email) = lower(auth.jwt() ->> 'email'));

-- Allow invited members to read shared trips
create policy "Collaborators can read shared trips"
  on public.trips
  for select
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.trip_members m
      where m.trip_id = trips.id
        and lower(m.member_email) = lower(auth.jwt() ->> 'email')
    )
  );

-- Allow invited editors to update shared trips
create policy "Editors can update shared trips"
  on public.trips
  for update
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.trip_members m
      where m.trip_id = trips.id
        and lower(m.member_email) = lower(auth.jwt() ->> 'email')
        and m.role = 'editor'
    )
  );
