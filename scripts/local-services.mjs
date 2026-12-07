import { spawn } from 'node:child_process';

export function supabase(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['node_modules/supabase/dist/supabase.js', ...args], {
      cwd: new URL('../', import.meta.url), windowsHide: true,
      env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1', SUPABASE_NO_UPDATE_NOTIFIER: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', data => { stdout += data; });
    child.stderr.on('data', data => { stderr += data; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
}

export async function localSettings() {
  const result = await supabase(['status', '--output', 'json']);
  if (result.code !== 0) throw new Error('Local Supabase is unavailable. Start Docker, then npm run services:start.');
  const settings = JSON.parse(result.stdout);
  if (!/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(settings.API_URL)) throw new Error('Refusing a non-local integration target.');
  return settings;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/scripts/local-services.mjs')) {
  const action = process.argv[2];
  if (!['start', 'stop', 'status', 'migrate'].includes(action)) throw new Error('Use start, stop, status or migrate.');
  console.log(`Local Supabase ${action}: waiting for the isolated stack (first start downloads container images).`);
  const result = await supabase(action === 'migrate' ? ['migration', 'up', '--local'] : [action, ...(action === 'status' ? ['--output', 'json'] : [])]);
  if (result.code !== 0) {
    // Never echo raw CLI output: it may include generated administrative keys.
    console.error('Local Supabase command failed. Check Docker availability and container registry access. No hosted operation was attempted.');
    // Safe diagnostics are limited to error lines, with tokens/URLs excluded.
    const lines = `${result.stderr}\n${result.stdout}`.split(/\r?\n/).filter(line => /error|failed|invalid|unrecognized|unsupported|certificate|denied/i.test(line));
    for (const line of lines.slice(-6)) console.error(line.replace(/https?:\/\/\S+|eyJ\S+|sb_[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 400));
    process.exitCode = 1;
  } else console.log(`Local Supabase ${action} succeeded. Credentials were not printed.`);
}
