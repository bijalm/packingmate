// Packing drafts are volatile, account-bound and never handed to Auth storage.
// Epochs let data adapters reject responses from an earlier account/session.
export function createSessionController({ confirm = message => window.confirm(message) } = {}) {
  let client = null, subscription, stopped = false, operation = 0, boot = 0, explicitLogout = false, authenticating = false;
  let draft = null;
  let state = Object.freeze({ status: 'loading', account: null, epoch: 0, message: '', draft: null });
  const listeners = new Set();
  function publish(change) {
    state = Object.freeze({ ...state, ...change });
    for (const listener of listeners) listener();
  }
  function expire(message = 'Your session ended. Sign in to the same account to recover unsaved work.') {
    operation++;
    publish({ status: 'guest', account: null, epoch: state.epoch + 1, draft: null, message });
  }
  async function accept(session) {
    const ticket = ++operation;
    if (!session) {
      if (explicitLogout) draft = null;
      publish({ status: 'guest', account: null, draft: null, epoch: state.epoch + 1,
        message: draft?.dirty ? 'Your session ended. Sign in to the same account to recover unsaved work.' : '' });
      return;
    }
    // Storage is not identity proof; verify with managed Auth before rendering.
    const { data, error } = await client.auth.getUser();
    if (stopped || ticket !== operation) return;
    if (error || !data?.user || data.user.id !== session.user?.id) { expire(); return; }
    const account = { id: data.user.id, email: data.user.email };
    if (draft && draft.ownerId !== account.id) draft = null;
    const epoch = state.status === 'authenticated' && state.account?.id === account.id ? state.epoch : state.epoch + 1;
    publish({ status: 'authenticated', account, epoch, draft: draft?.value ?? null, message: '' });
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    async start(loaded) {
      stopped = false;
      const startup = ++boot;
      const result = await loaded;
      if (stopped || startup !== boot) return;
      client = result.client;
      if (!client) { publish({ status: 'disabled', message: result.reason }); return; }
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (authenticating && event === 'SIGNED_IN') return;
        // Keep SDK callback synchronous: no nested Auth operation under its lock.
        queueMicrotask(() => { if (!stopped) void accept(session).catch(() => expire()); });
      });
      subscription = data.subscription;
    },
    stop() { stopped = true; operation++; boot++; subscription?.unsubscribe(); },
    setDraft(value, dirty = true) {
      if (!state.account) return false;
      draft = { ownerId: state.account.id, email: state.account.email, value: structuredClone(value), dirty };
      publish({ draft: draft.value }); return true;
    },
    expire,
    isCurrent(epoch, ownerId) { return state.status === 'authenticated' && state.epoch === epoch && state.account.id === ownerId; },
    getClient: () => client,
    hasUnsavedWork: () => Boolean(state.account && draft?.ownerId === state.account.id && draft.dirty),
    discardWork() {
      if (!draft?.dirty) return true;
      if (!confirm('Leave this page and discard unsaved work? Pending saves may still finish.')) return false;
      draft = null; publish({ draft: null }); return true;
    },
    async deleteAccount(password) {
      const account = state.account;
      if (!account || !client) return { error: 'Sign in before deleting your account.' };
      if (!confirm('Permanently delete this account, all saved lists and templates, and unsaved account work? This cannot be undone.')) return { canceled: true };
      const epoch = state.epoch;
      try {
        const { data, error } = await client.functions.invoke('delete-account', { body: { password, confirmed: true } });
        if (state.status !== 'authenticated' || state.epoch !== epoch || state.account?.id !== account.id) return { error: 'Your session changed. Check the account before continuing.' };
        if (error || data?.deleted !== true) return { error: 'Deletion was not confirmed. Check your password and session before retrying; your account may still exist.' };
        draft = null;
        // Acknowledged deletion is authoritative even if local SDK cleanup fails.
        try { await client.auth.signOut({ scope: 'local' }); } catch { /* Deleted identity cannot access protected data. */ }
        if (state.account && state.account.id !== account.id) return { error: 'Your session changed. Check the account before continuing.' };
        expire('Your account and its active saved data were deleted.');
        return { success: true };
      } catch { return { error: 'Deletion could not be confirmed. Check your session before retrying.' }; }
    },
    async authenticate(mode, email, password) {
      if (!client) return { error: 'Cloud accounts are unavailable. Temporary guest packing is available.' };
      if (draft?.dirty && draft.email.toLowerCase() !== email.trim().toLowerCase()
        && !confirm('Signing into another account discards the previous account’s unsaved work. Continue?')) return { canceled: true };
      authenticating = true;
      try {
        const result = await (mode === 'register' ? client.auth.signUp({ email: email.trim(), password }) : client.auth.signInWithPassword({ email: email.trim(), password }));
        if (result.error) return { error: result.error.status === 429 ? 'Too many attempts. Wait before trying again.' : mode === 'register' ? 'Registration failed. Check the details or try signing in with an existing account.' : 'Sign in failed. Check your email and password and try again.' };
        if (!result.data?.session) return { error: 'Registration did not create a session. Account configuration needs attention; no confirmation email is required for this application.' };
        await accept(result.data.session);
        return state.account ? { success: true } : { error: 'The session could not be verified. Try signing in again.' };
      } catch { return { error: 'Account service unavailable. Your packing work remains in this page. Try again.' }; }
      finally { authenticating = false; }
    },
    async logout() {
      if (draft?.dirty && !confirm('Logging out discards this account’s unsaved work. Continue?')) return { canceled: true };
      explicitLogout = true;
      try {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) return { error: 'Logout failed. Please try again.' };
        draft = null; expire('You have logged out.'); return { success: true };
      } catch { return { error: 'Logout failed. Please try again.' }; }
      finally { explicitLogout = false; }
    },
  };
}
