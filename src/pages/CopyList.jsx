import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NewList from './NewList.jsx';

export default function CopyList({ repository, controller }) {
  const { id } = useParams(), [source, setSource] = useState(null), [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    repository.read('get_list', { id }).then(value => { if (live) setSource(value); }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [id, repository]);
  if (error) return <section className="panel"><h1>Copy unavailable</h1><p role="alert">{error}</p><Link to="/lists">Your saved lists</Link></section>;
  if (!source || source.id !== id) return <p role="status">Loading the saved source…</p>;
  return <NewList key={source.id} repository={repository} controller={controller} copySource={source} />;
}
