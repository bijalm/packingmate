import test from 'node:test';
import assert from 'node:assert/strict';
import { applyLaundry, validateLaundry } from '../src/domain/laundry.js';
import { generateRecommendations } from '../src/domain/recommendations.js';
import { generateItems, progress } from '../src/domain/packing.js';
const trip = { durationDays: 10, tripType: null, weather: 'Mild', laundry: { enabled: true, interval: 3 } };

for (const [days, interval, expected] of [[10, 3, 3], [1, 3, 1], [3, 3, 3], [4, 3, 3], [30, 7, 7], [10, 1, 1], [5, 20, 5]]) {
  test(`laundry clothing quantity ${days}/${interval} -> ${expected}`, () => {
    for (const weather of ['Hot', 'Mild', 'Cold']) {
      const input = { ...trip, durationDays: days, weather, laundry: { enabled: true, interval } };
      const baseline = generateItems(input, { optionalTripType: true });
      const result = generateRecommendations(input);
      for (const item of result) {
        if (['shirts', 'socks', 'underwear'].includes(item.recommendationKey)) assert.equal(item.quantity, expected);
        else assert.deepEqual(item, baseline.find(original => original.id === item.id));
      }
      assert.equal(result[0].name, weather === 'Hot' ? 'Lightweight shirts' : 'Shirts');
    }
  });
}
test('disabled laundry ignores missing/invalid interval; enabled precision/invalid values fail without mutation', () => {
  for (const interval of ['', 'text', '1.5', '1.0000000000000001', 0, -1, null]) {
    assert.ok(validateLaundry({ enabled: true, interval }).errors.interval);
    const baseline = generateItems({ ...trip, tripType: 'City' }); const snapshot = structuredClone(baseline);
    assert.throws(() => applyLaundry(baseline, 10, { enabled: true, interval }));
    assert.deepEqual(baseline, snapshot);
    assert.deepEqual(validateLaundry({ enabled: false, interval }).value, { enabled: false, interval: null });
  }
  assert.equal(generateRecommendations({ ...trip, laundry: { enabled: false } })[0].quantity, 10);
  assert.ok(validateLaundry({ enabled: 'true' }).errors.enabled);
});
test('template fixed quantities override reduced generated clothing, no sums or Hot alias', () => {
  const templateItems = [{ name: ' SHIRTS ', quantity: 5, category: 'Accessories' }, { name: 'Book', quantity: 2, category: 'Accessories' }];
  const result = generateRecommendations(trip, { templateItems });
  const shirts = result.filter(item => item.name.trim().toLowerCase() === 'shirts');
  assert.equal(shirts.length, 1); assert.equal(shirts[0].quantity, 5); assert.equal(shirts[0].category, 'Accessories');
  assert.ok(result.every(item => !item.isPacked));
  assert.equal(result.find(item => item.recommendationKey === 'socks').quantity, 3);
  const hot = generateRecommendations({ ...trip, weather: 'Hot' }, { templateItems });
  assert.equal(hot.find(item => item.name === 'Lightweight shirts').quantity, 3);
  assert.equal(hot.find(item => item.name === 'SHIRTS').quantity, 5);
  const before = structuredClone(result);
  const next = applyLaundry(result, 30, { enabled: true, interval: 1 });
  assert.equal(next.find(item => item.name === 'SHIRTS').quantity, 5);
  assert.equal(next.find(item => item.name === 'Book').quantity, 2);
  assert.deepEqual(result, before);
  assert.equal(progress([{ ...shirts[0], isPacked: true }, { isPacked: false }]), 50);
});
test('pure template merge rejects invalid/duplicate definitions and post-merge capacity overflow', () => {
  const item = { name: 'Book', quantity: 1, category: 'Accessories' };
  for (const templateItems of [[{ ...item, quantity: 0 }], [item, { ...item, name: ' BOOK ' }], Array.from({ length: 200 }, (_, index) => ({ ...item, name: `Extra ${index}` }))]) {
    assert.throws(() => generateRecommendations(trip, { templateItems }));
  }
});
