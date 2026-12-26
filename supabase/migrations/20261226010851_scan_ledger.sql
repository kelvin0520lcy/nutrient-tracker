-- One small pilot. Serialize reservations on the policy row, never across HTTP.
create table plate_private.scan_policy (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  model text,
  bound integer check (bound between 1 and 5000000)
);
insert into plate_private.scan_policy default values;
create table plate_private.scan_months (
  period date primary key,
  committed integer not null default 0 check (committed between 0 and 5000000)
);
create table plate_private.campaigns (
  id uuid primary key,
  used integer not null default 0 check (used between 0 and 200)
);
create table plate_private.scan_requests (
  owner_id uuid references auth.users(id) on delete cascade,
  request_id uuid,
  created_at timestamptz not null default now(),
  local_day date not null,
  period date not null references plate_private.scan_months,
  evaluation boolean not null,
  model text not null,
  reserved integer not null,
  charged integer check (charged between 0 and reserved),
  inputs integer check (inputs >= 0),
  outputs integer check (outputs >= 0),
  primary key(owner_id, request_id)
);
create index scan_daily on plate_private.scan_requests(owner_id,local_day) where not evaluation;
create index scan_expiry on plate_private.scan_requests(created_at);
create index scan_period on plate_private.scan_requests(period);
alter table plate_private.scan_policy enable row level security;
alter table plate_private.scan_months enable row level security;
alter table plate_private.campaigns enable row level security;
alter table plate_private.scan_requests enable row level security;
revoke all on all tables in schema plate_private from public, anon, authenticated;
grant select on plate_private.scan_policy,plate_private.campaigns,plate_private.scan_months,plate_private.scan_requests to service_role;
-- Row locks require update permission on at least one column.
grant update(singleton) on plate_private.scan_policy to service_role;
grant update(used) on plate_private.campaigns to service_role;
grant insert,update on plate_private.scan_months,plate_private.scan_requests to service_role;

create function public.reserve_scan(actor uuid, ticket uuid, snapshot text, ceiling integer, campaign uuid default null)
returns text language plpgsql security invoker set search_path='' as $$
declare
  policy plate_private.scan_policy;
  today date := (now() at time zone 'Asia/Singapore')::date;
  month_start date := date_trunc('month',today)::date;
  spent integer;
begin
  select * into strict policy from plate_private.scan_policy for update;
  if not policy.enabled or policy.bound is null or policy.model is null
     or snapshot is distinct from policy.model or ceiling is distinct from policy.bound then return 'disabled'; end if;
  if not exists(select from plate_private.scan_access where user_id=actor) then return 'denied'; end if;
  if exists(select from plate_private.scan_requests where owner_id=actor and request_id=ticket) then return 'duplicate'; end if;
  if campaign is null and (select count(*) from plate_private.scan_requests
    where owner_id=actor and local_day=today and not evaluation)>=6 then return 'daily'; end if;
  insert into plate_private.scan_months(period) values(month_start) on conflict do nothing;
  select committed into strict spent from plate_private.scan_months where period=month_start for update;
  if spent+ceiling>5000000 then return 'budget'; end if;
  if campaign is not null then
    update plate_private.campaigns set used=used+1 where id=campaign and used<200;
    if not found then return 'campaign'; end if;
  end if;
  insert into plate_private.scan_requests(owner_id,request_id,local_day,period,evaluation,model,reserved)
    values(actor,ticket,today,month_start,campaign is not null,snapshot,ceiling);
  update plate_private.scan_months set committed=committed+ceiling where period=month_start;
  if spent<4000000 and spent+ceiling>=4000000 then raise warning 'Scan budget at 80 percent'; end if;
  return 'reserved';
end $$;

-- Null charged means an unresolved attempt. Hold the entire reservation until verified.
create function public.settle_scan(actor uuid,ticket uuid,cost integer,tokens_in integer,tokens_out integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare receipt plate_private.scan_requests;
begin
  if cost is null or tokens_in is null or tokens_out is null then return false; end if;
  update plate_private.scan_requests set charged=cost,inputs=tokens_in,outputs=tokens_out
    where owner_id=actor and request_id=ticket and charged is null returning * into receipt;
  if not found then return false; end if;
  update plate_private.scan_months set committed=committed-receipt.reserved+cost where period=receipt.period;
  return true;
end $$;
revoke all on function public.reserve_scan(uuid,uuid,text,integer,uuid),public.settle_scan(uuid,uuid,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.reserve_scan(uuid,uuid,text,integer,uuid),public.settle_scan(uuid,uuid,integer,integer,integer) to service_role;

create function plate_private.purge_scans() returns void language sql security invoker set search_path='' as $$
 delete from plate_private.scan_requests where created_at < now()-interval '30 days';
$$;
revoke all on function plate_private.purge_scans() from public,anon,authenticated;
-- Install a daily job where the project has enabled pg_cron.
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
   perform cron.schedule('plate-scan-expiry','15 16 * * *','select plate_private.purge_scans()');
 end if;
end $$;
