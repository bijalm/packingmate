import { expect } from '@playwright/test';

export const tripDate = offset => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export const testCity = { id: 1, name: 'Synthetic city', latitude: 0, longitude: 0, timezone: 'UTC' };
export const tripDetails = () => ({ destination: testCity, startDate: tripDate(0), endDate: tripDate(2), tripType: null,
  weather: { source: 'manual', category: 'Mild', forecast: null }, laundry: { enabled: false, interval: null } });
export async function offlineForecast(page) {
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({ status: 503 }));
}
export async function loginAccount(page, account, { navigate = true } = {}) {
  if (navigate) await page.goto('/login');
  await page.getByLabel('Email address').fill(account.credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(account.credentials.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByText(`Signed in as ${account.credentials.email}`)).toBeVisible();
}
