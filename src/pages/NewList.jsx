import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TripForm from '../components/TripForm.jsx';
import { emptyCloudForm, prepareCloudForm } from '../domain/cloud-form.js';
import { detailsFromList } from '../data/list-editor.js';
import TemplateSelection from '../components/TemplateSelection.jsx';

export default function NewList({ repository, controller, guestStore, guest = false, copySource = null }) {
  const navigate = useNavigate(), formRef = useRef(null), errorRef = useRef(null);
  const kind = copySource ? 'copy-list' : 'new-list';
  const matches = recovery => recovery?.kind === kind && recovery.guest === guest && (!copySource || recovery.sourceId === copySource.id);
  const [requestId] = useState(() => {
    const recovery = controller.getSnapshot().draft;
    return matches(recovery) && recovery.requestId ? recovery.requestId : crypto.randomUUID();
  });
  const [sourceRevision] = useState(() => {
    const recovery = controller.getSnapshot().draft;
    return copySource && matches(recovery) ? recovery.sourceRevision : copySource?.revision;
  });
  const [template, setTemplate] = useState(() => { const recovery = controller.getSnapshot().draft; return matches(recovery) ? recovery.template || null : null; });
  const [templateUsable, setTemplateUsable] = useState(true);
  const [form, setForm] = useState(() => {
    const recovery = controller.getSnapshot().draft;
    if (matches(recovery)) return recovery.form;
    if (copySource) return { ...detailsFromList(copySource), title: `Copy of ${copySource.title}` };
    const initial = emptyCloudForm(), old = guest ? guestStore.getSnapshot() : null;
    if (guest && old.generatedFor) initial.details = { ...initial.details, tripType: old.formInputs.tripType, weather: { source: 'manual', category: old.formInputs.weather, forecast: null } };
    return initial;
  });
  const [errors, setErrors] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (Object.keys(errors).length) formRef.current?.querySelector('[aria-invalid="true"]')?.focus(); }, [errors]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const draft = value => ({ kind, guest, requestId, form: value, template, ...(copySource ? { sourceId: copySource.id, sourceRevision } : {}) });
  const change = value => { if (JSON.stringify(value) === JSON.stringify(form)) return; setForm(value); controller.setDraft(draft(value), true); };
  async function save(event) {
    event.preventDefault(); if (busy) return;
    const prepared = prepareCloudForm(form); setErrors(prepared.errors); setError('');
    if (Object.keys(prepared.errors).length) return;
    if (template && !templateUsable) { setError('Review a valid initial template preview before saving.'); return; }
    const state = guest ? guestStore.getSnapshot() : null;
    if (guest && !state.generatedFor) { setError('Generate a temporary packing list before saving it to your account.'); return; }
    if (guest && !window.confirm(`Save this temporary list to ${controller.getSnapshot().account.email}? Its actual entries and packed progress will be copied.`)) return;
    controller.setDraft(draft(form), true);
    setBusy(true);
    try {
      const saved = await repository.write(copySource ? 'duplicate_list' : 'create_list', { id: requestId, ...prepared.value,
        ...(copySource ? { sourceId: copySource.id, sourceRevision } : guest ? { mode: 'guest', guestState: state } : template ? { templateId: template.id, templateRevision: template.revision } : {}) });
      controller.setDraft(null, false); navigate(`/lists/${saved.id}`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="panel new-trip"><h1>{copySource ? 'Duplicate your saved list' : guest ? 'Save your temporary list' : 'Plan a new trip'}</h1>
    <p>{copySource ? 'Copies actual saved entries and quantities with fresh IDs and every item unpacked. Choose new dates when the original dates are past or removed; dates never rescale copied quantities.' : guest ? 'Your existing entries, quantities and progress stay intact. Trip dates do not rescale them.' : 'Choose a destination and dates. Trip type is optional.'}</p>
    <form ref={formRef} onSubmit={save} noValidate><TripForm value={form} onChange={change} errors={errors} disabled={busy} />
      {!guest && !copySource && <TemplateSelection repository={repository} form={form} value={template} disabled={busy} onValidity={setTemplateUsable} onChange={value => { setTemplate(value); controller.setDraft({ ...draft(form), template: value }, true); }} />}
      {error && <p role="alert" className="field-error" tabIndex={-1} ref={errorRef}>{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : copySource ? 'Save duplicate' : guest ? 'Save this list' : 'Create packing list'}</button>
    </form>{error && <button type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const existing = await repository.read('get_list', { id: requestId });
        if (window.confirm('Open the saved result? Unsaved changes on this form will be discarded.')) { controller.setDraft(null, false); navigate(`/lists/${existing.id}`); }
      } catch { setError('No saved result could be confirmed. Your draft is retained; retry Save with this same form.'); }
      finally { setBusy(false); }
    }}>Check saved result</button>}<p><Link to="/lists">Back to saved lists</Link></p>
  </section>;
}
