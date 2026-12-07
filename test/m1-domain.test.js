import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  emptyState, generateItems, materializeRecommendations, positiveInteger,
  progress, validateTrip, validateCustom,
} from '../src/domain/packing.js';
import { createGuestStore } from '../src/data/memory/guest.js';

const fixture = JSON.parse(await readFile(new URL('./fixtures/v1/baseline.json', import.meta.url), 'utf8'));
const trip = { durationDays: 3, tripType: 'Beach', weather: 'Hot' };
for (const row of fixture.recommendations) {
  test(`M1 frozen exact output: ${Object.values(row.inputs).join('/')}`, () => {
    assert.deepEqual(generateItems(row.inputs), row.items);
  });
}

test('true rule collision keeps the first category/quantity, without summing', () => {
  const items = materializeRecommendations([
    ['first', ' Shirts ', 'Clothing', 3],
    ['overlap', 'sHiRtS', 'Accessories', 8],
    ['toothbrush', 'Toothbrush', 'Toiletries'],
  ]);
  assert.equal(items.length, 2);
  assert.deepEqual(items[0], { id: 'generated-first', name: 'Shirts', category: 'Clothing', quantity: 3, isPacked: false, source: 'generated', recommendationKey: 'first' });
  assert.equal(items[1].quantity, 1);
});

test('new domain preserves precision validation, duplicate normalization and rounding', () => {
  for (const input of ['1.0000000000000001', '10000000000000001e-16', '0', '-1', '1.5', '', null, true]) {
    assert.equal(positiveInteger(input), null);
  }
  for (const durationDays of [1, 30, ' 3 ']) assert.deepEqual(validateTrip({ ...trip, durationDays }).errors, {});
  assert.ok(validateTrip({ ...trip, durationDays: 31 }).errors.durationDays);
  assert.ok(validateTrip({ ...trip, tripType: '' }).errors.tripType);
  assert.ok(validateCustom({ name: ' LIGHTWEIGHT SHIRTS ', quantity: 1, category: 'Accessories' }, generateItems(trip)).errors.name);
  assert.equal(progress([{ isPacked: true, quantity: 20 }, { isPacked: false }, { isPacked: false }]), 33);
  assert.equal(progress(Array.from({ length: 8 }, (_, index) => ({ isPacked: index === 0 }))), 13);
});

test('guest lifetime is memory-only, independent and protected from snapshot mutation', () => {
  const store = createGuestStore();
  assert.deepEqual(store.getSnapshot(), emptyState());
  store.generate(trip);
  const first = store.getSnapshot();
  assert.throws(() => { first.items[0].quantity = 99; }, TypeError);
  assert.deepEqual(createGuestStore().getSnapshot(), emptyState());
  store.setPacked(first.items[0].id, true);
  assert.equal(first.items[0].isPacked, false);
  assert.equal(store.getSnapshot().items[0].isPacked, true);
});

test('guest edits, removal, generated marker and replacement retain baseline safeguards', () => {
  const store = createGuestStore();
  assert.ok(store.addCustom({ name: 'Book', quantity: 1, category: 'Accessories' }).form);
  store.generate(trip);
  store.setInputs({ ...trip, durationDays: 7 });
  assert.equal(store.getSnapshot().generatedFor.durationDays, 3);
  assert.equal(store.getSnapshot().formInputs.durationDays, 7);
  assert.deepEqual(store.addCustom({ name: ' <Book> ', quantity: 2, category: 'Accessories' }), {});
  assert.ok(store.getSnapshot().items.some(item => item.name === '<Book>'));
  const snapshot = store.getSnapshot();
  assert.ok(store.addCustom({ name: '<BOOK>', quantity: 1, category: 'Documents' }).name);
  assert.equal(store.getSnapshot(), snapshot);
  assert.throws(() => store.generate({ ...trip, durationDays: 0 }));
  assert.equal(store.getSnapshot(), snapshot);
  for (const item of snapshot.items) store.remove(item.id);
  assert.equal(progress(store.getSnapshot().items), 0);
  assert.ok(store.getSnapshot().generatedFor);
  assert.deepEqual(store.addCustom({ name: 'Book', quantity: 1, category: 'Accessories' }), {});
  store.generate(trip);
  assert.ok(store.getSnapshot().items.every(item => !item.isPacked && item.source === 'generated'));
});

test('guest subscriptions publish changes and unsubscribe cleanly', () => {
  const store = createGuestStore();
  let count = 0;
  const unsubscribe = store.subscribe(() => count++);
  store.generate(trip);
  assert.equal(count, 1);
  unsubscribe();
  store.generate(trip);
  assert.equal(count, 1);
});
