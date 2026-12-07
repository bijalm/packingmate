import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc } from './helpers.js';

test('deletion Edge runtime: CORS, server verification, password failure and exact owner deletion',async()=>{
  const api=await syntheticAccounts(2,{credentials:true});const [A,B]=api.accounts;
  const endpoint=`${api.settings.API_URL}/functions/v1/delete-account`;
  const key=api.settings.ANON_KEY??api.settings.PUBLISHABLE_KEY;
  const headers={Origin:'http://127.0.0.1:5175',apikey:key,Authorization:`Bearer ${A.token}`,'Content-Type':'application/json'};
  try{
    const preflight=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:headers.Origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type'}});
    assert.ok([200,204].includes(preflight.status),'Start local functions with npm run services:functions');
    assert.ok([headers.Origin,'*'].includes(preflight.headers.get('Access-Control-Allow-Origin')),'Local gateway may answer preflight before the function');
    const template=await rpc(api,A,'save_template',{id:randomUUID(),title:'Delete via Edge',items:[{name:'Book',category:'Accessories',quantity:1}]});
    const foreign=await rpc(api,B,'save_template',{id:randomUUID(),title:'Keep via Edge',items:[{name:'Book',category:'Accessories',quantity:1}]});
    const attempt=body=>fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body)});
    assert.equal((await fetch(endpoint,{method:'POST',headers:{...headers,Origin:'https://foreign.example'},body:JSON.stringify({password:A.credentials.password,confirmed:true})})).status,403);
    assert.equal((await attempt({password:'wrong-password',confirmed:true})).status,403);
    assert.deepEqual(await rpc(api,A,'get_template',{id:template.id}),template);
    const deleted=await attempt({password:A.credentials.password,confirmed:true});
    assert.equal(deleted.status,200);assert.deepEqual(await deleted.json(),{deleted:true});
    assert.ok([headers.Origin,'*'].includes(deleted.headers.get('Access-Control-Allow-Origin')),'Local gateway overrides response CORS; foreign POST denial above verifies handler origin enforcement');
    await assert.rejects(rpc(api,A,'templates'),error=>[401,403].includes(error.status));
    assert.deepEqual(await rpc(api,B,'get_template',{id:foreign.id}),foreign);
  }finally{await api.cleanup();}
});
