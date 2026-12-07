import { createDeleteAccountHandler } from './handler.js';

const url = Deno.env.get('SUPABASE_URL');
const configuredOrigins = Deno.env.get('PACKMATE_ALLOWED_ORIGINS');
// Local stack only. Hosted runtimes require an explicit exact-origin allowlist.
const local = /^http:\/\/(kong|127\.0\.0\.1|localhost)(:\d+)?$/.test(url || '');
const allowedOrigins = configuredOrigins?.split(',').map(value => value.trim()).filter(Boolean)
  ?? (local ? ['http://127.0.0.1:5173', 'http://127.0.0.1:5175'] : []);
Deno.serve(createDeleteAccountHandler({
  supabaseUrl: url,
  publishableKey: Deno.env.get('SUPABASE_ANON_KEY'),
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  allowedOrigins,
}));
