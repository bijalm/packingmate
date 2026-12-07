import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql, quoteSql } from '../test/integration/helpers.js';
import { loginAccount, offlineForecast, tripDate, tripDetails } from './cloud-fixtures.js';

test('M4 lifecycle: completed dates become season, copying preserves edits and regeneration needs new dates and confirmation', async ({ page }) => {
  test.setTimeout(90000);
  const api = await syntheticAccounts(2, { credentials: true }), [A, B] = api.accounts;
  try {
    let source = await rpc(api, A, 'create_list', { id: randomUUID(), title: 'Completed journey', details: tripDetails() });
    source = await rpc(api, A, 'add_item', { id: source.id, revision: source.revision, item: { name: 'Travel diary', category: 'Accessories', quantity: 2 } });
    source = await rpc(api, A, 'set_packed', { id: source.id, revision: source.revision, itemId: source.items[0].id, isPacked: true });
    const originalItems = source.items;
    await sql(`update public.packing_lists set start_date='2020-06-01',end_date='2020-06-03',generated_context=generated_context || '{"startDate":"2020-06-01","endDate":"2020-06-03"}'::jsonb where id=${quoteSql(source.id)};`);
    await offlineForecast(page); await loginAccount(page, A); await page.goto(`/lists/${source.id}`);
    await expect(page.getByText('Completed trip: Summer. Original dates have been removed.')).toBeVisible();
    const cleaned = await rpc(api, A, 'get_list', { id: source.id });
    expect(cleaned.items).toEqual(originalItems); expect(cleaned.startDate).toBeNull();
    expect(cleaned.generatedFor.dateProvenance).toBe('removed');
    await expect(rpc(api, B, 'get_list', { id: source.id })).rejects.toHaveProperty('code', '42501');
    await expect(rpc(api, A, 'save_details', { id: source.id, revision: source.revision, details: tripDetails(), title: 'Stale' })).rejects.toHaveProperty('code', '40001');

    await page.getByRole('button', { name: 'Duplicate list', exact: true }).click();
    await page.getByRole('button', { name: 'Save duplicate' }).click();
    await expect(page.getByLabel('Start date', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    expect((await rpc(api, A, 'lists')).length).toBe(1);
    await page.getByLabel('Start date', { exact: true }).fill(tripDate(0));
    await page.getByLabel('End date', { exact: true }).fill(tripDate(0));
    await page.getByRole('button', { name: 'Save duplicate' }).click();
    await expect(page.getByRole('heading', { name: 'Copy of Completed journey', exact: true })).toBeVisible();
    const copy = await rpc(api, A, 'get_list', { id: new URL(page.url()).pathname.split('/').at(-1) });
    expect(copy.durationDays).toBe(1);
    expect(copy.items.map(({ name, quantity }) => ({ name, quantity }))).toEqual(originalItems.map(({ name, quantity }) => ({ name, quantity })));
    expect(copy.items.every(item => !item.isPacked)).toBe(true);

    await page.goto(`/lists/${source.id}`);
    await page.getByRole('button', { name: 'Generate fresh checklist' }).click();
    await expect(page.getByLabel('Start date', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    expect((await rpc(api, A, 'get_list', { id: source.id })).items).toEqual(originalItems);
    await page.getByLabel('Start date', { exact: true }).fill(tripDate(0));
    await page.getByLabel('End date', { exact: true }).fill(tripDate(4));
    page.once('dialog', dialog => dialog.dismiss());
    await page.getByRole('button', { name: 'Generate fresh checklist' }).click();
    expect((await rpc(api, A, 'get_list', { id: source.id })).items).toEqual(originalItems);
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Generate fresh checklist' }).click();
    await expect.poll(async () => (await rpc(api, A, 'get_list', { id: source.id })).durationDays).toBe(5);
    const regenerated = await rpc(api, A, 'get_list', { id: source.id });
    expect(regenerated.items.find(item => item.name === 'Shirts').quantity).toBe(5);
    expect(regenerated.items.every(item => !item.isPacked)).toBe(true);
    expect(regenerated.items.some(item => item.name === 'Travel diary')).toBe(false);
    expect(regenerated.generatedFor.startDate).toBe(tripDate(0));
    expect((await rpc(api, A, 'get_list', { id: copy.id })).items).toEqual(copy.items);
  } finally { await api.cleanup(); }
});
