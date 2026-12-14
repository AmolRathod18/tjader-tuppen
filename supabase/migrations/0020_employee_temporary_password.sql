-- Existing employee accounts stay active. New temporary credentials must be changed before accessing work data.
begin;
alter table public.employee_portal_accounts add column must_change_password boolean not null default false;

create or replace function public.ep_employee_id()
returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select a.employee_id from public.employee_portal_accounts a join public.employees e on e.id = a.employee_id
  where a.auth_user_id = auth.uid() and a.enabled and e.status = 'Active' and not a.must_change_password;
$$;

create function public.ep_employee_access()
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('must_change_password', a.must_change_password)
  from public.employee_portal_accounts a join public.employees e on e.id = a.employee_id
  where a.auth_user_id = auth.uid() and a.enabled and e.status = 'Active';
$$;
revoke all on function public.ep_employee_access() from public, anon, authenticated;
grant execute on function public.ep_employee_access() to authenticated;

create function public.ep_employee_password_changed()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.employee_portal_accounts set must_change_password = false
  where auth_user_id = new.id and must_change_password;
  return new;
end;
$$;
revoke all on function public.ep_employee_password_changed() from public, anon, authenticated;
create trigger ep_employee_password_changed
after update of encrypted_password on auth.users
for each row when (old.encrypted_password is distinct from new.encrypted_password
  and nullif(new.encrypted_password, '') is not null)
execute function public.ep_employee_password_changed();
commit;
