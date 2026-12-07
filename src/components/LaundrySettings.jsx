import { useId } from 'react';

export default function LaundrySettings({ value, onChange, error }) {
  const id = useId();
  return <fieldset className="weather-settings"><legend>Laundry access</legend>
    <label><input type="checkbox" checked={value.enabled} onChange={event => onChange({ ...value, enabled: event.target.checked })} /> I can wash clothes during this trip</label>
    {value.enabled && <div className="field"><label htmlFor={id}>Days between washes</label>
      <input id={id} type="text" inputMode="numeric" required value={value.interval ?? ''} onChange={event => onChange({ ...value, interval: event.target.value })}
        aria-invalid={Boolean(error)} aria-describedby={`${id}-hint ${id}-error`} />
      <small id={`${id}-hint`}>A positive whole number. Daily shirts, socks and underwear are limited to this many days or the trip length, whichever is shorter.</small>
      <p id={`${id}-error`} className="field-error" hidden={!error}>{error}</p>
    </div>}
    <small>Custom and template quantities stay fixed. Saving settings does not change an existing checklist; only confirmed generation applies them.</small>
  </fieldset>;
}
