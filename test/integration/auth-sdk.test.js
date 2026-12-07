import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { localApi } from './helpers.js';

test('Auth SDK: registration, persistent session restoration, failed login and local logout use managed Auth',async()=>{
  const api=await localApi(), values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  const key=api.settings.ANON_KEY??api.settings.PUBLISHABLE_KEY;
  const make=()=>createClient(api.settings.API_URL,key,{auth:{storage,storageKey:'packmate.auth.session',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
  const email=`sdk-${randomUUID()}@example.test`, password=randomUUID()+'aA1!';
  const first=make();let restored,userId;
  try{
    const registration=await first.auth.signUp({email,password});
    assert.equal(registration.error,null);assert.ok(registration.data.session);userId=registration.data.user.id;
    assert.ok(registration.data.user.email_confirmed_at);
    assert.ok((await first.auth.signUp({email,password})).error);
    assert.equal(values.size,1);assert.ok(![...values.values()].some(value=>value.includes(password)));
    restored=make();
    const session=await restored.auth.getSession();assert.equal(session.data.session.user.id,userId);
    assert.equal((await restored.auth.getUser()).data.user.id,userId);
    const refreshed=await restored.auth.refreshSession();
    assert.equal(refreshed.error,null);assert.equal(refreshed.data.user.id,userId);
    assert.equal((await restored.auth.getUser()).data.user.id,userId);
    assert.ok((await restored.auth.signInWithPassword({email,password:'wrong-password'})).error);
    assert.equal((await restored.auth.signInWithPassword({email,password})).error,null);
    const token=(await restored.auth.getSession()).data.session.access_token;
    const protectedRead=await api.request('/rest/v1/rpc/packmate_api',{method:'POST',token,body:{action:'lists',payload:{}}});
    assert.equal(protectedRead.status,200);assert.deepEqual(await protectedRead.json(),[]);
    assert.equal((await restored.auth.signOut({scope:'local'})).error,null);
    assert.equal(values.size,0);assert.equal((await restored.auth.getSession()).data.session,null);
  }finally{
    first.auth.stopAutoRefresh();restored?.auth.stopAutoRefresh();
    if(userId){
      const adminKey=api.settings.SERVICE_ROLE_KEY??api.settings.SECRET_KEY;
      const deleted=await fetch(`${api.settings.API_URL}/auth/v1/admin/users/${userId}`,{method:'DELETE',headers:{apikey:adminKey,Authorization:`Bearer ${adminKey}`}});
      assert.equal(deleted.status,200);
    }
  }
});
