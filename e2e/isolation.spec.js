import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc } from '../test/integration/helpers.js';

test('account deletion: cancel and failed password preserve account; confirmed delete clears UI and keeps B private',async({page})=>{
  test.setTimeout(90000);
  const api=await syntheticAccounts(2,{credentials:true}),[A,B]=api.accounts;
  const definitions={title:'Private fixture',items:[{name:'Book',category:'Accessories',quantity:1}]};
  try{
    const owned=await rpc(api,A,'save_template',{id:randomUUID(),...definitions});
    const foreign=await rpc(api,B,'save_template',{id:randomUUID(),...definitions});
    async function login(account){
      await page.goto('/login');
      await page.getByLabel('Email address').fill(account.credentials.email);
      await page.getByLabel('Password',{exact:true}).fill(account.credentials.password);
      await page.getByRole('button',{name:'Log in',exact:true}).click();
      await expect(page.getByText(`Signed in as ${account.credentials.email}`)).toBeVisible();
    }
    await login(A);
    await page.getByLabel('Current password',{exact:true}).fill(A.credentials.password);
    page.once('dialog',dialog=>dialog.dismiss());
    await page.getByRole('button',{name:'Delete account permanently'}).click();
    await expect(page.getByText(`Signed in as ${A.credentials.email}`)).toBeVisible();
    expect(await rpc(api,A,'get_template',{id:owned.id})).toEqual(owned);
    await page.getByLabel('Current password',{exact:true}).fill('wrong-password');
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Delete account permanently'}).click();
    await expect(page.getByRole('alert')).toHaveText(/Deletion was not confirmed/);
    await expect(page.getByLabel('Current password',{exact:true})).toHaveValue('');
    expect(await rpc(api,A,'get_template',{id:owned.id})).toEqual(owned);
    await page.getByLabel('Current password',{exact:true}).fill(A.credentials.password);
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Delete account permanently'}).click();
    await expect(page.getByText('Your account and its active saved data were deleted.')).toBeVisible();
    await expect(page.getByText(`Signed in as ${A.credentials.email}`)).toHaveCount(0);
    await expect(rpc(api,A,'templates')).rejects.toHaveProperty('status',403);
    expect(await rpc(api,B,'get_template',{id:foreign.id})).toEqual(foreign);
    await login(B);
    await expect(page.getByText(A.credentials.email,{exact:true})).toHaveCount(0);
    await page.getByRole('button',{name:'Log out',exact:true}).click();
    await expect(page.getByText('You have logged out.')).toBeVisible();
  }finally{
    await page.evaluate(()=>{for(const input of document.querySelectorAll('input[type=password]')) input.value='';}).catch(()=>{});
    await api.cleanup();
  }
});
