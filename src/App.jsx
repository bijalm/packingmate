import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { createGuestStore } from './data/memory/guest.js';
import GuestPacking from './pages/GuestPacking.jsx';
import AuthForm from './pages/AuthForm.jsx';
import Account from './pages/Account.jsx';
import SavedListsArea from './pages/SavedListsArea.jsx';
import { createSessionController } from './auth/session.js';
import { loadAuthClient } from './auth/client.js';
import './styles/main.css';

function Shell({ store, tripDraft, setTripDraft, customDraft, setCustomDraft, controller, session }) {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  const guardedPath = useRef(pathname), navigate = useNavigate();
  const main = useRef(null);
  useLayoutEffect(() => {
    const from = guardedPath.current;
    if (from !== pathname && /^\/(?:lists|templates)\/(new|save-guest|[^/]+(?:\/copy)?)$/.test(from) && controller.hasUnsavedWork() && !controller.discardWork()) {
      navigate(from, { replace: true }); return;
    }
    guardedPath.current = pathname;
  }, [pathname, controller, navigate]);
  useEffect(() => {
    const warn = event => { if (controller.hasUnsavedWork()) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [controller]);
  // Complete route focus before paint. A passive effect can run after a user
  // starts typing and steal focus from the newly opened form (notably WebKit).
  useLayoutEffect(() => {
    if (previousPath.current !== pathname) main.current?.focus();
    previousPath.current = pathname;
  }, [pathname]);
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header shell">
      <Link className="brand" to="/" aria-label="PackMate home"><span className="brand-mark" aria-hidden="true">P</span>PackMate<span className="brand-dot">.</span></Link>
      <span className="header-note">Less packing stress. More adventure.</span>
      <nav aria-label="Account">{session.account && <><Link to="/lists">My trips</Link>{' · '}</>}<Link to={session.account ? '/account' : '/login'}>{session.account ? 'My account' : 'Log in'}</Link></nav>
    </header>
    <main id="main" className="shell" tabIndex={-1} ref={main}>
      <Routes>
        <Route path="/" element={<><GuestPacking store={store} tripDraft={tripDraft} setTripDraft={setTripDraft} customDraft={customDraft} setCustomDraft={setCustomDraft} />{session.account && <p><Link to="/lists/save-guest">Save this temporary list to your account</Link></p>}</>} />
        <Route path="/login" element={<AuthForm key="login" mode="login" controller={controller} session={session} />} />
        <Route path="/register" element={<AuthForm key="register" mode="register" controller={controller} session={session} />} />
        <Route path="/account" element={<Account key={session.account?.id || 'guest'} controller={controller} session={session} />} />
        <Route path="/lists/*" element={<SavedListsArea key={`${session.account?.id || 'guest'}:${session.epoch}`} controller={controller} session={session} guestStore={store} />} />
        <Route path="/templates/*" element={<SavedListsArea key={`templates:${session.account?.id || 'guest'}:${session.epoch}`} controller={controller} session={session} templates />} />
        <Route path="*" element={<section className="not-found panel"><h1>Page not found</h1><p>This stop is not on the itinerary.</p><Link to="/">Return to your packing list</Link></section>} />
      </Routes>
    </main>
    <footer className="shell"><span>Pack light. Go far.</span><p>Made for the journey.</p></footer>
  </>;
}

export default function App({ authClient }) {
  // Keep volatile state above the routes, including invalid input drafts.
  // Navigating inside this shell preserves it; a full reload resets everything.
  const [store] = useState(createGuestStore);
  const [tripDraft, setTripDraft] = useState({ durationDays: '', tripType: '', weather: '' });
  const [customDraft, setCustomDraft] = useState({ name: '', category: '', quantity: '1' });
  const [controller] = useState(createSessionController);
  const session = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  useEffect(() => {
    void controller.start(authClient ?? loadAuthClient()).catch(() => controller.expire('Cloud accounts are unavailable. Temporary packing remains usable.'));
    return controller.stop;
  }, [controller, authClient]);
  return <BrowserRouter><Shell store={store} tripDraft={tripDraft} setTripDraft={setTripDraft} customDraft={customDraft} setCustomDraft={setCustomDraft} controller={controller} session={session} /></BrowserRouter>;
}
