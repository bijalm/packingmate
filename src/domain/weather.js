import { calendarDayNumber, durationFromDates } from './dates.js';
import { WEATHER } from './packing.js';

export function weatherCategory(averageC) {
  return Number.isFinite(averageC) ? averageC < 10 ? 'Cold' : averageC < 25 ? 'Mild' : 'Hot' : null;
}

export function classifyForecast(daily, startDate, endDate) {
  const duration = durationFromDates(startDate, endDate);
  if (!duration || !Array.isArray(daily?.time) || !Array.isArray(daily?.temperature_2m_mean)
    || daily.time.length !== daily.temperature_2m_mean.length) return null;
  const values = new Map();
  for (let index = 0; index < daily.time.length; index++) {
    const day = calendarDayNumber(daily.time[index]);
    if (day === null || values.has(day)) return null;
    values.set(day, daily.temperature_2m_mean[index]);
  }
  const start = calendarDayNumber(startDate);
  let sum = 0;
  for (let offset = 0; offset < duration; offset++) {
    const value = values.get(start + offset);
    if (!Number.isFinite(value)) return null;
    sum += value;
  }
  const averageC = sum / duration;
  if (!Number.isFinite(averageC)) return null;
  return { averageC, category: weatherCategory(averageC), coverageStart: startDate, coverageEnd: endDate };
}

export const TEMPERATURE_UNIT_KEY = 'packmate.temperature-unit';
export function readTemperatureUnit(storage = () => window.localStorage) {
  try { return storage().getItem(TEMPERATURE_UNIT_KEY) === 'F' ? 'F' : 'C'; }
  catch { return 'C'; }
}
export function saveTemperatureUnit(unit, storage = () => window.localStorage) {
  if (!['C', 'F'].includes(unit)) return false;
  try { storage().setItem(TEMPERATURE_UNIT_KEY, unit); return true; }
  catch { return false; }
}
export function formatTemperature(celsius, unit = 'C') {
  return Number.isFinite(celsius) ? `${(unit === 'F' ? celsius * 9 / 5 + 32 : celsius).toFixed(1)}°${unit === 'F' ? 'F' : 'C'}` : 'Unavailable';
}
export function effectiveWeather(selection, forecast) {
  if (selection?.source === 'manual') return WEATHER.includes(selection.category) ? selection.category : null;
  return selection?.source === 'forecast' && forecast?.available && WEATHER.includes(forecast.category) ? forecast.category : null;
}
