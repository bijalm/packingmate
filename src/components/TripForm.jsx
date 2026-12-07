import { useId } from 'react';
import CitySearch from './CitySearch.jsx';
import WeatherSelection from './WeatherSelection.jsx';
import LaundrySettings from './LaundrySettings.jsx';
import { TRIP_TYPES } from '../domain/packing.js';

export default function TripForm({ value, onChange, errors = {}, disabled = false }) {
  const id = useId(), details = value.details;
  const edit = change => onChange({ ...value, details: { ...details, ...change } });
  return <fieldset disabled={disabled} className="trip-details"><legend>Trip details</legend>
    <div className="field"><label htmlFor={`${id}-title`}>List title</label><input id={`${id}-title`} value={value.title} onChange={event => onChange({ ...value, title: event.target.value })} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? `${id}-title-error` : undefined} />{errors.title && <p id={`${id}-title-error`} className="field-error">{errors.title}</p>}</div>
    <CitySearch value={details.destination} onChange={destination => edit({ destination })} error={errors.destination} />
    <div className="trip-dates">{[['startDate','Start date'],['endDate','End date']].map(([key,label]) => <div className="field" key={key}>
      <label htmlFor={`${id}-${key}`}>{label}</label><input id={`${id}-${key}`} type="date" value={details[key] || ''} onChange={event => edit({ [key]: event.target.value })} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${id}-${key}-error` : undefined} />
      {errors[key] && <p id={`${id}-${key}-error`} className="field-error">{errors[key]}</p>}
    </div>)}</div>
    <div className="field"><label htmlFor={`${id}-type`}>Trip type (optional)</label><select id={`${id}-type`} value={details.tripType || ''} onChange={event => edit({ tripType: event.target.value || null })}><option value="">No trip type</option>{TRIP_TYPES.map(type => <option key={type}>{type}</option>)}</select></div>
    <WeatherSelection destination={details.destination} startDate={details.startDate} endDate={details.endDate} value={details.weather} onChange={weather => edit({ weather })} error={errors.weather} />
    <LaundrySettings value={details.laundry} onChange={laundry => edit({ laundry })} error={errors.laundry} />
  </fieldset>;
}
