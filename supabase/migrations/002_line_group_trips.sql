-- Nuvyu LINE OA Group Bot — Linked Trips per LINE Group / Room / Chat
-- Run this migration in your Supabase SQL Editor before deploying supabase/functions/line-webhook.

create table if not exists public.line_group_trips (
  group_id text primary key,
  trip_id text not null,
  trip_payload jsonb not null,
  share_url text not null default '',
  linked_by text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_line_group_trips_trip_id
  on public.line_group_trips (trip_id);

-- Only the Edge Function (using SUPABASE_SERVICE_ROLE_KEY) reads/writes this table.
alter table public.line_group_trips enable row level security;
