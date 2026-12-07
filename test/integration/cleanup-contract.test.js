import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';
import { generateRecommendations } from '../../src/domain/recommendations.js';

let api, owner;
before(async () => { api=await syntheticAccounts(1); [owner]=api.accounts; });
after(async () => { await api?.cleanup(); });
const date = offset => new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const destination={id:1,name:'Synthetic city',latitude:0,longitude:0,timezone:'UTC'};
const details={destination,startDate:date(0),endDate:date(2),tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}};
const create=extra=>rpc(api,owner,'create_list',{id:randomUUID(),title:'Contract test',details,...extra});
const remove=list=>rpc(api,owner,'delete_list',{id:list.id,revision:list.revision,confirmed:true});

test('transactions: simultaneous checklist/regeneration writes have one winner, retaining a consistent revision',async()=>{
  const list=await create();
  const results=await Promise.allSettled([
    rpc(api,owner,'set_packed',{id:list.id,revision:list.revision,itemId:list.items[0].id,isPacked:true}),
    rpc(api,owner,'regenerate',{id:list.id,revision:list.revision,details,confirmed:true}),
  ]);
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(results.find(result=>result.status==='rejected').reason.code,'40001');
  const current=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(current.revision,2);
  assert.deepEqual(current,results.find(result=>result.status==='fulfilled').value);
  await remove(current);
});

test('transactions: simultaneous creates enforce 15 lists and 10 templates atomically',async()=>{
  // Exercise the quota race itself, rather than flooding the owner's serial
  // transaction lock and testing PostgREST's unrelated statement deadline.
  const seeded=[];
  for(let index=0;index<14;index++)seeded.push(await create());
  const lists=await Promise.allSettled([create(),create()]);
  assert.equal(lists.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(lists.find(result=>result.status==='rejected').reason.code,'P0001');
  assert.equal((await rpc(api,owner,'lists')).length,15);
  for(const list of [...seeded,...lists.filter(result=>result.status==='fulfilled').map(result=>result.value)])await remove(list);
  const template=()=>rpc(api,owner,'save_template',{id:randomUUID(),title:'Template',items:[{name:'Book',category:'Accessories',quantity:1}]});
  const existing=[];
  for(let index=0;index<9;index++)existing.push(await template());
  const templates=await Promise.allSettled([template(),template()]);
  assert.equal(templates.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(templates.find(result=>result.status==='rejected').reason.code,'P0001');
  assert.equal((await rpc(api,owner,'templates')).length,10);
  for(const value of [...existing,...templates.filter(result=>result.status==='fulfilled').map(result=>result.value)])await rpc(api,owner,'delete_template',{id:value.id,revision:value.revision,confirmed:true});
});

test('cleanup: every start month uses the approved hemisphere and equator seasons',async()=>{
  const rows=JSON.parse(await sql(`select json_agg(json_build_array(month,lat,public.packmate_season(make_date(2026,month,1),lat)) order by lat,month) from generate_series(1,12) month cross join unnest(array[-1,0,1]) lat;`));
  const north=['Winter','Winter','Spring','Spring','Spring','Summer','Summer','Summer','Fall','Fall','Fall','Winter'];
  const south=['Summer','Summer','Fall','Fall','Fall','Winter','Winter','Winter','Spring','Spring','Spring','Summer'];
  for(const [month,latitude,season] of rows) assert.equal(season,(latitude<0?south:north)[month-1]);
});

test('cleanup: old generated dates are removed independently of future current dates; stale writes cannot restore them',async()=>{
  let list=await create();
  list=await rpc(api,owner,'set_packed',{id:list.id,revision:list.revision,itemId:list.items[0].id,isPacked:true});
  const items=list.items;
  // Trusted fixture changes only simulate a prior generation, never authorization evidence.
  await sql(`update public.packing_lists set generated_context=generated_context || '{"startDate":"2020-06-01","endDate":"2020-06-03"}'::jsonb where id=${quoteSql(list.id)};`);
  const clean=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(clean.startDate,details.startDate); assert.equal(clean.generatedFor.startDate,null);
  assert.equal(clean.generatedFor.endDate,null); assert.equal(clean.generatedFor.season,'Summer');
  assert.equal(clean.generatedFor.dateProvenance,'removed'); assert.deepEqual(clean.items,items);
  assert.equal(clean.revision,list.revision+1);
  assert.deepEqual(await rpc(api,owner,'get_list',{id:list.id}),clean);
  await assert.rejects(rpc(api,owner,'save_details',{id:list.id,revision:list.revision,title:'Stale'}),error=>error.code==='40001');
  assert.equal(await sql(`select creation_fingerprint is null from public.packing_lists where id=${quoteSql(list.id)};`),'t');
  await remove(clean);
});

test('transactions: SQL generation matches all types, weather categories and laundry quantities',async()=>{
  for(const tripType of [null,'Beach','City','Hiking','Business']) for(const weather of ['Hot','Mild','Cold']) for(const enabled of [false,true]) {
    const list=await create({details:{...details,tripType,weather:{source:'manual',category:weather,forecast:null},laundry:{enabled,interval:enabled?2:null}}});
    const expected=generateRecommendations({durationDays:3,tripType,weather,laundry:{enabled,interval:enabled?2:null}});
    const fields=items=>items.map(({name,category,quantity,source,recommendationKey})=>({name,category,quantity,source,recommendationKey}));
    assert.deepEqual(fields(list.items),fields(expected));
    await remove(list);
  }
});

test('transactions: concurrent item boundary and template minimum preserve the last acknowledged state',async()=>{
  const list=await create();
  await sql(`insert into public.packing_items(list_id,name,category,quantity,is_packed,source,position)
    select ${quoteSql(list.id)},'Boundary '||n,'Accessories',1,false,'custom',n+50
    from generate_series(1,${199-list.items.length}) n;`);
  const results=await Promise.allSettled(['One','Two'].map(name=>rpc(api,owner,'add_item',{id:list.id,revision:list.revision,item:{name,category:'Accessories',quantity:1}})));
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  let current=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(current.items.length,200);
  await assert.rejects(rpc(api,owner,'add_item',{id:list.id,revision:current.revision,item:{name:'Overflow',category:'Accessories',quantity:1}}));
  assert.deepEqual(await rpc(api,owner,'get_list',{id:list.id}),current);
  await remove(current);
  let template=await rpc(api,owner,'save_template',{id:randomUUID(),title:'Minimum',items:[{name:'Book',category:'Accessories',quantity:1}]});
  const attempts=await Promise.allSettled([
    rpc(api,owner,'save_template',{id:template.id,revision:template.revision,title:'Invalid empty',items:[]}),
    rpc(api,owner,'save_template',{id:template.id,revision:template.revision,title:'Valid edit',items:[{id:template.items[0].id,name:'Book',category:'Accessories',quantity:2}]}),
  ]);
  assert.equal(attempts.filter(result=>result.status==='fulfilled').length,1);
  template=await rpc(api,owner,'get_template',{id:template.id});
  assert.equal(template.title,'Valid edit'); assert.equal(template.items.length,1); assert.equal(template.revision,2);
  await rpc(api,owner,'delete_template',{id:template.id,revision:template.revision,confirmed:true});
});

test('cleanup: destination midnight boundary, forecast redaction and idempotency preserve entries and progress',async()=>{
  const list=await create();
  const oldDestination={...destination,timezone:'Pacific/Honolulu',latitude:-20};
  const forecast={available:true,averageC:20,category:'Mild',provider:'Open-Meteo',fetchedAt:'2020-12-01T00:00:00Z',coverageStart:'2020-12-01',coverageEnd:'2020-12-03',location:{latitude:-20,longitude:0,timezone:'Pacific/Honolulu'}};
  const context={schemaVersion:1,destination:oldDestination,startDate:'2020-12-01',endDate:'2020-12-03',durationDays:3,season:null,dateProvenance:'available',tripType:null,weather:{source:'forecast',category:'Mild',forecast},laundry:{enabled:false,interval:null}};
  const settings={schemaVersion:1,tripType:null,weather:context.weather,laundry:context.laundry};
  const result=await sql(`begin;
    update public.packing_lists set destination=${quoteSql(JSON.stringify(oldDestination))}::jsonb,start_date='2020-12-01',end_date='2020-12-03',trip_inputs=${quoteSql(JSON.stringify(settings))}::jsonb,generated_context=${quoteSql(JSON.stringify(context))}::jsonb where id=${quoteSql(list.id)};
    select public.packmate_cleanup_owner(${quoteSql(owner.id)},'2020-12-04T09:59:59Z');
    select public.packmate_cleanup_owner(${quoteSql(owner.id)},'2020-12-04T10:00:00Z');
    select public.packmate_cleanup_owner(${quoteSql(owner.id)},'2020-12-05T10:00:00Z');
    select json_build_object('start',start_date,'end',end_date,'season',season,'duration',duration_days,'context',generated_context,'settings',trip_inputs,'revision',revision) from public.packing_lists where id=${quoteSql(list.id)};
    rollback;`);
  const lines=result.split('\n').filter(line=>/^\d+$/.test(line)||line.startsWith('{'));
  assert.deepEqual(lines.slice(0,3),['0','1','0']);
  const cleaned=JSON.parse(lines[3]);
  assert.equal(cleaned.start,null); assert.equal(cleaned.end,null); assert.equal(cleaned.season,'Summer'); assert.equal(cleaned.duration,3);
  assert.equal(cleaned.context.dateProvenance,'removed'); assert.equal(cleaned.revision,2);
  for(const snapshot of [cleaned.context.weather.forecast,cleaned.settings.weather.forecast]){
    assert.equal(snapshot.coverageStart,undefined); assert.equal(snapshot.coverageEnd,undefined); assert.equal(snapshot.dateProvenance,'removed');
  }
  assert.deepEqual((await rpc(api,owner,'get_list',{id:list.id})).items,list.items);
  await remove(list);
});

test('cleanup: a cleanup failure blocks private reads rather than disclosing expired dates',async()=>{
  const list=await create();
  const suffix=randomUUID().replaceAll('-','');
  const name=`packmate_test_cleanup_failure_${suffix}`;
  await sql(`update public.packing_lists set start_date='2020-01-01',end_date='2020-01-03' where id=${quoteSql(list.id)};
    create function public.${name}() returns trigger language plpgsql set search_path='' as $$ begin
      if old.id=${quoteSql(list.id)}::uuid then raise exception 'Synthetic cleanup failure'; end if; return new; end $$;
    revoke all on function public.${name}() from public,anon,authenticated;
    create trigger ${name} before update on public.packing_lists for each row execute function public.${name}();`);
  try{
    for(const [action,payload] of [['get_list',{id:list.id}],['lists',{}]]){
      const response=await api.request('/rest/v1/rpc/packmate_api',{method:'POST',token:owner.token,body:{action,payload}});
      assert.ok(!response.ok);
      const body=await response.text();
      assert.ok(!body.includes('2020-01-01')&&!body.includes('2020-01-03'));
    }
  }finally{
    await sql(`drop trigger ${name} on public.packing_lists; drop function public.${name}();`);
  }
  const cleaned=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(cleaned.startDate,null); assert.equal(cleaned.season,'Winter');
  assert.deepEqual(cleaned.items,list.items);
  await assert.rejects(rpc(api,owner,'save_details',{id:list.id,revision:list.revision,details}),error=>error.code==='40001');
  await remove(cleaned);
});

test('weekly cleanup: registered seven-day job reaches absent owners and cannot be invoked by clients',async()=>{
  const job=JSON.parse(await sql("select row_to_json(j) from (select schedule,command,active from cron.job where jobname='packmate-weekly-cleanup') j;"));
  assert.deepEqual(job,{schedule:'0 3 * * 0',command:'select public.packmate_cleanup_all();',active:true});
  const list=await create();
  // No owner API reads occur between expiration and the administrator job.
  await sql(`update public.packing_lists set start_date='2020-06-01',end_date='2020-06-03',generated_context=generated_context || '{"startDate":"2020-06-01","endDate":"2020-06-03"}'::jsonb where id=${quoteSql(list.id)};`);
  const result=await sql(`begin;
    select public.packmate_cleanup_all('2020-06-04T00:00:00Z');
    select public.packmate_cleanup_all('2020-06-04T00:00:00Z');
    select json_build_object('start',start_date,'end',end_date,'season',season,'revision',revision,'context',generated_context) from public.packing_lists where id=${quoteSql(list.id)};
    rollback;`);
  const rows=result.split('\n').filter(line=>/^\d+$/.test(line)||line.startsWith('{'));
  assert.ok(Number(rows[0])>=1);assert.equal(rows[1],'0');
  const cleaned=JSON.parse(rows[2]);
  assert.equal(cleaned.start,null);assert.equal(cleaned.end,null);assert.equal(cleaned.season,'Summer');
  assert.equal(cleaned.context.startDate,null);assert.equal(cleaned.context.endDate,null);
  assert.equal(cleaned.revision,list.revision+1);
  for(const role of ['anon','authenticated','service_role']){
    assert.equal(await sql(`select has_function_privilege('${role}','public.packmate_cleanup_all(timestamptz)','EXECUTE');`),'f');
  }
  for(const token of [undefined,owner.token]){
    const response=await api.request('/rest/v1/rpc/packmate_cleanup_all',{method:'POST',token,body:{}});
    assert.equal(response.ok,false);
  }
  // Prove the real worker executes it, without waiting a week or changing the
  // production schedule. This temporary job exists only in isolated local DB.
  const temporary=`packmate-test-${randomUUID()}`;
  await sql(`select cron.schedule(${quoteSql(temporary)},'1 second',${quoteSql(job.command)});`);
  try {
    let succeeded=false;
    for(let attempt=0;attempt<20;attempt++){
      const status=await sql(`select count(*) from cron.job_run_details where jobid=(select jobid from cron.job where jobname=${quoteSql(temporary)}) and status='succeeded';`);
      if(Number(status)>0){succeeded=true;break;}
      await new Promise(resolve=>setTimeout(resolve,500));
    }
    assert.equal(succeeded,true,'Local pg_cron worker must actually execute the registered cleanup command');
  } finally { await sql(`select cron.unschedule(${quoteSql(temporary)});`); }
  const after=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(after.startDate,null);assert.deepEqual(after.items,list.items);
  await remove(after);
});

test('M4 lifecycle: current-revision old dates cannot resurrect a season-only trip; explicit valid regeneration is atomic',async()=>{
  let list=await create();
  list=await rpc(api,owner,'add_item',{id:list.id,revision:list.revision,item:{name:'Keep until regeneration',category:'Accessories',quantity:7}});
  list=await rpc(api,owner,'set_packed',{id:list.id,revision:list.revision,itemId:list.items[0].id,isPacked:true});
  await sql(`update public.packing_lists set start_date='2020-06-01',end_date='2020-06-03',generated_context=generated_context || '{"startDate":"2020-06-01","endDate":"2020-06-03"}'::jsonb where id=${quoteSql(list.id)};`);
  const clean=await rpc(api,owner,'get_list',{id:list.id});
  assert.equal(clean.lifecycle,'season-only');assert.deepEqual(clean.items,list.items);
  for(const action of ['save_details','regenerate']){
    for(const dates of [{startDate:'2020-06-01',endDate:'2020-06-03'},{startDate:null,endDate:null}]){
      // An ordinary season-only details save is allowed without dates; only
      // regeneration requires them. Reintroducing past dates is never allowed.
      if(action==='save_details'&&dates.startDate===null)continue;
      await assert.rejects(rpc(api,owner,action,{id:clean.id,revision:clean.revision,title:clean.title,details:{...details,...dates},...(action==='regenerate'?{confirmed:true}:{})}));
      assert.deepEqual(await rpc(api,owner,'get_list',{id:list.id}),clean);
    }
  }
  const fresh=await rpc(api,owner,'regenerate',{id:list.id,revision:clean.revision,details,confirmed:true});
  assert.equal(fresh.lifecycle,'dated');assert.equal(fresh.startDate,details.startDate);
  assert.equal(fresh.generatedFor.dateProvenance,'available');assert.equal(fresh.generatedFor.startDate,details.startDate);
  assert.equal(fresh.items.some(item=>item.name==='Keep until regeneration'),false);
  assert.equal(fresh.items.every(item=>!item.isPacked),true);
  assert.equal(fresh.revision,clean.revision+1);
  await remove(fresh);
});
