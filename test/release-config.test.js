import test from 'node:test';
import assert from 'node:assert/strict';
import { createVercelConfig } from '../scripts/vercel-config.mjs';
import { formatCalendarDate } from '../src/domain/dates.js';

test('R1 date display uses two locales and preserves the date independent of timezone', () => {
  assert.equal(formatCalendarDate('2026-12-06', 'en-US'), 'Dec 6, 2026');
  assert.equal(formatCalendarDate('2026-12-06', 'en-GB'), '6 Dec 2026');
  const original = process.env.TZ;
  try {
    for (const zone of ['Pacific/Honolulu', 'Pacific/Kiritimati']) {
      process.env.TZ = zone;
      assert.equal(formatCalendarDate('2026-12-06', 'en-US'), 'Dec 6, 2026');
    }
  } finally { if (original === undefined) delete process.env.TZ; else process.env.TZ = original; }
  assert.equal(formatCalendarDate('2026-02-30'), '');
});

test('R1 deployment CSP permits only the selected cloud and weather origins, without secrets', () => {
  const environment = { VERCEL_ENV: 'preview', VITE_SUPABASE_URL: 'https://staging.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic' };
  const config = createVercelConfig(environment);
  const csp = config.headers[0].headers.find(header => header.key === 'Content-Security-Policy').value;
  assert.match(csp, /connect-src 'self' https:\/\/staging.supabase.co https:\/\/geocoding-api.open-meteo.com https:\/\/api.open-meteo.com;/);
  assert.doesNotMatch(csp, /\*|unsafe-|sb_publishable_|wss:/);
  assert.throws(() => createVercelConfig({ VERCEL_ENV: 'production' }));
  for (const url of ['https://evil.test', 'https://stage.supabase.co/;script-src *', 'http://stage.supabase.co']) {
    assert.throws(() => createVercelConfig({ ...environment, VITE_SUPABASE_URL: url }));
  }
  assert.throws(() => createVercelConfig({ ...environment, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_private' }));
  assert.throws(() => createVercelConfig({ ...environment, VITE_SUPABASE_URL: 'http://127.0.0.1:54321' }));
  assert.doesNotMatch(JSON.stringify(config), /sb_publishable_|sb_secret_/);
  assert.ok(createVercelConfig().headers);
});
