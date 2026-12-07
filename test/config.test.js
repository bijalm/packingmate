import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readCloudConfig } from '../src/config.js';

test('cloud configuration is optional and malformed/secret inputs fail closed without echoing them', () => {
  assert.equal(readCloudConfig().enabled, false);
  for (const environment of [null, false, { VITE_SUPABASE_URL: 42 }, { VITE_SUPABASE_PUBLISHABLE_KEY: {} }]) assert.equal(readCloudConfig(environment).enabled, false);
  const publicKey = 'sb_publishable_synthetic_test_key';
  assert.deepEqual(readCloudConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: publicKey }), {
    enabled: true, url: 'https://example.supabase.co', publishableKey: publicKey,
  });
  for (const url of ['', 'garbage', 'http://example.supabase.co', 'https://evil.test', 'https://example.supabase.co/path', 'https://user:pass@example.supabase.co', 'https://example.supabase.co?token=secret']) {
    const config = readCloudConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: publicKey });
    assert.equal(config.enabled, false, url);
    assert.ok(!JSON.stringify(config).includes(publicKey));
  }
  for (const key of ['', 'sb_secret_synthetic_admin_key', 'arbitrary']) {
    assert.equal(readCloudConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: key }).enabled, false);
  }
  const jwt = role => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.synthetic`;
  assert.equal(readCloudConfig({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: jwt('anon') }).enabled, true);
  assert.equal(readCloudConfig({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: jwt('service_role') }).enabled, false);
});

test('isolated local Auth disables confirmation, SMTP, SMS and anonymous accounts', async () => {
  const config = await readFile(new URL('../supabase/config.toml', import.meta.url), 'utf8');
  assert.match(config, /project_id = "packingmate-v2-local"/);
  assert.match(config, /\[auth.email\][\s\S]*?enable_confirmations = false/);
  assert.match(config, /\[local_smtp\]\s+enabled = false/);
  assert.match(config, /enable_anonymous_sign_ins = false/);
  assert.match(config, /\[auth.sms\]\s+enable_signup = false/);
  assert.doesNotMatch(config, /sb_secret_|smtp_pass|service_role/);
});
