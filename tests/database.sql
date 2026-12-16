-- Run on a disposable Supabase project as postgres. Everything rolls back.
begin;

insert into auth.users(id) values('00000000-0000-0000-0000-000000000060');
select public.publish_report(
  '{"id":"RI-SQL-TEST","location":{"lat":24.5854,"lng":73.7125},"status":"Reported"}',
  '00000000-0000-0000-0000-000000000060','sql-test-digest'
);
do $$
begin
  if (select count(*) from public.nearby_reports(24.5854,73.7125,100) where id='RI-SQL-TEST')<>1 then
    raise exception 'Nearby lookup excluded the matching report';
  end if;
  if not public.take_slot('sql-test-slot',1,10) or public.take_slot('sql-test-slot',1,10) then
    raise exception 'The rate window exceeded its configured request count';
  end if;
end $$;

set local role authenticated;
do $$
begin
  if (select count(*) from public.reports where id='RI-SQL-TEST')<>1 then
    raise exception 'Authenticated reader could not see the public record';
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
