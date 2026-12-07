import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { readLegacyCandidate } from '../data/legacy.js';
import { validTitle } from '../domain/validation.js';

export default function ImportLocalList({ controller, repository }) {
  const navigate = useNavigate(), requestId = useRef(crypto.randomUUID()), titleRef = useRef(null);
  const [candidate, setCandidate] = useState(null), [title, setTitle] = useState('Imported packing list');
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    readLegacyCandidate(controller).then(async found => {
      if (found.status === 'eligible' && (await repository.read('import_status', { importKey: found.importKey })).imported) found = { status: 'imported' };
      if (live) setCandidate(found);
    }).catch(() => { if (live) setMessage('The old browser list could not be checked. Its original data has not been changed.'); });
    return () => { live = false; };
  }, [controller, repository]);
  if (candidate?.status === 'limit') return <p role="status">The old browser list exceeds 200 entries and cannot be imported. Its original data is unchanged.</p>;
  if (candidate?.status === 'unavailable') return <p role="status">Old browser storage is unavailable. Your cloud lists remain usable.</p>;
  if (candidate?.status !== 'eligible') return message ? <p role="status">{message}</p> : null;
  return <aside className="panel"><h2>Import your old browser list</h2><p>Import its actual entries and packed progress into {controller.getSnapshot().account.email}. Original browser data stays untouched.</p>
    <form onSubmit={async event => {
      event.preventDefault(); if (busy) return;
      if (!validTitle(title)) { setMessage('Enter a title from 1 to 100 characters.'); titleRef.current?.focus(); return; }
      if (!window.confirm(`Import this old browser list into ${controller.getSnapshot().account.email}? The original browser copy will be kept.`)) return;
      setBusy(true); setMessage('');
      try {
        const result = await repository.write('import_list', { id: requestId.current, title: title.trim(), state: candidate.state, importKey: candidate.importKey, confirmed: true });
        if (result.list) navigate(`/lists/${result.list.id}`);
        else { setCandidate({ status: 'imported' }); setMessage('This snapshot was already imported. No new list was created.'); }
      } catch (failure) { setMessage(failure.message); }
      finally { setBusy(false); }
    }}><div className="field"><label htmlFor="import-title">Imported list title</label><input id="import-title" ref={titleRef} value={title} onChange={event => setTitle(event.target.value)} /></div>
      {message && <p role="alert" className="field-error">{message}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Importing…' : 'Import old list'}</button>
    </form>
  </aside>;
}
