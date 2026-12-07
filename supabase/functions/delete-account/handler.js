// No credential/body logging. The only privileged operation is deletion of the
// identity returned by managed Auth, after password reauthentication as it.
export function createDeleteAccountHandler({ supabaseUrl, publishableKey, serviceKey, allowedOrigins = [], request = fetch }) {
  return async function handle(incoming) {
    const origin = incoming.headers.get('Origin');
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (origin && allowedOrigins.includes(origin)) Object.assign(headers, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    });
    const respond = (status, message) => new Response(JSON.stringify(message), { status, headers });
    if (!supabaseUrl || !publishableKey || !serviceKey || !allowedOrigins.length) return respond(503, { error: 'Account deletion is not configured.' });
    if (origin && !allowedOrigins.includes(origin)) return respond(403, { error: 'Origin not permitted.' });
    if (incoming.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (incoming.method !== 'POST') return respond(405, { error: 'Use POST.' });
    const token = incoming.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return respond(401, { error: 'Sign in before deleting your account.' });
    if (!incoming.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return respond(415, { error: 'Use JSON.' });
    let input;
    try {
      const reader = incoming.body?.getReader();
      if (!reader) return respond(400, { error: 'Password and explicit confirmation are required.' });
      let size = 0, raw = '';
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16384) { await reader.cancel(); return respond(413, { error: 'Request is too large.' }); }
        raw += decoder.decode(value, { stream: true });
      }
      input = JSON.parse(raw + decoder.decode());
    } catch { return respond(400, { error: 'Invalid request.' }); }
    if (!input || Array.isArray(input) || typeof input !== 'object' || Object.keys(input).some(key => !['password', 'confirmed'].includes(key))
      || input.confirmed !== true || typeof input.password !== 'string' || !input.password) return respond(400, { error: 'Password and explicit confirmation are required.' });
    async function auth(path, method, bearer, body, key = publishableKey) {
      const response = await request(`${supabaseUrl}/auth/v1/${path}`, {
        method, headers: { apikey: key, ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(8000),
      });
      const data = await response.json().catch(() => null);
      return { ok: response.ok, status: response.status, data };
    }
    let reauthenticatedToken;
    try {
      const verified = await auth('user', 'GET', token);
      const user = verified.data;
      if (!verified.ok || !user?.email || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) return respond(401, { error: 'Your session is no longer valid. Sign in again.' });
      const reauthentication = await auth('token?grant_type=password', 'POST', null, { email: user.email, password: input.password });
      if (reauthentication.status >= 500) return respond(503, { error: 'Password verification is unavailable. Your account was not deleted.' });
      if (!reauthentication.ok) return respond(reauthentication.status === 429 ? 429 : 403, { error: reauthentication.status === 429 ? 'Too many attempts. Wait before trying again.' : 'Password verification failed. Your account was not deleted.' });
      reauthenticatedToken = reauthentication.data?.access_token;
      if (!reauthenticatedToken || reauthentication.data?.user?.id !== user.id) return respond(403, { error: 'Account verification failed.' });
      const deleted = await auth(`admin/users/${user.id}`, 'DELETE', serviceKey, null, serviceKey);
      if (!deleted.ok) return respond(503, { error: 'Deletion was not confirmed. Your account may still exist; retry after checking your session.' });
      return respond(200, { deleted: true });
    } catch {
      return respond(503, { error: 'Deletion could not be confirmed. Check your session before retrying.' });
    } finally {
      input.password = '';
      // Reauthentication must not leave an extra refresh session on failure.
      if (reauthenticatedToken) await auth('logout?scope=local', 'POST', reauthenticatedToken).catch(() => {});
    }
  };
}
