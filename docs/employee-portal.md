# Employee login and admin review

The employee login is part of the same TJÄDERTUPPEN website and uses the existing employee records. There is no public registration or separate customer role. Work Entry, Employees, Reports, and the existing admin login remain available.

1. In **Employee submissions → Employee access and projects**, select an existing active employee with an email you have verified, then assign their projects.
2. Click **Create employee login**. Privately hand over the employee's login email, temporary password and the sign-in page address. The password is displayed only when created; don't send it to a group or save it in notes.
3. At **Employee sign in** (`/employee/login`), they enter those credentials and choose a personal password before they can access their own work dashboard.
4. Employees submit daily work. The admin can correct, return, or approve submissions. Approval adds the entry to the existing work log and reports. Disable sign-in from **Employee access and projects** or set the staff record inactive.
5. For existing linked accounts use their current sign-in, or the employee password-reset option if email delivery is configured. If an address belongs to another Auth account (such as an administrator), use a distinct verified work address rather than reusing that account.

## Rollout
- On the intended existing Supabase project, apply employee migrations 0019 and 0020 if not yet applied. Migration 0018 retires the old public account lookup; apply it only after the existing admin frontend no longer calls it.
- Update `employee-invite` before serving the changed frontend; set its `EMPLOYEE_PORTAL_SITE_URL` to the existing site's origin. Allow the matching `/employee/setup` Auth redirect for password resets, and keep the server key out of frontend config.
- Verify that admin and employee permissions stay distinct and that the temporary password cannot access work records before replacement. Rehearse with fictional rows only; never copy company records. No additional app or Supabase project is required.

## Local database regression
Install PGlite outside the app and point the harness to its dist folder:
```sh
npm install --prefix /tmp/portal-test @electric-sql/pglite
node scripts/test-employee-portal-db.mjs /tmp/portal-test/node_modules/@electric-sql/pglite/dist
```
The harness runs actual migration SQL in memory with fake users; it does not send email or connect to Supabase.
