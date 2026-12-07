import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { quoteSql, sql } from './helpers.js';
import { normalizeName } from '../../src/domain/packing.js';

const settings = { schemaVersion: 1, tripType: null, weather: { source: 'manual', category: null, forecast: null }, laundry: { enabled: false, interval: null } };
const value = object => `${quoteSql(JSON.stringify(object))}::jsonb`;
const list = (owner, extra = '') => `insert into public.packing_lists(owner_id,title,duration_days,lifecycle,trip_inputs${extra ? ',id' : ''}) values ('${owner}','Test',3,'legacy',${value(settings)}${extra ? `,'${extra}'` : ''});`;
async function transaction(body) {
  const owner = randomUUID();
  return sql(`begin; insert into auth.users(id) values ('${owner}'); ${body(owner)} rollback;`);
}

test('schema: all five tables start private with RLS and no browser DML/read grants', async () => {
  const result = await sql(`select count(*) from pg_class where relnamespace='public'::regnamespace and relname in ('packing_lists','packing_items','templates','template_items','import_receipts') and relrowsecurity;`);
  assert.equal(result, '5');
  assert.equal(await sql(`select bool_or(has_table_privilege(r,t,p)) from unnest(array['authenticated','anon']) r cross join unnest(array['public.packing_lists','public.packing_items','public.templates','public.template_items','public.import_receipts']) t cross join unnest(array['SELECT','INSERT','UPDATE','DELETE']) p;`), 'f');
});
test('schema: JS whitespace/case keys agree with ICU for Unicode, without accent/inner-space folding', async () => {
  for (const name of [' Shirts ', '\tBook\n', '\uFEFFÉTÉ\u00a0', 'İ', 'ΟΣ', 'ΟΣΑ', 'Straße', 'A  B', 'CAFÉ', 'Cafe\u0301']) {
    assert.equal(await sql(`select public.packmate_name_key(${quoteSql(name)});`), normalizeName(name), JSON.stringify(name));
  }
});
test('schema: every JavaScript scalar case mapping agrees with database normalization', async () => {
  const pairs = [];
  for (let point = 0; point <= 0x10ffff; point++) {
    const character = String.fromCodePoint(point);
    if (character !== character.toLowerCase()) {
      pairs.push({ input: character, expected: character.trim().toLowerCase() });
      for (const input of [character+'Σ', 'AΣ'+character]) pairs.push({ input, expected: input.trim().toLowerCase() });
    }
  }
  const differences = await sql(`select coalesce(jsonb_agg(value),'[]'::jsonb) from jsonb_array_elements(${value(pairs)}) where public.packmate_name_key(value->>'input') is distinct from value->>'expected';`);
  assert.deepEqual(JSON.parse(differences), []);
});
test('schema: Unicode title boundaries, duplicate titles, and legacy/dated/season representations', async () => {
  await transaction(owner => `${list(owner)} ${list(owner)} update public.packing_lists set title=${quoteSql('😀'.repeat(100))} where owner_id='${owner}';`);
  await assert.rejects(transaction(owner => `${list(owner)} update public.packing_lists set title=${quoteSql('😀'.repeat(101))} where owner_id='${owner}';`), /check constraint/);
  for (const title of ['', ' ', ' x ']) await assert.rejects(transaction(owner => `${list(owner)} update public.packing_lists set title=${quoteSql(title)} where owner_id='${owner}';`), /check constraint/);
  const city = { id: 1, name: 'Paris', latitude: 48, longitude: 2, timezone: 'Europe/Paris' };
  await transaction(owner => `${list(owner)} update public.packing_lists set destination=${value(city)},start_date='2028-02-28',end_date='2028-03-01',lifecycle='dated' where owner_id='${owner}'; update public.packing_lists set start_date=null,end_date=null,season='Spring',lifecycle='season-only' where owner_id='${owner}';`);
  await assert.rejects(transaction(owner => `${list(owner)} update public.packing_lists set destination=${value({ ...city, timezone: 'invalid' })} where owner_id='${owner}';`), /check constraint/);
  await assert.rejects(transaction(owner => `${list(owner)} update public.packing_lists set lifecycle='dated',start_date='2026-01-01' where owner_id='${owner}';`), /check constraint/);
});
test('schema: safe integral quantities, categories, normalized uniqueness and immutable parent identities', async () => {
  const id = randomUUID();
  const item = (quantity = '1', category = 'Clothing', name = 'Book') => `insert into public.packing_items(list_id,name,category,quantity,source,position) values ('${id}',${quoteSql(name)},${quoteSql(category)},${quantity},'custom',0);`;
  for (const quantity of ['0', '-1', '1.5', '1.0000000000000001', '9007199254740992']) await assert.rejects(transaction(owner => list(owner, id) + item(quantity)), /check constraint/);
  await assert.rejects(transaction(owner => list(owner, id) + item('1', 'Invalid')), /check constraint/);
  await assert.rejects(transaction(owner => list(owner, id) + item() + item('2', 'Accessories', 'BOOK')), /unique constraint/);
  await assert.rejects(transaction(owner => list(owner, id) + `update public.packing_lists set owner_id='${randomUUID()}' where owner_id='${owner}';`), /Immutable/);
  await transaction(owner => list(owner, id) + item('9007199254740991'));
  await transaction(owner => list(owner, id) + `insert into public.packing_items(list_id,name,category,quantity,source,recommendation_key,position) values ('${id}','Legacy recommendation','Accessories',1,'generated','legacy-other-key',0);`);
});
test('schema: list/item limits and empty-template commits fail atomically', async () => {
  await transaction(owner => Array.from({ length: 15 }, () => list(owner)).join(''));
  await assert.rejects(transaction(owner => Array.from({ length: 16 }, () => list(owner)).join('')), /List capacity/);
  const id = randomUUID();
  const many = count => `insert into public.packing_items(list_id,name,category,quantity,source,position) select '${id}','Item '||i,'Accessories',1,'custom',i from generate_series(1,${count}) i;`;
  await transaction(owner => list(owner, id) + many(200));
  await assert.rejects(transaction(owner => list(owner, id) + many(201)), /Item capacity/);
  await assert.rejects(transaction(owner => `insert into public.templates(owner_id,title) values ('${owner}','Empty'); set constraints all immediate;`), /at least one item/);
  await transaction(owner => `insert into public.templates(id,owner_id,title) values ('${id}','${owner}','One'); insert into public.template_items(template_id,name,category,quantity,position) values ('${id}','Book','Accessories',1,0); set constraints all immediate;`);
  await transaction(owner => `insert into public.templates(id,owner_id,title) values ('${id}','${owner}','One'); insert into public.template_items(template_id,name,category,quantity,position) values ('${id}','Book','Accessories',1,0); update public.template_items set quantity=2 where template_id='${id}'; set constraints all immediate;`);
  const templateMany = count => `insert into public.templates(id,owner_id,title) values ('${id}',OWNER,'Many'); insert into public.template_items(template_id,name,category,quantity,position) select '${id}','Item '||i,'Accessories',1,i from generate_series(1,${count}) i; set constraints all immediate;`;
  await transaction(owner => templateMany(200).replace('OWNER', `'${owner}'`));
  await assert.rejects(transaction(owner => templateMany(201).replace('OWNER', `'${owner}'`)), /Item capacity/);
});
test('schema: deleting a synthetic identity cascades all owned tables without stored passwords/progress', async () => {
  const listId = randomUUID(), templateId = randomUUID();
  const output = await transaction(owner => `${list(owner, listId)}
    insert into public.packing_items(list_id,name,category,quantity,source,position) values ('${listId}','Book','Accessories',1,'custom',0);
    insert into public.templates(id,owner_id,title) values ('${templateId}','${owner}','Template');
    insert into public.template_items(template_id,name,category,quantity,position) values ('${templateId}','Book','Accessories',1,0);
    insert into public.import_receipts(owner_id,import_key,list_id) values ('${owner}','${'b'.repeat(64)}','${listId}');
    delete from auth.users where id='${owner}';
    select (select count(*) from public.packing_lists where owner_id='${owner}')+(select count(*) from public.packing_items where list_id='${listId}')+(select count(*) from public.templates where owner_id='${owner}')+(select count(*) from public.template_items where template_id='${templateId}')+(select count(*) from public.import_receipts where owner_id='${owner}');`);
  assert.match(output, /\n0\nROLLBACK$/);
  assert.equal(await sql("select count(*) from information_schema.columns where table_schema='public' and table_name in ('packing_lists','packing_items','templates','template_items','import_receipts') and column_name ~ '(password|percentage|progress)';"), '0');
});
test('schema: receipts survive list deletion, are unique, and cascade on account deletion', async () => {
  const id = randomUUID(), key = 'a'.repeat(64);
  const output = await transaction(owner => `${list(owner, id)} insert into public.import_receipts(owner_id,import_key,list_id) values ('${owner}','${key}','${id}'); delete from public.packing_lists where id='${id}'; select list_id is null from public.import_receipts where owner_id='${owner}'; delete from auth.users where id='${owner}'; select count(*) from public.import_receipts where owner_id='${owner}';`);
  assert.match(output, /t\nDELETE 1\n0/);
  await assert.rejects(transaction(owner => `${list(owner, id)} insert into public.import_receipts(owner_id,import_key,list_id) values ('${owner}','${key}','${id}'),('${owner}','${key}','${id}');`), /unique constraint/);
});
test('schema: ten templates accepted, eleventh rejected and last-item removal preserves saved template', async () => {
  const definitions = owner => Array.from({ length: 10 }, () => {
    const id = randomUUID();
    return `insert into public.templates(id,owner_id,title) values ('${id}','${owner}','Same title'); insert into public.template_items(template_id,name,category,quantity,position) values ('${id}','Book','Accessories',1,0);`;
  }).join('');
  await transaction(owner => definitions(owner) + 'set constraints all immediate;');
  await assert.rejects(transaction(owner => definitions(owner) + `insert into public.templates(owner_id,title) values ('${owner}','Eleven');`), /Template capacity/);
  await assert.rejects(transaction(owner => definitions(owner) + `delete from public.template_items where template_id in (select id from public.templates where owner_id='${owner}'); set constraints all immediate;`), /at least one item/);
});
test('schema: null/unknown settings and unstructured generated date copies are rejected', async () => {
  for (const invalid of [{ ...settings, schemaVersion: null }, { ...settings, weather: { source: null, category: 'Hot', forecast: null } }, { ...settings, secret: 'unapproved' }]) {
    assert.equal(await sql(`select public.packmate_settings_valid(${value(invalid)});`), 'f');
  }
  await assert.rejects(transaction(owner => `${list(owner)} update public.packing_lists set generation_marker=true,generated_context='{"hiddenDates":["2020-01-01"]}' where owner_id='${owner}';`), /check constraint/);
});
