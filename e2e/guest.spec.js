import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function generate(page, days = '3') {
  await page.getByLabel('How many days?').fill(days);
  await page.getByLabel('What’s the occasion?').selectOption('Beach');
  await page.getByLabel('What’s the expected weather?').selectOption('Hot');
  await page.getByRole('button', { name: /Generate my list/ }).click();
}
async function addBook(page, name = 'A good book') {
  await page.getByLabel('Item name').fill(name);
  await page.getByLabel('Category', { exact: true }).selectOption('Accessories');
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByRole('button', { name: '+ Add item' }).click();
}

test('guest lifecycle preserves rules, literal custom text, focus and input snapshots', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Temporary guest list/)).toBeVisible();
  await page.getByRole('button', { name: /Generate my list/ }).click();
  await expect(page.getByLabel('How many days?')).toBeFocused();
  await expect(page.getByLabel('How many days?')).toHaveAttribute('aria-invalid', 'true');
  await generate(page, '1.0000000000000001');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await generate(page);
  await expect(page.getByRole('checkbox')).toHaveCount(9);
  const shirts = page.getByRole('checkbox', { name: 'Lightweight shirts', exact: true });
  await expect(shirts).toHaveAccessibleDescription('×3');
  await shirts.check();
  await expect(shirts).toBeFocused();
  await expect(page.getByTestId('percentage')).toHaveText('11%');
  const literal = '<img src=x onerror="window.packmateInjected=true">';
  await addBook(page, literal);
  await expect(page.getByText(literal, { exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(10);
  await expect(page.getByTestId('percentage')).toHaveText('10%');
  expect(await page.evaluate(() => window.packmateInjected)).toBeUndefined();
  await expect(page.getByLabel('Item name')).toBeFocused();
  await expect(page.getByLabel('Quantity')).toHaveValue('1');
  await page.getByLabel('Item name').fill(' lightweight SHIRTS ');
  await page.getByLabel('Category', { exact: true }).selectOption('Documents');
  await page.getByRole('button', { name: '+ Add item' }).click();
  await expect(page.getByLabel('Item name')).toHaveAccessibleDescription(/already on your list/);
  await expect(page.getByRole('checkbox')).toHaveCount(10);
  await page.getByLabel('How many days?').fill('7');
  await expect(page.getByText('3 days · Beach trip · Hot weather')).toBeVisible();
  await page.getByRole('button', { name: `Remove ${literal}`, exact: true }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(9);
  await page.reload();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByLabel('How many days?')).toHaveValue('');
  await expect(page.getByTestId('percentage')).toHaveText('0%');
});

test('native replacement dialog supports cancel/confirm/repeated Escape and focus restoration', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  await addBook(page);
  await page.getByRole('checkbox', { name: 'A good book', exact: true }).check();
  await page.getByLabel('How many days?').fill('7');
  const trigger = page.getByRole('button', { name: /Generate my list/ });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Keep current list' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Replace list' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Keep current list' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('checkbox', { name: 'A good book', exact: true })).toBeChecked();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Keep current list' }).click();
  await expect(page.getByRole('checkbox', { name: 'A good book', exact: true })).toBeChecked();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Replace list' }).click();
  await expect(page.getByRole('checkbox', { name: 'A good book', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('percentage')).toHaveText('0%');
  const shirts = page.getByRole('checkbox', { name: 'Lightweight shirts', exact: true });
  await expect(shirts).toHaveAccessibleDescription('×7');
  await shirts.check();
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(shirts).toBeChecked();
  await expect(page.getByText('7 days · Beach trip · Hot weather')).toBeVisible();
});

test('empty generated lists retain custom entry availability and replacement confirmation', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const removes = page.getByRole('button', { name: /^Remove / });
  while (await removes.count()) await removes.first().click();
  await expect(page.getByLabel('Item name')).toBeFocused();
  await expect(page.getByTestId('percentage')).toHaveText('0%');
  await page.getByRole('button', { name: /Generate my list/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await addBook(page);
  await expect(page.getByRole('checkbox', { name: 'A good book', exact: true })).toBeVisible();
});

test('legacy storage is ignored, no guest storage/network access, same-browser tabs are independent', async ({ page, context }) => {
  await page.addInitScript(() => {
    const legacy = '{"schemaVersion":1,"items":["legacy content must stay hidden"]}';
    window.localStorage.setItem('packmate.state', legacy);
    const calls = [];
    window.packmateStorageCalls = calls;
    for (const key of ['localStorage', 'sessionStorage', 'indexedDB']) {
      Object.defineProperty(window, key, { configurable: true, get() { calls.push(key); throw new Error('Test denies packing storage access'); } });
    }
    Object.defineProperty(document, 'cookie', { configurable: true, get() { calls.push('cookie'); return ''; }, set() { calls.push('cookie'); } });
  });
  const external = [];
  const api = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
    if (['fetch', 'xhr', 'websocket'].includes(request.resourceType())) api.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await generate(page);
  await addBook(page);
  await page.getByRole('checkbox', { name: 'A good book', exact: true }).check();
  expect(await page.evaluate(() => window.packmateStorageCalls)).toEqual([]);
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('checkbox')).toHaveCount(10);
  await second.close();
  await page.reload();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  expect(await page.evaluate(() => window.packmateStorageCalls)).toEqual([]);
  expect(external).toEqual([]);
  expect(api).toEqual([]);
});

test('in-app navigation preserves checklist and invalid/raw input drafts', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  await page.getByRole('checkbox', { name: 'Lightweight shirts', exact: true }).check();
  await page.getByLabel('How many days?').fill('not a number');
  await page.getByLabel('Item name').fill('A draft book');
  await page.evaluate(() => {
    history.pushState(null, '', '/not-on-the-itinerary');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to your packing list' }).click();
  await expect(page.getByRole('checkbox', { name: 'Lightweight shirts', exact: true })).toBeChecked();
  await expect(page.getByLabel('How many days?')).toHaveValue('not a number');
  await expect(page.getByLabel('Item name')).toHaveValue('A draft book');
});

test('keyboard, 320/1280 reflow, reduced motion and automated accessibility', async ({ page, browserName }) => {
  // Three full axe scans plus interaction/layout checks run on one worker.
  test.setTimeout(90000);
  await page.goto('/');
  // Navigation load can precede React's first commit, especially in WebKit.
  // Wait for the actual UI before sending a page-level keyboard event.
  await expect(page.getByRole('heading', { name: /Big plans/ })).toBeVisible();
  await page.keyboard.press('Tab');
  if (browserName === 'webkit' && process.platform === 'win32') {
    // Stable Windows WebKit skips links in native Tab navigation. Verify its
    // actual first form target, then test skip-link keyboard activation separately.
    // Full Safari links-in-Tab preference remains a manual browser-matrix check.
    // https://github.com/microsoft/playwright/issues/44323
    await expect(page.getByLabel('How many days?')).toBeFocused();
    await page.getByRole('link', { name: 'Skip to content' }).focus();
  }
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await generate(page);
  await addBook(page, 'A'.repeat(180));
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('input, select, button').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).every(node => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth;
    }))).toBe(true);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations).toEqual([]);
    await page.screenshot({ path: `test-results/${test.info().project.name}-${width}.png`, fullPage: true });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.getByRole('button', { name: /Generate my list/ }).evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s');
  await page.getByRole('button', { name: /Generate my list/ }).click();
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('built public output serves no legacy persistence modules or repository source', async ({ request }) => {
  for (const path of ['/storage.js', '/app.js', '/SPEC.md', '/test/domain.test.js', '/.env.local']) {
    const response = await request.get(path);
    const body = await response.text();
    expect(body).not.toMatch(/export const STORAGE_KEY|export function loadState|# PackingMate V2 Specification|import test from 'node:test'|sb_secret_/);
  }
  expect((await request.get('/favicon.svg')).status()).toBe(200);
  expect((await request.get('/THIRD_PARTY_NOTICES.txt')).status()).toBe(200);
});
