-- Retain the existing ACL, per-user lock discipline and shared monthly ceiling.
create or replace function public.reserve_scan(actor uuid, ticket uuid, snapshot text, ceiling integer, campaign uuid default null)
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
    where owner_id=actor and local_day=today and not evaluation)>=30 then return 'daily'; end if;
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
