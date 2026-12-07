import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';

test('recovery rehearsal: restored deleted rows and overdue dates remain blocked until trusted reconciliation',async()=>{
  const api=await syntheticAccounts(2),[A,B]=api.accounts;
  const state={schemaVersion:1,formInputs:{durationDays:2,tripType:'City',weather:'Mild'},generatedFor:{durationDays:2,tripType:'City',weather:'Mild'},items:[{id:'old',name:'Book',category:'Accessories',quantity:2,isPacked:true,source:'custom',recommendationKey:null}]};
  const create=async(account,key)=>(await rpc(api,account,'import_list',{id:randomUUID(),title:'Synthetic recovery',state,importKey:key.repeat(64),confirmed:true})).list;
  let blocked=false;
  try{
    const deleted=await create(A,'a'),expired=await create(A,'b'),foreign=await create(B,'c');
    const snapshot=await sql(`select row_to_json(p) from public.packing_lists p where id=${quoteSql(deleted.id)};`);
    await rpc(api,A,'delete_list',{id:deleted.id,revision:deleted.revision,confirmed:true});
    await sql('revoke execute on function public.packmate_api(text,jsonb) from authenticated;');blocked=true;
    // Synthetic restore into a blocked local backend, never a customer backup.
    await sql(`insert into public.packing_lists select * from json_populate_record(null::public.packing_lists,${quoteSql(snapshot)}::json);
      update public.packing_lists set destination='{"id":1,"name":"Synthetic","latitude":0,"longitude":0,"timezone":"UTC"}'::jsonb,lifecycle='dated',start_date='2020-06-01',end_date='2020-06-02' where id=${quoteSql(expired.id)};`);
    for(const account of [A,B]) await assert.rejects(rpc(api,account,'lists'),error=>[401,403].includes(error.status));
    assert.equal(await sql("select has_function_privilege('authenticated','public.packmate_api(text,jsonb)','EXECUTE');"),'f');
    // A trusted deletion inventory is mandatory. If unavailable, leave the
    // backend blocked; never infer deletion history from restored rows alone.
    await sql(`delete from public.packing_lists where id=${quoteSql(deleted.id)}; select public.packmate_cleanup_all();`);
    await sql('grant execute on function public.packmate_api(text,jsonb) to authenticated;');blocked=false;
    await assert.rejects(rpc(api,A,'get_list',{id:deleted.id}));
    const cleaned=await rpc(api,A,'get_list',{id:expired.id});
    assert.equal(cleaned.startDate,null);assert.equal(cleaned.endDate,null);assert.equal(cleaned.season,'Summer');
    assert.deepEqual(cleaned.items,expired.items);
    assert.deepEqual(await rpc(api,B,'get_list',{id:foreign.id}),foreign);
  }finally{
    if(blocked)await sql('grant execute on function public.packmate_api(text,jsonb) to authenticated;');
    await api.cleanup();
  }
});
