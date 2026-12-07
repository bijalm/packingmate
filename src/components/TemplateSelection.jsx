import { useEffect, useEffectEvent, useState } from 'react';
import { generateRecommendations } from '../domain/recommendations.js';
import { prepareCloudForm } from '../domain/cloud-form.js';

export default function TemplateSelection({ repository, form, value, onChange, onValidity, disabled = false }) {
  const [templates, setTemplates] = useState([]), [error, setError] = useState(''), [refresh, setRefresh] = useState(0);
  const applyRefresh = useEffectEvent(rows => {
    if (value && !disabled) {
      const found = rows.find(item => item.id === value.id);
      if (found) onChange(found);
      else setError('The selected template is no longer available. Cancel it or choose another.');
    }
  });
  useEffect(() => {
    let live = true;
    repository.read('templates').then(rows => { if (live) { setTemplates(rows); setError(''); if (refresh > 0) applyRefresh(rows); } }).catch(failure => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [repository, refresh]);
  const prepared = prepareCloudForm(form);
  let preview = null, invalid = '';
  if (value && !Object.keys(prepared.errors).length) {
    try { preview = generateRecommendations({ durationDays: prepared.value.details.durationDays, tripType: prepared.value.details.tripType,
      weather: prepared.value.details.weather.category, laundry: prepared.value.details.laundry }, { templateItems: value.items }); }
    catch { invalid = 'The merged list would exceed 200 entries or contains invalid template definitions.'; }
  }
  const usable = !value || Boolean(preview);
  useEffect(() => { onValidity(usable); }, [usable, onValidity]);
  return <section className="template-selection"><h2>Use a template (optional)</h2>
    <div className="field"><label htmlFor="initial-template">Packing template</label><select id="initial-template" disabled={disabled} value={value?.id || ''} onChange={event => onChange(templates.find(item => item.id === event.target.value) || null)}>
      <option value="">No template</option>{templates.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></div><button type="button" disabled={disabled} onClick={() => setRefresh(number => number + 1)}>Refresh available templates</button>
    {error && <p role="alert" className="field-error">{error}</p>}
    {value && <><p>Fixed template quantities and categories override exact trimmed, case-insensitive name matches. Other recommendations remain.</p>
      <button type="button" disabled={disabled} onClick={() => onChange(null)}>Cancel template</button>
      {invalid ? <p role="alert" className="field-error">{invalid}</p> : !preview ? <p>Complete valid trip details to preview this template before saving.</p> : <><h3>Initial checklist preview</h3><ul>{preview.map(item => <li key={item.id}>{item.name} · {item.category} · ×{item.quantity}</li>)}</ul></>}
    </>}
  </section>;
}
