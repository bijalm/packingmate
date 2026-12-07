import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';
import { generateRecommendations } from '../../src/domain/recommendations.js';

let api, A, B;
before(async () => { api = await syntheticAccounts(); [A,B] = api.accounts; });
after(async () => { await api?.cleanup(); });
const start = new Date().toISOString().slice(0,10);
const end = new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const destination = { id: 1, name: 'Test city', country: 'Test country', latitude: 0, longitude: 0, timezone: 'UTC' };
const details = { destination, startDate: start, endDate: end, tripType: 'Beach', weather: { source: 'manual', category: 'Hot', forecast: null }, laundry: { enabled: false, interval: null } };
const create = (account = A, extra = {}) => rpc(api,account,'create_list',{ id: randomUUID(), title: 'Test trip', details, ...extra });
const remove = list => rpc(api,A,'delete_list',{ id:list.id, revision:list.revision, confirmed:true });

test('RPC: automatic generation requires matching complete forecast dates, category and destination', async () => {
  const forecast = { available:true, averageC:25, category:'Hot', fetchedAt:new Date().toISOString(), provider:'Open-Meteo', coverageStart:start, coverageEnd:end, location:{latitude:0,longitude:0,timezone:'UTC'} };
  const automatic = weather => ({ ...details, weather });
  const weather = {source:'forecast',category:'Hot',forecast};
  const list = await create(A,{details:automatic(weather)});
  await remove(list);
  const count = (await rpc(api,A,'lists')).length;
  for (const changed of [
    {...forecast,location:{...forecast.location,latitude:1}},
    {...forecast,coverageStart:end},
    {...forecast,location:null},
    {...forecast,fetchedAt:'infinity'},
  ]) await assert.rejects(create(A,{details:automatic({...weather,forecast:changed})}));
  await assert.rejects(create(A,{details:automatic({...weather,category:'Cold'})}));
  assert.equal((await rpc(api,A,'lists')).length,count);
  const manual = await create(A,{details:automatic({source:'manual',category:'Cold',forecast})});
  assert.ok(manual.items.some(item=>item.name==='Warm coat'));
  await remove(manual);
});

test('RPC: normal generation matches shared rules; create retry is idempotent and malformed input is atomic', async () => {
  const payload = { id: randomUUID(), title: '  Trip 😀  ', details };
  const first = await rpc(api,A,'create_list',payload);
  assert.equal(first.title,'Trip 😀'); assert.equal(first.durationDays,3); assert.equal(first.revision,1);
  const expected = generateRecommendations({ durationDays:3, tripType:'Beach', weather:'Hot' });
  assert.deepEqual(first.items.map(({ name,category,quantity,isPacked,source,recommendationKey })=>({ name,category,quantity,isPacked,source,recommendationKey })),expected.map(({ name,category,quantity,isPacked,source,recommendationKey })=>({ name,category,quantity,isPacked,source,recommendationKey })));
  assert.equal((await rpc(api,A,'create_list',payload)).id,first.id);
  await assert.rejects(rpc(api,A,'create_list',{ ...payload,title:'Changed retry' }), error=>error.code==='40001');
  const beforeCount = (await rpc(api,A,'lists')).length;
  await assert.rejects(create(A,{ details:{ ...details,endDate:'2000-01-01' } }));
  assert.equal((await rpc(api,A,'lists')).length,beforeCount);
  await remove(first);
});
test('RPC: checklist writes use shared revisions and cannot commit unsaved details; invalid/foreign children leave data unchanged', async () => {
  let list = await create();
  const original = structuredClone(list);
  list = await rpc(api,A,'set_packed',{ id:list.id,revision:list.revision,itemId:list.items[0].id,isPacked:true });
  assert.equal(list.revision,2); assert.equal(list.items[0].isPacked,true);
  assert.deepEqual(list.tripInputs,original.tripInputs); assert.deepEqual(list.generatedFor,original.generatedFor);
  await assert.rejects(rpc(api,A,'set_packed',{ id:list.id,revision:1,itemId:list.items[1].id,isPacked:true }),error=>error.code==='40001');
  await assert.rejects(rpc(api,A,'set_packed',{ id:list.id,revision:2,itemId:list.items[1].id,isPacked:true,details:{title:'must not leak'} }));
  list = await rpc(api,A,'add_item',{ id:list.id,revision:list.revision,item:{ name:' <Book> ',category:'Accessories',quantity:2 } });
  assert.ok(list.items.some(item=>item.name==='<Book>' && !item.isPacked));
  await assert.rejects(rpc(api,A,'add_item',{ id:list.id,revision:list.revision,item:{ name:' <BOOK> ',category:'Documents',quantity:1 } }));
  const foreign = await create(B);
  await assert.rejects(rpc(api,A,'remove_item',{ id:list.id,revision:list.revision,itemId:foreign.items[0].id }),error=>error.code==='42501');
  assert.deepEqual(await rpc(api,A,'get_list',{id:list.id}),list);
  const items = structuredClone(list.items), generated = structuredClone(list.generatedFor);
  list = await rpc(api,A,'save_details',{ id:list.id,revision:list.revision,title:'Saved title',details:{ ...details,laundry:{enabled:true,interval:1},weather:{source:'manual',category:'Cold',forecast:null} } });
  assert.deepEqual(list.items,items); assert.deepEqual(list.generatedFor,generated);
  list = await rpc(api,A,'regenerate',{id:list.id,revision:list.revision,details:{ ...details,laundry:{enabled:true,interval:1} },confirmed:true});
  assert.ok(list.items.every(item=>!item.isPacked)); assert.equal(list.items[0].quantity,1); assert.ok(!list.items.some(item=>item.name==='<Book>'));
  await remove(list);
  await rpc(api,B,'delete_list',{id:foreign.id,revision:foreign.revision,confirmed:true});
});
test('RPC: template creation/application/editing/copy quantities are independent and source/child identity is authorized', async () => {
  let template = await rpc(api,A,'save_template',{id:randomUUID(),title:'Fixed clothing',items:[{name:' lightweight SHIRTS ',category:'Accessories',quantity:5}]});
  let list = await create(A,{templateId:template.id,templateRevision:template.revision});
  assert.equal(list.items[0].quantity,5); assert.equal(list.items[0].category,'Accessories'); assert.equal(list.items[0].source,'custom');
  const oldId=template.items[0].id;
  template=await rpc(api,A,'save_template',{id:template.id,revision:template.revision,title:template.title,items:[{id:oldId,name:template.items[0].name,category:'Accessories',quantity:7}]});
  assert.equal(template.items[0].id,oldId);
  assert.equal((await rpc(api,A,'get_list',{id:list.id})).items[0].quantity,5);
  await assert.rejects(rpc(api,B,'get_template',{id:template.id}),error=>error.code==='42501');
  await assert.rejects(create(B,{templateId:template.id,templateRevision:template.revision}),error=>error.code==='42501');
  const copy=await rpc(api,A,'duplicate_list',{id:randomUUID(),title:'Copy',sourceId:list.id,sourceRevision:list.revision});
  assert.equal(copy.items[0].quantity,5); assert.ok(copy.items.every(item=>!item.isPacked));
  assert.ok(copy.items.every(item=>!list.items.some(original=>original.id===item.id)));
  await rpc(api,A,'delete_template',{id:template.id,revision:template.revision,confirmed:true});
  list=await rpc(api,A,'regenerate',{id:list.id,revision:list.revision,details,confirmed:true});
  assert.equal(list.items[0].quantity,3);
  await remove(copy); await remove(list);
});
test('RPC: frozen legacy snapshots preserve actual contents, form/generated inputs and durable import receipts', async () => {
  const fixture=JSON.parse(await readFile(new URL('../fixtures/v1/baseline.json',import.meta.url),'utf8'));
  for (const snapshot of fixture.snapshots) {
    const state=snapshot.state, importKey=createHash('sha256').update(JSON.stringify(state)).digest('hex');
    if (!state.generatedFor) {
      await assert.rejects(rpc(api,A,'import_list',{id:randomUUID(),title:'No list',state,importKey,confirmed:true}));
      continue;
    }
    const payload={id:randomUUID(),title:'Imported',state,importKey,confirmed:true};
    const imported=await rpc(api,A,'import_list',payload); const list=imported.list;
    assert.deepEqual(list.formInputs,state.formInputs);
    assert.equal(list.generatedFor.durationDays,state.generatedFor.durationDays);
    assert.deepEqual(list.items.map(({name,category,quantity,isPacked,source,recommendationKey})=>({name,category,quantity,isPacked,source,recommendationKey})),state.items.map(({name,category,quantity,isPacked,source,recommendationKey})=>({name,category,quantity,isPacked,source,recommendationKey})));
    assert.equal((await rpc(api,A,'import_list',payload)).list.id,list.id);
    const changed=await rpc(api,A,'save_details',{id:list.id,revision:list.revision,title:'Legacy title edit'});
    assert.deepEqual(changed.items,list.items);
    await assert.rejects(rpc(api,A,'regenerate',{id:list.id,revision:changed.revision,details:{},confirmed:true}));
    await remove(changed);
    const repeated=await rpc(api,A,'import_list',payload);
    assert.equal(repeated.alreadyImported,true); assert.equal(repeated.list,null);
  }
});
test('RPC: anonymous/A/B raw routes and private helpers cannot expose owned data', async () => {
  const list=await create();
  for(const account of [undefined,B]) {
    await assert.rejects(rpc(api,account,'get_list',{id:list.id}));
    await assert.rejects(rpc(api,account,'delete_list',{id:list.id,revision:list.revision,confirmed:true}));
    for(const table of ['packing_lists','packing_items','templates','template_items','import_receipts']) {
      const response=await api.request(`/rest/v1/${table}?select=*`,{token:account?.token});
      assert.ok([401,403].includes(response.status),`${table} must deny raw reads`);
    }
    const helper=await api.request('/rest/v1/rpc/packmate_cleanup_owner',{method:'POST',token:account?.token,body:{target:A.id,moment:new Date().toISOString()}});
    assert.ok([401,403,404].includes(helper.status));
  }
  assert.deepEqual(await rpc(api,A,'get_list',{id:list.id}),list);
  await remove(list);
  assert.equal(await sql(`select count(*) from public.packing_lists where owner_id=${quoteSql(A.id)};`),'0');
});

test('dashboard ordering: most recently updated list first and templates alphabetically by title',async()=>{
  const first=await create(A,{title:'First trip'}),second=await create(A,{title:'Second trip'});
  assert.deepEqual((await rpc(api,A,'lists')).map(list=>list.id),[second.id,first.id]);
  const updated=await rpc(api,A,'save_details',{id:first.id,revision:first.revision,title:'Updated first trip'});
  assert.deepEqual((await rpc(api,A,'lists')).map(list=>list.id),[first.id,second.id]);
  const templates=[];
  for(const title of ['Zebra','Apple']) templates.push(await rpc(api,A,'save_template',{id:randomUUID(),title,items:[{name:'Book',category:'Accessories',quantity:1}]}));
  assert.deepEqual((await rpc(api,A,'templates')).map(template=>template.title),['Apple','Zebra']);
  await remove(updated);await remove(second);
  for(const template of templates)await rpc(api,A,'delete_template',{id:template.id,revision:template.revision,confirmed:true});
});
