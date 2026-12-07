import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { syntheticAccounts, rpc, sql, quoteSql } from './helpers.js';

let api;
before(async()=>{api=await syntheticAccounts(2);});
after(async()=>{await api?.cleanup();});
test('RLS: restricted authenticated role sees and updates only its own parent, child and receipt rows in both directions',async()=>{
  const records=[];
  for(const account of api.accounts){
    const template=await rpc(api,account,'save_template',{id:randomUUID(),title:'RLS fixture',items:[{name:'Book',category:'Accessories',quantity:1}]});
    const state={schemaVersion:1,formInputs:{durationDays:1,tripType:'City',weather:'Mild'},generatedFor:{durationDays:1,tripType:'City',weather:'Mild'},items:[{id:'legacy',name:'Book',category:'Accessories',quantity:1,isPacked:false,source:'custom',recommendationKey:null}]};
    const importKey=randomUUID().replaceAll('-','').repeat(2);
    const {list}=await rpc(api,account,'import_list',{id:randomUUID(),title:'RLS fixture',state,importKey,confirmed:true});
    records.push({account,template,list,importKey});
  }
  for(let index=0;index<2;index++){
    const own=records[index], foreign=records[1-index];
    const targets=[
      ['packing_lists','id',own.list.id,foreign.list.id,'title=title'],
      ['packing_items','id',own.list.items[0].id,foreign.list.items[0].id,'is_packed=is_packed'],
      ['templates','id',own.template.id,foreign.template.id,'title=title'],
      ['template_items','id',own.template.items[0].id,foreign.template.items[0].id,'quantity=quantity'],
      ['import_receipts','import_key',own.importKey,foreign.importKey,'list_id=list_id'],
    ];
    // Temporary grants expose policies inside this rolled-back transaction only.
    // Production table/helper grants remain revoked. Every probe runs as the
    // authenticated role, never as the fixture-setup administrator.
    const assertions=targets.map(([table,key,ours,theirs,assignment])=>`
      select json_build_array('${table}',current_user,
        (select count(*) from public.${table} where ${key}::text=${quoteSql(ours)}),
        (select count(*) from public.${table} where ${key}::text=${quoteSql(theirs)}));
      with changed as (update public.${table} set ${assignment} where ${key}::text=${quoteSql(theirs)} returning 1) select count(*) from changed;
      with changed as (delete from public.${table} where ${key}::text=${quoteSql(theirs)} returning 1) select count(*) from changed;
      with changed as (update public.${table} set ${assignment} where ${key}::text=${quoteSql(ours)} returning 1) select count(*) from changed;
    `).join('\n');
    const settings=quoteSql(JSON.stringify({schemaVersion:1,tripType:null,weather:{source:'manual',category:null,forecast:null},laundry:{enabled:false,interval:null}}));
    const forbiddenInserts=[
      `insert into public.packing_lists(owner_id,title,duration_days,lifecycle,trip_inputs) values (${quoteSql(foreign.account.id)},'Forged',1,'legacy',${settings}::jsonb)`,
      `insert into public.templates(owner_id,title) values (${quoteSql(foreign.account.id)},'Forged')`,
      `insert into public.packing_items(list_id,name,category,quantity,source,position) values (${quoteSql(foreign.list.id)},'Forged','Accessories',1,'custom',20)`,
      `insert into public.template_items(template_id,name,category,quantity,position) values (${quoteSql(foreign.template.id)},'Forged','Accessories',1,20)`,
      `insert into public.import_receipts(owner_id,import_key,list_id) values (${quoteSql(foreign.account.id)},'${'f'.repeat(64)}',null)`,
    ].map(statement=>`do $$ begin
      begin ${statement}; raise exception 'Foreign insert unexpectedly permitted';
      exception when insufficient_privilege then null; end;
    end $$;`).join('\n');
    const output=await sql(`begin;
      grant select,insert,update,delete on public.packing_lists,public.packing_items,public.templates,public.template_items,public.import_receipts to authenticated;
      grant execute on all functions in schema public to authenticated;
      select set_config('request.jwt.claims',${quoteSql(JSON.stringify({sub:own.account.id,role:'authenticated'}))},true);
      set local role authenticated;
      ${assertions}
      ${forbiddenInserts}
      rollback;`);
    const lines=output.split('\n').filter(line=>line.startsWith('[')||/^\d+$/.test(line));
    assert.equal(lines.length,20);
    for(let position=0;position<lines.length;position+=4){
      assert.deepEqual(JSON.parse(lines[position]),[targets[position/4][0],'authenticated',1,0]);
      assert.deepEqual(lines.slice(position+1,position+4),['0','0','1']);
    }
    for(const row of records){
      assert.deepEqual(await rpc(api,row.account,'get_list',{id:row.list.id}),row.list);
      assert.deepEqual(await rpc(api,row.account,'get_template',{id:row.template.id}),row.template);
    }
  }
  assert.equal(await sql(`select bool_or(has_table_privilege('authenticated',t,'SELECT')) from unnest(array['public.packing_lists','public.packing_items','public.templates','public.template_items','public.import_receipts']) t;`),'f');
});
