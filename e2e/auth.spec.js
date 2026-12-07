import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { localApi } from '../test/integration/helpers.js';

test('managed Auth: signup, reload, login failures, logout and guest memory isolation',async({page})=>{
  test.setTimeout(90000);
  const api=await localApi(),email=`browser-${randomUUID()}@example.test`,password=randomUUID()+'aA1!';
  let userId;
  try{
    await page.goto('/');
    await page.getByLabel('How many days?').fill('3');
    await page.getByLabel('What’s the occasion?').selectOption('Beach');
    await page.getByLabel('What’s the expected weather?').selectOption('Hot');
    await page.getByRole('button',{name:/Generate my list/}).click();
    await expect(page.getByRole('checkbox',{name:'Lightweight shirts'})).toBeVisible();
    await page.getByRole('navigation',{name:'Account'}).getByRole('link',{name:'Log in'}).click();
    await page.getByRole('link',{name:'Create an account',exact:true}).click();
    await expect(page.getByText('No password recovery is available.')).toBeVisible();
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
    await page.getByLabel('Email address').fill('invalid-email');
    await page.getByLabel('Password',{exact:true}).fill('long-enough');
    await page.getByRole('button',{name:'Create account',exact:true}).click();
    expect(await page.getByLabel('Email address').evaluate(input=>input.validity.valid)).toBe(false);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await expect(page.getByRole('button',{name:'Create account',exact:true})).toBeEnabled();
    await page.getByRole('button',{name:'Create account',exact:true}).click();
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    userId=await page.evaluate(()=>JSON.parse(localStorage.getItem('packmate.auth.session')).user.id);
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    expect(axe.violations).toEqual([]);
    await page.getByRole('link',{name:'Return to packing'}).click();
    await expect(page.getByRole('checkbox',{name:'Lightweight shirts'})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('navigation',{name:'Account'}).getByRole('link',{name:'My account'})).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    expect(await page.evaluate(()=>localStorage.getItem('packmate.state'))).toBeNull();
    await page.getByRole('link',{name:'My account'}).click();
    await page.getByRole('button',{name:'Log out',exact:true}).click();
    await expect(page.getByText('You have logged out.')).toBeVisible();
    await page.getByRole('main').getByRole('link',{name:'Log in',exact:true}).click();
    await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill('wrong-password');
    await page.getByRole('button',{name:'Log in',exact:true}).click();
    await expect(page.getByRole('alert')).toHaveText(/Sign in failed/);await expect(page.getByRole('alert')).toBeFocused();
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
    await expect(page.getByLabel('Password',{exact:true})).toHaveValue('');
    await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Log in',exact:true}).click();
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    const session=await page.evaluate(()=>JSON.parse(localStorage.getItem('packmate.auth.session')).access_token);
    const lists=await api.request('/rest/v1/rpc/packmate_api',{method:'POST',token:session,body:{action:'lists',payload:{}}});
    expect(lists.status).toBe(200);expect(await lists.json()).toEqual([]);
    await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page.getByText('You have logged out.')).toBeVisible();
  }finally{
    await page.evaluate(()=>{for(const input of document.querySelectorAll('input[type=password]')) input.value='';}).catch(()=>{});
    // Exact synthetic identity only; never enumerate or remove unrelated users.
    if(!userId) userId=await page.evaluate(()=>{try{return JSON.parse(localStorage.getItem('packmate.auth.session'))?.user?.id;}catch{return null;}}).catch(()=>null);
    if(userId){
      const key=api.settings.SERVICE_ROLE_KEY??api.settings.SECRET_KEY;
      const deleted=await fetch(`${api.settings.API_URL}/auth/v1/admin/users/${userId}`,{method:'DELETE',headers:{apikey:key,Authorization:`Bearer ${key}`}});
      expect(deleted.status).toBe(200);
    }
  }
});
