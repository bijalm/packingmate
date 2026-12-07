import { readCloudConfig } from '../src/config.js';

// Configuration is evaluated by Vercel before building, using that deployment's
// environment. Only the validated public origin can enter a response header.
export function createVercelConfig(environment = {}) {
  const cloud = readCloudConfig(environment);
  if ((environment.VITE_SUPABASE_URL || environment.VITE_SUPABASE_PUBLISHABLE_KEY) && !cloud.enabled) {
    throw new Error('Invalid cloud configuration; refusing a partially configured deployment.');
  }
  if (environment.VERCEL_ENV === 'production' && !cloud.enabled) {
    throw new Error('Production requires configured cloud services.');
  }
  if (['preview', 'production'].includes(environment.VERCEL_ENV) && cloud.enabled
    && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cloud.url)) {
    throw new Error('Hosted deployments require a hosted Supabase project.');
  }
  const connections = ["'self'", ...(cloud.enabled ? [cloud.url] : []),
    'https://geocoding-api.open-meteo.com', 'https://api.open-meteo.com'];
  return {
    framework: 'vite', buildCommand: 'npm test && npm run check && npm run build', outputDirectory: 'dist',
    rewrites: [{ source: '/((?!.*\\.).*)', destination: '/index.html' }],
    headers: [{ source: '/(.*)', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Content-Security-Policy', value: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src ${connections.join(' ')}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'` },
    ] }],
  };
}
