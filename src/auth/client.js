import { readCloudConfig } from '../config.js';

let pending;
export function loadAuthClient(environment = import.meta.env) {
  const config = readCloudConfig(environment);
  if (!config.enabled) return Promise.resolve({ client: null, reason: config.reason });
  pending ??= import('@supabase/supabase-js').then(({ createClient }) => ({
    client: createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'packmate.auth.session' },
      global: { fetch: (input, options = {}) => fetch(input, { ...options, signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000) }) },
    }), reason: null,
  }));
  return pending;
}
