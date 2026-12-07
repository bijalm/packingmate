import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const fixture = 'http://127.0.0.1:5174/e2e/fixtures/providers.html?weather';
const city = { id: 123, name: 'Test city', country: 'Test country', latitude: 0, longitude: 0, timezone: 'UTC' };
async function chooseCity(page) {
  await page.route('https://geocoding-api.open-meteo.com/**', route => route.fulfill({ json: { results: [city] } }));
  await page.goto(fixture);
  await page.getByRole('combobox', { name: 'Destination city' }).fill('Test city');
  await page.getByRole('listbox', { name: 'Matching cities' }).getByRole('option').click();
}
test('weather manual override survives refresh/units; explicit forecast selection and browser unit preference work', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({ json: {
    timezone: 'UTC', daily_units: { temperature_2m_mean: '°C' },
    daily: { time: [new Date().toISOString().slice(0, 10), new Date(Date.now() + 86400000).toISOString().slice(0, 10)], temperature_2m_mean: [20, 30] },
  } }));
  await chooseCity(page);
  await expect(page.getByTestId('effective-weather')).toHaveText('Hot');
  await page.getByLabel('Manual weather').selectOption('Cold');
  await page.getByLabel('Temperature unit').selectOption('F');
  await expect(page.getByText(/average 77.0°F/)).toBeVisible();
  await page.getByRole('button', { name: 'Refresh forecast' }).click();
  await expect(page.getByText(/Complete forecast/)).toBeVisible();
  await expect(page.getByTestId('effective-weather')).toHaveText('Cold');
  await page.getByRole('button', { name: 'Use forecast' }).click();
  await expect(page.getByTestId('effective-weather')).toHaveText('Hot');
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations).toEqual([]);
  await page.reload();
  await expect(page.getByLabel('Temperature unit')).toHaveValue('F');
});
test('failed/incomplete forecasts require manual weather and remain usable with unit storage denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
  });
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({ status: 503 }));
  await chooseCity(page);
  await expect(page.getByText(/Forecast unavailable/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use forecast' })).toBeDisabled();
  await expect(page.getByTestId('effective-weather')).toHaveText('Choose weather before generating');
  await page.getByLabel('Manual weather').selectOption('Mild');
  await page.getByLabel('Temperature unit').selectOption('F');
  await expect(page.getByTestId('effective-weather')).toHaveText('Mild');
  await expect(page.getByLabel('Temperature unit')).toHaveValue('F');
});
