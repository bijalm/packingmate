import { CATEGORIES, TRIP_TYPES, WEATHER, normalizeName } from '../domain/packing.js';

const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const duration = value => Number.isInteger(value) && value >= 1 && value <= 30;
function inputs(value, partial) {
  return object(value) && (duration(value.durationDays) || partial && value.durationDays === null)
    && (TRIP_TYPES.includes(value.tripType) || partial && value.tripType === null)
    && (WEATHER.includes(value.weather) || partial && value.weather === null);
}
export function parseLegacy(raw) {
  let state;
  try { state = JSON.parse(raw); } catch { return { status: 'invalid' }; }
  if (!object(state) || state.schemaVersion !== 1 || !inputs(state.formInputs, true) || !Array.isArray(state.items)
    || !(state.generatedFor === null || inputs(state.generatedFor, false)) || state.generatedFor === null && state.items.length) return { status: 'invalid' };
  if (state.items.length > 200) return { status: 'limit' };
  const ids = new Set(), names = new Set();
  for (const item of state.items) {
    if (!object(item) || typeof item.id !== 'string' || !item.id || ids.has(item.id) || typeof item.name !== 'string' || !item.name.trim()
      || item.name !== item.name.trim() || names.has(normalizeName(item.name)) || !CATEGORIES.includes(item.category)
      || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || typeof item.isPacked !== 'boolean'
      || !['custom','generated'].includes(item.source)
      || (item.source === 'custom' ? item.recommendationKey !== null : typeof item.recommendationKey !== 'string' || !item.recommendationKey)) return { status: 'invalid' };
    ids.add(item.id); names.add(normalizeName(item.name));
  }
  if (state.generatedFor === null) return { status: 'draft' };
  const project = value => ({ durationDays: value.durationDays, tripType: value.tripType, weather: value.weather });
  return { status: 'eligible', state: { schemaVersion: 1, formInputs: project(state.formInputs), generatedFor: project(state.generatedFor),
    items: state.items.map(({ id, name, category, quantity, isPacked, source, recommendationKey }) => ({ id, name, category, quantity, isPacked, source, recommendationKey })) } };
}

export async function readLegacyCandidate(controller, storage = () => window.localStorage) {
  const session = controller.getSnapshot();
  if (session.status !== 'authenticated' || !session.account) return { status: 'guest' };
  let raw;
  try { raw = storage().getItem('packmate.state'); } catch { return { status: 'unavailable' }; }
  if (raw === null) return { status: 'absent' };
  const parsed = parseLegacy(raw);
  if (parsed.status !== 'eligible') return parsed;
  const bytes = new TextEncoder().encode(JSON.stringify(parsed.state));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  if (!controller.isCurrent(session.epoch, session.account.id)) return { status: 'stale' };
  return { ...parsed, importKey: Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('') };
}
