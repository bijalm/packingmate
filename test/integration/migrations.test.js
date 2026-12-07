import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { sql, quoteSql } from './helpers.js';

test('migrations: clean schema and populated additive upgrade preserve synthetic lists/items/receipts', async () => {
  const database = `packmate_migration_test_${randomUUID().replaceAll('-', '')}`;
  const options = { database };
  let created = false;
  try {
    await sql(`create database ${database} template template0;`); created = true;
    // Only the identity root is bootstrapped here. Real Auth/RLS/API tests use
    // the full running Supabase stack, never this migration fixture database.
    await sql("create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as 'select null::uuid';", options);
    const paths = (await readdir('supabase/migrations')).filter(path => path.endsWith('.sql')).sort();
    await sql(await readFile(`supabase/migrations/${paths[0]}`, 'utf8'), options);
    const owner = randomUUID(), list = randomUUID();
    const settings = { schemaVersion: 1, tripType: null, weather: { source: 'manual', category: null, forecast: null }, laundry: { enabled: false, interval: null } };
    await sql(`insert into auth.users(id) values ('${owner}');
      insert into public.packing_lists(id,owner_id,title,duration_days,lifecycle,trip_inputs) values ('${list}','${owner}','Preserve me',3,'legacy',${quoteSql(JSON.stringify(settings))}::jsonb);
      insert into public.packing_items(list_id,name,category,quantity,is_packed,source,position) values ('${list}','Book','Accessories',2,true,'custom',0);
      insert into public.import_receipts(owner_id,import_key,list_id) values ('${owner}','${'a'.repeat(64)}','${list}');`, options);
    for (const path of paths.slice(1)) await sql(await readFile(`supabase/migrations/${path}`, 'utf8'), options);
    assert.equal(await sql(`select title||'/'||duration_days from public.packing_lists where id='${list}';`, options), 'Preserve me/3');
    assert.equal(await sql(`select name||'/'||quantity||'/'||is_packed from public.packing_items where list_id='${list}';`, options), 'Book/2/true');
    assert.equal(await sql(`select count(*) from public.import_receipts where owner_id='${owner}';`, options), '1');
    assert.equal(await sql("select count(*) from pg_class where relnamespace='public'::regnamespace and relname in ('packing_lists','packing_items','templates','template_items','import_receipts') and relrowsecurity;", options), '5');
  } finally {
    // This exact randomly named disposable database was created by this test.
    if (created) await sql(`drop database ${database} with (force);`);
  }
});
