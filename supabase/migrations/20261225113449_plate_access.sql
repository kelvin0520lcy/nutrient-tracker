create schema plate_private;
revoke all on schema plate_private from public, anon, authenticated;
grant usage on schema plate_private to service_role;

-- Membership is granted by an administrator only. Empty denies everyone.
create table plate_private.scan_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table plate_private.scan_access enable row level security;
revoke all on plate_private.scan_access from public, anon, authenticated, service_role;
grant select on plate_private.scan_access to service_role;

-- Public readiness contract. No identity, usage or scan permissions exposed.
create function public.plate_version() returns integer
language sql stable security invoker set search_path = ''
as $$ select 1 $$;
revoke all on function public.plate_version() from public;
grant execute on function public.plate_version() to anon, authenticated;
