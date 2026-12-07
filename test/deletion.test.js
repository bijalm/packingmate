import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeleteAccountHandler } from '../supabase/functions/delete-account/handler.js';

const id='12345678-1234-1234-1234-123456789abc';
const options={supabaseUrl:'https://test.supabase.co',publishableKey:'public-test-key',serviceKey:'server-test-key',allowedOrigins:['https://packing.example']};
const incoming=(body={password:'test-password',confirmed:true},extra={})=>new Request('https://test.supabase.co/functions/v1/delete-account',{method:'POST',headers:{Origin:'https://packing.example',Authorization:'Bearer test-token','Content-Type':'application/json',...extra},body:JSON.stringify(body)});
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});

test('deletion: denies anonymous, unconfirmed, forged owner, unapproved origin and oversized input before privileged work',async()=>{
  let calls=0;const handle=createDeleteAccountHandler({...options,request:async()=>{calls++;throw new Error('Must not call');}});
  for(const [body,headers,status] of [[{password:'x',confirmed:false},{},400],[{password:'x',confirmed:'true'},{},400],[{password:'x',confirmed:true,ownerId:id},{},400],[null,{},400],[{}, {Authorization:''},401],[{}, {Origin:'https://foreign.example'},403],[{password:'x'.repeat(17000),confirmed:true},{},413]]){
    assert.equal((await handle(incoming(body,headers))).status,status);
  }
  assert.equal(calls,0);
  assert.equal((await createDeleteAccountHandler({...options,allowedOrigins:[]})(incoming())).status,503);
});

test('deletion: verifies session/password identity, scopes admin deletion and revokes temporary reauthentication session',async()=>{
  const calls=[];
  const handle=createDeleteAccountHandler({...options,request:async(url,init)=>{
    calls.push({url,init});
    if(url.endsWith('/user')) return json({id,email:'owner@example.test'});
    if(url.includes('/token?')) return json({access_token:'reauth-test-token',user:{id}});
    return json({});
  }});
  const response=await handle(incoming());assert.equal(response.status,200);assert.deepEqual(await response.json(),{deleted:true});
  assert.equal(calls[2].url,`${options.supabaseUrl}/auth/v1/admin/users/${id}`);
  assert.equal(calls[2].init.headers.Authorization,'Bearer server-test-key');
  assert.equal(calls[0].init.headers.Authorization,'Bearer test-token');
  assert.ok(calls[3].url.endsWith('/logout?scope=local'));
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://packing.example');
  assert.equal(response.headers.get('Cache-Control'),'no-store');
});

test('deletion: wrong password, mismatched identity, throttling and admin/network failure never claim success',async()=>{
  for(const mode of ['password','identity','rate','reauth-service','admin','network']){
    let privileged=0;
    const handle=createDeleteAccountHandler({...options,request:async(url)=>{
      if(url.endsWith('/user'))return json({id,email:'owner@example.test'});
      if(url.includes('/token?'))return mode==='password'?json({error:'raw provider detail'},400):mode==='rate'?json({},429):mode==='reauth-service'?json({},503):json({access_token:'reauth-test-token',user:{id:mode==='identity'?'foreign':id}});
      if(url.includes('/admin/')){privileged++;if(mode==='network')throw new Error('secret provider detail');return json({},503);}
      return json({});
    }});
    const response=await handle(incoming());const body=await response.json();
    assert.notEqual(response.status,200);assert.equal(body.deleted,undefined);assert.ok(!JSON.stringify(body).includes('provider detail'));
    if(['password','identity','rate','reauth-service'].includes(mode))assert.equal(privileged,0);
    if(mode==='reauth-service')assert.equal(response.status,503);
  }
});
