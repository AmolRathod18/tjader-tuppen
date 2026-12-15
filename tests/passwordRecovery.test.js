import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPasswordRecovery, requestPasswordRecovery } from '../src/lib/passwordRecovery.js';

const href = 'https://www.tjadersvets.com/reset-password';
const fragment = '#type=recovery&access_token=sample&refresh_token=sample-refresh';

test('resets use a single approved redirect and do not reveal account-specific results', async () => {
  const calls = [];
  const auth = { async resetPasswordForEmail(...args) {
    calls.push(args);
    return { error: calls.length === 1 ? null : { code: 'email_address_not_authorized' } };
  }};
  for (const email of ['admin@example.invalid', 'employee@example.invalid']) {
    assert.equal(await requestPasswordRecovery(auth, email, new URL(href).origin), 'requested');
  }
  assert.deepEqual(calls.map(([, options]) => options.redirectTo), [href, href]);
});

test('reset strips URL credentials before verifying the recovery session', async () => {
  let clean;
  const history = { replaceState: (_, __, path) => { clean = path; } };
  const auth = { async setSession(tokens) {
    assert.equal(clean, '/reset-password');
    assert.deepEqual(tokens, { access_token: 'sample', refresh_token: 'sample-refresh' });
    return { data: { session: {} }, error: null };
  }};
  assert.equal(await openPasswordRecovery(new URL(href + fragment), history, () => ({ auth })), auth);
});

test('missing, incomplete, and non-recovery links never use the active session', async () => {
  for (const tail of ['', '#type=recovery&access_token=sample', fragment.replace('recovery', 'invite')]) {
    let created = false;
    assert.equal(await openPasswordRecovery(new URL(href + tail), { replaceState() {} }, () => { created = true; }), null);
    assert.equal(created, false);
  }
});

test('a rejected recovery session cannot open the password form', async () => {
  const auth = { async setSession() {
    return { data: { session: null }, error: { code: 'session_expired' } };
  }};
  assert.equal(await openPasswordRecovery(new URL(href + fragment), { replaceState() {} }, () => ({ auth })), null);
});
