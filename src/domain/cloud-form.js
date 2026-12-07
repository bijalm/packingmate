import { validTitle, validateTripDetails } from './validation.js';
import { validateLaundry } from './laundry.js';
import { WEATHER } from './packing.js';

export const emptyCloudForm = () => ({ title: '', details: { destination: null, startDate: '', endDate: '', tripType: null,
  weather: { source: 'forecast', category: null, forecast: null }, laundry: { enabled: false, interval: null } } });
export function prepareCloudForm(form, { previous = null, operation = 'create' } = {}) {
  const trip = validateTripDetails(form.details, { previous, operation });
  const errors = { ...trip.errors };
  if (!validTitle(form.title)) errors.title = 'Enter a title from 1 to 100 characters.';
  const laundry = validateLaundry(form.details.laundry);
  if (Object.keys(laundry.errors).length) errors.laundry = 'Enter a positive whole number of days between washes.';
  const weather = form.details.weather;
  const unchangedTrip = operation === 'edit' && previous
    && (form.details.startDate || null) === previous.startDate && (form.details.endDate || null) === previous.endDate
    && ['id','latitude','longitude','timezone'].every(key => (form.details.destination?.[key] ?? null) === (previous.destination?.[key] ?? null));
  const incompleteExisting = unchangedTrip && weather?.category === null;
  if (!['manual','forecast'].includes(weather?.source) || !incompleteExisting
    && (!WEATHER.includes(weather?.category) || weather.source === 'forecast' && !weather.forecast?.available)) errors.weather = 'Choose manual weather or wait for a complete forecast.';
  return { errors, value: { title: form.title.trim(), details: { ...trip.value, weather: structuredClone(weather), laundry: laundry.value } } };
}
