import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Account({ controller, session }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const errorRef = useRef(null);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  if (!session.account) return <section className="panel"><h1>Your account</h1><p role="status">{session.message || 'Log in to access your account.'}</p><Link to="/login">Log in</Link></section>;
  return <section className="panel auth-panel"><h1>Your account</h1><p>Signed in as {session.account.email}</p>
    <p>Guest packing remains temporary until you explicitly choose to save a list.</p>
    <p><Link to="/lists">Your saved trips</Link>{' · '}<Link to="/lists/save-guest">Save current temporary list</Link></p>
    {controller.hasUnsavedWork() && session.draft?.kind === 'list' && <p><Link to={`/lists/${session.draft.listId}`}>Resume unsaved checklist</Link></p>}
    {controller.hasUnsavedWork() && session.draft?.kind === 'new-list' && <p><Link to={session.draft.guest ? '/lists/save-guest' : '/lists/new'}>Resume unsaved trip</Link></p>}
    {controller.hasUnsavedWork() && session.draft?.kind === 'copy-list' && <p><Link to={`/lists/${session.draft.sourceId}/copy`}>Resume unsaved duplicate</Link></p>}
    {controller.hasUnsavedWork() && session.draft?.kind === 'template' && <p><Link to={session.draft.routeKey?.startsWith('new:') ? `/templates/new${session.draft.sourceId ? `?sourceId=${session.draft.sourceId}` : ''}` : `/templates/${session.draft.requestId}`}>Resume unsaved template</Link></p>}
    {error && <p id="account-action-error" role="alert" className="field-error" tabIndex={-1} ref={errorRef}>{error}</p>}
    <button type="button" disabled={Boolean(busy)} onClick={async () => { setBusy('logout'); const result = await controller.logout(); setError(result.error || ''); setBusy(false); }}>{busy === 'logout' ? 'Logging out…' : 'Log out'}</button>
    <p><Link to="/">Return to packing</Link></p>
    <section aria-labelledby="delete-account-heading"><h2 id="delete-account-heading">Delete account</h2>
      <p>Permanently removes this account and its active saved lists, templates and import records. There is no recovery or undo. Providers may retain operational records under their policies.</p>
      <form onSubmit={async event => {
        event.preventDefault(); if (busy) return;
        const form = event.currentTarget, password = form.elements.password.value;
        setBusy('delete'); setError('');
        const result = await controller.deleteAccount(password);
        form.elements.password.value = '';
        setError(result.error || ''); setBusy(false);
      }}>
        <div className="field"><label htmlFor="delete-password">Current password</label><input id="delete-password" name="password" type="password" autoComplete="current-password" aria-describedby={error ? 'account-action-error' : undefined} required /></div>
        <button type="submit" disabled={Boolean(busy)}>{busy === 'delete' ? 'Deleting account…' : 'Delete account permanently'}</button>
      </form>
    </section>
  </section>;
}
