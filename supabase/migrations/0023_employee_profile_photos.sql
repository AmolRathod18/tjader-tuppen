-- One private profile photo per employee record. No employee or work rows are changed.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('employee-profile-photos', 'employee-profile-photos', false, 524288, array['image/jpeg']);

create function public.ep_my_photo_employee_id()
returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select public.ep_employee_id();
$$;

create function public.ep_can_access_photo(p_name text)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
declare target uuid;
begin
  if auth.uid() is null or p_name is null
    or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar[.]jpg$'
  then return false; end if;
  target := split_part(p_name, '/', 1)::uuid;
  if public.is_admin() then
    return exists (select 1 from public.employees where id = target);
  end if;
  return coalesce(target = public.ep_employee_id(), false);
end;
$$;

revoke all on function public.ep_my_photo_employee_id(), public.ep_can_access_photo(text) from public, anon, authenticated;
grant execute on function public.ep_my_photo_employee_id(), public.ep_can_access_photo(text) to authenticated;

create policy employee_profile_photo_read on storage.objects for select to authenticated
using (bucket_id = 'employee-profile-photos' and public.ep_can_access_photo(name));

create policy employee_profile_photo_upload on storage.objects for insert to authenticated
with check (bucket_id = 'employee-profile-photos' and public.ep_can_access_photo(name));

create policy employee_profile_photo_replace on storage.objects for update to authenticated
using (bucket_id = 'employee-profile-photos' and public.ep_can_access_photo(name))
with check (bucket_id = 'employee-profile-photos' and public.ep_can_access_photo(name));

commit;
