begin;
create function public.ep_employee_email_is_unique(p_employee uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
 select exists (
   select 1 from public.employees e
   where e.id = p_employee and nullif(btrim(e.email), '') is not null
   and not exists (
     select 1 from public.employees other
     where other.id <> e.id and lower(btrim(other.email)) = lower(btrim(e.email))
   )
 );
$$;
revoke all on function public.ep_employee_email_is_unique(uuid) from public, anon, authenticated;
grant execute on function public.ep_employee_email_is_unique(uuid) to service_role;
grant select (id,email,status) on public.employees to service_role;
notify pgrst, 'reload schema';
commit;