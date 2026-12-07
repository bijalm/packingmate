import { CATEGORIES, TRIP_TYPES, WEATHER, normalizeName } from '../domain/packing.js';
import { calendarDayNumber, durationFromDates, isResolvedDestination } from '../domain/dates.js';
import { validateLaundry } from '../domain/laundry.js';
import { validTitle } from '../domain/validation.js';
export { validTitle } from '../domain/validation.js';

export class RepositoryError extends Error {
  constructor(kind, message) { super(message); this.name = 'RepositoryError'; this.kind = kind; }
}
const unavailable = () => new RepositoryError('session', 'Your session changed. Sign in again before saving.');
const uuid = value => typeof value === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
const season = value => ['Spring','Summer','Fall','Winter'].includes(value);
function settings(value) {
  if (!value || !(value.tripType === null || TRIP_TYPES.includes(value.tripType)) || !value.weather
    || !['manual','forecast'].includes(value.weather.source) || !(value.weather.category === null || WEATHER.includes(value.weather.category))) return false;
  return Object.keys(validateLaundry(value.laundry).errors).length === 0;
}
function trip(value) {
  if (!Number.isSafeInteger(value.durationDays) || value.durationDays < 1 || value.durationDays > 30
    || !(value.destination === null || isResolvedDestination(value.destination)) || !settings(value.tripInputs)) return false;
  if (value.lifecycle === 'dated') return isResolvedDestination(value.destination) && durationFromDates(value.startDate,value.endDate) === value.durationDays && value.season === null;
  if (value.lifecycle === 'season-only') return isResolvedDestination(value.destination) && value.startDate === null && value.endDate === null && season(value.season);
  if (value.lifecycle === 'legacy') return value.startDate === null && value.endDate === null && value.season === null;
  return false;
}

function record(value, ownerId, template = false) {
  if (!value || !uuid(value.id) || value.ownerId !== ownerId || !validTitle(value.title) || value.title !== value.title.trim()
    || !Number.isSafeInteger(value.revision) || value.revision < 1 || !Array.isArray(value.items) || value.items.length > 200
    || template && !value.items.length) throw new RepositoryError('response', 'The saved record could not be read safely. Try refreshing.');
  const names = new Set(), ids = new Set();
  for (const item of value.items) {
    if (!item || !uuid(item.id) || ids.has(item.id) || typeof item.name !== 'string' || !item.name.trim() || item.name !== item.name.trim()
      || names.has(normalizeName(item.name)) || !CATEGORIES.includes(item.category) || !Number.isSafeInteger(item.quantity) || item.quantity < 1
      || !template && (typeof item.isPacked !== 'boolean' || !['generated','custom'].includes(item.source))) {
      throw new RepositoryError('response', 'The saved items could not be read safely. Try refreshing.');
    }
    names.add(normalizeName(item.name)); ids.add(item.id);
  }
  if (!template && (!trip(value) || value.generatedFor !== null && (typeof value.generatedFor !== 'object'
    || !Number.isSafeInteger(value.generatedFor.durationDays) || !settings(value.generatedFor)
    || value.generatedFor.dateProvenance === 'available' && (calendarDayNumber(value.generatedFor.startDate) === null || calendarDayNumber(value.generatedFor.endDate) === null)))) {
    throw new RepositoryError('response', 'The saved trip could not be read safely. Try refreshing.');
  }
  return structuredClone(value);
}

// One instance belongs to one verified account epoch. It has no storage adapter
// or cross-account retry mechanism. The database RPC remains authoritative.
export function createCloudRepository(controller) {
  const initial = controller.getSnapshot(), ownerId = initial.account?.id, epoch = initial.epoch;
  if (initial.status !== 'authenticated' || !ownerId) throw unavailable();
  const client = controller.getClient(), active = new Set();
  let closed = false, queue = Promise.resolve();
  function current() { return !closed && controller.isCurrent(epoch, ownerId); }
  const unsubscribe = controller.subscribe(() => {
    if (!current()) { closed = true; for (const signal of active) signal.abort(); }
  });
  async function execute(action, payload) {
    if (!current()) throw unavailable();
    const abort = new AbortController(); active.add(abort);
    try {
      const { data, error, status } = await client.rpc('packmate_api', { action, payload }).abortSignal(abort.signal);
      if (!current()) throw unavailable();
      if (error) {
        if (status === 401 || ['PGRST301','PGRST302','PGRST303'].includes(error.code)) {
          controller.expire(); throw unavailable();
        }
        if (error.code === '40001') throw new RepositoryError('conflict', 'The saved version changed. Keep your draft or reload explicitly.');
        if (error.code === '42501') throw new RepositoryError('unavailable', 'This record is unavailable to this account.');
        const limits = { 'List capacity reached': 'An account can save at most 15 lists.', 'Template capacity reached': 'An account can save at most 10 templates.', 'Item capacity reached': 'A list or template can contain at most 200 entries.' };
        if (error.code === 'P0001' && limits[error.message]) throw new RepositoryError('limit', limits[error.message]);
        throw new RepositoryError('unsaved', 'The operation was not confirmed. Your draft is unsaved; retry or reload explicitly.');
      }
      if (['lists','templates'].includes(action)) {
        if (!Array.isArray(data)) throw new RepositoryError('response', 'The saved collection could not be read safely.');
        return data.map(value => record(value, ownerId, action === 'templates'));
      }
      if (['delete_list','delete_template'].includes(action)) {
        if (data?.deleted !== true) throw new RepositoryError('response', 'Deletion was not confirmed.');
        return { deleted: true };
      }
      if (action === 'import_status') {
        if (typeof data?.imported !== 'boolean') throw new RepositoryError('response', 'Import status is unavailable.');
        return { imported: data.imported };
      }
      if (action === 'import_list') {
        if (typeof data?.alreadyImported !== 'boolean') throw new RepositoryError('response', 'Import was not confirmed.');
        return { alreadyImported: data.alreadyImported, list: data.list === null ? null : record(data.list, ownerId) };
      }
      return record(data, ownerId, ['get_template','save_template'].includes(action));
    } catch (error) {
      if (!current()) throw unavailable();
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('unsaved', 'The service could not confirm the operation. Your draft remains unsaved.');
    } finally { active.delete(abort); }
  }
  return {
    ownerId,
    read(action, payload = {}) {
      if (!['lists','templates','get_list','get_template','import_status'].includes(action)) return Promise.reject(new RepositoryError('request', 'Unsupported read.'));
      return execute(action, structuredClone(payload));
    },
    write(action, payload) {
      if (!['create_list','save_details','set_packed','add_item','remove_item','regenerate','delete_list','duplicate_list','save_template','delete_template','import_list'].includes(action)) return Promise.reject(new RepositoryError('request', 'Unsupported mutation.'));
      const copy = structuredClone(payload);
      const result = queue.then(() => execute(action, copy));
      queue = result.catch(() => {});
      return result;
    },
    dispose() { closed = true; unsubscribe(); for (const signal of active) signal.abort(); active.clear(); },
  };
}
