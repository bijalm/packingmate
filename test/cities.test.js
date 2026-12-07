import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitySearch, cityLabel, CITY_ENDPOINT } from '../src/services/cities.js';
import { requestJson } from '../src/services/http.js';

const row = { id: 1, name: 'São Paulo', admin1: 'São Paulo', country: 'Brazil', country_code: 'BR', latitude: -23, longitude: -46, timezone: 'America/Sao_Paulo' };

test('city adapter bounds/encodes queries, disambiguates metadata and caches without shared mutations', async () => {
  let calls = 0, clock = 0;
  const search = createCitySearch({ now: () => clock, request: async url => {
    calls++; const parsed = new URL(url);
    assert.equal(parsed.origin + parsed.pathname, CITY_ENDPOINT);
    assert.equal(parsed.searchParams.get('name'), 'São Paulo & Brazil');
    return { results: [row, { ...row, id: 2, admin1: undefined }] };
  } });
  assert.deepEqual(await search('ab'), []);
  const results = await search('  São Paulo & Brazil ');
  assert.equal(cityLabel(results[0]), 'São Paulo, São Paulo, Brazil');
  assert.equal(cityLabel(results[1]), 'São Paulo, Brazil');
  results[0].name = 'changed';
  assert.equal((await search('São Paulo & Brazil'))[0].name, 'São Paulo');
  assert.equal(calls, 1);
  clock = 3600001; await search('São Paulo & Brazil'); assert.equal(calls, 2);
  await assert.rejects(search('x'.repeat(101)));
});

test('city adapter distinguishes empty results from malformed/unresolved provider metadata', async () => {
  assert.deepEqual(await createCitySearch({ request: async () => ({}) })('Paris'), []);
  for (const data of [null, { error: true }, { results: 'bad' }, { results: [null] }, { results: [{ ...row, timezone: '' }] }, { results: [{ ...row, country: undefined }] }]) {
    await assert.rejects(createCitySearch({ request: async () => data })('Paris'));
  }
});

test('HTTP adapter has bounded retry, no credentials, rate-limit handling and JSON validation', async () => {
  let calls = 0, delays = 0;
  const result = await requestJson(CITY_ENDPOINT, { fetchImpl: async (_url, options) => {
    assert.equal(options.credentials, 'omit'); calls++;
    return new Response(calls === 1 ? '' : '{}', { status: calls === 1 ? 503 : 200 });
  }, delay: async () => { delays++; } });
  assert.deepEqual(result, {}); assert.equal(calls, 2); assert.equal(delays, 1);
  calls = 0;
  await assert.rejects(requestJson(CITY_ENDPOINT, { fetchImpl: async () => { calls++; return new Response('', { status: 429, headers: { 'Retry-After': '999999' } }); } }), error => error.retryAfterMs === 30000);
  assert.equal(calls, 1);
  await assert.rejects(requestJson(CITY_ENDPOINT, { fetchImpl: async () => new Response('bad json') }), /invalid data/);
  calls = 0;
  await assert.rejects(requestJson(CITY_ENDPOINT, { fetchImpl: async () => { calls++; throw new Error('offline'); }, delay: async () => {} }), /could not be reached/);
  assert.equal(calls, 2);
});

test('HTTP timeout and parent cancellation abort requests; cancellation is not retried', async () => {
  let calls = 0;
  const hanging = async (_url, { signal }) => new Promise((_resolve, reject) => {
    calls++; signal.addEventListener('abort', () => reject(new DOMException('Canceled', 'AbortError')), { once: true });
  });
  await assert.rejects(requestJson(CITY_ENDPOINT, { fetchImpl: hanging, timeoutMs: 5, delay: async () => {} }), /could not be reached/);
  assert.equal(calls, 2);
  const controller = new AbortController(); calls = 0;
  const pending = requestJson(CITY_ENDPOINT, { fetchImpl: hanging, signal: controller.signal }); controller.abort();
  await assert.rejects(pending, { name: 'AbortError' }); assert.equal(calls, 1);
});
