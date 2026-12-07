import { isResolvedDestination } from '../domain/dates.js';
import { ProviderError, requestJson } from './http.js';

export const CITY_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
export const cityLabel = city => [city.name, city.region, city.country].filter(Boolean).join(', ');

export function createCitySearch({ request = requestJson, now = Date.now } = {}) {
  const cache = new Map();
  return async function searchCities(query, { signal } = {}) {
    const term = typeof query === 'string' ? query.trim() : '';
    if ([...term].length < 3) return [];
    if ([...term].length > 100) throw new ProviderError('Use a city search of at most 100 characters.');
    signal?.throwIfAborted();
    const key = term.toLowerCase();
    const cached = cache.get(key);
    if (cached && now() - cached.at < 3600000) return structuredClone(cached.results);
    const url = new URL(CITY_ENDPOINT);
    url.search = new URLSearchParams({ name: term, count: '10', language: 'en', format: 'json' });
    const data = await request(url.href, { signal });
    signal?.throwIfAborted();
    if (!data || typeof data !== 'object' || data.error || (data.results !== undefined && !Array.isArray(data.results))) throw new ProviderError('City search returned invalid data. Please retry.');
    const results = (data.results ?? []).slice(0, 10).map(row => ({
      id: row?.id, name: row?.name, latitude: row?.latitude, longitude: row?.longitude,
      timezone: row?.timezone, region: typeof row?.admin1 === 'string' ? row.admin1 : null,
      country: typeof row?.country === 'string' ? row.country : '',
      countryCode: typeof row?.country_code === 'string' ? row.country_code : null,
    }));
    if (results.some(row => !isResolvedDestination(row) || !row.country.trim())) throw new ProviderError('City search returned incomplete locations. Please retry.');
    if (cache.size >= 20) cache.delete(cache.keys().next().value);
    cache.set(key, { at: now(), results: structuredClone(results) });
    return results;
  };
}
export const searchCities = createCitySearch();
