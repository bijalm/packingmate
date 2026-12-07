import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { localSettings } from '../../scripts/local-services.mjs';

test('V2-06: isolated Auth is healthy and non-team signup needs no confirmation email', async () => {
  const settings = await localSettings();
  const headers = { apikey: settings.ANON_KEY ?? settings.PUBLISHABLE_KEY, 'Content-Type': 'application/json' };
  const health = await fetch(`${settings.API_URL}/auth/v1/health`, { headers });
  assert.equal(health.status, 200);
  const config = await fetch(`${settings.API_URL}/auth/v1/settings`, { headers }).then(r => r.json());
  assert.equal(config.mailer_autoconfirm, true);
  const credentials = { email: `packmate-${randomUUID()}@example.test`, password: randomUUID() + 'aA1!' };
  let id;
  try {
    const signup = await fetch(`${settings.API_URL}/auth/v1/signup`, { method: 'POST', headers, body: JSON.stringify(credentials) });
    const account = await signup.json();
    assert.equal(signup.status, 200, 'Synthetic local registration must succeed');
    id = account.user?.id;
    assert.ok(id);
    assert.ok(account.access_token, 'No email confirmation step may block the session');
    assert.ok(account.user.email_confirmed_at);
    const login = await fetch(`${settings.API_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers, body: JSON.stringify(credentials) });
    assert.equal(login.status, 200);
  } finally {
    if (id) {
      const key = settings.SERVICE_ROLE_KEY ?? settings.SECRET_KEY;
      const response = await fetch(`${settings.API_URL}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${key}` } });
      assert.equal(response.status, 200, 'Remove only this test-created synthetic identity');
    }
  }
});
