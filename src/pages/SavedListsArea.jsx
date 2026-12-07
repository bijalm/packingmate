import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { createCloudRepository } from '../data/repository.js';
import Lists from './Lists.jsx';
import NewList from './NewList.jsx';
import ListDetail from './ListDetail.jsx';
import CopyList from './CopyList.jsx';
import Templates from './Templates.jsx';
import TemplateDetail from './TemplateDetail.jsx';

export default function SavedListsArea({ controller, session, guestStore, templates = false }) {
  const [repository, setRepository] = useState(null);
  const location = useLocation();
  const ownerId = session.account?.id;
  useEffect(() => {
    if (!ownerId) return;
    let live = true;
    const created = createCloudRepository(controller);
    queueMicrotask(() => { if (live) setRepository(created); });
    return () => { live = false; created.dispose(); };
  }, [controller, ownerId, session.epoch]);
  if (!session.account) return <section className="panel"><h1>Saved packing lists</h1><p>Log in to save and access private trips.</p><Link to="/login">Log in</Link></section>;
  if (!repository) return <p role="status">Opening your private trips…</p>;
  if (templates) return <Routes>
    <Route index element={<Templates repository={repository} />} />
    <Route path="new" element={<TemplateDetail key={location.pathname + location.search} repository={repository} controller={controller} creating />} />
    <Route path=":id" element={<TemplateDetail key={location.pathname} repository={repository} controller={controller} />} />
  </Routes>;
  return <Routes>
    <Route index element={<Lists repository={repository} controller={controller} />} />
    <Route path="new" element={<NewList repository={repository} controller={controller} guestStore={guestStore} />} />
    <Route path="save-guest" element={<NewList key="guest" repository={repository} controller={controller} guestStore={guestStore} guest />} />
    <Route path=":id" element={<ListDetail repository={repository} controller={controller} />} />
    <Route path=":id/copy" element={<CopyList repository={repository} controller={controller} />} />
  </Routes>;
}
