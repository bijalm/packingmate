import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc } from './helpers.js';

test('templates: own saved contents become independent fixed definitions, exact overrides precede later regeneration reset',async()=>{
  const api=await syntheticAccounts(1),[owner]=api.accounts;
  const day=new Date().toISOString().slice(0,10),end=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
  const details={destination:{id:1,name:'Test city',latitude:0,longitude:0,timezone:'UTC'},startDate:day,endDate:end,tripType:'Beach',weather:{source:'manual',category:'Hot',forecast:null},laundry:{enabled:false,interval:null}};
  try{
    let source=await rpc(api,owner,'create_list',{id:randomUUID(),title:'Actual source',details});
    source=await rpc(api,owner,'remove_item',{id:source.id,revision:source.revision,itemId:source.items.find(item=>item.name==='Swimsuit').id});
    source=await rpc(api,owner,'add_item',{id:source.id,revision:source.revision,item:{name:'Book',category:'Accessories',quantity:2}});
    let template=await rpc(api,owner,'save_template',{id:randomUUID(),title:'From saved list',sourceId:source.id,sourceRevision:source.revision});
    const definitions=items=>items.map(({name,category,quantity})=>({name,category,quantity}));
    assert.deepEqual(definitions(template.items),definitions(source.items));
    assert.ok(template.items.every(item=>!('isPacked'in item)&&!('recommendationKey'in item)));
    assert.ok(!('destination'in template)&&!('startDate'in template));
    const unchanged=structuredClone(template);
    await assert.rejects(rpc(api,owner,'save_template',{id:template.id,revision:template.revision,title:template.title,items:[...template.items,{name:' BOOK ',category:'Accessories',quantity:1}]}));
    assert.deepEqual(await rpc(api,owner,'get_template',{id:template.id}),unchanged);
    template=await rpc(api,owner,'save_template',{id:template.id,revision:template.revision,title:template.title,items:template.items.map(({id,name,category,quantity})=>({id,name,category:name==='Lightweight shirts'?'Accessories':category,quantity:name==='Lightweight shirts'?5:quantity}))});
    await rpc(api,owner,'delete_list',{id:source.id,revision:source.revision,confirmed:true});
    assert.deepEqual(await rpc(api,owner,'get_template',{id:template.id}),template);
    const washed={...details,laundry:{enabled:true,interval:1}};
    let list=await rpc(api,owner,'create_list',{id:randomUUID(),title:'Applied definitions',details:washed,templateId:template.id,templateRevision:template.revision});
    assert.equal(list.items.find(item=>item.name==='Lightweight shirts').quantity,5);
    assert.equal(list.items.find(item=>item.name==='Lightweight shirts').category,'Accessories');
    assert.ok(list.items.some(item=>item.name==='Swimsuit'));
    const applied=structuredClone(list.items);
    await rpc(api,owner,'delete_template',{id:template.id,revision:template.revision,confirmed:true});
    assert.deepEqual((await rpc(api,owner,'get_list',{id:list.id})).items,applied);
    list=await rpc(api,owner,'regenerate',{id:list.id,revision:list.revision,details:washed,confirmed:true});
    assert.equal(list.items.find(item=>item.name==='Lightweight shirts').quantity,1);assert.ok(!list.items.some(item=>item.name==='Book'));
  }finally{await api.cleanup();}
});
