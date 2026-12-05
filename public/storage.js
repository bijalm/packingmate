import { CATEGORIES, TRIP_TYPES, WEATHER, emptyState, normalizeName, validateTrip } from './domain.js';

export const STORAGE_KEY = 'packmate.state';
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validDuration = value => Number.isInteger(value) && value >= 1 && value <= 30;

export function isValidState(state) {
  if (!record(state) || state.schemaVersion !== 1 || !record(state.formInputs) || !Array.isArray(state.items)) return false;
  const form = state.formInputs;
  if (!(form.durationDays === null || validDuration(form.durationDays))) return false;
  if (!(form.tripType === null || TRIP_TYPES.includes(form.tripType))) return false;
  if (!(form.weather === null || WEATHER.includes(form.weather))) return false;
  if (state.generatedFor !== null) {
    if (!record(state.generatedFor) || !validDuration(state.generatedFor.durationDays) || Object.keys(validateTrip(state.generatedFor).errors).length) return false;
  } else if (state.items.length) return false;
  const ids = new Set();
  const names = new Set();
  for (const item of state.items) {
    if (!record(item) || typeof item.id !== 'string' || !item.id || ids.has(item.id)) return false;
    if (typeof item.name !== 'string' || !item.name.trim() || item.name !== item.name.trim() || names.has(normalizeName(item.name))) return false;
    if (!CATEGORIES.includes(item.category) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || typeof item.isPacked !== 'boolean') return false;
    if (!['generated', 'custom'].includes(item.source)) return false;
    if (item.source === 'custom' ? item.recommendationKey !== null : typeof item.recommendationKey !== 'string' || !item.recommendationKey) return false;
    ids.add(item.id);
    names.add(normalizeName(item.name));
  }
  return true;
}

// Take a provider so even accessing window.localStorage can fail safely.
export function loadState(provider) {
  let raw;
  try { raw = provider().getItem(STORAGE_KEY); }
  catch { return { state: emptyState(), unavailable: true }; }
  try {
    const state = JSON.parse(raw);
    return { state: isValidState(state) ? state : emptyState(), unavailable: false };
  } catch { return { state: emptyState(), unavailable: false }; }
}

export function saveState(provider, state) {
  try { provider().setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
