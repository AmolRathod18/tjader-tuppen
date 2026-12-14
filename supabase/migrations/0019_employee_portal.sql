-- An employee portal layered on top of the existing admin workflow.
-- No old table policies, roles, report queries, or admin write functions change.
begin;
create table public.employee_portal_accounts (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique check (email = lower(btrim(email))),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.employee_portal_projects (
  employee_id uuid not null references public.employees(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  primary key (employee_id, project_id)
);
create table public.employee_submissions (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete restrict,
  project_id uuid not null references public.projects(id) on delete restrict,
  work_date date not null,
  start_time time not null,
  end_time time not null check (end_time <> start_time),
  description text not null check (char_length(btrim(description)) between 1 and 1000),
  kilometers integer check (kilometers > 0),
  travel_hours numeric(6,2) check (travel_hours > 0 and travel_hours <= 24),
  travel_from text not null default '' check (char_length(travel_from) <= 120),
  travel_to text not null default '' check (char_length(travel_to) <= 120),
  status text not null default 'pending' check (status in ('pending','returned','approved')),
  events jsonb not null default '[]'::jsonb,
  approved_work_entry_id uuid unique references public.work_entries(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index employee_submissions_employee_list on public.employee_submissions(employee_id, created_at desc);
create index employee_submissions_review_list on public.employee_submissions(status, updated_at desc);
create unique index employee_submissions_pending_unique
  on public.employee_submissions(employee_id, project_id, work_date, start_time, end_time)
  where status = 'pending';
alter table public.employee_portal_accounts enable row level security;
alter table public.employee_portal_projects enable row level security;
alter table public.employee_submissions enable row level security;
revoke all on public.employee_portal_accounts, public.employee_portal_projects, public.employee_submissions from public, anon, authenticated;
grant select, insert, update, delete on public.employee_portal_accounts to service_role;

create function public.ep_employee_id()
returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select a.employee_id from public.employee_portal_accounts a join public.employees e on e.id = a.employee_id
  where a.auth_user_id = auth.uid() and a.enabled and e.status = 'Active';
$$;

create function public.ep_employee_home()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare employee uuid := public.ep_employee_id();
begin
  if employee is null then raise exception 'Employee access is not enabled' using errcode = '42501'; end if;
  return jsonb_build_object(
    'name', (select e.name from public.employees e where e.id = employee),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name)
      from public.employee_portal_projects a join public.projects p on p.id = a.project_id
      where a.employee_id = employee and p.status = 'Active'), '[]'::jsonb),
    'submissions', coalesce((select jsonb_agg(rowdata order by updated_at desc) from (
      select s.id, s.project_id, p.name as project_name, s.work_date, s.start_time, s.end_time,
        s.description, s.kilometers, s.travel_hours, s.travel_from, s.travel_to, s.status, s.events, s.updated_at
      from public.employee_submissions s join public.projects p on p.id = s.project_id
      where s.employee_id = employee order by s.updated_at desc, s.id limit 100
    ) rowdata), '[]'::jsonb));
end;
$$;

create function public.ep_admin_home()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return jsonb_build_object(
    'employees', coalesce((select jsonb_agg(jsonb_build_object(
      'id', e.id, 'name', e.name, 'email', e.email, 'status', e.status, 'linked', a.auth_user_id is not null,
      'account_email', a.email, 'enabled', coalesce(a.enabled, false),
      'project_ids', coalesce((select jsonb_agg(x.project_id order by x.project_id)
        from public.employee_portal_projects x where x.employee_id = e.id), '[]'::jsonb)) order by e.name)
      from public.employees e left join public.employee_portal_accounts a on a.employee_id = e.id), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name)
      from public.projects p where p.status = 'Active'), '[]'::jsonb),
    'submissions', coalesce((select jsonb_agg(rowdata order by first_order, updated_at desc) from (
      select s.*, p.name as project_name, e.name as employee_name,
        case when s.status = 'pending' then 0 else 1 end as first_order
      from public.employee_submissions s join public.projects p on p.id = s.project_id
      join public.employees e on e.id = s.employee_id
      order by first_order, s.updated_at desc, s.id limit 200
    ) rowdata), '[]'::jsonb));
end;
$$;

create function public.ep_admin_set_projects(p_employee uuid, p_projects uuid[])
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  perform 1 from public.employees where id = p_employee and status = 'Active' for update;
  if not found then raise exception 'Choose an active employee'; end if;
  if exists (select 1 from unnest(coalesce(p_projects, array[]::uuid[])) x(id)
    where not exists (select 1 from public.projects p where p.id = x.id and p.status = 'Active')) then
    raise exception 'Choose active projects only';
  end if;
  delete from public.employee_portal_projects where employee_id = p_employee;
  insert into public.employee_portal_projects(employee_id, project_id)
    select distinct p_employee, x.id from unnest(coalesce(p_projects, array[]::uuid[])) x(id);
end;
$$;

create function public.ep_admin_set_access(p_employee uuid, p_enabled boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_enabled is null then raise exception 'Choose enabled or disabled'; end if;
  update public.employee_portal_accounts set enabled = p_enabled where employee_id = p_employee and auth_user_id is not null;
  if not found then raise exception 'Employee portal account not found'; end if;
end;
$$;

create function public.ep_validate_entry(p_entry jsonb)
returns void language plpgsql set search_path = public, pg_temp as $$
declare d date := (p_entry->>'work_date')::date;
  started time := (p_entry->>'start_time')::time;
  ended time := (p_entry->>'end_time')::time;
begin
  if d is null or d > timezone('Europe/Stockholm', now())::date then raise exception 'Choose a valid work date that is not in the future'; end if;
  if started is null or ended is null or started = ended then raise exception 'Start and end times must be different'; end if;
  if char_length(btrim(coalesce(p_entry->>'description',''))) not between 1 and 1000 then
    raise exception 'Enter a work description of 1–1000 characters';
  end if;
  if char_length(coalesce(p_entry->>'note','')) > 1000 then raise exception 'Message cannot exceed 1000 characters'; end if;
end;
$$;

create function public.ep_employee_submit(p_id uuid, p_entry jsonb)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare employee uuid := public.ep_employee_id();
  project uuid := (p_entry->>'project_id')::uuid;
  result uuid;
  event jsonb := jsonb_build_array(jsonb_build_object('kind', 'submitted', 'at', now(), 'note', btrim(coalesce(p_entry->>'note',''))));
begin
  if employee is null then raise exception 'Employee access is not enabled' using errcode = '42501'; end if;
  perform public.ep_validate_entry(p_entry);
  if not exists (select 1 from public.employee_portal_projects a join public.projects p on p.id = a.project_id
    where a.employee_id = employee and p.id = project and p.status = 'Active') then
    raise exception 'Project is not assigned to you' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.employee_submissions(employee_id,project_id,work_date,start_time,end_time,description,kilometers,travel_hours,travel_from,travel_to,events)
    values (employee,project,(p_entry->>'work_date')::date,(p_entry->>'start_time')::time,(p_entry->>'end_time')::time,
      btrim(p_entry->>'description'),nullif(p_entry->>'kilometers','')::integer,nullif(p_entry->>'travel_hours','')::numeric,
      btrim(coalesce(p_entry->>'travel_from','')),btrim(coalesce(p_entry->>'travel_to','')),event)
    returning id into result;
  else
    update public.employee_submissions
      set project_id = project, work_date = (p_entry->>'work_date')::date, start_time = (p_entry->>'start_time')::time,
      end_time = (p_entry->>'end_time')::time, description = btrim(p_entry->>'description'),
      kilometers = nullif(p_entry->>'kilometers','')::integer, travel_hours = nullif(p_entry->>'travel_hours','')::numeric,
      travel_from = btrim(coalesce(p_entry->>'travel_from','')), travel_to = btrim(coalesce(p_entry->>'travel_to','')),
      status = 'pending', events = events || event, updated_at = now()
      where id = p_id and employee_id = employee and status = 'returned'
      returning id into result;
    if result is null then raise exception 'Only your own returned submissions can be revised' using errcode = '42501'; end if;
  end if;
  return result;
end;
$$;

create function public.ep_admin_review(p_id uuid, p_action text, p_entry jsonb, p_note text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare submission public.employee_submissions;
  final_project uuid;
  final_date date;
  final_start time;
  final_end time;
  km integer;
  th numeric;
  from_place text;
  to_place text;
  duration numeric;
  normal_h numeric;
  normal_ot numeric;
  weekend_ot numeric;
  record_id uuid;
  approved jsonb;
  travel jsonb;
  message text := btrim(coalesce(p_note,''));
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_action is null or p_action not in ('returned','approved') then raise exception 'Choose return or approve'; end if;
  if char_length(message) > 1000 or (p_action = 'returned' and message = '') then
    raise exception 'Enter a correction message of 1–1000 characters when returning a submission';
  end if;
  select * into submission from public.employee_submissions where id = p_id and status = 'pending' for update;
  if not found then raise exception 'Submission is no longer pending'; end if;
  if p_action = 'returned' then
    update public.employee_submissions set status = 'returned', updated_at = now(),
      events = events || jsonb_build_array(jsonb_build_object('kind', 'returned', 'at', now(), 'note', message)) where id = p_id;
    return null;
  end if;

  perform public.ep_validate_entry(p_entry);
  final_project := (p_entry->>'project_id')::uuid;
  final_date := (p_entry->>'work_date')::date;
  final_start := (p_entry->>'start_time')::time;
  final_end := (p_entry->>'end_time')::time;
  km := nullif(p_entry->>'kilometers','')::integer;
  th := nullif(p_entry->>'travel_hours','')::numeric;
  from_place := btrim(coalesce(p_entry->>'travel_from',''));
  to_place := btrim(coalesce(p_entry->>'travel_to',''));
  duration := round(extract(epoch from (final_end - final_start))/3600, 2);
  if duration < 0 then duration := duration + 24; end if;
  if km <= 0 or th <= 0 or th > 24 or char_length(from_place) > 120 or char_length(to_place) > 120 then
    raise exception 'Invalid travel details';
  end if;
  if km is not null or th is not null or from_place <> '' or to_place <> '' then
    travel := jsonb_build_object('kilometers', km, 'hours', th, 'start_place', nullif(from_place,''), 'end_place', nullif(to_place,''));
  end if;
  normal_h := coalesce(nullif(p_entry->>'normal_hours','')::numeric, case when extract(isodow from final_date) in (6,7) then 0 else duration end);
  normal_ot := coalesce(nullif(p_entry->>'normal_overtime','')::numeric, 0);
  weekend_ot := coalesce(nullif(p_entry->>'weekend_overtime','')::numeric, case when extract(isodow from final_date) in (6,7) then duration else 0 end);
  if normal_h < 0 or normal_ot < 0 or weekend_ot < 0 or normal_h + normal_ot + weekend_ot > 24 then
    raise exception 'Reported hours must be between 0 and 24';
  end if;
  if (extract(isodow from final_date) in (6,7) and (normal_h <> 0 or normal_ot <> 0))
    or (extract(isodow from final_date) not in (6,7) and weekend_ot <> 0) then
    raise exception 'Use weekend overtime on weekends and normal hours on weekdays';
  end if;
  approved := public.create_work_entry_with_expenditure(jsonb_build_object(
    'employee_id', submission.employee_id, 'project_id', final_project, 'date', final_date,
    'start_time', final_start, 'end_time', final_end, 'daily_description', btrim(p_entry->>'description'),
    'normal_hours', normal_h, 'normal_overtime', normal_ot, 'weekend_overtime', weekend_ot
  ), travel);
  record_id := (approved->'work_entry'->>'id')::uuid;
  if record_id is null then raise exception 'Approved entry could not be verified'; end if;
  update public.employee_submissions set status = 'approved', approved_work_entry_id = record_id,
    project_id = final_project, work_date = final_date, start_time = final_start, end_time = final_end,
    description = btrim(p_entry->>'description'), kilometers = km, travel_hours = th, travel_from = from_place, travel_to = to_place,
    events = events || jsonb_build_array(jsonb_build_object('kind', 'approved', 'at', now(), 'note', message)),
    updated_at = now() where id = p_id;
  return record_id;
end;
$$;

revoke execute on function public.ep_employee_id(), public.ep_validate_entry(jsonb),
  public.ep_employee_home(), public.ep_admin_home(), public.ep_admin_set_projects(uuid,uuid[]),
  public.ep_admin_set_access(uuid,boolean), public.ep_employee_submit(uuid,jsonb),
  public.ep_admin_review(uuid,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.ep_employee_home(), public.ep_admin_home(), public.ep_admin_set_projects(uuid,uuid[]),
  public.ep_admin_set_access(uuid,boolean), public.ep_employee_submit(uuid,jsonb),
  public.ep_admin_review(uuid,text,jsonb,text) to authenticated;
notify pgrst, 'reload schema';
commit;
