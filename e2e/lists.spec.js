import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { syntheticAccounts, rpc } from '../test/integration/helpers.js';

const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const city={id:1,name:'Test city',country:'Test country',latitude:0,longitude:0,timezone:'UTC'};

test('release: account/list/template routes reflow accessibly and dashboard dates follow locale without timezone shifts',async({browser})=>{
  test.setTimeout(180000);
  const api=await syntheticAccounts(1,{credentials:true}),[A]=api.accounts;
  const startDate=date(0),endDate=date(2);
  const list=await rpc(api,A,'create_list',{id:crypto.randomUUID(),title:'Release layout trip',details:{destination:city,startDate,endDate,tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}}});
  try{
    for(const [locale,timezoneId] of [['en-US','Pacific/Honolulu'],['en-GB','Pacific/Kiritimati']]){
      const context=await browser.newContext({locale,timezoneId,baseURL:'http://127.0.0.1:5175'});
      try{
        const page=await context.newPage();await providers(page);await login(page,A);
        await page.goto('/lists');
        const time=page.locator('time').first();
        await expect(time).toHaveAttribute('datetime',startDate);
        await expect(time).toHaveText(new Intl.DateTimeFormat(locale,{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(`${startDate}T00:00:00Z`)));
        if(locale==='en-US'){
          for(const path of ['/account','/lists','/lists/new',`/lists/${list.id}`,`/lists/${list.id}/copy`,'/templates','/templates/new']){
            await page.goto(path);await expect(page.getByRole('heading',{level:1})).toBeVisible();
            for(const width of [320,1280]){
              await page.setViewportSize({width,height:900});
              expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
              expect(await page.locator('input,select,button,a').evaluateAll(nodes=>nodes.filter(node=>node.getClientRects().length && !node.classList.contains('skip-link')).every(node=>{
                const box=node.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth;
              }))).toBe(true);
            }
            expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
            await expect(page.getByRole('link',{name:/password recovery|export|share list/i})).toHaveCount(0);
          }
        }
      }finally{await context.close();}
    }
  }finally{await api.cleanup();}
});
async function providers(page){
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{results:[city]}}));
  await page.route('https://api.open-meteo.com/**',route=>route.fulfill({status:503}));
}
async function login(page,account){
  await page.goto('/login');await page.getByLabel('Email address').fill(account.credentials.email);
  await page.getByLabel('Password',{exact:true}).fill(account.credentials.password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page.getByText(`Signed in as ${account.credentials.email}`)).toBeVisible();
}
async function trip(page,title){
  await page.getByLabel('List title').fill(title);
  await page.getByRole('combobox',{name:'Destination city'}).fill('Test city');
  await page.getByRole('listbox',{name:'Matching cities'}).getByRole('option').click();
  await page.getByLabel('Start date',{exact:true}).fill(date(0));await page.getByLabel('End date',{exact:true}).fill(date(2));
  await page.getByLabel('Manual weather',{exact:true}).selectOption('Hot');
}
test('saved lists: actual cross-context persistence, explicit detail saves, stale conflicts and warned reload',async({page,browser})=>{
  test.setTimeout(120000);
  const api=await syntheticAccounts(1,{credentials:true}),[A]=api.accounts;
  let context,second;
  try{
    await providers(page);await login(page,A);await page.getByRole('link',{name:'Your saved trips'}).click();
    await page.getByRole('link',{name:'Plan a new trip'}).click();await trip(page,'A real saved trip');
    await page.getByRole('button',{name:'Create packing list'}).click();
    await expect(page.getByRole('heading',{name:'A real saved trip',exact:true})).toBeVisible();
    const listId=new URL(page.url()).pathname.split('/').at(-1);
    await page.getByLabel('List title').fill('Explicitly saved title');
    page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('link',{name:'My trips',exact:true}).click();
    await expect(page).toHaveURL(new RegExp(`/lists/${listId}$`));
    await expect(page.getByLabel('List title')).toHaveValue('Explicitly saved title');
    await page.getByRole('checkbox',{name:/Lightweight shirts/}).check();
    await expect.poll(async()=> (await rpc(api,A,'get_list',{id:listId})).items.some(item=>item.name==='Lightweight shirts'&&item.isPacked)).toBe(true);
    expect((await rpc(api,A,'get_list',{id:listId})).title).toBe('A real saved trip');
    await page.getByRole('checkbox',{name:'I can wash clothes during this trip'}).check();await page.getByLabel('Days between washes').fill('1');
    await page.getByRole('button',{name:'Save trip details'}).click();
    await expect(page.getByRole('heading',{name:'Explicitly saved title',exact:true})).toBeVisible();
    const saved=await rpc(api,A,'get_list',{id:listId});expect(saved.tripInputs.laundry.interval).toBe(1);expect(saved.items.find(item=>item.name==='Lightweight shirts').quantity).toBe(3);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
    context=await browser.newContext();second=await context.newPage();await providers(second);await login(second,A);
    await second.goto(`http://127.0.0.1:5175/lists/${listId}`);
    await expect(second.getByLabel('List title')).toHaveValue('Explicitly saved title');
    await second.getByRole('checkbox',{name:/Toothpaste/}).check();
    await expect.poll(async()=> (await rpc(api,A,'get_list',{id:listId})).revision).toBe(saved.revision+1);
    await page.getByRole('checkbox',{name:/Toothbrush/}).check();await expect(page.getByRole('alert')).toContainText(/changed/);
    page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('button',{name:'Reload saved version'}).click();
    await expect(page.getByRole('checkbox',{name:/Toothbrush/})).toBeChecked();
    page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Reload saved version'}).click();
    await expect(page.getByRole('checkbox',{name:/Toothbrush/})).not.toBeChecked();await expect(page.getByRole('checkbox',{name:/Toothpaste/})).toBeChecked();
  }finally{
    for(const target of [page,second].filter(Boolean))await target.evaluate(()=>{for(const input of document.querySelectorAll('input[type=password]'))input.value='';}).catch(()=>{});
    await context?.close();await api.cleanup();
  }
});

test('M3: fixed template preview, independent duplicate quantities, regeneration reset and template deletion',async({page})=>{
  test.setTimeout(150000);
  const api=await syntheticAccounts(1,{credentials:true}),[A]=api.accounts;
  try{
    await providers(page);await login(page,A);await page.goto('/templates/new');
    await page.getByLabel('Template title').fill('Fixed five');await page.getByRole('button',{name:'Add template item'}).click();
    await page.getByLabel('Item name',{exact:true}).fill('Lightweight shirts');await page.getByLabel('Quantity',{exact:true}).fill('5');
    await page.getByRole('button',{name:'Save template'}).click();await expect(page.getByRole('heading',{name:'Edit packing template'})).toBeVisible();
    const templateId=new URL(page.url()).pathname.split('/').at(-1);
    await page.getByRole('link',{name:'My trips',exact:true}).click();await page.getByRole('link',{name:'Plan a new trip'}).click();
    await trip(page,'Template trip');await page.getByRole('checkbox',{name:'I can wash clothes during this trip'}).check();await page.getByLabel('Days between washes').fill('1');
    await page.getByLabel('Packing template',{exact:true}).selectOption(templateId);
    await expect(page.getByText(/Lightweight shirts.*Accessories.*×5/)).toBeVisible();
    await page.getByRole('button',{name:'Create packing list'}).click();await expect(page.getByRole('heading',{name:'Template trip',exact:true})).toBeVisible();
    const sourceId=new URL(page.url()).pathname.split('/').at(-1),source=await rpc(api,A,'get_list',{id:sourceId});
    expect(source.items.find(item=>item.name==='Lightweight shirts').quantity).toBe(5);
    expect(source.items.find(item=>item.name==='Socks (pairs)').quantity).toBe(1);
    await page.getByRole('button',{name:'Duplicate list',exact:true}).click();await expect(page.getByLabel('List title')).toHaveValue('Copy of Template trip');
    await page.getByLabel('End date',{exact:true}).fill(date(0));await page.getByRole('button',{name:'Save duplicate'}).click();
    await expect(page.getByRole('heading',{name:'Copy of Template trip',exact:true})).toBeVisible();
    const copyId=new URL(page.url()).pathname.split('/').at(-1),copy=await rpc(api,A,'get_list',{id:copyId});
    expect(copy.durationDays).toBe(1);expect(copy.items.find(item=>item.name==='Lightweight shirts').quantity).toBe(5);expect(copy.items.every(item=>!item.isPacked)).toBe(true);
    page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Generate fresh checklist'}).click();
    await expect.poll(async()=> (await rpc(api,A,'get_list',{id:copyId})).items.find(item=>item.name==='Lightweight shirts').quantity).toBe(1);
    expect((await rpc(api,A,'get_list',{id:sourceId})).items).toEqual(source.items);
    await page.goto(`/templates/${templateId}`);await page.getByLabel('Quantity',{exact:true}).fill('7');await page.getByRole('button',{name:'Save template'}).click();
    await expect.poll(async()=> (await rpc(api,A,'get_template',{id:templateId})).items[0].quantity).toBe(7);
    expect((await rpc(api,A,'get_list',{id:sourceId})).items).toEqual(source.items);
    page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('button',{name:'Delete template permanently'}).click();expect((await rpc(api,A,'get_template',{id:templateId})).id).toBe(templateId);
    page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Delete template permanently'}).click();await expect(page.getByRole('heading',{name:'Your packing templates'})).toBeVisible();
    expect((await rpc(api,A,'get_list',{id:sourceId})).items).toEqual(source.items);
  }finally{await page.evaluate(()=>{for(const input of document.querySelectorAll('input[type=password]'))input.value='';}).catch(()=>{});await api.cleanup();}
});

test('M3: authenticated legacy import needs consent, keeps bytes and is not reoffered after list deletion',async({page})=>{
  test.setTimeout(90000);
  const api=await syntheticAccounts(1,{credentials:true}),[A]=api.accounts;
  const legacy={schemaVersion:1,formInputs:{durationDays:null,tripType:null,weather:null},generatedFor:{durationDays:3,tripType:'City',weather:'Mild'},items:[{id:'old',name:'Book',category:'Accessories',quantity:2,isPacked:true,source:'custom',recommendationKey:null}]};
  const raw=JSON.stringify(legacy,null,2);
  try{
    await providers(page);await page.goto('/login');await page.evaluate(value=>localStorage.setItem('packmate.state',value),raw);await login(page,A);
    await page.getByRole('link',{name:'Your saved trips'}).click();await expect(page.getByRole('button',{name:'Import old list'})).toBeVisible();
    page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('button',{name:'Import old list'}).click();expect(await rpc(api,A,'lists')).toEqual([]);
    page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Import old list'}).click();await expect(page.getByRole('heading',{name:'Imported packing list',exact:true})).toBeVisible();
    const id=new URL(page.url()).pathname.split('/').at(-1),imported=await rpc(api,A,'get_list',{id});
    expect(imported.items[0].isPacked).toBe(true);expect(imported.formInputs).toEqual(legacy.formInputs);expect(await page.evaluate(()=>localStorage.getItem('packmate.state'))).toBe(raw);
    page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Delete list permanently'}).click();await expect(page.getByRole('heading',{name:'Your packing lists'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Import old list'})).toHaveCount(0);expect(await page.evaluate(()=>localStorage.getItem('packmate.state'))).toBe(raw);
  }finally{await page.evaluate(()=>{for(const input of document.querySelectorAll('input[type=password]'))input.value='';}).catch(()=>{});await api.cleanup();}
});
