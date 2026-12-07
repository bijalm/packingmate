import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { syntheticAccounts, rpc } from './helpers.js';

let api, A, B;
before(async()=>{api=await syntheticAccounts(2);[A,B]=api.accounts;});
after(async()=>{await api?.cleanup();});
const state={schemaVersion:1,formInputs:{durationDays:2,tripType:'City',weather:'Mild'},generatedFor:{durationDays:2,tripType:'City',weather:'Mild'},items:[{id:'old',name:'Book',category:'Accessories',quantity:2,isPacked:true,source:'custom',recommendationKey:null}]};
const importKey=createHash('sha256').update(JSON.stringify(state)).digest('hex');
const importList=account=>rpc(api,account,'import_list',{id:randomUUID(),title:'Security fixture',state,importKey,confirmed:true});

test('security: receipts and identical import fingerprints are account isolated, including deletion and retries',async()=>{
  const first=await importList(A);
  assert.equal((await rpc(api,A,'import_status',{importKey})).imported,true);
  assert.equal((await rpc(api,B,'import_status',{importKey})).imported,false);
  const second=await importList(B);
  assert.notEqual(first.list.id,second.list.id);
  await assert.rejects(rpc(api,B,'import_status',{importKey,ownerId:A.id}));
  await rpc(api,A,'delete_list',{id:first.list.id,revision:first.list.revision,confirmed:true});
  const retry=await importList(A);
  assert.equal(retry.alreadyImported,true);assert.equal(retry.list,null);
  assert.deepEqual(await rpc(api,B,'get_list',{id:second.list.id}),second.list);
});

test('security: fractional raw JSON, omitted consent and forged revisions roll back without touching acknowledged data',async()=>{
  const {list}=await importList(B);
  const payload={action:'add_item',payload:{id:list.id,revision:list.revision,item:{name:'Fraction',category:'Accessories',quantity:1}}};
  const raw=JSON.stringify(payload).replace('"quantity":1','"quantity":1.0000000000000001');
  const response=await fetch(`${api.settings.API_URL}/rest/v1/rpc/packmate_api`,{method:'POST',headers:{apikey:api.settings.ANON_KEY??api.settings.PUBLISHABLE_KEY,Authorization:`Bearer ${B.token}`,'Content-Type':'application/json'},body:raw});
  assert.equal(response.ok,false);
  for(const revision of [null,0,-1,1.5,'1',9007199254740992]) await assert.rejects(rpc(api,B,'save_details',{id:list.id,revision,title:'Forged'}));
  for(const confirmed of [undefined,false,'true',1]) await assert.rejects(rpc(api,B,'delete_list',{id:list.id,revision:list.revision,confirmed}));
  await assert.rejects(rpc(api,A,'import_list',{id:randomUUID(),title:'No consent',state,importKey:'e'.repeat(64)}));
  assert.deepEqual(await rpc(api,B,'get_list',{id:list.id}),list);
});

test('security: anonymous and tampered tokens cannot invoke any application action',async()=>{
  const actions=['lists','templates','import_status','get_list','get_template','create_list','duplicate_list','import_list','save_details','set_packed','add_item','remove_item','regenerate','delete_list','save_template','delete_template'];
  const parts=A.token.split('.');
  const claims=JSON.parse(Buffer.from(parts[1],'base64url').toString());
  const forged=[parts[0],Buffer.from(JSON.stringify({...claims,sub:B.id})).toString('base64url'),parts[2]].join('.');
  for(const token of [undefined,forged]) for(const action of actions){
    const response=await api.request('/rest/v1/rpc/packmate_api',{method:'POST',token,body:{action,payload:{id:randomUUID()}}});
    assert.ok([401,403].includes(response.status),`${action} must require a verified live session`);
  }
});
