import { normalizeName, validateCustom } from '../domain/packing.js';
import { RepositoryError, validTitle } from './repository.js';

export function detailsFromList(list) {
  return { title: list.title, details: {
    destination: list.destination, startDate: list.startDate, endDate: list.endDate, durationDays: list.durationDays,
    tripType: list.tripInputs.tripType, weather: list.tripInputs.weather, laundry: list.tripInputs.laundry,
  } };
}
const clone = structuredClone;
const equal = (first, second) => JSON.stringify(first) === JSON.stringify(second);

// Optimistic checklist operations and editable trip details have separate
// payloads. Pending operations are replayed only on acknowledged own writes.
export function createListEditor({ repository, controller, list, confirm = message => window.confirm(message) }) {
  let saved = clone(list), form = clone(detailsFromList(list)), operations = [], error = null, saving = false;
  let queue = Promise.resolve(), snapshot, version = 0, disposed = false;
  const listeners = new Set();
  function projected() {
    let items = clone(saved.items);
    for (const operation of operations) {
      if (operation.action === 'set_packed') items = items.map(item => item.id === operation.itemId ? { ...item, isPacked: operation.isPacked } : item);
      if (operation.action === 'remove_item') items = items.filter(item => item.id !== operation.itemId);
      if (operation.action === 'add_item') items.push(clone(operation.item));
    }
    return items;
  }
  function publish() {
    const detailsDirty = !equal(form, detailsFromList(saved));
    snapshot = { saved: clone(saved), form: clone(form), items: projected(), detailsDirty,
      status: saving ? 'saving' : error || operations.length || detailsDirty ? 'unsaved' : 'saved', error,
      pending: operations.length };
    if (!disposed) {
      controller?.setDraft({ kind: 'list', listId: saved.id, saved: clone(saved), form: clone(form), operations: clone(operations) }, Boolean(detailsDirty || operations.length || error));
      for (const listener of listeners) listener();
    }
  }
  function schedule(work) {
    if (error) return Promise.resolve(false);
    const result = queue.then(async () => {
      if (disposed) return false;
      if (error) return false; // Do not automatically replay failed/conflicted work.
      saving = true; publish();
      try { await work(); return true; }
      catch (failure) { error = { kind: failure.kind || 'unsaved', message: failure.message }; return false; }
      finally { saving = false; publish(); }
    });
    queue = result.catch(() => {});
    return result;
  }
  async function send(operation) {
    const payload = { id: saved.id, revision: saved.revision };
    if (operation.action === 'regenerate') {
      payload.details = operation.form.details; payload.confirmed = true;
    } else if (operation.action === 'save_details') {
      payload.title = operation.form.title.trim(); payload.details = operation.form.details;
    } else if (operation.action === 'add_item') payload.item = { name: operation.item.name, category: operation.item.category, quantity: operation.item.quantity };
    else { payload.itemId = operation.itemId; if (operation.action === 'set_packed') payload.isPacked = operation.isPacked; }
    const next = await repository.write(operation.action, payload);
    if (operation.action === 'add_item') {
      const actual = next.items.find(item => normalizeName(item.name) === normalizeName(operation.item.name));
      if (!actual) throw new RepositoryError('response', 'The added item was not confirmed.');
      for (const pending of operations) if (pending.itemId === operation.item.id) pending.itemId = actual.id;
    }
    saved = next;
    if (operation.action === 'save_details' && equal(form, operation.form)) form = clone(detailsFromList(saved));
    if (operation.action === 'regenerate' && equal(form, operation.originalForm || operation.form)) form = { ...clone(detailsFromList(saved)), title: (operation.originalForm || operation.form).title };
    operations = operations.filter(value => value !== operation);
  }
  publish();
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    editForm(next) { if (equal(form, next)) return; form = clone(next); version++; publish(); },
    setPacked(itemId, isPacked) {
      if (typeof isPacked !== 'boolean' || !projected().some(item => item.id === itemId)) return Promise.resolve(false);
      const operation = { action: 'set_packed', itemId, isPacked };
      operations.push(operation); version++; publish(); return schedule(() => send(operation));
    },
    removeItem(itemId) {
      if (!projected().some(item => item.id === itemId)) return Promise.resolve(false);
      const operation = { action: 'remove_item', itemId };
      operations.push(operation); version++; publish(); return schedule(() => send(operation));
    },
    addItem(input) {
      const items = projected(), { errors, value } = validateCustom(input, items);
      if (items.length >= 200) errors.form = 'A list can contain at most 200 entries.';
      if (Object.keys(errors).length) return { errors, result: Promise.resolve(false) };
      const operation = { action: 'add_item', item: { ...value, id: crypto.randomUUID(), source: 'custom', recommendationKey: null, isPacked: false } };
      operations.push(operation); version++; publish();
      return { errors: {}, result: schedule(() => send(operation)) };
    },
    saveDetails() {
      if (!validTitle(form.title)) return Promise.resolve(false);
      const operation = { action: 'save_details', form: clone(form) };
      operations.push(operation); version++; publish();
      return schedule(() => send(operation));
    },
    async regenerate(preparedForm = null) {
      await queue;
      if (error || operations.length || !confirm('Replace this checklist? Custom items, removals, template contributions and packed states will be discarded.')) return false;
      const operation = { action: 'regenerate', form: clone(preparedForm || form), originalForm: clone(form) };
      operations.push(operation); version++; publish();
      return schedule(() => send(operation));
    },
    whenIdle: () => queue,
    async retry() {
      await queue;
      if (!error || saving) return Promise.resolve(false);
      error = null; publish();
      return schedule(async () => { while (operations.length) await send(operations[0]); });
    },
    async reload() {
      await queue;
      if ((snapshot.detailsDirty || operations.length || error) && !confirm('Reloading discards unsaved details and checklist edits. Continue?')) return false;
      const expectedVersion = version;
      try {
        const next = await repository.read('get_list', { id: saved.id });
        if (disposed || version !== expectedVersion) return false;
        saved = next; form = clone(detailsFromList(next)); operations = []; error = null; publish(); return true;
      } catch (failure) { error = { kind: failure.kind || 'unsaved', message: failure.message }; publish(); return false; }
    },
    restore(draft) {
      if (draft?.kind !== 'list' || draft.listId !== saved.id || draft.saved?.ownerId !== repository.ownerId || draft.saved?.id !== saved.id) return false;
      saved = clone(draft.saved); form = clone(draft.form); operations = clone(draft.operations);
      error = operations.length ? { kind: 'unsaved', message: 'Recovered pending saves. Retry or reload explicitly.' } : null;
      publish(); return true;
    },
    dispose() { disposed = true; listeners.clear(); },
  };
}
