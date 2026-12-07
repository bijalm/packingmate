import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { calendarDayNumber, durationFromDates, dateAtDestination, isResolvedDestination } from '../src/domain/dates.js';
import { validateTripDetails } from '../src/domain/validation.js';
import { generateItems, validateTrip } from '../src/domain/packing.js';
import { seasonFor, tripLifecycle } from '../src/domain/seasons.js';

const city = { id: 'LA', name: 'Los Angeles', latitude: 34, longitude: -118, timezone: 'America/Los_Angeles' };
const now = new Date('2026-12-06T07:30:00Z'); // Dec 5 in LA; Dec 6 in Tokyo.
const details = { destination: city, startDate: '2026-12-05', endDate: '2026-12-07', tripType: null };
const fixture = JSON.parse(await readFile(new URL('./fixtures/v1/baseline.json', import.meta.url), 'utf8'));

test('inclusive calendar durations enforce 1/3/30 and reject 31/reversed/invalid dates', () => {
  for (const [start, end, expected] of [
    ['2026-06-10', '2026-06-10', 1], ['2026-06-10', '2026-06-12', 3],
    ['2026-06-01', '2026-06-30', 30], ['2026-06-01', '2026-07-01', null],
    ['2026-06-12', '2026-06-10', null], ['2028-02-28', '2028-03-01', 3],
    ['2027-02-28', '2027-03-01', 2], ['2026-03-07', '2026-03-09', 3],
    ['2026-10-31', '2026-11-02', 3],
  ]) assert.equal(durationFromDates(start, end), expected);
  for (const invalid of ['', '2026-02-29', '2028-02-30', '2026-13-01', '2026-04-31', '2026-1-01', '0000-01-01', '2026-01-01T00:00:00Z', null]) {
    assert.equal(calendarDayNumber(invalid), null, String(invalid));
  }
});

test('today is computed in destination time, independent of machine timezone', () => {
  assert.equal(dateAtDestination(city.timezone, now), '2026-12-05');
  assert.equal(dateAtDestination('Asia/Tokyo', now), '2026-12-06');
  assert.deepEqual(validateTripDetails(details, { now }).errors, {});
  assert.ok(validateTripDetails({ ...details, destination: { ...city, timezone: 'Asia/Tokyo' } }, { now }).errors.startDate);
  assert.ok(validateTripDetails(details, { now: new Date('2026-12-06T08:30:00Z') }).errors.startDate);
  assert.equal(dateAtDestination('not/a-zone', now), null);
  assert.equal(dateAtDestination(city.timezone, new Date('invalid')), null);
});

test('new trips require resolved metadata and valid dates, with no side effects', () => {
  const snapshot = structuredClone(details);
  for (const destination of [null, 'Los Angeles', {}, { ...city, latitude: 91 }, { ...city, longitude: -181 }, { ...city, timezone: '' }, { ...city, id: '' }, { ...city, name: '' }]) {
    assert.equal(isResolvedDestination(destination), false);
    assert.ok(validateTripDetails({ ...details, destination }, { now }).errors.destination);
  }
  assert.ok(validateTripDetails({ ...details, startDate: '' }, { now }).errors.startDate);
  assert.ok(validateTripDetails({ ...details, endDate: '' }, { now }).errors.endDate);
  assert.ok(validateTripDetails({ ...details, startDate: '2026-12-05', endDate: '2027-01-04' }, { now }).errors.endDate);
  assert.deepEqual(details, snapshot);
});

test('unchanged historical/legacy edits remain valid, but regeneration/copy require new context', () => {
  const legacy = { destination: null, startDate: null, endDate: null, durationDays: 5, tripType: 'Hiking' };
  assert.deepEqual(validateTripDetails(legacy, { operation: 'edit', previous: legacy, now }).errors, {});
  const historical = { ...details, startDate: '2026-01-01', endDate: '2026-01-03', durationDays: 3 };
  assert.deepEqual(validateTripDetails(historical, { operation: 'edit', previous: historical, now }).errors, {});
  for (const operation of ['create', 'regenerate', 'duplicate']) {
    assert.ok(validateTripDetails(legacy, { operation, previous: legacy, now }).errors.destination);
    assert.ok(validateTripDetails(historical, { operation, previous: historical, now }).errors.startDate);
  }
  const reused = validateTripDetails(details, { operation: 'regenerate', previous: historical, now });
  assert.deepEqual(reused.errors, {});
  assert.equal(reused.value.durationDays, 3);
  assert.ok(validateTripDetails({ ...historical, startDate: '2026-01-02' }, { operation: 'edit', previous: historical, now }).errors.startDate);
});

for (const durationDays of [1, 3, 30]) for (const weather of ['Hot', 'Mild', 'Cold']) for (const tripType of [null, 'Beach', 'City', 'Hiking', 'Business']) {
  test(`optional type exact contract: ${durationDays}/${weather}/${tripType ?? 'none'}`, () => {
    const reference = fixture.recommendations.find(row => row.inputs.durationDays === durationDays && row.inputs.weather === weather && row.inputs.tripType === (tripType ?? 'Beach'));
    const expected = tripType === null ? reference.items.filter(item => item.recommendationKey !== 'swimsuit') : reference.items;
    assert.deepEqual(generateItems({ durationDays, weather, tripType }, { optionalTripType: true }), expected);
  });
}

test('optional means omitted, not arbitrary/multiple values; guest still requires type', () => {
  for (const tripType of [null, undefined, '']) assert.deepEqual(validateTripDetails({ ...details, tripType }, { now }).errors, {});
  for (const tripType of [['Beach', 'City'], 'beach', 'Other', 0, false]) {
    assert.ok(validateTripDetails({ ...details, tripType }, { now }).errors.tripType);
    assert.ok(validateTrip({ durationDays: 3, weather: 'Hot', tripType }, { optionalTripType: true }).errors.tripType);
  }
  assert.ok(validateTrip({ durationDays: 3, weather: 'Hot', tripType: null }).errors.tripType);
});

for (let month = 1; month <= 12; month++) {
  const north = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Fall', 'Fall', 'Fall', 'Winter'][month - 1];
  const south = { Winter: 'Summer', Spring: 'Fall', Summer: 'Winter', Fall: 'Spring' }[north];
  test(`starting season: month ${month}, north/south/equator`, () => {
    const date = `2026-${String(month).padStart(2, '0')}-01`;
    assert.equal(seasonFor(date, 45), north);
    assert.equal(seasonFor(date, -45), south);
    assert.equal(seasonFor(date, 0), north);
  });
}

test('season and nullable-date lifecycle contracts distinguish legacy from completed', () => {
  assert.equal(seasonFor('2026-08-31', 45), 'Summer');
  assert.equal(seasonFor('2026-09-01', 45), 'Fall');
  assert.equal(seasonFor('2026-02-30', 45), null);
  assert.equal(seasonFor('2026-01-01', 91), null);
  assert.equal(tripLifecycle({}), 'legacy');
  assert.equal(tripLifecycle({ season: 'Summer' }), 'season-only');
  assert.equal(tripLifecycle({ startDate: '2026-08-31', endDate: '2026-09-02' }), 'dated');
  assert.equal(tripLifecycle({ startDate: '2026-08-31' }), 'invalid');
  assert.equal(tripLifecycle({ season: 'Wet' }), 'invalid');
});
