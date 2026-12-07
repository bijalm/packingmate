import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CATEGORIES, validateCustom } from '../domain/packing.js';
import { validTitle } from '../domain/validation.js';

const project = value => ({ title: value.title, items: value.items.map(({ id, name, category, quantity }) => ({ id, name, category, quantity })) });
export default function TemplateDetail({ repository, controller, creating = false }) {
  const { id } = useParams(), [query] = useSearchParams(), navigate = useNavigate();
  const sourceId = creating ? query.get('sourceId') : null, routeKey = creating ? `new:${sourceId || ''}` : id;
  const [requestId] = useState(() => {
    const draft = controller.getSnapshot().draft;
    return draft?.kind === 'template' && draft.routeKey === routeKey ? draft.requestId : creating ? crypto.randomUUID() : id;
  });
  const [form, setForm] = useState(null), [saved, setSaved] = useState(null), [revision, setRevision] = useState(null);
  const [sourceRevision, setSourceRevision] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null), errorRef = useRef(null), version = useRef(0);
  const nextFocus = useRef(null);
  useEffect(() => {
    let live = true;
    const load = creating ? sourceId ? repository.read('get_list', { id: sourceId }) : Promise.resolve(null) : repository.read('get_template', { id });
    load.then(value => {
      if (!live) return;
      const recovered = controller.getSnapshot().draft;
      const initial = creating ? { title: '', items: sourceId ? value.items.map(({ name, category, quantity }) => ({ id: crypto.randomUUID(), name, category, quantity })) : [] } : project(value);
      setSaved(creating ? null : initial);
      if (recovered?.kind === 'template' && recovered.routeKey === routeKey) {
        setForm(recovered.form); setRevision(recovered.revision); setSourceRevision(recovered.sourceRevision);
      } else { setForm(initial); setRevision(creating ? null : value.revision); setSourceRevision(sourceId ? value.revision : null); }
    }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [controller, creating, id, repository, routeKey, sourceId]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => { if (Object.keys(fieldErrors).length) formRef.current?.querySelector('[aria-invalid="true"]')?.focus(); }, [fieldErrors]);
  useEffect(() => { if (nextFocus.current) { document.getElementById(nextFocus.current)?.focus(); nextFocus.current = null; } }, [form?.items]);
  function change(next) {
    version.current++; setForm(next);
    controller.setDraft({ kind: 'template', routeKey, requestId, form: next, revision, sourceId, sourceRevision }, true);
  }
  async function save(event) {
    event.preventDefault(); if (busy || !form) return;
    const errors = {}, definitions = [];
    if (!validTitle(form.title)) errors.title = 'Enter a title from 1 to 100 characters.';
    if (!form.items.length || form.items.length > 200) errors.form = 'A saved template needs 1–200 entries.';
    for (const [index, item] of form.items.entries()) {
      const validated = validateCustom(item, form.items.filter(other => other.id !== item.id));
      if (Object.keys(validated.errors).length) errors[item.id] = validated.errors;
      definitions.push({ ...validated.value, ...(!creating && saved?.items.some(row => row.id === item.id) ? { id: item.id } : {}), position: index });
    }
    setFieldErrors(errors); setError(''); if (Object.keys(errors).length) return;
    const submittedVersion = version.current;
    setBusy(true);
    try {
      const result = await repository.write('save_template', { id: requestId, title: form.title.trim(),
        ...(creating ? sourceId ? { sourceId, sourceRevision } : { items: definitions } : { revision, items: definitions }) });
      if (version.current !== submittedVersion) {
        setRevision(result.revision); setSaved(project(result));
        const latest = controller.getSnapshot().draft;
        if (latest?.kind === 'template' && latest.routeKey === routeKey) controller.setDraft({ ...latest, revision: result.revision }, true);
        return;
      }
      controller.setDraft(null, false); setForm(project(result)); setSaved(project(result)); setRevision(result.revision);
      if (creating) navigate(`/templates/${result.id}`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  async function reload() {
    if (!window.confirm('Reloading discards unsaved template edits. Continue?')) return;
    setBusy(true);
    try {
      const currentVersion = version.current, result = await repository.read('get_template', { id: requestId });
      if (currentVersion !== version.current) return;
      controller.setDraft(null, false); setForm(project(result)); setSaved(project(result)); setRevision(result.revision); setError('');
      if (creating) navigate(`/templates/${result.id}`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  if (!form) return <section className="panel"><h1>{creating ? 'Create template' : 'Packing template'}</h1>{error ? <p role="alert">{error}</p> : <p role="status">Loading template…</p>}<Link to="/templates">Your templates</Link></section>;
  const dirty = !saved || JSON.stringify(saved) !== JSON.stringify(form);
  return <section className="panel new-trip"><h1>{creating ? 'Create a packing template' : 'Edit packing template'}</h1>
    <p>Fixed quantities apply only to a new list's initial generation. Existing lists stay independent.</p><p role="status">{busy ? 'Saving…' : dirty || error ? 'Unsaved' : 'Saved'}</p>
    {sourceId && creating && <p>These actual saved definitions will be copied. Save the template first, then edit its items. Dates, destination and packed states are excluded.</p>}
    <form ref={formRef} noValidate onSubmit={save}><fieldset disabled={busy} className="trip-details"><legend>Template definitions</legend>
      <div className="field"><label htmlFor="template-title">Template title</label><input id="template-title" value={form.title} onChange={event => change({ ...form, title: event.target.value })} aria-invalid={Boolean(fieldErrors.title)} aria-describedby={fieldErrors.title ? 'template-title-error' : undefined} />{fieldErrors.title && <p id="template-title-error" className="field-error">{fieldErrors.title}</p>}</div>
      {form.items.map((item,index) => <fieldset className="template-item" key={item.id} disabled={Boolean(sourceId && creating)}><legend>Item {index + 1}</legend>
        <div className="field"><label htmlFor={`${item.id}-name`}>Item name</label><input id={`${item.id}-name`} value={item.name} onChange={event => change({ ...form, items: form.items.map(row => row.id === item.id ? { ...row, name: event.target.value } : row) })} aria-invalid={Boolean(fieldErrors[item.id]?.name)} aria-describedby={fieldErrors[item.id]?.name ? `${item.id}-error` : undefined} /></div>
        <div className="field"><label htmlFor={`${item.id}-category`}>Category</label><select id={`${item.id}-category`} value={item.category} onChange={event => change({ ...form, items: form.items.map(row => row.id === item.id ? { ...row, category: event.target.value } : row) })}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div>
        <div className="field"><label htmlFor={`${item.id}-quantity`}>Quantity</label><input id={`${item.id}-quantity`} inputMode="numeric" value={item.quantity} onChange={event => change({ ...form, items: form.items.map(row => row.id === item.id ? { ...row, quantity: event.target.value } : row) })} aria-invalid={Boolean(fieldErrors[item.id]?.quantity)} aria-describedby={fieldErrors[item.id]?.quantity ? `${item.id}-error` : undefined} /></div>
        {fieldErrors[item.id] && <p id={`${item.id}-error`} className="field-error">{Object.values(fieldErrors[item.id]).join(' ')}</p>}
        <button type="button" onClick={() => {
          const next = form.items[index + 1] || form.items[index - 1]; nextFocus.current = next ? `${next.id}-name` : 'add-template-item';
          change({ ...form, items: form.items.filter(row => row.id !== item.id) });
        }}>Remove item {index + 1}</button>
      </fieldset>)}
      {(!creating || !sourceId) && <button id="add-template-item" type="button" disabled={form.items.length >= 200} onClick={() => {
        const item = { id: crypto.randomUUID(), name: '', category: 'Accessories', quantity: '1' }; nextFocus.current = `${item.id}-name`;
        change({ ...form, items: [...form.items, item] });
      }}>Add template item</button>}
      {fieldErrors.form && <p role="alert" className="field-error">{fieldErrors.form}</p>}
      <p><button type="submit">Save template</button></p>
    </fieldset></form>
    {error && <p role="alert" className="field-error" ref={errorRef} tabIndex={-1}>{error}</p>}
    <p><button type="button" disabled={busy} onClick={() => void reload()}>{creating ? 'Check saved result' : 'Reload saved template'}</button>{' '}
      {!creating && <button type="button" disabled={busy} onClick={async () => {
        if (!window.confirm('Permanently delete this template and all its item definitions? Existing packing lists will be unchanged.')) return;
        setBusy(true);
        try { await repository.write('delete_template', { id, revision, confirmed: true }); controller.setDraft(null, false); navigate('/templates'); }
        catch (failure) { setError(failure.message); } finally { setBusy(false); }
      }}>Delete template permanently</button>}</p><Link to="/templates">Your templates</Link>
  </section>;
}
