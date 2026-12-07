import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createListEditor } from '../src/data/list-editor.js';
import { RepositoryError } from '../src/data/repository.js';

function fixture(confirm=()=>true){
  let stored={id:randomUUID(),ownerId:randomUUID(),title:'Original',revision:1,destination:null,startDate:null,endDate:null,durationDays:3,
    tripInputs:{tripType:'City',weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}},
    items:[{id:randomUUID(),name:'Book',category:'Accessories',quantity:1,isPacked:false,source:'custom',recommendationKey:null}]};
  const calls=[], drafts=[];let fail=false, pause;
  const repository={ownerId:stored.ownerId,async read(){return structuredClone(stored);},async write(action,payload){
    calls.push({action,payload:structuredClone(payload)});if(pause)await pause;
    if(fail)throw new RepositoryError('conflict','Conflict');
    assert.equal(payload.revision,stored.revision);
    if(action==='set_packed')stored.items=stored.items.map(item=>item.id===payload.itemId?{...item,isPacked:payload.isPacked}:item);
    if(action==='add_item')stored.items.push({...payload.item,id:randomUUID(),source:'custom',recommendationKey:null,isPacked:false});
    if(action==='remove_item')stored.items=stored.items.filter(item=>item.id!==payload.itemId);
    if(action==='save_details'){stored.title=payload.title;stored.tripInputs={...stored.tripInputs,tripType:payload.details.tripType,weather:payload.details.weather,laundry:payload.details.laundry};}
    stored.revision++;return structuredClone(stored);
  }};
  const controller={setDraft(value,dirty){drafts.push({value:structuredClone(value),dirty});}};
  const editor=createListEditor({repository,controller,list:stored,confirm});
  return {editor,repository,calls,drafts,stored:()=>structuredClone(stored),fail(value){fail=value;},pause(value){pause=value;}};
}

test('editor: checklist autosave never commits unsaved details; explicit details saves preserve items',async()=>{
  const f=fixture(),first=f.editor.getSnapshot(),form=structuredClone(first.form);
  form.title='Draft';form.details.weather.category='Cold';form.details.laundry={enabled:true,interval:1};
  f.editor.editForm(form);
  const work=f.editor.setPacked(first.items[0].id,true);
  assert.equal(f.editor.getSnapshot().items[0].isPacked,true);await work;
  assert.equal(f.calls[0].action,'set_packed');assert.equal(f.calls[0].payload.details,undefined);
  assert.equal(f.stored().title,'Original');assert.equal(f.editor.getSnapshot().form.title,'Draft');
  const items=f.stored().items;assert.equal(await f.editor.saveDetails(),true);
  assert.deepEqual(f.stored().items,items);assert.equal(f.stored().title,'Draft');assert.equal(f.editor.getSnapshot().status,'saved');
});

test('editor: quick checklist changes serialize with acknowledged revisions; pending custom IDs are remapped',async()=>{
  const f=fixture(),id=f.editor.getSnapshot().items[0].id;
  await Promise.all([f.editor.setPacked(id,true),f.editor.setPacked(id,false)]);
  assert.deepEqual(f.calls.map(call=>call.payload.revision),[1,2]);assert.equal(f.stored().items[0].isPacked,false);
  const added=f.editor.addItem({name:'Camera',category:'Accessories',quantity:'2'});
  const temp=f.editor.getSnapshot().items.find(item=>item.name==='Camera').id;
  const packed=f.editor.setPacked(temp,true);await added.result;await packed;
  assert.equal(f.stored().items.find(item=>item.name==='Camera').isPacked,true);assert.equal(f.editor.getSnapshot().pending,0);
});

test('editor: conflict retains work, suppresses automatic retries and supports cancel/confirmed reload',async()=>{
  let approve=false;const f=fixture(()=>approve),id=f.editor.getSnapshot().items[0].id;
  f.fail(true);assert.equal(await f.editor.setPacked(id,true),false);
  assert.equal(f.editor.getSnapshot().status,'unsaved');assert.equal(f.editor.getSnapshot().items[0].isPacked,true);
  assert.equal(await f.editor.setPacked(id,false),false);assert.equal(f.calls.length,1);
  const before=f.editor.getSnapshot();assert.equal(await f.editor.reload(),false);assert.deepEqual(f.editor.getSnapshot(),before);
  f.fail(false);assert.equal(await f.editor.retry(),true);assert.equal(f.calls.length,3);
  f.editor.editForm({...f.editor.getSnapshot().form,title:'Keep until reload'});
  approve=true;assert.equal(await f.editor.reload(),true);assert.equal(f.editor.getSnapshot().form.title,'Original');
});

test('editor: invalid input makes no request, edits during save stay unsaved, foreign draft recovery is rejected',async()=>{
  const f=fixture();
  assert.ok(f.editor.addItem({name:' BOOK ',category:'Accessories',quantity:1}).errors.name);
  f.editor.editForm({...f.editor.getSnapshot().form,title:' '});assert.equal(await f.editor.saveDetails(),false);assert.equal(f.calls.length,0);
  f.editor.editForm({...f.editor.getSnapshot().form,title:'Sent'});
  let finish;f.pause(new Promise(resolve=>{finish=resolve;}));const pending=f.editor.saveDetails();
  await new Promise(resolve=>setTimeout(resolve,0));f.editor.editForm({...f.editor.getSnapshot().form,title:'Newer edit'});finish();await pending;
  assert.equal(f.stored().title,'Sent');assert.equal(f.editor.getSnapshot().form.title,'Newer edit');assert.equal(f.editor.getSnapshot().status,'unsaved');
  assert.equal(f.editor.restore({kind:'list',listId:f.stored().id,saved:{...f.stored(),ownerId:randomUUID()}}),false);
});

test('editor: retrying a failed explicit detail save sends only that requested snapshot and retains newer edits',async()=>{
  const f=fixture();f.editor.editForm({...f.editor.getSnapshot().form,title:'Requested save'});
  f.fail(true);assert.equal(await f.editor.saveDetails(),false);
  f.editor.editForm({...f.editor.getSnapshot().form,title:'Newer unsaved edit'});
  f.fail(false);assert.equal(await f.editor.retry(),true);
  assert.equal(f.stored().title,'Requested save');assert.equal(f.editor.getSnapshot().form.title,'Newer unsaved edit');
  assert.equal(f.editor.getSnapshot().status,'unsaved');
});

test('editor: delayed reload cannot overwrite newer input and a disposed queued editor makes no write',async()=>{
  const f=fixture();let finish;
  f.repository.read=()=>new Promise(resolve=>{finish=resolve;});
  const pending=f.editor.reload();await new Promise(resolve=>setTimeout(resolve,0));
  f.editor.editForm({...f.editor.getSnapshot().form,title:'New during reload'});finish(f.stored());
  assert.equal(await pending,false);assert.equal(f.editor.getSnapshot().form.title,'New during reload');
  const write=f.editor.setPacked(f.stored().items[0].id,true);f.editor.dispose();
  assert.equal(await write,false);assert.equal(f.calls.length,0);
});

test('editor: canceled generation preserves raw draft text, quantities and packed flags exactly',async()=>{
  const f=fixture(()=>false),form={...f.editor.getSnapshot().form,title:'  Keep raw title  '};
  f.editor.editForm(form);const before=f.editor.getSnapshot();
  assert.equal(await f.editor.regenerate({...form,title:'Keep raw title'}),false);
  assert.deepEqual(f.editor.getSnapshot(),before);assert.equal(f.calls.length,0);
});

test('editor: a restored detail-only draft does not block otherwise valid checklist autosaves',async()=>{
  const f=fixture(),saved=f.stored();
  const form={...f.editor.getSnapshot().form,title:'Recovered title'};
  assert.equal(f.editor.restore({kind:'list',listId:saved.id,saved,form,operations:[]}),true);
  assert.equal(f.editor.getSnapshot().error,null);
  assert.equal(await f.editor.setPacked(saved.items[0].id,true),true);
  assert.equal(f.editor.getSnapshot().form.title,'Recovered title');assert.equal(f.stored().title,'Original');
});
