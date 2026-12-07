import { test, expect } from '@playwright/test';
import { createVercelConfig } from '../scripts/vercel-config.mjs';

test('release CSP allows selected service requests and blocks unrelated origins', async ({ page }) => {
  const config=createVercelConfig({VITE_SUPABASE_URL:'https://staging.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'});
  const csp=config.headers[0].headers.find(header=>header.key==='Content-Security-Policy').value;
  await page.route('**/csp-fixture',route=>route.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':csp},body:'<!doctype html><title>CSP fixture</title><p>Release network policy</p>'}));
  const allowed=['https://staging.supabase.co','https://geocoding-api.open-meteo.com','https://api.open-meteo.com'];
  for(const origin of allowed) await page.route(`${origin}/**`,route=>route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{ok:true}}));
  let forbiddenRequests=0;
  await page.route('https://unrelated.example/**',route=>{forbiddenRequests++;return route.fulfill({json:{}});});
  await page.goto('/csp-fixture');
  for(const origin of allowed) expect(await page.evaluate(async url=>(await fetch(url)).ok,`${origin}/test`)).toBe(true);
  expect(await page.evaluate(async()=>{try{await fetch('https://unrelated.example/test');return false;}catch{return true;}})).toBe(true);
  expect(forbiddenRequests).toBe(0);
});
