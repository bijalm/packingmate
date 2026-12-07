import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { WEATHER } from '../domain/packing.js';
import { effectiveWeather, formatTemperature, readTemperatureUnit, saveTemperatureUnit } from '../domain/weather.js';
import { getForecast } from '../services/weather.js';

export default function WeatherSelection({ destination, startDate, endDate, value, onChange, error, forecast = getForecast }) {
  const id = useId();
  const [unit, setUnit] = useState(readTemperatureUnit);
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const lastRefresh = useRef(0);
  const contextKey = JSON.stringify([destination, startDate, endDate]);
  const applyAutomatic = useEffectEvent(summary => {
    if (value?.source !== 'manual') onChange({ source: 'forecast', category: summary.available ? summary.category : null, forecast: summary.available ? summary : null });
  });
  useEffect(() => {
    const [currentDestination, currentStart, currentEnd] = JSON.parse(contextKey);
    const controller = new AbortController();
    const forceRefresh = refresh !== lastRefresh.current;
    lastRefresh.current = refresh;
    Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      // A prior city's automatic result cannot remain effective while a new
      // context loads. Manual selections are deliberately retained.
      applyAutomatic({ available: false });
      const summary = await forecast({ destination: currentDestination, startDate: currentStart, endDate: currentEnd }, { signal: controller.signal, refresh: forceRefresh });
      if (controller.signal.aborted) return;
      setResult({ key: contextKey, summary });
      applyAutomatic(summary);
    }).catch(() => {
      if (controller.signal.aborted) return;
      const summary = { available: false, reason: 'Forecast unavailable. Choose weather manually or retry.' };
      setResult({ key: contextKey, summary }); applyAutomatic(summary);
    });
    return () => controller.abort();
  }, [contextKey, refresh, forecast]);
  const summary = result?.key === contextKey ? result.summary : null;
  const category = effectiveWeather(value, summary);
  return <fieldset className="weather-settings"><legend>Expected weather</legend>
    <p role="status">{summary ? summary.available ? `Complete forecast: ${summary.category}, average ${formatTemperature(summary.averageC, unit)}.` : summary.reason : 'Retrieving forecast…'}</p>
    <div className="field"><label htmlFor={`${id}-unit`}>Temperature unit</label><select id={`${id}-unit`} value={unit} onChange={event => { setUnit(event.target.value); saveTemperatureUnit(event.target.value); }}><option value="C">Celsius (°C)</option><option value="F">Fahrenheit (°F)</option></select></div>
    <div className="field"><label htmlFor={`${id}-manual`}>Manual weather</label><select id={`${id}-manual`} value={value?.source === 'manual' ? value.category || '' : ''}
      aria-invalid={Boolean(error)} aria-describedby={`${id}-error`} onChange={event => onChange({ source: 'manual', category: event.target.value, forecast: null })}>
      <option value="">Choose manual weather</option>{WEATHER.map(weather => <option key={weather}>{weather}</option>)}
    </select><p id={`${id}-error`} className="field-error" hidden={!error}>{error}</p></div>
    <p>Using: <strong data-testid="effective-weather">{category || 'Choose weather before generating'}</strong>{value?.source === 'manual' ? ' (manual)' : ' (forecast)'}</p>
    <button type="button" disabled={!summary?.available} onClick={() => onChange({ source: 'forecast', category: summary.category, forecast: summary })}>Use forecast</button>{' '}
    <button type="button" onClick={() => { setResult(null); setRefresh(count => count + 1); }}>Refresh forecast</button>
    <small>Weather data: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0). Forecasts can change. Weather settings apply on explicit Save; only confirmed generation changes existing items.</small>
  </fieldset>;
}
