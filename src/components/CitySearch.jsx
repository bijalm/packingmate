import { useEffect, useId, useRef, useState } from 'react';
import { cityLabel, searchCities } from '../services/cities.js';

export default function CitySearch({ value, onChange, error, search = searchCities }) {
  const id = useId();
  const [query, setQuery] = useState(value ? cityLabel(value) : '');
  const [results, setResults] = useState([]);
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const input = useRef(null);
  const epoch = useRef(0);
  const selectedLabel = value ? cityLabel(value) : '';

  useEffect(() => {
    if (!retryUntil) return;
    const timer = setTimeout(() => setRetryBlocked(false), Math.max(0, retryUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [retryUntil]);

  useEffect(() => {
    const sequence = ++epoch.current;
    const controller = new AbortController();
    if (selectedLabel || [...query.trim()].length < 3) return () => controller.abort();
    const timer = setTimeout(async () => {
      setState('loading'); setMessage('Searching cities…');
      try {
        const found = await search(query, { signal: controller.signal });
        if (controller.signal.aborted || sequence !== epoch.current) return;
        setResults(found); setActive(-1); setOpen(true);
        setState(found.length ? 'ready' : 'empty');
        setMessage(found.length ? `${found.length} cities found. Use arrow keys to choose.` : 'No cities found. Try a different city or add its country.');
      } catch (failure) {
        if (controller.signal.aborted || sequence !== epoch.current) return;
        setResults([]); setState('error'); setMessage(failure.message || 'City search failed. Please retry.');
        if (failure.retryAfterMs > 0) { setRetryBlocked(true); setRetryUntil(Date.now() + Math.min(30000, failure.retryAfterMs)); }
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, selectedLabel, retry, search]);

  function change(event) {
    ++epoch.current;
    setQuery(event.target.value); setResults([]); setActive(-1); setOpen(false);
    setState('idle'); setMessage(''); onChange(null);
  }
  function choose(city) {
    ++epoch.current;
    onChange(city); setQuery(cityLabel(city)); setResults([]); setOpen(false); setActive(-1);
    setState('idle'); setMessage(`${cityLabel(city)} selected.`); input.current.focus();
  }
  function keyDown(event) {
    if (event.key === 'Escape') { setOpen(false); setActive(-1); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setOpen(true);
      setActive(index => {
        if (!results.length) return -1;
        if (index < 0) return event.key === 'ArrowDown' ? 0 : results.length - 1;
        return (index + (event.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length;
      });
    }
    if (event.key === 'Enter' && open && active >= 0) { event.preventDefault(); choose(results[active]); }
  }
  return <div className="city-search field">
    <label htmlFor={id}>Destination city</label>
    <input id={id} ref={input} role="combobox" autoComplete="off" value={selectedLabel || query} onChange={change} onKeyDown={keyDown}
      onFocus={() => { if (results.length) setOpen(true); }} onBlur={() => { setOpen(false); setActive(-1); }}
      aria-autocomplete="list" aria-expanded={open && results.length > 0} aria-controls={`${id}-results`} aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
      aria-invalid={Boolean(error)} aria-describedby={`${id}-hint ${id}-status ${id}-error`} />
    <small id={`${id}-hint`}>Type at least 3 characters, then select a search result.</small>
    <ul id={`${id}-results`} role="listbox" aria-label="Matching cities" hidden={!open || !results.length}>
      {results.map((city, index) => <li key={city.id} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(city)}>{cityLabel(city)}</li>)}
    </ul>
    <p id={`${id}-status`} role="status">{message}</p>
    <p id={`${id}-error`} className="field-error" hidden={!error}>{error}</p>
    {state === 'error' && <button type="button" disabled={retryBlocked} onClick={() => { setRetry(value => value + 1); input.current.focus(); }}>Retry city search</button>}
    <small>City data: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> / <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>.</small>
  </div>;
}
