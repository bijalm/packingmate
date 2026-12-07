import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc } from '../test/integration/helpers.js';
import { loginAccount, offlineForecast, tripDetails } from './cloud-fixtures.js';

test('M4 failures: failed autosave retains optimistic draft, explicit retry acknowledges once, expired-session recovery stays account-bound', async ({ page }) => {
  test.setTimeout(90000);
  const api = await syntheticAccounts(2, { credentials: true }), [A, B] = api.accounts;
  try {
    const list = await rpc(api, A, 'create_list', { id: randomUUID(), title: 'Protected draft', details: tripDetails() });
    await offlineForecast(page); await loginAccount(page, A); await page.goto(`/lists/${list.id}`);
    const checkbox = page.getByRole('checkbox', { name: /^Shirts/ });
    let failure = 'network', attempts = 0;
    await page.route('**/rest/v1/rpc/packmate_api', async route => {
      if (route.request().postDataJSON()?.action !== 'set_packed') return route.continue();
      attempts++;
      if (failure === 'network') return route.abort('failed');
      if (failure === 'session') return route.fulfill({ status: 401, json: { code: 'PGRST301', message: 'Synthetic expired session' } });
      return route.continue();
    });
    await checkbox.check();
    await expect(page.getByRole('button', { name: 'Retry save' })).toBeVisible();
    await expect(checkbox).toBeChecked();
    expect((await rpc(api, A, 'get_list', { id: list.id })).items[0].isPacked).toBe(false);
    expect(attempts).toBe(1);
    failure = null; await page.getByRole('button', { name: 'Retry save' }).click();
    await expect.poll(async () => (await rpc(api, A, 'get_list', { id: list.id })).items[0].isPacked).toBe(true);
    expect(attempts).toBe(2);

    failure = 'session'; await checkbox.uncheck();
    await expect(page.getByText('Log in to save and access private trips.')).toBeVisible();
    expect((await rpc(api, A, 'get_list', { id: list.id })).items[0].isPacked).toBe(true);
    failure = null; await page.getByRole('main').getByRole('link', { name: 'Log in', exact: true }).click();
    await loginAccount(page, A, { navigate: false });
    await page.getByRole('link', { name: 'Resume unsaved checklist' }).click();
    await expect(checkbox).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Retry save' })).toBeVisible();
    await page.getByRole('button', { name: 'Retry save' }).click();
    await expect.poll(async () => (await rpc(api, A, 'get_list', { id: list.id })).items[0].isPacked).toBe(false);

    failure = 'session'; await checkbox.check();
    await expect(page.getByText('Log in to save and access private trips.')).toBeVisible();
    failure = null; await page.getByRole('main').getByRole('link', { name: 'Log in', exact: true }).click();
    page.once('dialog', dialog => dialog.accept()); await loginAccount(page, B, { navigate: false });
    await expect(page.getByRole('link', { name: 'Resume unsaved checklist' })).toHaveCount(0);
    await page.goto('/lists'); await expect(page.getByText(/No saved trips yet/)).toBeVisible();
    expect((await rpc(api, B, 'lists')).length).toBe(0);
    expect((await rpc(api, A, 'get_list', { id: list.id })).items[0].isPacked).toBe(false);
  } finally { await api.cleanup(); }
});
