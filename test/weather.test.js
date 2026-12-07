import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyForecast, effectiveWeather, formatTemperature, readTemperatureUnit, saveTemperatureUnit, weatherCategory } from '../src/domain/weather.js';
import { createForecast } from '../src/services/weather.js';
const destination = { id: 1, name: 'Paris', latitude: 48, longitude: 2, timezone: 'Europe/Paris' };
const trip = { destination, startDate: '2026-12-06', endDate: '2026-12-07' };
const now = Date.parse('2026-12-06T12:00:00Z');
const daily = values => ({ time: ['2026-12-06', '2026-12-07'], temperature_2m_mean: values });
const response = values => ({ timezone: 'Europe/Paris', daily_units: { temperature_2m_mean: '°C' }, daily: daily(values) });

for (const [average, expected] of [[9.99, 'Cold'], [10, 'Mild'], [24.99, 'Mild'], [25, 'Hot']]) test(`unrounded forecast category at ${average}`, () => {
  assert.equal(weatherCategory(average), expected);
  assert.equal(classifyForecast(daily([average, average]), trip.startDate, trip.endDate).category, expected);
});
test('complete daily means are averaged, without extremes or rounded category overrides', () => {
  assert.equal(classifyForecast(daily([5, 15]), trip.startDate, trip.endDate).category, 'Mild');
  assert.equal(classifyForecast(daily([20, 30]), trip.startDate, trip.endDate).category, 'Hot');
  assert.equal(formatTemperature(9.99), '10.0°C'); assert.equal(weatherCategory(9.99), 'Cold');
  assert.equal(formatTemperature(10, 'F'), '50.0°F'); assert.equal(formatTemperature(25, 'F'), '77.0°F');
});
test('missing, duplicate, invalid or non-finite required days prevent automatic classification', () => {
  for (const values of [[null, 10], [10, undefined], [NaN, 10], [10, Infinity], ['10', 10], [10]]) assert.equal(classifyForecast(daily(values), trip.startDate, trip.endDate), null);
  assert.equal(classifyForecast({ time: ['2026-12-06', '2026-12-06'], temperature_2m_mean: [10, 10] }, trip.startDate, trip.endDate), null);
  assert.equal(classifyForecast({ time: ['2026-12-06', '2026-12-08'], temperature_2m_mean: [10, 10] }, trip.startDate, trip.endDate), null);
  assert.equal(weatherCategory(Infinity), null);
});
test('manual category survives forecast changes and invalid fallback cannot generate', () => {
  assert.equal(effectiveWeather({ source: 'manual', category: 'Cold' }, { available: true, category: 'Hot' }), 'Cold');
  assert.equal(effectiveWeather({ source: 'manual', category: '' }, { available: true, category: 'Hot' }), null);
  assert.equal(effectiveWeather({ source: 'forecast' }, { available: false }), null);
  assert.equal(effectiveWeather({ source: 'invalid' }, { available: true, category: 'Hot' }), null);
});
test('unit preference writes only C/F and denied storage keeps session switching possible', () => {
  const stored = new Map(); const storage = () => ({ getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) });
  assert.equal(readTemperatureUnit(storage), 'C'); assert.equal(saveTemperatureUnit('F', storage), true);
  assert.equal(readTemperatureUnit(storage), 'F'); assert.deepEqual([...stored.values()], ['F']);
  assert.equal(saveTemperatureUnit('bad', storage), false);
  const denied = () => { throw new Error('blocked'); };
  assert.equal(readTemperatureUnit(denied), 'C'); assert.equal(saveTemperatureUnit('F', denied), false);
  assert.equal(formatTemperature(10, 'F'), '50.0°F');
});
test('forecast adapter checks horizon/coverage, bounded cache, expiry and failure fallback', async () => {
  let calls = 0, clock = now, fails = false;
  const forecast = createForecast({ now: () => clock, request: async url => {
    calls++; assert.equal(new URL(url).hostname, 'api.open-meteo.com');
    assert.equal(new URL(url).searchParams.get('temperature_unit'), 'celsius');
    if (fails) throw new Error('offline'); return response([20, 30]);
  } });
  const summary = await forecast(trip); assert.equal(summary.category, 'Hot');
  assert.deepEqual(summary.location, { latitude: 48, longitude: 2, timezone: 'Europe/Paris' });
  summary.category = 'changed';
  assert.equal((await forecast(trip)).category, 'Hot'); assert.equal(calls, 1);
  clock += 3600001; fails = true;
  assert.equal((await forecast(trip)).available, false); assert.equal(calls, 2);
  assert.equal((await forecast({ ...trip, endDate: '2027-01-04' })).available, false); assert.equal(calls, 2);
  assert.equal((await forecast({ ...trip, destination: null })).available, false);
  assert.equal((await createForecast({ now: () => now, request: async () => response([10, null]) })(trip)).available, false);
  assert.equal((await createForecast({ now: () => now, request: async () => ({ ...response([10, 10]), timezone: 'wrong' }) })(trip)).available, false);
});
