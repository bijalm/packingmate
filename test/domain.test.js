import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, TRIP_TYPES, WEATHER, generateItems, validateTrip, validateCustom, progress, emptyState, replaceChecklist, updateFormInputs } from '../public/domain.js';

const trip = { durationDays: 3, tripType: 'Beach', weather: 'Mild' };
const base = ['Shirts', 'Socks (pairs)', 'Underwear (sets)', 'Toothbrush', 'Toothpaste', 'Travel documents', 'Phone charger'];
const additions = { Beach: ['Swimsuit'], City: ['Comfortable walking shoes'], Hiking: ['Hiking shoes', 'Reusable water bottle'], Business: ['Formal outfit'] };
const weather = { Hot: ['Sunscreen'], Mild: ['Light jacket'], Cold: ['Warm coat', 'Gloves (pair)'] };

for (const durationDays of [1, 3, 30]) for (const tripType of TRIP_TYPES) for (const forecast of WEATHER) {
  test(`exact recommendations: ${durationDays} days / ${tripType} / ${forecast}`, () => {
    const items = generateItems({ durationDays, tripType, weather: forecast });
    const expected = [...base.map(name => name === 'Shirts' && forecast === 'Hot' ? 'Lightweight shirts' : name), ...additions[tripType], ...weather[forecast]];
    assert.deepEqual(items.map(item => item.name).sort(), expected.sort());
    assert.equal(new Set(items.map(item => item.name.toLowerCase())).size, items.length);
    assert.equal(new Set(items.map(item => item.id)).size, items.length);
    for (const item of items) {
      assert.equal(item.quantity, ['shirts', 'socks', 'underwear'].includes(item.recommendationKey) ? durationDays : 1);
      assert.equal(item.isPacked, false);
      assert.equal(item.source, 'generated');
      assert.ok(CATEGORIES.includes(item.category));
    }
  });
}

test('recommendations use specified categories and a stable shirts key', () => {
  const categories = { Shirts: 'Clothing', 'Lightweight shirts': 'Clothing', 'Socks (pairs)': 'Clothing', 'Underwear (sets)': 'Clothing', Toothbrush: 'Toiletries', Toothpaste: 'Toiletries', 'Travel documents': 'Documents', 'Phone charger': 'Accessories', Swimsuit: 'Clothing', 'Comfortable walking shoes': 'Footwear', 'Hiking shoes': 'Footwear', 'Reusable water bottle': 'Accessories', 'Formal outfit': 'Clothing', Sunscreen: 'Toiletries', 'Light jacket': 'Clothing', 'Warm coat': 'Clothing', 'Gloves (pair)': 'Clothing' };
  for (const tripType of TRIP_TYPES) for (const forecast of WEATHER) {
    const items = generateItems({ ...trip, tripType, weather: forecast });
    for (const item of items) assert.equal(item.category, categories[item.name]);
    assert.equal(items[0].recommendationKey, 'shirts');
  }
});

for (const durationDays of ['', '   ', 'abc', '1.5', 0, -1, 31, NaN, Infinity, null, undefined, true, [], {}]) {
  test(`reject invalid duration ${String(durationDays)}`, () => {
    assert.ok(validateTrip({ ...trip, durationDays }).errors.durationDays);
    assert.throws(() => generateItems({ ...trip, durationDays }), /Invalid trip/);
  });
}
test('accept boundaries and trim surrounding whitespace', () => {
  for (const value of [' 1 ', '30', 1, 30]) assert.deepEqual(validateTrip({ ...trip, durationDays: value }).errors, {});
  assert.equal(validateTrip({ ...trip, durationDays: ' 3 ' }).value.durationDays, 3);
});
test('reject fractional strings even when floating-point conversion rounds them to integers', () => {
  for (const value of ['1.0000000000000001', '0.99999999999999999', '30.000000000000000001', '10000000000000001e-16']) {
    assert.ok(validateTrip({ ...trip, durationDays: value }).errors.durationDays, value);
    assert.ok(validateCustom({ name: 'Book', category: 'Accessories', quantity: value }, []).errors.quantity, value);
  }
  // Preserve acceptance of exact integral values rather than rounding fractions.
  for (const value of ['1.0', '10e-1', '0.1e1', ' 3 ']) {
    assert.deepEqual(validateTrip({ ...trip, durationDays: value }).errors, {}, value);
  }
});
test('require recognized trip and weather selections', () => {
  for (const value of ['', null, undefined, 'Other', 'beach']) assert.ok(validateTrip({ ...trip, tripType: value }).errors.tripType);
  for (const value of ['', null, undefined, 'Rainy', 'hot']) assert.ok(validateTrip({ ...trip, weather: value }).errors.weather);
});

const custom = { name: '  A good book  ', category: 'Accessories', quantity: '2' };
test('custom items trim names and normalize quantity', () => {
  assert.deepEqual(validateCustom(custom, []).value, { name: 'A good book', category: 'Accessories', quantity: 2 });
  assert.deepEqual(validateCustom(custom, []).errors, {});
});
test('reject blank and duplicate names regardless of category or letter case', () => {
  for (const name of ['', '  ', '\t\n']) assert.ok(validateCustom({ ...custom, name }, []).errors.name);
  const items = generateItems(trip);
  for (const name of [' shirts ', 'SHIRTS', 'ShIrTs']) assert.ok(validateCustom({ ...custom, name }, items).errors.name);
  assert.ok(validateCustom({ ...custom, name: 'book' }, [{ name: ' BOOK ' }]).errors.name);
});
test('custom category and positive whole-number quantity are required', () => {
  for (const category of ['', 'Other', null]) assert.ok(validateCustom({ ...custom, category }, []).errors.category);
  for (const quantity of ['', '  ', 'abc', 0, -1, 1.5, Infinity, true, null]) assert.ok(validateCustom({ ...custom, quantity }, []).errors.quantity);
  for (const quantity of ['1', ' 12 ', 50]) assert.deepEqual(validateCustom({ ...custom, quantity }, []).errors, {});
});
test('progress uses entries, rounds half up, and recalculates after list changes', () => {
  assert.equal(progress([]), 0);
  const items = [{ quantity: 30, isPacked: true }, { quantity: 1, isPacked: false }, { quantity: 1, isPacked: false }];
  assert.equal(progress(items), 33);
  items[1].isPacked = true;
  assert.equal(progress(items), 67);
  items.push({ quantity: 1, isPacked: false });
  assert.equal(progress(items), 50);
  assert.equal(progress(items.slice(0, 2)), 100);
  items[0].isPacked = false;
  assert.equal(progress(items), 25);
  assert.equal(progress(Array.from({ length: 8 }, (_, i) => ({ isPacked: i === 0 }))), 13);
});
test('regeneration discards edits and packed states without mutating original', () => {
  const state = replaceChecklist(emptyState(), trip);
  state.items.shift();
  state.items[0].isPacked = true;
  state.items.push({ id: 'custom', name: 'Book', quantity: 1, category: 'Accessories', isPacked: true, source: 'custom', recommendationKey: null });
  const snapshot = structuredClone(state);
  const next = replaceChecklist(state, { durationDays: 5, tripType: 'Hiking', weather: 'Cold' });
  assert.deepEqual(state, snapshot);
  assert.ok(!next.items.some(item => item.source === 'custom'));
  assert.equal(next.items[0].name, 'Shirts');
  assert.equal(next.items[0].quantity, 5);
  assert.equal(progress(next.items), 0);
  assert.deepEqual(next.generatedFor, next.formInputs);
  assert.throws(() => replaceChecklist(state, { ...trip, durationDays: 0 }));
  assert.deepEqual(state, snapshot);
});
test('valid form edits persist separately, invalid drafts retain last valid value', () => {
  const state = replaceChecklist(emptyState(), trip);
  const updated = updateFormInputs(state, { durationDays: ' 7 ', tripType: 'Hiking', weather: 'Cold' });
  assert.deepEqual(updated.formInputs, { durationDays: 7, tripType: 'Hiking', weather: 'Cold' });
  assert.deepEqual(updated.generatedFor, trip);
  assert.deepEqual(updated.items, state.items);
  assert.deepEqual(updateFormInputs(updated, { durationDays: '', tripType: '', weather: 'Rainy' }), updated);
});
