import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createListEditor } from '../data/list-editor.js';
import TripForm from '../components/TripForm.jsx';
import { prepareCloudForm } from '../domain/cloud-form.js';
import { CATEGORIES, progress } from '../domain/packing.js';

function EditorView({ editor, repository, controller }) {
  const state = useSyncExternalStore(editor.subscribe, editor.getSnapshot), navigate = useNavigate();
  const [errors, setErrors] = useState({}), [actionError, setActionError] = useState('');
  const [custom, setCustom] = useState({ name: '', category: 'Accessories', quantity: '1' });
  const [customErrors, setCustomErrors] = useState({}), [deleting, setDeleting] = useState(false);
  const [copyResolution, setCopyResolution] = useState(false);
  const formRef = useRef(null), errorRef = useRef(null), customName = useRef(null);
  const nextFocus = useRef(null);
  useEffect(() => { if (Object.keys(errors).length) formRef.current?.querySelector('[aria-invalid="true"]')?.focus(); }, [errors]);
  useEffect(() => { if (actionError) errorRef.current?.focus(); }, [actionError]);
  useEffect(() => {
    if (!nextFocus.current) return;
    const target = document.getElementById(nextFocus.current) || customName.current;
    nextFocus.current = null; target?.focus();
  }, [state.items]);
  useEffect(() => { if (Object.keys(customErrors).length) document.getElementById(customErrors.name ? 'saved-custom-name' : 'saved-custom-quantity')?.focus(); }, [customErrors]);
  const count = { total: state.items.length, packed: state.items.filter(item => item.isPacked).length, percentage: progress(state.items) };
  async function details(action) {
    const prepared = prepareCloudForm(state.form, { previous: state.saved, operation: action === 'regenerate' ? 'generate' : 'edit' });
    setErrors(prepared.errors); setActionError('');
    if (Object.keys(prepared.errors).length) return false;
    if (action === 'regenerate') return editor.regenerate(prepared.value);
    editor.editForm(prepared.value); return editor.saveDetails();
  }
  async function copy(mode, target = copyResolution || 'copy') {
    await editor.whenIdle();
    if (mode === 'save' && !await details('save')) return;
    if (mode === 'discard' && !await editor.reload()) return;
    const latest = editor.getSnapshot();
    if (latest.detailsDirty || latest.pending || latest.error) { setCopyResolution(target); return; }
    if (target === 'template' && !latest.saved.items.length) { setActionError('This saved checklist is empty. Create a manual template and add at least one item.'); return; }
    navigate(target === 'template' ? `/templates/new?sourceId=${latest.saved.id}` : `/lists/${latest.saved.id}/copy`);
  }
  async function removeList() {
    await editor.whenIdle();
    if (!window.confirm('Permanently delete this saved list and all its entries? Unsaved edits will be discarded. There is no undo.')) return;
    setDeleting(true); setActionError('');
    try {
      const saved = editor.getSnapshot().saved;
      await repository.write('delete_list', { id: saved.id, revision: saved.revision, confirmed: true });
      controller.setDraft(null, false); navigate('/lists');
    } catch (failure) { setActionError(failure.message); }
    finally { setDeleting(false); }
  }
  return <section className="saved-detail"><p><Link to="/lists">← Your saved lists</Link></p><h1>{state.saved.title}</h1>
    <p><button type="button" disabled={deleting || state.status === 'saving'} onClick={() => void copy(undefined,'copy')}>Duplicate list</button>{' '}<button type="button" disabled={deleting || state.status === 'saving'} onClick={() => void copy(undefined,'template')}>Create template from list</button></p>
    {copyResolution && <section className="panel" aria-label="Resolve unsaved source changes"><h2>Resolve source changes before using this list</h2><p>Save or discard unsaved edits, or cancel to keep working.</p><button type="button" onClick={() => void copy('save')}>Save source first</button>{' '}<button type="button" onClick={() => void copy('discard')}>Discard source edits</button>{' '}<button type="button" onClick={() => setCopyResolution(false)}>Cancel copy</button></section>}
    <p role="status">{state.status === 'saving' ? 'Saving…' : state.status === 'saved' ? 'Saved' : 'Unsaved'}</p>
    {state.error && <div role="alert" className="field-error"><p>{state.error.message}</p><button type="button" onClick={() => void editor.retry()}>Retry save</button>{' '}<button type="button" onClick={() => void editor.reload()}>Reload saved version</button></div>}
    {actionError && <p role="alert" ref={errorRef} tabIndex={-1} className="field-error">{actionError}</p>}
    <div className="workspace">
      <section className="panel"><h2>Trip details</h2><p>Editing or saving these fields leaves existing checklist quantities unchanged.</p>
        {state.saved.lifecycle === 'legacy' && <p>Legacy list: ordinary edits work without trip dates. Choose a city and new dates before generating fresh recommendations.</p>}
        {state.saved.season && <p>Completed trip: {state.saved.season}. Original dates have been removed.</p>}
        <form ref={formRef} noValidate onSubmit={event => { event.preventDefault(); void details('save'); }}>
          <TripForm value={state.form} onChange={editor.editForm} errors={errors} disabled={deleting} />
          <button type="submit" disabled={deleting || state.status === 'saving'}>Save trip details</button>{' '}
          <button type="button" disabled={deleting || state.status === 'saving'} onClick={() => void details('regenerate')}>Generate fresh checklist</button>
        </form>
      </section>
      <section className="panel"><h2>Your checklist</h2>
        {state.saved.generatedFor && <p>Generated for {state.saved.generatedFor.durationDays} days{state.saved.generatedFor.tripType ? ` · ${state.saved.generatedFor.tripType}` : ''} · {state.saved.generatedFor.weather.category} weather{state.saved.generatedFor.season ? ` · ${state.saved.generatedFor.season}` : ''}. Current trip edits do not recalculate these entries.</p>}
        <progress max="100" value={count.percentage} aria-label="Packing progress" /><p>{count.packed} of {count.total} entries packed · {count.percentage}%</p>
        {CATEGORIES.map(category => {
          const items = state.items.filter(item => item.category === category);
          return items.length ? <section key={category}><h3>{category}</h3><ul className="saved-items">{items.map(item => <li key={item.id}>
            <label><input type="checkbox" checked={item.isPacked} disabled={deleting} onChange={event => void editor.setPacked(item.id, event.target.checked)} /> <span>{item.name}</span> <small>×{item.quantity}</small></label>
            <button id={`saved-remove-${item.id}`} type="button" disabled={deleting} aria-label={`Remove ${item.name}`} onClick={() => {
              const index = state.items.findIndex(entry => entry.id === item.id), next = state.items[index + 1] || state.items[index - 1];
              nextFocus.current = next ? `saved-remove-${next.id}` : 'saved-custom-name';
              void editor.removeItem(item.id);
            }}>Remove</button>
          </li>)}</ul></section> : null;
        })}
        {!state.items.length && <p>Your checklist is empty. You can still add custom items or generate a fresh list.</p>}
        <form className="custom-form" noValidate onSubmit={event => {
          event.preventDefault(); const result = editor.addItem(custom); setCustomErrors(result.errors);
          if (!Object.keys(result.errors).length) { setCustom({ name: '', category: 'Accessories', quantity: '1' }); customName.current?.focus(); }
        }}>
          <h3>Add a custom item</h3><div className="field"><label htmlFor="saved-custom-name">Item name</label><input id="saved-custom-name" ref={customName} value={custom.name} onChange={event => setCustom({ ...custom, name: event.target.value })} aria-invalid={Boolean(customErrors.name)} aria-describedby="saved-custom-name-error" /><p id="saved-custom-name-error" className="field-error" hidden={!customErrors.name}>{customErrors.name}</p></div>
          <div className="field"><label htmlFor="saved-custom-category">Category</label><select id="saved-custom-category" value={custom.category} onChange={event => setCustom({ ...custom, category: event.target.value })}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div>
          <div className="field"><label htmlFor="saved-custom-quantity">Quantity</label><input id="saved-custom-quantity" inputMode="numeric" value={custom.quantity} onChange={event => setCustom({ ...custom, quantity: event.target.value })} aria-invalid={Boolean(customErrors.quantity)} aria-describedby="saved-custom-quantity-error" /><p id="saved-custom-quantity-error" className="field-error" hidden={!customErrors.quantity}>{customErrors.quantity}</p></div>
          {customErrors.form && <p role="alert" className="field-error">{customErrors.form}</p>}
          <button type="submit" disabled={deleting}>Add item</button>
        </form>
      </section>
    </div>
    <p><button type="button" disabled={deleting || state.status === 'saving'} onClick={() => void editor.reload()}>Refresh saved list</button>{' '}<button type="button" disabled={deleting} onClick={() => void removeList()}>Delete list permanently</button></p>
  </section>;
}

export default function ListDetail({ repository, controller }) {
  const { id } = useParams(), [editor, setEditor] = useState(null), [error, setError] = useState('');
  useEffect(() => {
    let live = true, created;
    repository.read('get_list', { id }).then(list => {
      if (!live) return;
      const recovered = controller.getSnapshot().draft;
      created = createListEditor({ repository, controller, list });
      if (recovered?.kind === 'list' && recovered.listId === id) created.restore(recovered);
      setEditor(created); setError('');
    }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; created?.dispose(); };
  }, [repository, controller, id]);
  if (error) return <section className="panel"><h1>List unavailable</h1><p role="alert">{error}</p><Link to="/lists">Your saved lists</Link></section>;
  if (!editor || editor.getSnapshot().saved.id !== id) return <p role="status">Loading your checklist…</p>;
  return <EditorView editor={editor} repository={repository} controller={controller} />;
}
