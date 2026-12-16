alter table public.staff
  drop constraint staff_role_check,
  add constraint staff_role_check check (role in ('authority','reviewer','administrator')),
  add column is_demo boolean not null default false;
comment on column public.staff.is_demo is 'Owner-assigned demonstration account marker; never a source of permissions.';
