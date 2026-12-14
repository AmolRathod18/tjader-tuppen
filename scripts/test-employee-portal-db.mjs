import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Runs the real migration SQL in an in-memory PostgreSQL instance; no remote URL.
const dist = resolve(process.argv[2] || 'node_modules/@electric-sql/pglite/dist');
const { PGlite } = await import(pathToFileURL(resolve(dist, 'index.js')));
const { pgcrypto } = await import(pathToFileURL(resolve(dist, 'contrib/pgcrypto.js')));
const { btree_gist } = await import(pathToFileURL(resolve(dist, 'contrib/btree_gist.js')));
const db = await PGlite.create({ extensions: { pgcrypto, btree_gist } });
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const [admin, anna, bo, customer, annaEmployee, boEmployee, company, project, restricted] =
  Array.from({ length: 9 }, (_, i) => id(i + 1));
const day = new Date();
day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7) - 7);
const workDate = day.toISOString().slice(0, 10);

async function asRole(role, user) {
  assert.ok(['postgres', 'authenticated', 'anon'].includes(role));
  await db.exec(`set role ${role};`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user || '']);
}
const scalar = async (sql, args) => Object.values((await db.query(sql, args)).rows[0])[0];
const submit = (submissionId, entry) => scalar('select public.ep_employee_submit($1,$2::jsonb)', [submissionId, JSON.stringify(entry)]);
const review = (submissionId, status, entry, note) =>
  scalar('select public.ep_admin_review($1,$2,$3::jsonb,$4)', [submissionId, status, JSON.stringify(entry), note]);

try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text, encrypted_password text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to public;
    create schema storage;
    create table storage.buckets(id text primary key, name text not null, public boolean not null,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text, metadata jsonb, primary key(bucket_id, name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated;
    grant select, insert, update on storage.objects to anon, authenticated;
    alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
  `);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const name of (await readdir(dir)).filter(name => /^\d{4}_.*\.sql$/.test(name)).sort()) {
    let sql = await readFile(new URL(name, dir), 'utf8');
    // The legacy initial migration declares unique(number) and then adds the same
    // generated constraint name again. Preserve that unique rule in this fresh fixture.
    if (name.startsWith('0001_')) sql = sql.replace('alter table public.projects add constraint projects_number_key unique(number);', '');
    try { await db.exec(sql); }
    catch (error) { throw new Error(`${name}: ${error.message}`); }
  }
  await db.query('insert into auth.users(id,email) values ($1,$2),($3,$4),($5,$6),($7,$8)',
    [admin,'admin@example.invalid',anna,'anna@example.invalid',bo,'bo@example.invalid',customer,'customer@example.invalid']);
  await db.query("insert into public.admin_profiles(id,username,email) values($1,'Test admin','admin@example.invalid')", [admin]);
  await db.query("insert into public.employees(id,name,email) values($1,'Anna','anna@example.invalid'),($2,'Bo','bo@example.invalid')", [annaEmployee, boEmployee]);
  await db.query("insert into public.companies(id,name,contact) values($1,'Test company','Fixture')", [company]);
  await db.query("insert into public.projects(id,company_id,name,start_date,end_date) values($1,$2,'Assigned project','2000-01-01','2099-12-31'),($3,$2,'Other project','2000-01-01','2099-12-31')", [project, company, restricted]);
  await db.query("insert into public.employee_portal_accounts(employee_id,auth_user_id,email) values($1,$2,'anna@example.invalid'),($3,$4,'bo@example.invalid')", [annaEmployee,anna,boEmployee,bo]);

  const bucket = 'employee-profile-photos';
  const annaPhoto = annaEmployee + '/avatar.jpg';
  const boPhoto = boEmployee + '/avatar.jpg';
  const photoRows = () => scalar('select count(*) from storage.objects where bucket_id = $1', [bucket]);
  const uploadPhoto = name => db.query(
    'insert into storage.objects(bucket_id, name, metadata) values ($1, $2, $3) on conflict(bucket_id, name) do update set metadata = excluded.metadata',
    [bucket, name, JSON.stringify({ type: 'image/jpeg' })]);
  assert.deepEqual((await db.query('select public, file_size_limit, allowed_mime_types from storage.buckets where id = $1', [bucket])).rows,
    [{ public: false, file_size_limit: 524288, allowed_mime_types: ['image/jpeg'] }]);
  await asRole('authenticated', anna);
  assert.equal(await scalar('select public.ep_my_photo_employee_id()'), annaEmployee);
  await uploadPhoto(annaPhoto);
  await uploadPhoto(annaPhoto); // Same key, same employee; replacement is allowed.
  assert.equal(Number(await photoRows()), 1);
  await assert.rejects(uploadPhoto(boPhoto), /row-level security/);
  await assert.rejects(uploadPhoto(annaEmployee + '/other.jpg'), /row-level security/);
  await asRole('authenticated', bo);
  assert.equal(Number(await photoRows()), 0);
  await uploadPhoto(boPhoto);
  assert.equal(Number(await photoRows()), 1);
  await asRole('authenticated', customer);
  assert.equal(Number(await photoRows()), 0);
  await assert.rejects(uploadPhoto(annaPhoto), /row-level security/);
  await asRole('anon');
  assert.equal(Number(await photoRows()), 0);
  await assert.rejects(uploadPhoto(annaPhoto), /row-level security/);
  await asRole('authenticated', admin);
  assert.equal(Number(await photoRows()), 2);
  await uploadPhoto(boPhoto);
  await assert.rejects(uploadPhoto(id(100) + '/avatar.jpg'), /row-level security/);
  await asRole('postgres');
  await db.query('update public.employee_portal_accounts set enabled=false where employee_id=$1', [annaEmployee]);
  await asRole('authenticated', anna);
  assert.equal(await scalar('select public.ep_my_photo_employee_id()'), null);
  assert.equal(Number(await photoRows()), 0);
  await assert.rejects(uploadPhoto(annaPhoto), /row-level security/);
  await asRole('postgres');
  await db.query('update public.employee_portal_accounts set enabled=true where employee_id=$1', [annaEmployee]);

  await asRole('anon');
  await assert.rejects(scalar('select public.ep_employee_home()'), /permission denied/);
  await assert.rejects(scalar('select public.ep_employee_history()'), /permission denied/);
  await asRole('authenticated', customer);
  await assert.rejects(scalar('select public.ep_employee_history()'), /access is not enabled/);
  await assert.rejects(scalar('select public.ep_employee_home()'), /access is not enabled/);
  await asRole('authenticated', admin);
  await scalar('select public.ep_admin_set_projects($1, $2::uuid[])', [annaEmployee,[project]]);
  await scalar('select public.ep_admin_set_projects($1, $2::uuid[])', [boEmployee,[restricted]]);
  // Existing admin manual-entry path remains available and uses the original RPC.
  await scalar('select public.create_work_entry($1::jsonb)', [JSON.stringify({
    employee_id: boEmployee, project_id: restricted, date: workDate, start_time: '08:00', end_time: '12:00',
  })]);

  // Temporary credentials may authenticate, but cannot read or submit work.
  await asRole('postgres');
  await db.query("update public.employee_portal_accounts set must_change_password = true where auth_user_id = $1", [anna]);
  await asRole('authenticated', anna);
  assert.deepEqual(await scalar('select public.ep_employee_access()'), { must_change_password: true });
  await assert.rejects(scalar('select public.ep_employee_home()'), /access is not enabled/);
  await assert.rejects(submit(null, {}), /access is not enabled/);
  await asRole('postgres');
  // Simulate Supabase Auth updating the stored password hash after the employee sets a password.
  await db.query("update auth.users set encrypted_password = 'fixture-new-hash' where id = $1", [anna]);
  await asRole('authenticated', anna);
  assert.deepEqual(await scalar('select public.ep_employee_access()'), { must_change_password: false });
  const entry = {
    employee_id: boEmployee, // Untrusted payload: ignored; identity comes from auth.uid().
    project_id: project, work_date: workDate, start_time: '20:00', end_time: '04:00',
    description: 'Fixture work', kilometers: 30, travel_hours: '1.5', travel_from: 'A', travel_to: 'B',
    status: 'approved', note: 'Initial employee note',
  };
  assert.deepEqual((await scalar('select public.ep_employee_home()')).projects.map(p => p.id), [project]);
  assert.equal(Number(await scalar('select count(*) from public.work_entries')), 0);
  await assert.rejects(scalar('select public.ep_admin_home()'), /Administrator access required/);
  await assert.rejects(scalar('select count(*) from public.employee_submissions'), /permission denied/);
  await assert.rejects(submit(null, { ...entry, project_id: restricted }), /Project is not assigned/);
  const submission = await submit(null, entry);
  const mine = (await scalar('select public.ep_employee_home()')).submissions;
  assert.equal(mine[0].status, 'pending');
  assert.equal(mine[0].events[0].note, 'Initial employee note');
  await assert.rejects(review(submission, 'approved', entry, ''), /Administrator access required/);
  await assert.rejects(submit(submission, entry), /returned submissions/);
  await asRole('authenticated', bo);
  assert.deepEqual((await scalar('select public.ep_employee_home()')).submissions, []);
  const boHistory = await scalar('select public.ep_employee_history()');
  assert.equal(boHistory.length, 1);
  assert.equal(boHistory[0].project_name, 'Other project');
  assert.equal(boHistory[0].status, 'recorded');
  assert.equal('remarks' in boHistory[0], false);
  await assert.rejects(submit(submission, { ...entry, project_id: restricted }), /returned submissions/);
  await asRole('authenticated', admin);
  assert.equal(Number(await scalar('select count(*) from public.work_entries where employee_id = $1', [annaEmployee])), 0);
  await assert.rejects(review(submission, 'returned', entry, ' '), /correction message/);
  await review(submission, 'returned', entry, 'Please confirm the travel distance');
  await asRole('authenticated', anna);
  assert.equal((await scalar('select public.ep_employee_home()')).submissions[0].events.at(-1).note, 'Please confirm the travel distance');
  await submit(submission, { ...entry, kilometers: 32, note: 'Confirmed and corrected' });
  await asRole('authenticated', admin);
  const approved = await review(submission, 'approved', { ...entry, kilometers: 32, normal_hours: '7', normal_overtime: '1' }, 'Approved after correction');
  const work = (await db.query('select hours, daily_description, employee_id from public.work_entries where id = $1', [approved])).rows[0];
  assert.equal(Number(work.hours), 8);
  assert.equal(work.employee_id, annaEmployee);
  assert.equal(work.daily_description, 'Fixture work');
  assert.equal(await scalar('select kilometers from public.expenditures where work_entry_id = $1', [approved]), 32);
  await assert.rejects(review(submission, 'approved', entry, ''), /no longer pending/);
  assert.equal(Number(await scalar('select count(*) from public.work_entries where employee_id = $1', [annaEmployee])), 1);
  await asRole('authenticated', anna);
  assert.equal((await scalar('select public.ep_employee_home()')).submissions[0].status, 'approved');
  const history = await scalar('select public.ep_employee_dashboard()');
  assert.deepEqual(history.totals, { recorded: 1, pending: 0, returned: 0 });
  assert.deepEqual(history.submissions.map(row => row.id), [approved]);
  assert.equal(history.submissions[0].events.at(-1).note, 'Approved after correction');
  assert.deepEqual(await scalar('select public.ep_employee_history($1,$2,$3)', [workDate, approved, 'recorded']), []);
  await asRole('authenticated', admin);
  await scalar('select public.update_work_entry($1,$2::jsonb)', [approved, JSON.stringify({
    daily_description: 'Updated official work', remarks: 'Admin only', start_time: '21:00',
  })]);
  await asRole('authenticated', anna);
  const updated = (await scalar('select public.ep_employee_history()'))[0];
  assert.equal(updated.id, approved);
  assert.equal(updated.description, 'Updated official work');
  assert.equal(updated.start_time, '21:00:00');
  assert.equal('remarks' in updated, false);
  assert.deepEqual(await scalar("select public.ep_employee_history(null,null,'pending')"), []);
  await asRole('authenticated', admin);
  await scalar('select public.ep_admin_set_access($1,false)', [annaEmployee]);
  await asRole('authenticated', anna);
  await assert.rejects(scalar('select public.ep_employee_home()'), /access is not enabled/);
  await assert.rejects(submit(null, entry), /access is not enabled/);
  await assert.rejects(scalar('select public.ep_employee_history()'), /access is not enabled/);
  console.log('PASS: shared work history, live admin edits, employee scoping, no duplicate approval, PostgreSQL migrations, existing admin entry, temporary-password gate, role and project isolation, return/resubmit, atomic approval and travel, duplicate approval rejection, access revocation.');
} catch (error) {
  console.error(error.message, error.detail || '', error.where || '');
  process.exitCode = 1;
} finally {
  await db.close();
}
