import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Templates({ repository }) {
  const [items, setItems] = useState(null), [error, setError] = useState(''), [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    repository.read('templates').then(value => { if (live) { setItems(value); setError(''); } }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [repository, refresh]);
  return <section className="saved-lists"><h1>Your packing templates</h1><p>Reusable fixed quantities, private to your account. Up to 10 templates with 1–200 items each.</p>
    <p><Link to="/templates/new">Create a template</Link>{' · '}<Link to="/lists">Your trips</Link></p><button type="button" onClick={() => setRefresh(value => value + 1)}>Refresh templates</button>
    {error && <p role="alert" className="field-error">{error}</p>}{!items && !error && <p role="status">Loading templates…</p>}
    {items?.length === 0 && <p>No saved templates yet.</p>}
    <div className="trip-cards">{items?.map(value => <article className="panel" key={value.id}><h2><Link to={`/templates/${value.id}`}>{value.title}</Link></h2><p>{value.items.length} fixed item definitions</p></article>)}</div>
  </section>;
}
