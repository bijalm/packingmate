import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';

test('duplication: legacy and completed sources require new valid dates, retain actual quantities and keep truthful provenance',async()=>{
  const api=await syntheticAccounts(1),[owner]=api.accounts;
  const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
  const details={destination:{id:1,name:'Test city',latitude:0,longitude:0,timezone:'UTC'},startDate:date(0),endDate:date(0),tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}};
  const state={schemaVersion:1,formInputs:{durationDays:null,tripType:null,weather:null},generatedFor:{durationDays:3,tripType:'City',weather:'Mild'},items:[{id:'old',name:'Shirts',category:'Clothing',quantity:7,isPacked:true,source:'custom',recommendationKey:null}]};
  try{
    const source=(await rpc(api,owner,'import_list',{id:randomUUID(),title:'Legacy',state,importKey:'f'.repeat(64),confirmed:true})).list;
    await assert.rejects(rpc(api,owner,'duplicate_list',{id:randomUUID(),title:'No dates',sourceId:source.id,sourceRevision:source.revision}));
    const copy=await rpc(api,owner,'duplicate_list',{id:randomUUID(),title:'One-day copy',sourceId:source.id,sourceRevision:source.revision,details});
    assert.equal(copy.durationDays,1);assert.equal(copy.items[0].quantity,7);assert.equal(copy.items[0].isPacked,false);assert.notEqual(copy.items[0].id,source.items[0].id);assert.deepEqual(copy.generatedFor,source.generatedFor);
    await sql(`update public.packing_lists set start_date='2020-06-01',end_date='2020-06-01' where id=${quoteSql(copy.id)};`);
    const complete=await rpc(api,owner,'get_list',{id:copy.id});assert.equal(complete.lifecycle,'season-only');
    await assert.rejects(rpc(api,owner,'duplicate_list',{id:randomUUID(),title:'Missing new dates',sourceId:complete.id,sourceRevision:complete.revision}));
    const reused=await rpc(api,owner,'duplicate_list',{id:randomUUID(),title:'New dated copy',sourceId:complete.id,sourceRevision:complete.revision,details});
    assert.equal(reused.items[0].quantity,7);assert.equal(reused.durationDays,1);assert.equal(reused.generatedFor.dateProvenance,'legacy');
    assert.equal((await rpc(api,owner,'lists')).length,3);
  }finally{await api.cleanup();}
});
