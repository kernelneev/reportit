create function public.review_flag(p_flag bigint,p_hide boolean)
returns void language plpgsql set search_path = '' as $$
declare target text;
begin
  select report_id into target from public.flags where id=p_flag for update;
  if target is null then return; end if;
  if p_hide then
    update public.reports set visible=false, version=version+1 where id=target;
    delete from public.flags where report_id=target;
  else
    delete from public.flags where id=p_flag;
  end if;
end $$;
revoke execute on function public.review_flag(bigint,boolean) from public,anon,authenticated;
grant execute on function public.review_flag(bigint,boolean) to service_role;
