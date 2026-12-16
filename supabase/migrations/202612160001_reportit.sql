create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create table public.staff (
  uid uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('authority','reviewer')),
  authority text,
  check (role <> 'authority' or authority is not null)
);
create table public.reports (
  id text primary key check (id ~ '^[a-zA-Z0-9-]{1,48}$'),
  data jsonb not null,
  status text not null check (status in ('Reported','Acknowledged','In progress','Review pending','Resolved','Reopened')),
  created_at timestamptz not null default now(),
  visible boolean not null default true,
  version integer not null default 0,
  point extensions.geography(Point,4326) not null
);
create table public.report_private (
  id text primary key references public.reports(id) on delete cascade,
  owner uuid references auth.users(id) on delete set null,
  digest text not null,
  unique(owner,digest)
);
create index reports_geo on public.reports using gist(point);
create index reports_feed on public.reports(created_at desc,id desc) where visible;
create table public.flags (
  id bigint generated always as identity primary key,
  report_id text not null references public.reports(id) on delete cascade,
  reporter uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  unique(report_id,reporter)
);
create table public.service_slots (key text primary key, hits integer not null, expires timestamptz not null);
create table public.service_cache (key text primary key, value jsonb not null, expires timestamptz not null);
alter table public.staff enable row level security;
alter table public.reports enable row level security;
alter table public.report_private enable row level security;
alter table public.flags enable row level security;
alter table public.service_slots enable row level security;
alter table public.service_cache enable row level security;
revoke all on public.staff,public.reports,public.report_private,public.flags,public.service_slots,public.service_cache from anon,authenticated;
grant select on public.reports to anon,authenticated;
grant all on public.staff,public.reports,public.report_private,public.flags,public.service_slots,public.service_cache to service_role;
grant usage,select on sequence public.flags_id_seq to service_role;
create policy public_report_read on public.reports for select to anon,authenticated using(visible);
alter publication supabase_realtime add table public.reports;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('reportit-evidence','reportit-evidence',false,3000000,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy evidence_direct_read_denied on storage.objects as restrictive for select to anon,authenticated using(bucket_id <> 'reportit-evidence');
create policy evidence_direct_insert_denied on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id <> 'reportit-evidence');
create policy evidence_direct_update_denied on storage.objects as restrictive for update to anon,authenticated using(bucket_id <> 'reportit-evidence') with check(bucket_id <> 'reportit-evidence');
create policy evidence_direct_delete_denied on storage.objects as restrictive for delete to anon,authenticated using(bucket_id <> 'reportit-evidence');

create function public.take_slot(p_key text,p_max integer,p_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare total integer;
begin
  insert into public.service_slots as existing(key,hits,expires)
  values(p_key,1,now()+make_interval(secs=>p_seconds))
  on conflict(key) do update set
    hits=case when existing.expires<=now() then 1 else existing.hits+1 end,
    expires=case when existing.expires<=now() then excluded.expires else existing.expires end
  where existing.expires<=now() or existing.hits<p_max
  returning hits into total;
  return total is not null;
end $$;

create function public.publish_report(p_data jsonb,p_owner uuid,p_digest text)
returns void language plpgsql set search_path = '' as $$
declare report_id text:=p_data->>'id';
begin
  insert into public.reports(id,data,status,point) values(report_id,p_data,'Reported',
    extensions.st_setsrid(extensions.st_makepoint((p_data#>>'{location,lng}')::float8,(p_data#>>'{location,lat}')::float8),4326)::extensions.geography);
  insert into public.report_private(id,owner,digest) values(report_id,p_owner,p_digest);
end $$;

create function public.nearby_reports(p_lat float8,p_lng float8,p_radius int)
returns setof public.reports language sql stable set search_path = '' as $$
  select r.* from public.reports r where r.visible and extensions.st_dwithin(r.point,
  extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography,least(10000,greatest(1,p_radius)))
  order by r.point operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography limit 100
$$;
create function public.hotspot_cells()
returns table(lat float8,lng float8,total bigint) language sql stable set search_path = '' as $$
  select round(extensions.st_y(point::extensions.geometry)::numeric,2)::float8,
    round(extensions.st_x(point::extensions.geometry)::numeric,2)::float8,count(*)
  from public.reports where visible and status <> 'Resolved' group by 1,2 order by 3 desc limit 20
$$;
revoke execute on function public.take_slot(text,integer,integer), public.publish_report(jsonb,uuid,text), public.nearby_reports(float8,float8,int), public.hotspot_cells() from public,anon,authenticated;
grant execute on function public.take_slot(text,integer,integer), public.publish_report(jsonb,uuid,text), public.nearby_reports(float8,float8,int), public.hotspot_cells() to service_role;
