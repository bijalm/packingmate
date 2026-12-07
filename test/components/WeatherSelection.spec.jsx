import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useState } from 'react';
import WeatherSelection from '../../src/components/WeatherSelection.jsx';
const city = { id: 1, name: 'Paris', latitude: 48, longitude: 2, timezone: 'Europe/Paris' };
const hot = { available: true, category: 'Hot', averageC: 25 };
function Harness({ forecast, endDate = '2026-12-07', destination = city }) {
  const [weather, setWeather] = useState({ source: 'forecast', category: null });
  return <WeatherSelection destination={destination} startDate="2026-12-06" endDate={endDate} value={weather} onChange={setWeather} forecast={forecast} />;
}

test('equivalent cloned trip metadata does not refetch or reset automatic weather', async () => {
  const forecast = vi.fn(async () => hot);
  const view = render(<Harness forecast={forecast} />);
  await waitFor(() => expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot'));
  view.rerender(<Harness forecast={forecast} destination={{...city}} />);
  expect(forecast).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot');
});

test('changing city clears the prior automatic category while the replacement forecast loads', async () => {
  let resolve;
  const forecast = ({ destination }) => destination.id === city.id ? Promise.resolve(hot) : new Promise(done => { resolve = done; });
  const view = render(<Harness forecast={forecast} />);
  await waitFor(() => expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot'));
  view.rerender(<Harness forecast={forecast} destination={{...city,id:2,latitude:40}} />);
  await waitFor(() => expect(resolve).toBeTypeOf('function'));
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Choose weather');
  await act(async () => resolve({available:true,category:'Cold',averageC:5}));
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Cold');
});
test('manual weather survives refresh and unit switching until explicit Use forecast', async () => {
  const forecast = vi.fn(async () => hot);
  render(<Harness forecast={forecast} />);
  await waitFor(() => expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot'));
  fireEvent.change(screen.getByLabelText('Manual weather'), { target: { value: 'Cold' } });
  fireEvent.change(screen.getByLabelText('Temperature unit'), { target: { value: 'F' } });
  expect(screen.getByText(/77.0°F/)).toBeVisible();
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Cold');
  fireEvent.click(screen.getByRole('button', { name: 'Refresh forecast' }));
  await waitFor(() => expect(forecast).toHaveBeenCalledTimes(2));
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Cold');
  fireEvent.click(screen.getByRole('button', { name: 'Use forecast' }));
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot');
});
test('a late old-date forecast cannot overwrite the new trip category', async () => {
  let oldResponse;
  const forecast = ({ endDate }) => endDate === '2026-12-07' ? new Promise(resolve => { oldResponse = resolve; }) : Promise.resolve(hot);
  const view = render(<Harness forecast={forecast} />);
  await waitFor(() => expect(oldResponse).toBeTypeOf('function'));
  view.rerender(<Harness forecast={forecast} endDate="2026-12-08" />);
  await waitFor(() => expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot'));
  await act(async () => oldResponse({ available: true, category: 'Cold', averageC: 5 }));
  expect(screen.getByTestId('effective-weather')).toHaveTextContent('Hot');
});
test('missing coverage requires a valid manual category; denied preference storage does not block switching', async () => {
  const denied = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  try {
    render(<Harness forecast={async () => ({ available: false, reason: 'Missing trip-day forecast. Choose weather manually.' })} />);
    await screen.findByText(/Missing trip-day/);
    expect(screen.getByRole('button', { name: 'Use forecast' })).toBeDisabled();
    expect(screen.getByTestId('effective-weather')).toHaveTextContent('Choose weather');
    fireEvent.change(screen.getByLabelText('Temperature unit'), { target: { value: 'F' } });
    expect(screen.getByLabelText('Temperature unit')).toHaveValue('F');
    fireEvent.change(screen.getByLabelText('Manual weather'), { target: { value: 'Mild' } });
    expect(screen.getByTestId('effective-weather')).toHaveTextContent('Mild');
  } finally { denied.mockRestore(); write.mockRestore(); }
});
