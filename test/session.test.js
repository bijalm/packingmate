import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionController } from '../src/auth/session.js';

const A={id:'a',email:'a@example.test'}, B={id:'b',email:'b@example.test'};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function fixture(confirm=()=>true){
  let listener, current=null, fails=false, stopped=0;
  const calls=[];
  const client={auth:{
    onAuthStateChange(callback){listener=callback;queueMicrotask(()=>callback('INITIAL_SESSION',current));return {data:{subscription:{unsubscribe(){stopped++;}}}};},
    async getUser(){return {data:{user:current?.user},error:null};},
    async signInWithPassword(input){calls.push('login');if(fails)return {error:{status:400}};current={user:input.email===A.email?A:B};listener('SIGNED_IN',current);return {data:{session:current}};},
    async signUp(input){calls.push('register');return this.signInWithPassword(input);},
    async signOut(options){calls.push(options.scope);if(fails)return {error:{status:503}};current=null;listener('SIGNED_OUT',null);return {error:null};},
  }};
  const controller=createSessionController({confirm});
  return {controller,client,calls,fail(value){fails=value;},emit(user){current=user?{user}:null;listener(user?'SIGNED_IN':'SIGNED_OUT',current);},get stopped(){return stopped;}};
}

test('session: verified signup/login/logout, failed credentials and no automatic draft upload',async()=>{
  const f=fixture();await f.controller.start({client:f.client});await tick();
  assert.equal(f.controller.getSnapshot().status,'guest');
  assert.equal((await f.controller.authenticate('register',A.email,'not-persisted')).success,true);
  assert.deepEqual(f.controller.getSnapshot().account,A);
  assert.equal(f.controller.getSnapshot().draft,null);assert.deepEqual(f.calls,['register','login']);
  f.fail(true);assert.ok((await f.controller.authenticate('login',B.email,'wrong')).error);
  assert.deepEqual(f.controller.getSnapshot().account,A);
  assert.ok((await f.controller.logout()).error);assert.deepEqual(f.controller.getSnapshot().account,A);
  f.fail(false);assert.equal((await f.controller.logout()).success,true);
  assert.equal(f.controller.getSnapshot().account,null);
  assert.ok(!JSON.stringify(f.controller.getSnapshot()).includes('not-persisted'));
  f.controller.stop();assert.equal(f.stopped,1);
});

test('session: canceled discard retains draft; expiry hides it and only original account recovers it',async()=>{
  let approval=false;const f=fixture(()=>approval);await f.controller.start({client:f.client});await tick();
  await f.controller.authenticate('login',A.email,'test');
  f.controller.setDraft({title:'Unsaved trip'});
  const original=f.controller.getSnapshot();
  assert.equal((await f.controller.logout()).canceled,true);assert.deepEqual(f.controller.getSnapshot(),original);
  f.controller.expire();assert.equal(f.controller.getSnapshot().draft,null);
  assert.equal((await f.controller.authenticate('login',B.email,'test')).canceled,true);
  assert.equal((await f.controller.authenticate('login',A.email,'test')).success,true);
  assert.deepEqual(f.controller.getSnapshot().draft,{title:'Unsaved trip'});
  const epoch=f.controller.getSnapshot().epoch;
  approval=true;await f.controller.authenticate('login',B.email,'test');
  assert.equal(f.controller.getSnapshot().draft,null);assert.equal(f.controller.isCurrent(epoch,A.id),false);
  await f.controller.authenticate('login',A.email,'test');assert.equal(f.controller.getSnapshot().draft,null);
  f.controller.stop();
});

test('session: delayed prior-account verification cannot populate a newer account',async()=>{
  const f=fixture();await f.controller.start({client:f.client});await tick();
  let finish;
  f.client.auth.getUser=()=>new Promise(resolve=>{finish=resolve;});
  f.emit(A);await tick();const old=finish;
  f.emit(B);await tick();finish({data:{user:B}});await tick();
  old({data:{user:A}});await tick();assert.deepEqual(f.controller.getSnapshot().account,B);
  f.controller.stop();
});

test('session: disabled service and canceled startup stay usable without opening Auth',async()=>{
  const f=fixture();await f.controller.start({client:null,reason:'Not configured'});
  assert.equal(f.controller.getSnapshot().status,'disabled');assert.ok((await f.controller.authenticate('login',A.email,'test')).error);
  let resolve;const pending=f.controller.start(new Promise(done=>{resolve=done;}));f.controller.stop();resolve({client:f.client});await pending;
  assert.equal(f.stopped,0);
});

test('session: rate limits and network failures are actionable without exposing provider detail',async()=>{
  const f=fixture();await f.controller.start({client:f.client});await tick();
  f.client.auth.signInWithPassword=async()=>({error:{status:429,message:'sensitive provider detail'}});
  assert.match((await f.controller.authenticate('login',A.email,'secret')).error,/Too many attempts/);
  f.client.auth.signInWithPassword=async()=>{throw new Error('sensitive network detail');};
  const response=await f.controller.authenticate('login',A.email,'secret');
  assert.match(response.error,/unavailable/);assert.ok(!response.error.includes('sensitive'));
  assert.equal(f.controller.getSnapshot().account,null);f.controller.stop();
});

test('session: deletion cancellation/failure preserves work; acknowledged deletion clears it without late-account contamination',async()=>{
  let approval=false;const f=fixture(()=>approval);await f.controller.start({client:f.client});await tick();
  await f.controller.authenticate('login',A.email,'test');f.controller.setDraft({title:'Keep until confirmed'});
  let calls=0;f.client.functions={invoke:async()=>{calls++;return {error:new Error('unavailable')};}};
  assert.equal((await f.controller.deleteAccount('test')).canceled,true);assert.equal(calls,0);
  approval=true;assert.ok((await f.controller.deleteAccount('test')).error);
  assert.deepEqual(f.controller.getSnapshot().draft,{title:'Keep until confirmed'});
  let finish;f.client.functions.invoke=()=>new Promise(resolve=>{finish=resolve;});
  const pending=f.controller.deleteAccount('test');await tick();
  await f.controller.authenticate('login',B.email,'test');finish({data:{deleted:true}});
  assert.ok((await pending).error);assert.deepEqual(f.controller.getSnapshot().account,B);
  f.client.functions.invoke=async()=>({data:{deleted:true}});
  f.controller.setDraft({title:'Delete with B'});
  assert.equal((await f.controller.deleteAccount('test')).success,true);
  assert.equal(f.controller.getSnapshot().account,null);assert.equal(f.controller.getSnapshot().draft,null);
  f.controller.stop();
});

test('session: verified refresh of the same account preserves the data epoch and its draft',async()=>{
  const f=fixture();await f.controller.start({client:f.client});await tick();
  await f.controller.authenticate('login',A.email,'test');f.controller.setDraft({title:'Unsaved'});
  const epoch=f.controller.getSnapshot().epoch;
  f.emit(A);await tick();
  assert.equal(f.controller.getSnapshot().epoch,epoch);assert.equal(f.controller.isCurrent(epoch,A.id),true);
  assert.deepEqual(f.controller.getSnapshot().draft,{title:'Unsaved'});
  f.controller.stop();
});

test('session: navigation discard confirmation clears only unsaved work and leaves account/epoch intact',async()=>{
  let approve=false;const f=fixture(()=>approve);await f.controller.start({client:f.client});await tick();
  await f.controller.authenticate('login',A.email,'test');f.controller.setDraft({title:'Keep'});
  const before=f.controller.getSnapshot();assert.equal(f.controller.hasUnsavedWork(),true);
  assert.equal(f.controller.discardWork(),false);assert.deepEqual(f.controller.getSnapshot(),before);
  approve=true;assert.equal(f.controller.discardWork(),true);assert.equal(f.controller.hasUnsavedWork(),false);
  assert.deepEqual(f.controller.getSnapshot().account,A);assert.equal(f.controller.getSnapshot().epoch,before.epoch);
  f.controller.stop();
});
