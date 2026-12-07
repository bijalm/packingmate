import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql } from './helpers.js';

let api;
before(async()=>{api=await syntheticAccounts(2);});
after(async()=>{await api?.cleanup();});
const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const details={destination:{id:1,name:'Test city',latitude:0,longitude:0,timezone:'UTC'},startDate:date(0),endDate:date(1),tripType:null,weather:{source:'manual',category:'Hot',forecast:null},laundry:{enabled:false,interval:null}};

test('authorization: all raw CRUD/nested routes deny anonymous and both tokens, and helpers stay private',async()=>{
  for(const account of [null,...api.accounts]) for(const table of ['packing_lists','packing_items','templates','template_items','import_receipts']){
    for(const method of ['GET','POST','PATCH','DELETE']){
      const filter=method==='DELETE'||method==='PATCH'?`?${table==='import_receipts'?'owner_id':'id'}=eq.${randomUUID()}`:'';
      const response=await api.request(`/rest/v1/${table}${filter}`,{token:account?.token,method,...(['POST','PATCH'].includes(method)?{body:{}}:{})});
      assert.ok([401,403].includes(response.status),`${table} ${method} must be denied`);
    }
    if(table==='packing_lists'||table==='templates'){
      const child=table==='packing_lists'?'packing_items':'template_items';
      const response=await api.request(`/rest/v1/${table}?select=*,${child}(*)`,{token:account?.token});
      assert.ok([401,403].includes(response.status));
    }
  }
  const exposed=JSON.parse(await sql(`select coalesce(json_agg(p.proname),'[]') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'packmate_%' and p.proname not in ('packmate_api','packmate_live_owner') and (has_function_privilege('authenticated',p.oid,'EXECUTE') or has_function_privilege('anon',p.oid,'EXECUTE'));`));
  assert.deepEqual(exposed,[]);
  assert.equal(await sql(`select bool_and(prosecdef and proconfig @> array['search_path=""']) from pg_proc where proname in ('packmate_api','packmate_live_owner','packmate_template_minimum');`),'t');
});

test('authorization: every list/template mutation rejects foreign targets and sources in both directions without changing them',async()=>{
  const fixtures=[];
  for(const account of api.accounts){
    const list=await rpc(api,account,'create_list',{id:randomUUID(),title:'Owned',details});
    const template=await rpc(api,account,'save_template',{id:randomUUID(),title:'Owned template',items:[{name:'Book',category:'Accessories',quantity:1}]});
    fixtures.push({account,list,template});
  }
  for(let index=0;index<2;index++){
    const attacker=fixtures[index], victim=fixtures[1-index], list=victim.list, template=victim.template;
    const target={id:list.id,revision:list.revision};
    const attacks=[
      ['get_list',{id:list.id}], ['save_details',{...target,title:'Forged'}],
      ['set_packed',{...target,itemId:list.items[0].id,isPacked:true}],
      ['add_item',{...target,item:{name:'Forged',category:'Accessories',quantity:1}}],
      ['remove_item',{...target,itemId:list.items[0].id}],
      ['regenerate',{...target,details,confirmed:true}],['delete_list',{...target,confirmed:true}],
      ['duplicate_list',{id:randomUUID(),title:'Foreign source',sourceId:list.id,sourceRevision:list.revision}],
      ['create_list',{id:randomUUID(),title:'Foreign template',details,templateId:template.id,templateRevision:template.revision}],
      ['save_template',{id:randomUUID(),title:'Foreign source',sourceId:list.id,sourceRevision:list.revision}],
      ['get_template',{id:template.id}],
      ['save_template',{id:template.id,revision:template.revision,title:'Forged',items:[{name:'Book',category:'Accessories',quantity:1}]}],
      ['delete_template',{id:template.id,revision:template.revision,confirmed:true}],
      ['create_list',{id:randomUUID(),ownerId:victim.account.id,title:'Forged owner',details}],
      ['set_packed',{id:attacker.list.id,revision:attacker.list.revision,itemId:list.items[0].id,isPacked:true}],
      ['save_template',{id:attacker.template.id,revision:attacker.template.revision,title:'Forged child',items:[{id:template.items[0].id,name:'Book',category:'Accessories',quantity:1}]}],
    ];
    for(const [action,payload] of attacks) await assert.rejects(rpc(api,attacker.account,action,payload),`${action} must reject foreign identity`);
    assert.deepEqual(await rpc(api,victim.account,'get_list',{id:list.id}),list);
    assert.deepEqual(await rpc(api,victim.account,'get_template',{id:template.id}),template);
    assert.deepEqual(await rpc(api,attacker.account,'get_list',{id:attacker.list.id}),attacker.list);
    assert.deepEqual(await rpc(api,attacker.account,'get_template',{id:attacker.template.id}),attacker.template);
  }
});

test('authorization: deleting the synthetic identity denies its still-unexpired token',async()=>{
  const disposable=await syntheticAccounts(1);
  const [account]=disposable.accounts;
  await rpc(disposable,account,'create_list',{id:randomUUID(),title:'Deleted owner',details});
  await disposable.cleanup();
  for(const action of ['lists','templates','import_status']) await assert.rejects(rpc(disposable,account,action,action==='import_status'?{importKey:'a'.repeat(64)}:{}),error=>[401,403].includes(error.status));
});
