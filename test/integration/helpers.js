import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { localSettings } from '../../scripts/local-services.mjs';

export const quoteSql = value => `'${String(value).replaceAll("'", "''")}'`;
export function sql(text, { database = 'postgres' } = {}) {
  if (database !== 'postgres' && !/^packmate_migration_test_[a-f0-9]{32}$/.test(database)) throw new Error('Refusing a non-test database target.');
  return new Promise((resolve, reject) => {
    const child = spawn('docker', ['exec', '-i', 'supabase_db_packingmate-v2-local', 'psql', '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', '-At'], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '', errors = '';
    child.stdout.on('data', value => { output += value; });
    child.stderr.on('data', value => { errors += value; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(output.trim()) : reject(new Error(errors.trim())));
    child.stdin.end(text);
  });
}
export async function localApi() {
  const settings = await localSettings();
  const key = settings.ANON_KEY ?? settings.PUBLISHABLE_KEY;
  return { settings, request: (path, { token = key, method = 'GET', body } = {}) => fetch(`${settings.API_URL}${path}`, {
    signal: AbortSignal.timeout(15000),
    method, headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }) };
}

export async function syntheticAccounts(count = 2, { credentials: includeCredentials = false } = {}) {
  const api = await localApi();
  const adminKey = api.settings.SERVICE_ROLE_KEY ?? api.settings.SECRET_KEY;
  const admin = (path, method, body) => fetch(`${api.settings.API_URL}/auth/v1/admin/${path}`, {
    signal: AbortSignal.timeout(15000),
    method, headers: { apikey: adminKey, Authorization: `Bearer ${adminKey}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const accounts = [];
  async function cleanup() {
    for (const account of accounts) {
      const response = await admin(`users/${account.id}`, 'DELETE');
      assert.ok([200, 404].includes(response.status), 'Synthetic fixture teardown must succeed');
    }
  }
  try {
    for (let index = 0; index < count; index++) {
      const credentials = { email: `packingmate-${randomUUID()}@example.test`, password: randomUUID()+'aA1!' };
      const created = await admin('users', 'POST', { ...credentials, email_confirm: true });
      assert.ok([200, 201].includes(created.status), 'Create isolated synthetic identity');
      const user = await created.json();
      accounts.push({ id: user.id });
      const login = await api.request('/auth/v1/token?grant_type=password', { method: 'POST', body: credentials });
      assert.equal(login.status, 200, 'Synthetic managed password login');
      const session = await login.json();
      accounts.at(-1).token = session.access_token;
      if (includeCredentials) accounts.at(-1).credentials = credentials;
    }
    return { ...api, accounts, cleanup };
  } catch (error) { await cleanup(); throw error; }
}

export async function rpc(api, account, action, payload = {}) {
  const response = await api.request('/rest/v1/rpc/packmate_api', { method: 'POST', token: account?.token, body: { action, payload } });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(`${action}: ${response.status} ${body.code ?? ''} ${body.message ?? 'request failed'}`), { status: response.status, code: body.code });
  return body;
}
