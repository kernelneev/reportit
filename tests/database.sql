-- Run on a disposable Supabase project as postgres. Everything rolls back.
begin;

insert into auth.users(id) values('00000000-0000-0000-0000-000000000060');
select public.publish_report(
  '{"id":"RI-SQL-TEST","location":{"lat":24.5854,"lng":73.7125},"status":"Reported"}',
  '00000000-0000-0000-0000-000000000060','sql-test-digest'
);
do $$
begin
  if not public.service_area_covers(24.5854,73.7125)
    or public.service_area_covers(24.534182,73.651525)
    or public.service_area_covers(26.9124,75.7873) then
    raise exception 'Service area predicate disagrees with the municipal geometry';
  end if;
  if not public.service_area_covers(
    extensions.st_y(extensions.st_startpoint(extensions.st_exteriorring(public.service_area_geometry()))),
    extensions.st_x(extensions.st_startpoint(extensions.st_exteriorring(public.service_area_geometry())))
  ) then
    raise exception 'Boundary vertex should be accepted';
  end if;
  begin
    perform public.publish_report('{"id":"RI-OUTSIDE","location":{"lat":26.9124,"lng":75.7873}}',null,'outside');
    raise exception 'Publish accepted an out-of-city report';
  exception when check_violation then null; end;
  begin
    update public.reports set data=jsonb_set(data,'{location,lat}','26.9124') where id='RI-SQL-TEST';
    raise exception 'Update accepted coordinates that disagree with its point';
  exception when check_violation then null; end;
  if exists(select 1 from public.nearby_reports(24.534182,73.651525,10000)) then
    raise exception 'Nearby lookup accepted an out-of-city search origin';
  end if;
  if (select count(*) from public.nearby_reports(24.5854,73.7125,100) where id='RI-SQL-TEST')<>1 then
    raise exception 'Nearby lookup excluded the matching report';
  end if;
  if not public.take_slot('sql-test-slot',1,10) or public.take_slot('sql-test-slot',1,10) then
    raise exception 'The rate window exceeded its configured request count';
  end if;
end $$;

-- Simulate a legacy row that existed before write validation was installed.
alter table public.reports disable trigger reports_service_area_write;
select public.publish_report('{"id":"RI-LEGACY-OUTSIDE","location":{"lat":26.9124,"lng":75.7873}}',null,'legacy-outside');
alter table public.reports enable trigger reports_service_area_write;
do $$
begin
  if not exists(select 1 from public.reports where id='RI-LEGACY-OUTSIDE' and visible and not in_service_area) then
    raise exception 'The legacy report or its moderation state was lost';
  end if;
  if exists(select 1 from public.hotspot_cells() where not public.service_area_covers(lat,lng)) then
    raise exception 'Hotspots included a coordinate outside the municipal polygon';
  end if;
end $$;

set local role authenticated;
do $$
begin
  if (select count(*) from public.reports where id='RI-SQL-TEST')<>1 then
    raise exception 'Authenticated reader could not see the public record';
  end if;
  if exists(select 1 from public.reports where id='RI-LEGACY-OUTSIDE') then
    raise exception 'Authenticated reader could see the out-of-area record';
  end if;
  begin
    update public.reports set status='Resolved' where id='RI-SQL-TEST';
    raise exception 'Authenticated role could change status directly';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.staff(uid,role,authority) values('00000000-0000-0000-0000-000000000060','reviewer',null);
    raise exception 'Authenticated user could assign reviewer rights';
  exception when insufficient_privilege then null; end;
  begin
    perform public.publish_report('{}',null,'bypass');
    raise exception 'Authenticated role could execute privileged RPC';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

insert into public.flags(report_id,reporter,reason) values('RI-SQL-TEST','00000000-0000-0000-0000-000000000060','SQL test flag');
select public.review_flag((select id from public.flags where report_id='RI-SQL-TEST'),true);
set local role anon;
do $$
begin
  if exists(select 1 from public.reports where id='RI-SQL-TEST') then
    raise exception 'Hidden report appeared in public results';
  end if;
end $$;
reset role;
rollback;
