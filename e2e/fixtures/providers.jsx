// Test-only development entry. Never included in the production build.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import CitySearch from '../../src/components/CitySearch.jsx';
import WeatherSelection from '../../src/components/WeatherSelection.jsx';
import '../../src/styles/main.css';
function Harness() {
  const [city, setCity] = useState(null);
  const [weather, setWeather] = useState({ source: 'forecast', category: null });
  const weatherTest = new URLSearchParams(location.search).has('weather');
  const start = new Date().toISOString().slice(0, 10);
  const next = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return <main className="shell panel"><h1>Provider component tests</h1><CitySearch value={city} onChange={setCity} />
    <p data-testid="selected-city">{city ? `${city.id} / ${city.timezone}` : 'No resolved destination'}</p>
    {weatherTest && <WeatherSelection destination={city} startDate={start} endDate={next} value={weather} onChange={setWeather} />}</main>;
}
createRoot(document.getElementById('root')).render(<Harness />);
