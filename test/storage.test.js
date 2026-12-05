import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, replaceChecklist, progress, updateFormInputs } from '../public/domain.js';
import { STORAGE_KEY, isValidState, loadState, saveState } from '../public/storage.js';

function memory() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}
const trip = { durationDays: 5, tripType: 'Hiking', weather: 'Cold' };
test('missing state restores initial blank state', () => {
  assert.deepEqual(loadState(() => memory()), { state: emptyState(), unavailable: false });
});
test('restore custom items, removals, packing and separate form values', () => {
  const storage = memory();
  let state = replaceChecklist(emptyState(), trip);
  state.items.shift();
  state.items[0].isPacked = true;
  state.items.push({ id: 'custom-1', name: '<Book>', category: 'Accessories', quantity: 2, isPacked: false, source: 'custom', recommendationKey: null });
  state = updateFormInputs(state, { ...trip, tripType: 'Beach' });
  assert.equal(saveState(() => storage, state), true);
  const loaded = loadState(() => storage);
  assert.deepEqual(loaded.state, state);
  assert.equal(progress(loaded.state.items), progress(state.items));
  assert.equal(loaded.state.formInputs.tripType, 'Beach');
  assert.equal(loaded.state.generatedFor.tripType, 'Hiking');
});
test('empty generated list retains generation marker', () => {
  const state = replaceChecklist(emptyState(), trip);
  state.items = [];
  assert.equal(isValidState(state), true);
  assert.deepEqual(state.generatedFor, trip);
});
test('independent storage profiles never share saved packing state', () => {
  const first = memory();
  const second = memory();
  const state = replaceChecklist(emptyState(), trip);
  state.items[0].isPacked = true;
  saveState(() => first, state);
  assert.deepEqual(loadState(() => second).state, emptyState());
  saveState(() => second, replaceChecklist(emptyState(), { ...trip, weather: 'Hot' }));
  assert.deepEqual(loadState(() => first).state, state);
});
test('malformed and unsupported saved data is ignored without a crash', () => {
  for (const value of ['{', 'null', '[]', '{}', JSON.stringify({ ...emptyState(), schemaVersion: 2 })]) {
    const storage = memory();
    storage.setItem(STORAGE_KEY, value);
    assert.deepEqual(loadState(() => storage).state, emptyState());
  }
});
test('reject invalid persisted fields, duplicates and item metadata', () => {
  const valid = replaceChecklist(emptyState(), trip);
  const mutations = [
    s => { s.formInputs.durationDays = '5'; }, s => { s.formInputs.tripType = 'Other'; }, s => { s.formInputs.weather = 'Rainy'; },
    s => { s.generatedFor = null; }, s => { s.generatedFor.durationDays = 31; }, s => { s.items[0].quantity = 0; },
    s => { s.items[0].isPacked = 'yes'; }, s => { s.items[0].category = 'Other'; }, s => { s.items[0].source = 'external'; },
    s => { s.items[0].recommendationKey = null; }, s => { s.items[0].name = ' '; }, s => { s.items[0].id = ''; },
    s => { s.items[1].name = s.items[0].name.toUpperCase(); }, s => { s.items[1].id = s.items[0].id; }, s => { s.items[0] = null; },
  ];
  for (const mutate of mutations) {
    const state = structuredClone(valid);
    mutate(state);
    assert.equal(isValidState(state), false);
  }
});
test('storage access and quota failures allow in-memory operation', () => {
  const fail = () => { throw new Error('Access denied'); };
  assert.deepEqual(loadState(fail), { state: emptyState(), unavailable: true });
  assert.equal(saveState(fail, emptyState()), false);
  assert.equal(saveState(() => ({ setItem: fail }), emptyState()), false);
  assert.equal(loadState(() => ({ getItem: fail })).unavailable, true);
  const state = replaceChecklist(emptyState(), trip);
  state.items[0].isPacked = true;
  assert.ok(progress(state.items) > 0);
});
