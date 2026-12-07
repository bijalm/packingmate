import { calendarDayNumber, dateAtDestination, durationFromDates, isResolvedDestination } from '../domain/dates.js';
import { classifyForecast } from '../domain/weather.js';
import { requestJson } from './http.js';

export const WEATHER_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
export function createForecast({ request = requestJson, now = Date.now } = {}) {
  const cache = new Map();
  return async function getForecast({ destination, startDate, endDate }, { signal, refresh = false } = {}) {
    const unavailable = reason => ({ available: false, reason });
    if (!isResolvedDestination(destination) || !durationFromDates(startDate, endDate)) return unavailable('Select a city and valid travel dates for a forecast.');
    const today = calendarDayNumber(dateAtDestination(destination.timezone, new Date(now())));
    const start = calendarDayNumber(startDate), end = calendarDayNumber(endDate);
    if (today === null || start < today || end > today + 15) return unavailable('The trip is not fully within available forecast coverage (up to 16 days). Choose weather manually.');
    signal?.throwIfAborted();
    const key = JSON.stringify([destination.latitude, destination.longitude, destination.timezone, startDate, endDate]);
    const cached = cache.get(key);
    if (!refresh && cached && now() - cached.at < 3600000) return structuredClone(cached.value);
    const url = new URL(WEATHER_ENDPOINT);
    url.search = new URLSearchParams({ latitude: String(destination.latitude), longitude: String(destination.longitude), timezone: destination.timezone, daily: 'temperature_2m_mean', temperature_unit: 'celsius', forecast_days: '16' });
    try {
      const data = await request(url.href, { signal });
      signal?.throwIfAborted();
      const summary = !data?.error && data?.timezone === destination.timezone && data?.daily_units?.temperature_2m_mean === '°C'
        ? classifyForecast(data.daily, startDate, endDate) : null;
      if (!summary) return unavailable('The forecast does not cover every trip day with valid temperatures. Choose weather manually.');
      const value = { available: true, ...summary, fetchedAt: new Date(now()).toISOString(), provider: 'Open-Meteo',
        location: { latitude: destination.latitude, longitude: destination.longitude, timezone: destination.timezone } };
      if (cache.size >= 20) cache.delete(cache.keys().next().value);
      cache.set(key, { at: now(), value: structuredClone(value) });
      return value;
    } catch {
      if (signal?.aborted) throw new DOMException('Canceled', 'AbortError');
      return unavailable(cached ? 'The cached forecast is expired or could not be refreshed. Choose weather manually.' : 'Forecast unavailable. Choose weather manually or retry.');
    }
  };
}
export const getForecast = createForecast();
