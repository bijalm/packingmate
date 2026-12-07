-- Deferred triggers run after the RPC's definer scope ends. This narrow trigger
-- needs its own read privilege; it never grants a browser table/API bypass.
create or replace function public.packmate_template_minimum() returns trigger
language plpgsql security definer set search_path = '' as $$
declare parent uuid; owner uuid;
begin
  if tg_table_name='templates' then parent := new.id;
  elsif tg_op='DELETE' then parent := old.template_id;
  else parent := new.template_id;
  end if;
  select owner_id into owner from public.templates where id=parent;
  if not found then return null; end if;
  if auth.uid() is not null and (owner<>auth.uid() or not exists(select 1 from auth.users where id=owner)) then raise exception using errcode='42501',message='Template unavailable'; end if;
  if not exists(select 1 from public.template_items where template_id=parent) then raise exception 'A saved template needs at least one item'; end if;
  return null;
end;
$$;

-- V1 treated a nonempty recommendation identity as opaque text; trim/case is
-- for item names, not for historical recommendation identities.
alter table public.packing_items drop constraint packing_items_recommendation_key_check;
alter table public.packing_items add constraint packing_items_recommendation_key_check check (recommendation_key is null or char_length(recommendation_key)>0);
create or replace function public.packmate_replace_items(target uuid, entries jsonb, unpack boolean default false) returns void
language plpgsql set search_path = '' as $$
declare entry jsonb; index integer := 0;
begin
  if jsonb_typeof(entries) is distinct from 'array' or jsonb_array_length(entries)>200 then raise exception using errcode='23514',message='Invalid checklist entries'; end if;
  delete from public.packing_items where list_id=target;
  for entry in select value from jsonb_array_elements(entries) loop
    if not public.packmate_keys(entry,array['id','name','category','quantity','isPacked','source','recommendationKey','position'])
      or not entry ?& array['name','category','quantity','isPacked','source','recommendationKey']
      or jsonb_typeof(entry->'name')<>'string' or jsonb_typeof(entry->'quantity')<>'number' or jsonb_typeof(entry->'isPacked')<>'boolean'
      or (entry->'recommendationKey'<>'null'::jsonb and jsonb_typeof(entry->'recommendationKey')<>'string')
      or (entry->>'source'='generated' and (entry->>'recommendationKey' is null or entry->>'recommendationKey'='')) then raise exception using errcode='23514',message='Invalid checklist entry'; end if;
    insert into public.packing_items(list_id,name,category,quantity,is_packed,source,recommendation_key,position)
      values(target,public.packmate_trim(entry->>'name'),entry->>'category',(entry->>'quantity')::numeric,case when unpack then false else (entry->>'isPacked')::boolean end,entry->>'source',entry->>'recommendationKey',index);
    index := index+1;
  end loop;
end;
$$;
