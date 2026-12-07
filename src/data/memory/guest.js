import {
  emptyState, replaceChecklist, updateFormInputs, validateCustom,
} from '../../domain/packing.js';

function freezeSnapshot(state) {
  return Object.freeze({
    ...state,
    formInputs: Object.freeze({ ...state.formInputs }),
    generatedFor: state.generatedFor ? Object.freeze({ ...state.generatedFor }) : null,
    items: Object.freeze(state.items.map(item => Object.freeze({ ...item }))),
  });
}

// Deliberately accepts neither a storage provider nor persisted initial data.
// Lifetime is owned by the React shell, so only a page reload creates a new store.
export function createGuestStore() {
  let state = freezeSnapshot(emptyState());
  const listeners = new Set();
  function commit(next) {
    state = freezeSnapshot(next);
    for (const listener of listeners) listener();
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setInputs(inputs) { commit(updateFormInputs(state, inputs)); },
    generate(inputs) { commit(replaceChecklist(state, inputs)); },
    addCustom(inputs) {
      if (!state.generatedFor) return { form: 'Generate a list before adding an item.' };
      const { errors, value } = validateCustom(inputs, state.items);
      if (Object.keys(errors).length) return errors;
      commit({ ...state, items: [...state.items, {
        ...value, id: crypto.randomUUID(), isPacked: false,
        source: 'custom', recommendationKey: null,
      }] });
      return {};
    },
    setPacked(id, isPacked) {
      if (typeof isPacked !== 'boolean') throw new TypeError('Packed state must be boolean.');
      if (!state.items.some(item => item.id === id)) return;
      commit({ ...state, items: state.items.map(item => item.id === id ? { ...item, isPacked } : item) });
    },
    remove(id) {
      const removed = state.items.find(item => item.id === id);
      if (removed) commit({ ...state, items: state.items.filter(item => item.id !== id) });
      return removed;
    },
  };
}
