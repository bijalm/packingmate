import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createDeleteAccountHandler } from '../../supabase/functions/delete-account/handler.js';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';

test('account deletion: real password verification, owner cascade, old-token denial and unrelated-account preservation',async()=>{
  const api=await syntheticAccounts(2,{credentials:true});
  const [A,B]=api.accounts;
  const state={schemaVersion:1,formInputs:{durationDays:1,tripType:'City',weather:'Mild'},generatedFor:{durationDays:1,tripType:'City',weather:'Mild'},items:[{id:'old',name:'Book',category:'Accessories',quantity:1,isPacked:true,source:'custom',recommendationKey:null}]};
  try{
    const lists=[],templates=[];
    for(const account of [A,B]){
      lists.push((await rpc(api,account,'import_list',{id:randomUUID(),title:'Deletion fixture',state,importKey:'d'.repeat(64),confirmed:true})).list);
      templates.push(await rpc(api,account,'save_template',{id:randomUUID(),title:'Deletion fixture',items:[{name:'Book',category:'Accessories',quantity:1}]}));
    }
    const handler=createDeleteAccountHandler({supabaseUrl:api.settings.API_URL,publishableKey:api.settings.ANON_KEY??api.settings.PUBLISHABLE_KEY,serviceKey:api.settings.SERVICE_ROLE_KEY??api.settings.SECRET_KEY,allowedOrigins:['http://127.0.0.1:5175']});
    const attempt=(password,extra={})=>handler(new Request(`${api.settings.API_URL}/functions/v1/delete-account`,{method:'POST',headers:{Origin:'http://127.0.0.1:5175',Authorization:`Bearer ${A.token}`,'Content-Type':'application/json'},body:JSON.stringify({password,confirmed:true,...extra})}));
    assert.equal((await attempt('wrong-password')).status,403);
    assert.equal((await attempt(A.credentials.password,{ownerId:B.id})).status,400);
    assert.deepEqual(await rpc(api,A,'get_list',{id:lists[0].id}),lists[0]);
    const response=await attempt(A.credentials.password);assert.equal(response.status,200);assert.deepEqual(await response.json(),{deleted:true});
    await assert.rejects(rpc(api,A,'lists'),error=>[401,403].includes(error.status));
    assert.equal((await attempt(A.credentials.password)).status,401);
    assert.deepEqual(await rpc(api,B,'get_list',{id:lists[1].id}),lists[1]);
    assert.deepEqual(await rpc(api,B,'get_template',{id:templates[1].id}),templates[1]);
    assert.equal((await rpc(api,B,'import_status',{importKey:'d'.repeat(64)})).imported,true);
    assert.equal(await sql(`select (select count(*) from public.packing_lists where owner_id=${quoteSql(A.id)})+(select count(*) from public.packing_items where list_id=${quoteSql(lists[0].id)})+(select count(*) from public.templates where owner_id=${quoteSql(A.id)})+(select count(*) from public.template_items where template_id=${quoteSql(templates[0].id)})+(select count(*) from public.import_receipts where owner_id=${quoteSql(A.id)});`),'0');
  }finally{await api.cleanup();}
});
