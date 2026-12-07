import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ImportLocalList from '../components/ImportLocalList.jsx';
import { formatCalendarDate } from '../domain/dates.js';

export default function Lists({ repository, controller }) {
  const [lists, setLists] = useState(null), [error, setError] = useState(''), [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    repository.read('lists').then(value => { if (live) { setLists(value); setError(''); } }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [repository, refresh]);
  return <section className="saved-lists"><p className="eyebrow">YOUR NEXT ADVENTURE</p><h1>Your packing lists</h1>
    <p>Private to your account. Up to 15 saved lists, available across your devices.</p>
    <p><Link className="primary-link" to="/lists/new">Plan a new trip</Link>{' · '}<Link to="/templates">Your templates</Link>{' · '}<Link to="/account">My account</Link></p>
    <button type="button" onClick={() => setRefresh(value => value + 1)}>Refresh lists</button>
    {error && <p role="alert" className="field-error">{error}</p>}
    {!lists && !error && <p role="status">Loading your trips…</p>}
    <ImportLocalList repository={repository} controller={controller} />
    {lists?.length === 0 && <p className="panel">No saved trips yet. Create a list to get ready for your next journey.</p>}
    <div className="trip-cards">{lists?.map(list => <article className="panel trip-card" key={list.id}>
      <h2><Link to={`/lists/${list.id}`}>{list.title}</Link></h2>
      <p>{list.destination?.name || 'Legacy trip'}{list.season ? ` · ${list.season}` : ''} · {list.durationDays} {list.durationDays === 1 ? 'day' : 'days'}</p>
      {list.startDate && <p><time dateTime={list.startDate}>{formatCalendarDate(list.startDate)}</time> – <time dateTime={list.endDate}>{formatCalendarDate(list.endDate)}</time></p>}
      <p>{list.items.filter(item => item.isPacked).length} of {list.items.length} entries packed</p>
    </article>)}</div>
  </section>;
}
