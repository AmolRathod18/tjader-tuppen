-- Read the real work log for the signed-in employee; never copy work entries.
begin;
create function public.ep_employee_history(
  p_before_date date default null, p_before_id uuid default null, p_status text default 'all'
) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare employee uuid := public.ep_employee_id();
begin
  if employee is null then raise exception 'Employee access is not enabled' using errcode = '42501'; end if;
  if (p_before_date is null) <> (p_before_id is null) or p_status is null
    or p_status not in ('all','recorded','pending','returned')
  then raise exception 'Invalid history filter' using errcode = '22023'; end if;

  return coalesce((select jsonb_agg(to_jsonb(page) order by work_date desc, id desc) from (
    select * from (
      select w.id, w.date as work_date, w.start_time, w.end_time, w.hours,
        p.name as project_name, w.daily_description as description,
        w.project_id, null::integer as kilometers, null::numeric as travel_hours,
        null::text as travel_from, null::text as travel_to,
        'recorded'::text as status, coalesce(s.events, '[]'::jsonb) as events
      from public.work_entries w join public.projects p on p.id = w.project_id
      left join public.employee_submissions s on s.approved_work_entry_id = w.id and s.employee_id = employee
      where w.employee_id = employee and p_status in ('all','recorded')
      union all
      select s.id, s.work_date, s.start_time, s.end_time, null::numeric, p.name, s.description,
        s.project_id, s.kilometers, s.travel_hours, s.travel_from, s.travel_to, s.status, s.events
      from public.employee_submissions s join public.projects p on p.id = s.project_id
      where s.employee_id = employee and s.status in ('pending','returned') and p_status in ('all',s.status)
    ) entry
    where p_before_date is null or (entry.work_date, entry.id) < (p_before_date, p_before_id)
    order by work_date desc, id desc limit 26
  ) page), '[]'::jsonb);
end;
$$;
revoke all on function public.ep_employee_history(date,uuid,text) from public, anon, authenticated;
grant execute on function public.ep_employee_history(date,uuid,text) to authenticated;

create function public.ep_employee_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare employee uuid := public.ep_employee_id();
begin
  if employee is null then raise exception 'Employee access is not enabled' using errcode = '42501'; end if;
  return jsonb_build_object(
    'name', (select name from public.employees where id = employee),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by p.name)
      from public.employee_portal_projects a join public.projects p on p.id = a.project_id
      where a.employee_id = employee and p.status = 'Active'), '[]'::jsonb),
    'totals', jsonb_build_object(
      'recorded', (select count(*) from public.work_entries where employee_id = employee),
      'pending', (select count(*) from public.employee_submissions where employee_id = employee and status = 'pending'),
      'returned', (select count(*) from public.employee_submissions where employee_id = employee and status = 'returned')
    ),
    'submissions', public.ep_employee_history()
  );
end;
$$;
revoke all on function public.ep_employee_dashboard() from public, anon, authenticated;
grant execute on function public.ep_employee_dashboard() to authenticated;
notify pgrst, 'reload schema';
commit;
