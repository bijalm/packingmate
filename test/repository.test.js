import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createCloudRepository } from '../src/data/repository.js';

export function fixture() {
  const ownerId=randomUUID(), listeners=new Set(), calls=[];
  let state={status:'authenticated',account:{id:ownerId},epoch:1}, handler=async()=>({data:[],status:200});
  const client={rpc(name,args){const call={name,...structuredClone(args)};calls.push(call);return {abortSignal(signal){call.signal=signal;return handler(call);}};}};
  const controller={getSnapshot:()=>state,getClient:()=>client,isCurrent:(epoch,id)=>state.status==='authenticated'&&state.epoch===epoch&&state.account?.id===id,
    subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},expire(){state={status:'guest',account:null,epoch:state.epoch+1};for(const fn of listeners)fn();}};
  return {ownerId,controller,calls,setHandler(fn){handler=fn;},change(){controller.expire();}};
}

test('repository: only authenticated epochs use the private RPC; disposed/expired queues cannot replay',async()=>{
  const f=fixture(),repo=createCloudRepository(f.controller);
  await repo.read('lists');assert.equal(f.calls[0].name,'packmate_api');
  f.change();await assert.rejects(repo.read('lists'),error=>error.kind==='session');
  await assert.rejects(repo.write('delete_list',{id:randomUUID(),revision:1,confirmed:true}),error=>error.kind==='session');
  assert.equal(f.calls.length,1);repo.dispose();
  assert.throws(()=>createCloudRepository(f.controller),error=>error.kind==='session');
});

test('repository: stale account responses are discarded and in-flight work is aborted',async()=>{
  const f=fixture();let finish;f.setHandler(()=>new Promise(resolve=>{finish=resolve;}));
  const repo=createCloudRepository(f.controller),pending=repo.read('lists');
  f.change();assert.equal(f.calls[0].signal.aborted,true);finish({data:[],status:200});
  await assert.rejects(pending,error=>error.kind==='session');repo.dispose();
});

test('repository: writes are serialized, payloads captured, and failures never expose provider details',async()=>{
  const f=fixture();let finish;
  f.setHandler(()=>new Promise(resolve=>{finish=resolve;}));const repo=createCloudRepository(f.controller);
  const payload={id:randomUUID(),revision:1,confirmed:true};
  const first=repo.write('delete_list',payload), second=repo.write('delete_list',payload);payload.revision=999;
  await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.calls.length,1);assert.equal(f.calls[0].payload.revision,1);
  finish({data:{deleted:true},status:200});await first;
  await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.calls.length,2);
  finish({error:{code:'40001',message:'sensitive provider detail'},status:409});
  await assert.rejects(second,error=>error.kind==='conflict'&&!error.message.includes('sensitive'));
  f.setHandler(async()=>({error:{code:'PGRST301'},status:401}));
  await assert.rejects(repo.read('lists'),error=>error.kind==='session');assert.equal(f.controller.getSnapshot().status,'guest');repo.dispose();
});

test('repository: malformed or foreign response records are rejected instead of cached/rendered',async()=>{
  const f=fixture(),repo=createCloudRepository(f.controller);
  for(const data of [null,{},[{id:randomUUID(),ownerId:randomUUID(),title:'Foreign',revision:1,items:[]}]]){
    f.setHandler(async()=>({data,status:200}));await assert.rejects(repo.read('lists'),error=>error.kind==='response');
  }
  repo.dispose();
});

test('repository: known capacity failures have safe messages and unknown network failures remain unacknowledged',async()=>{
  const f=fixture(),repo=createCloudRepository(f.controller);
  f.setHandler(async()=>({error:{code:'P0001',message:'List capacity reached'},status:400}));
  await assert.rejects(repo.write('create_list',{}),error=>error.kind==='limit'&&error.message.includes('15'));
  f.setHandler(async()=>{throw new Error('sensitive request body');});
  await assert.rejects(repo.read('lists'),error=>error.kind==='unsaved'&&!error.message.includes('sensitive'));
  repo.dispose();
});
