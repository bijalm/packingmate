import { writeFile } from 'node:fs/promises';
import { localSettings } from './local-services.mjs';
import { readCloudConfig } from '../src/config.js';

const settings = await localSettings();
const publicEnvironment = { VITE_SUPABASE_URL: settings.API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: settings.ANON_KEY ?? settings.PUBLISHABLE_KEY };
if (!readCloudConfig(publicEnvironment).enabled) throw new Error('Local public configuration failed validation. No file was written.');
try {
  await writeFile(new URL('../.env.local', import.meta.url), Object.entries(publicEnvironment).map(([key, value]) => `${key}=${value}`).join('\n') + '\n', { flag: 'wx', encoding: 'utf8' });
  console.log('Wrote ignored .env.local with local public configuration only. No credentials were printed. Restart npm run dev.');
} catch (error) {
  if (error.code === 'EEXIST') throw new Error('.env.local already exists and was left untouched. Review its public settings manually.', { cause: error });
  throw new Error('Could not write local public configuration. No existing file was overwritten.', { cause: error });
}
