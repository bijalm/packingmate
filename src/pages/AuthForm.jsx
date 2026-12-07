import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function AuthForm({ mode, controller, session }) {
  const registering = mode === 'register';
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const errorRef = useRef(null);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget, fields = new FormData(form);
    setBusy(true); setError('');
    const result = await controller.authenticate(mode, fields.get('email'), fields.get('password'));
    // Do not retain passwords in component state or after any attempted submit.
    form.elements.password.value = '';
    setBusy(false);
    if (result.success) navigate('/account');
    else if (result.error) setError(result.error);
  }
  return <section className="panel auth-panel"><h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
    <p>Use an email address as your username. Email ownership is not verified.</p>
    <p id="recovery-notice"><strong>No password recovery is available.</strong> Keep your password safe; forgotten passwords cannot be reset in this version.</p>
    <p>Your temporary guest list stays on this page. Signing in does not upload it.</p>
    {session.status === 'disabled' ? <p role="status">{session.message}</p> : <form onSubmit={submit} aria-busy={busy}>
      <div className="field"><label htmlFor="auth-email">Email address</label><input id="auth-email" name="email" type="email" autoComplete="username" required maxLength={254} /></div>
      <div className="field"><label htmlFor="auth-password">Password</label><input id="auth-password" name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required aria-describedby="recovery-notice" /></div>
      {error && <p className="field-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
      <button type="submit" disabled={busy || session.status === 'loading'}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</button>
    </form>}
    <p>{registering ? <Link to="/login">Already have an account? Log in</Link> : <Link to="/register">Create an account</Link>}</p>
    <Link to="/">Back to temporary packing</Link>
  </section>;
}
