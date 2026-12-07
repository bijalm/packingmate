import { spawn } from 'node:child_process';
import { localSettings } from './local-services.mjs';

// Isolated local test server. Only publishable configuration reaches Vite.
const settings = await localSettings();
const child = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5175', '--strictPort'], {
  env: { ...process.env, VITE_SUPABASE_URL: settings.API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: settings.ANON_KEY ?? settings.PUBLISHABLE_KEY },
  windowsHide: true, stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => { process.exitCode = code ?? 1; });
