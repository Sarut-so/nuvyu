-- Grant service_role read/write privileges required by Supabase Edge Functions (line-webhook)
-- Without these grants, Edge Functions authenticating with SUPABASE_SERVICE_ROLE_KEY
-- get "permission denied for table trips / line_group_trips".

grant select, insert, update, delete on table public.trips to service_role;
grant select, insert, update, delete on table public.line_group_trips to service_role;
grant select, insert, update, delete on table public.line_trip_codes to service_role;
grant select, insert, update, delete on table public.line_trip_groups to service_role;
