import test from 'node:test';
import assert from 'node:assert/strict';
import { signInForRole } from '../src/lib/roleSignIn.js';

function client({ admin, employee, employeeError, legacy, authError } = {}) {
  const calls = [];
  const api = {
    auth: {
      signInWithPassword: async () => ({ data: { user: { id: 'test-user' } }, error: authError }),
      signOut: async (options) => { calls.push(['signOut', options.scope]); },
    },
    from(table) {
      calls.push([table]);
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: admin }) }) }) };
    },
    async rpc(name) {
      calls.push([name]);
      return name === 'ep_employee_access' ? { data: employee, error: employeeError } : { data: legacy };
    },
  };
  return { api, calls };
}

test('admin role uses the admin profile and routes to the existing dashboard', async () => {
  const { api, calls } = client({ admin: { role: 'admin' } });
  assert.equal(await signInForRole(api, {}, 'admin'), '/dashboard');
  assert.deepEqual(calls, [['admin_profiles']]);
});
test('employee role routes to password setup or dashboard based on verified access', async () => {
  for (const [required, route] of [[true, '/employee/setup'], [false, '/employee/dashboard']]) {
    const { api, calls } = client({ employee: { must_change_password: required } });
    assert.equal(await signInForRole(api, {}, 'employee'), route);
    assert.deepEqual(calls, [['ep_employee_access']]);
  }
});
test('choosing the wrong role grants no access and clears the local session', async () => {
  for (const role of ['employee', 'admin']) {
    const { api, calls } = client(role === 'employee' ? { admin: { role: 'admin' } } : { employee: { must_change_password: false } });
    await assert.rejects(signInForRole(api, {}, role));
    assert.deepEqual(calls.at(-1), ['signOut', 'local']);
  }
});
test('an invalid password never performs any role access check', async () => {
  const { api, calls } = client({ authError: new Error('invalid') });
  await assert.rejects(signInForRole(api, {}, 'employee'));
  assert.deepEqual(calls, []);
});
test('legacy employee access falls back only for the missing RPC', async () => {
  const { api, calls } = client({ employeeError: { code: 'PGRST202' }, legacy: { employee: {} } });
  assert.equal(await signInForRole(api, {}, 'employee'), '/employee/dashboard');
  assert.deepEqual(calls, [['ep_employee_access'], ['ep_employee_home']]);
  const denied = client({ employeeError: { code: '42501' }, legacy: { employee: {} } });
  await assert.rejects(signInForRole(denied.api, {}, 'employee'));
  assert.deepEqual(denied.calls, [['ep_employee_access'], ['signOut', 'local']]);
});