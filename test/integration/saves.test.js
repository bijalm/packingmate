import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { syntheticAccounts } from './helpers.js';
import { createCloudRepository, RepositoryError } from '../../src/data/repository.js';
import { createListEditor } from '../../src/data/list-editor.js';

function repository(api,account){
  const client=createClient(api.settings.API_URL,api.settings.ANON_KEY??api.settings.PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{headers:{Authorization:`Bearer ${account.token}`}}});
  const controller={getSnapshot:()=>({status:'authenticated',account,epoch:1}),getClient:()=>client,isCurrent:(epoch,id)=>epoch===1&&id===account.id,subscribe:()=>()=>{},expire(){},setDraft(){}};
  return {repo:createCloudRepository(controller),controller,client};
}
const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const details={destination:{id:1,name:'Synthetic city',latitude:0,longitude:0,timezone:'UTC'},startDate:date(0),endDate:date(2),tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}};

test('saved repository/editor: two real clients retain conflicts and separate detail saves from checklist autosave',async()=>{
  const api=await syntheticAccounts(),[A,B]=api.accounts;
  const one=repository(api,A),two=repository(api,A),other=repository(api,B);
  let first,second;
  try{
    const list=await one.repo.write('create_list',{id:randomUUID(),title:'Saved fixture',details});
    const fetched=await two.repo.read('get_list',{id:list.id});assert.deepEqual(fetched,list);
    await assert.rejects(other.repo.read('get_list',{id:list.id}),error=>error.kind==='unavailable');
    first=createListEditor({repository:one.repo,controller:one.controller,list});
    second=createListEditor({repository:two.repo,controller:two.controller,list:fetched,confirm:()=>false});
    const form=first.getSnapshot().form;form.title='Unsaved title';form.details.laundry={enabled:true,interval:1};
    first.editForm(form);
    assert.equal(await first.setPacked(list.items[0].id,true),true);
    let cloud=await two.repo.read('get_list',{id:list.id});
    assert.equal(cloud.title,'Saved fixture');assert.equal(cloud.tripInputs.laundry.enabled,false);assert.equal(cloud.items[0].isPacked,true);
    assert.equal(await second.setPacked(list.items[1].id,true),false);
    assert.equal(second.getSnapshot().error.kind,'conflict');assert.equal(second.getSnapshot().items[1].isPacked,true);
    assert.equal(await second.reload(),false);assert.equal(second.getSnapshot().items[1].isPacked,true);
    const actualItems=cloud.items;
    assert.equal(await first.saveDetails(),true);
    cloud=await two.repo.read('get_list',{id:list.id});
    assert.equal(cloud.title,'Unsaved title');assert.equal(cloud.tripInputs.laundry.enabled,true);assert.deepEqual(cloud.items,actualItems);
    assert.deepEqual(cloud.generatedFor,list.generatedFor);
  }finally{first?.dispose();second?.dispose();for(const value of [one,two,other]){value.repo.dispose();value.client.auth.stopAutoRefresh();}await api.cleanup();}
});

test('saved repository/editor: lost acknowledgement cannot claim Saved or duplicate a committed item mutation',async()=>{
  const api=await syntheticAccounts(1),[A]=api.accounts,connection=repository(api,A);let editor;
  try{
    const list=await connection.repo.write('create_list',{id:randomUUID(),title:'Lost acknowledgement',details});
    let lose=true;
    const uncertain={ownerId:A.id,read:connection.repo.read,async write(action,payload){
      const result=await connection.repo.write(action,payload);
      if(lose){lose=false;throw new RepositoryError('unsaved','Acknowledgement lost');}return result;
    }};
    editor=createListEditor({repository:uncertain,controller:connection.controller,list,confirm:()=>true});
    const result=editor.addItem({name:'Camera',category:'Accessories',quantity:'2'});
    assert.equal(await result.result,false);assert.equal(editor.getSnapshot().status,'unsaved');
    assert.equal((await connection.repo.read('get_list',{id:list.id})).items.filter(item=>item.name==='Camera').length,1);
    assert.equal(await editor.retry(),false);assert.equal(editor.getSnapshot().error.kind,'conflict');
    assert.equal(await editor.reload(),true);assert.equal(editor.getSnapshot().status,'saved');
    assert.equal(editor.getSnapshot().items.filter(item=>item.name==='Camera').length,1);
  }finally{editor?.dispose();connection.repo.dispose();connection.client.auth.stopAutoRefresh();await api.cleanup();}
});
