import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const fixture = 'http://127.0.0.1:5174/e2e/fixtures/providers.html';
const endpoint = 'https://geocoding-api.open-meteo.com/v1/search*';
const city = { id: 123, name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 48.85, longitude: 2.35, timezone: 'Europe/Paris' };

test('city autocomplete selects resolved metadata with keyboard, clears edited selection and is accessible', async ({ page }) => {
  await page.route(endpoint, route => route.fulfill({ json: { results: [city, { ...city, id: 456, admin1: undefined, country: 'United States', timezone: 'America/Chicago' }] } }));
  await page.goto(fixture);
  const input = page.getByRole('combobox', { name: 'Destination city' });
  await input.fill('Paris');
  await expect(page.getByRole('option')).toHaveCount(2);
  await expect(page.getByRole('option').first()).toHaveText('Paris, Île-de-France, France');
  await input.press('ArrowUp');
  await expect(input).toHaveAttribute('aria-activedescendant', /option-1$/);
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
  await input.press('Enter');
  await expect(page.getByTestId('selected-city')).toHaveText('123 / Europe/Paris');
  await expect(input).toBeFocused();
  await input.fill('Paris again');
  await expect(page.getByTestId('selected-city')).toHaveText('No resolved destination');
  await expect(page.getByRole('option')).toHaveCount(2);
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  await input.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('city failure/no results preserve draft and offer reachable retry without invented metadata', async ({ page }) => {
  let mode = 'failure';
  await page.route(endpoint, route => mode === 'failure' ? route.fulfill({ status: 429, headers: { 'Retry-After': '1' } }) : route.fulfill({ json: mode === 'empty' ? {} : { results: [city] } }));
  await page.goto(fixture);
  const input = page.getByRole('combobox');
  await input.fill('Paris');
  await expect(page.getByRole('status')).toHaveText(/service is busy/);
  await expect(input).toHaveValue('Paris');
  await expect(page.getByTestId('selected-city')).toHaveText('No resolved destination');
  mode = 'empty'; await page.getByRole('button', { name: 'Retry city search' }).click();
  await expect(page.getByRole('status')).toHaveText(/No cities found/);
  mode = 'ready'; await input.fill('Paris France');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.getByRole('option').click();
  await expect(page.getByTestId('selected-city')).toHaveText('123 / Europe/Paris');
});
