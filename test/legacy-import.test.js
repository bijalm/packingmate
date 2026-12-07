import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLegacy, readLegacyCandidate } from '../src/data/legacy.js';

const baseline=JSON.parse(await readFile(new URL('./fixtures/v1/baseline.json',import.meta.url),'utf8'));
const authenticated={getSnapshot:()=>({status:'authenticated',account:{id:'owner'},epoch:1}),isCurrent:()=>true};
test('legacy adapter: frozen generated contents are preserved and every ungenerated form-only draft is excluded',()=>{
  for(const {state} of baseline.snapshots){
    const result=parseLegacy(JSON.stringify(state));
    assert.equal(result.status,state.generatedFor?'eligible':'draft');
    if(state.generatedFor)assert.deepEqual(result.state,state);
  }
  for(const formInputs of [{durationDays:null,tripType:null,weather:null},{durationDays:null,tripType:'City',weather:'Cold'},{durationDays:3,tripType:'Beach',weather:'Hot'}]){
    assert.equal(parseLegacy(JSON.stringify({schemaVersion:1,formInputs,generatedFor:null,items:[]})).status,'draft');
  }
  for(const raw of ['{','null','{}','{"schemaVersion":2}'])assert.equal(parseLegacy(raw).status,'invalid');
});

test('legacy adapter: guest performs no storage access; denied storage is safe and raw bytes never change',async()=>{
  let calls=0;
  const provider=()=>{calls++;throw new Error('Must not access');};
  assert.equal((await readLegacyCandidate({getSnapshot:()=>({status:'guest'})},provider)).status,'guest');assert.equal(calls,0);
  assert.equal((await readLegacyCandidate(authenticated,provider)).status,'unavailable');
  const state=baseline.snapshots.find(value=>value.state.generatedFor).state,raw=JSON.stringify(state,null,3);
  const storage={getItem(key){assert.equal(key,'packmate.state');return raw;},setItem(){throw new Error('Writes forbidden');},removeItem(){throw new Error('Deletion forbidden');}};
  const first=await readLegacyCandidate(authenticated,()=>storage),second=await readLegacyCandidate(authenticated,()=>storage);
  assert.equal(first.status,'eligible');assert.match(first.importKey,/^[0-9a-f]{64}$/);assert.equal(first.importKey,second.importKey);
  assert.equal(storage.getItem('packmate.state'),raw);
  const reordered=JSON.stringify({items:state.items,generatedFor:state.generatedFor,formInputs:state.formInputs,schemaVersion:1,ignored:'not packing contents'});
  assert.equal((await readLegacyCandidate(authenticated,()=>({getItem:()=>reordered}))).importKey,first.importKey);
  assert.equal((await readLegacyCandidate({...authenticated,isCurrent:()=>false},()=>storage)).status,'stale');
});
