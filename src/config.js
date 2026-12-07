// Public configuration only. Never accept service/administrative keys here.
// Missing or invalid configuration disables cloud access, not guest packing.
export function readCloudConfig(environment = {}) {
  const disabled = reason => ({ enabled: false, reason });
  if (!environment || typeof environment !== 'object'
    || [environment.VITE_SUPABASE_URL, environment.VITE_SUPABASE_PUBLISHABLE_KEY].some(value => value != null && typeof value !== 'string')) {
    return disabled('Cloud configuration is invalid. Temporary guest packing is available.');
  }
  const rawUrl = environment.VITE_SUPABASE_URL?.trim() || '';
  const key = environment.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || '';
  if (!rawUrl && !key) return disabled('Cloud accounts are not configured. Temporary guest packing is available.');
  let url;
  try { url = new URL(rawUrl); } catch { return disabled('Cloud configuration is invalid. Temporary guest packing is available.'); }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  const validUrl = !url.username && !url.password && !url.search && !url.hash
    && url.pathname === '/' && (local ? ['http:', 'https:'].includes(url.protocol) : url.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname));
  let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  // Local CLI's legacy anon JWT is publishable, but a role-bearing service JWT
  // must fail closed. Signature/authorization are still the server's job.
  if (!publicKey && local) {
    try {
      const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      publicKey = key.split('.').length === 3 && payload.role === 'anon';
    } catch { publicKey = false; }
  }
  if (!validUrl || !publicKey) return disabled('Cloud configuration is invalid. Temporary guest packing is available.');
  return Object.freeze({ enabled: true, url: url.origin, publishableKey: key });
}
