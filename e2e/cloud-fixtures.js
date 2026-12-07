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
  // In-app navigation deliberately moves focus to main after the route commit.
  // Wait for that accessibility transition before WebKit starts typing, so it
  // cannot steal focus in the middle of an automated fill operation.
  else await expect(page.getByRole('main')).toBeFocused();
  await page.getByLabel('Email address').fill(account.credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(account.credentials.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  try {
    await expect(page.getByText(`Signed in as ${account.credentials.email}`)).toBeVisible();
  } catch (error) {
    // Only application-owned status text: never collect inputs, requests or tokens.
    const notices = await page.getByRole('alert').allTextContents();
    const busy = await page.locator('form[aria-busy="true"]').count();
    const pathname = new URL(page.url()).pathname;
    const valid = await page.locator('form').evaluateAll(forms => forms.map(form => form.checkValidity()));
    const missing = await page.locator('form input').evaluateAll(inputs => inputs.filter(input => input.validity.valueMissing).map(input => input.name));
    throw new Error(`Login was not acknowledged; path=${pathname}; valid=${valid}; missing=${missing}; busy=${busy}; notices=${notices.join(' | ') || 'none'}`, { cause: error });
  }
}
