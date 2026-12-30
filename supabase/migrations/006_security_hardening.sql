-- Nuvyu Database Security Hardening Migration
-- 1. Lock search_path on trigger function nuvyu_touch_updated_at()
-- 2. Revoke public/anon/authenticated RPC execution on internal SECURITY DEFINER trigger rls_auto_enable()
-- 3. Ensure manage_line_trip() is not executable by public/anon (only authenticated owners + service_role)

alter function public.nuvyu_touch_updated_at() set search_path = '';

do $$
begin
  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;

  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname = 'manage_line_trip'
  ) then
    revoke execute on function public.manage_line_trip(text, text) from public, anon;
    grant execute on function public.manage_line_trip(text, text) to authenticated, service_role;
  end if;
end $$;
