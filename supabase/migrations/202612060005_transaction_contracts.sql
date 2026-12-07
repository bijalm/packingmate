alter table public.packing_lists add column creation_fingerprint text check (creation_fingerprint ~ '^[0-9a-f]{64}$');
alter table public.templates add column creation_fingerprint text check (creation_fingerprint ~ '^[0-9a-f]{64}$');
alter table public.packing_lists add column legacy_form_inputs jsonb check (legacy_form_inputs is null or
  jsonb_typeof(legacy_form_inputs)='object' and legacy_form_inputs ?& array['durationDays','tripType','weather'] and
  (legacy_form_inputs->'durationDays'='null'::jsonb or jsonb_typeof(legacy_form_inputs->'durationDays')='number' and (legacy_form_inputs->>'durationDays')::numeric between 1 and 30 and (legacy_form_inputs->>'durationDays')::numeric=trunc((legacy_form_inputs->>'durationDays')::numeric)) and
  (legacy_form_inputs->'tripType'='null'::jsonb or legacy_form_inputs->>'tripType' in ('Beach','City','Hiking','Business')) and
  (legacy_form_inputs->'weather'='null'::jsonb or legacy_form_inputs->>'weather' in ('Hot','Mild','Cold')) and
  legacy_form_inputs - 'durationDays' - 'tripType' - 'weather' = '{}'::jsonb);

create function public.packmate_keys(value jsonb, allowed text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(value)='object' and not exists(select 1 from jsonb_object_keys(value) k where not k=any(allowed)),false);
$$;
create function public.packmate_settings(context jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('schemaVersion',1,'tripType',context->'tripType','weather',context->'weather','laundry',context->'laundry');
$$;
create function public.packmate_details(details jsonb, previous public.packing_lists default null) returns jsonb
language plpgsql stable set search_path = '' as $$
declare destination jsonb; start_day text; end_day text; days integer; settings jsonb; unchanged boolean; season text; provenance text;
begin
  if not public.packmate_keys(details,array['destination','startDate','endDate','durationDays','tripType','weather','laundry']) then raise exception using errcode='23514',message='Invalid trip details'; end if;
  destination := case when details ? 'destination' then nullif(details->'destination','null'::jsonb) else previous.destination end;
  start_day := case when details ? 'startDate' then details->>'startDate' else to_char(previous.start_date,'YYYY-MM-DD') end;
  end_day := case when details ? 'endDate' then details->>'endDate' else to_char(previous.end_date,'YYYY-MM-DD') end;
  settings := jsonb_build_object('schemaVersion',1,
    'tripType',case when details ? 'tripType' then details->'tripType' else coalesce(previous.trip_inputs->'tripType','null'::jsonb) end,
    'weather',case when details ? 'weather' then details->'weather' else previous.trip_inputs->'weather' end,
    'laundry',case when details ? 'laundry' then details->'laundry' else coalesce(previous.trip_inputs->'laundry','{"enabled":false,"interval":null}'::jsonb) end);
  if not public.packmate_settings_valid(settings) then raise exception using errcode='23514',message='Invalid weather, trip type or laundry settings'; end if;
  unchanged := previous.id is not null and (destination,start_day,end_day) is not distinct from (previous.destination,to_char(previous.start_date,'YYYY-MM-DD'),to_char(previous.end_date,'YYYY-MM-DD'));
  if unchanged then
    days := previous.duration_days; season := previous.season;
    provenance := case previous.lifecycle when 'dated' then 'available' when 'season-only' then 'removed' else 'legacy' end;
  else
    if not public.packmate_destination_valid(destination) or not public.packmate_date_valid(start_day) or not public.packmate_date_valid(end_day) then raise exception using errcode='23514',message='Select a city and valid travel dates'; end if;
    days := end_day::date-start_day::date+1;
    if days not between 1 and 30 or start_day::date < (now() at time zone (destination->>'timezone'))::date then raise exception using errcode='23514',message='Choose an upcoming trip of 1 to 30 days'; end if;
    if settings->'weather'->>'category' is null then raise exception using errcode='23514',message='Choose valid weather before saving'; end if;
    provenance := 'available'; season := null;
  end if;
  return settings || jsonb_build_object('destination',destination,'startDate',start_day,'endDate',end_day,'durationDays',days,'season',season,'dateProvenance',provenance);
end;
$$;

create function public.packmate_generated_items(context jsonb, template uuid default null, expected_template_revision bigint default null) returns jsonb
language plpgsql set search_path = '' as $$
declare result jsonb := '[]'; row record; definition record; entry jsonb; matching integer; daily numeric; weather text := context->'weather'->>'category'; trip_type text := context->>'tripType'; template_revision bigint;
begin
  if not public.packmate_context_valid(context) or context->>'dateProvenance' <> 'available' or weather not in ('Hot','Mild','Cold') then raise exception using errcode='23514',message='Invalid generation context'; end if;
  if context->'weather'->>'source'='forecast' and (context->'weather'->'forecast'->>'coverageStart' is distinct from context->>'startDate' or context->'weather'->'forecast'->>'coverageEnd' is distinct from context->>'endDate') then raise exception using errcode='23514',message='Complete forecast coverage or manual weather is required'; end if;
  daily := (context->>'durationDays')::numeric;
  if context->'laundry'->>'enabled'='true' then daily := least(daily,(context->'laundry'->>'interval')::numeric); end if;
  for row in select * from (values
    (1,'shirts',case when weather='Hot' then 'Lightweight shirts' else 'Shirts' end,'Clothing',daily,true),
    (2,'socks','Socks (pairs)','Clothing',daily,true),(3,'underwear','Underwear (sets)','Clothing',daily,true),
    (4,'toothbrush','Toothbrush','Toiletries',1,true),(5,'toothpaste','Toothpaste','Toiletries',1,true),
    (6,'travel-documents','Travel documents','Documents',1,true),(7,'phone-charger','Phone charger','Accessories',1,true),
    (8,'swimsuit','Swimsuit','Clothing',1,trip_type='Beach'),(9,'walking-shoes','Comfortable walking shoes','Footwear',1,trip_type='City'),
    (10,'hiking-shoes','Hiking shoes','Footwear',1,trip_type='Hiking'),(11,'water-bottle','Reusable water bottle','Accessories',1,trip_type='Hiking'),
    (12,'formal-outfit','Formal outfit','Clothing',1,trip_type='Business'),(13,'sunscreen','Sunscreen','Toiletries',1,weather='Hot'),
    (14,'light-jacket','Light jacket','Clothing',1,weather='Mild'),(15,'warm-coat','Warm coat','Clothing',1,weather='Cold'),(16,'gloves','Gloves (pair)','Clothing',1,weather='Cold')
  ) t(position,key,name,category,quantity,included) where included order by position loop
    result := result || jsonb_build_array(jsonb_build_object('name',row.name,'category',row.category,'quantity',row.quantity,'isPacked',false,'source','generated','recommendationKey',row.key));
  end loop;
  if template is not null then
    select revision into template_revision from public.templates where id=template and owner_id=auth.uid() for share;
    if not found then raise exception using errcode='42501',message='Template unavailable'; end if;
    if expected_template_revision is null or expected_template_revision <> template_revision then raise exception using errcode='40001',message='Template changed; reload the preview'; end if;
    for definition in select * from public.template_items where template_id=template order by position,id loop
      select (ordinality-1)::integer into matching from jsonb_array_elements(result) with ordinality where public.packmate_name_key(value->>'name')=definition.name_key;
      entry := jsonb_build_object('name',definition.name,'category',definition.category,'quantity',definition.quantity,'isPacked',false,'source','custom');
      if matching is null then result := result || jsonb_build_array(entry || '{"recommendationKey":null}'::jsonb);
      else result := jsonb_set(result,array[matching::text],result->matching || entry);
      end if;
    end loop;
  end if;
  if jsonb_array_length(result)>200 then raise exception using errcode='23514',message='A list can contain at most 200 entries'; end if;
  return result;
end;
$$;

create function public.packmate_replace_items(target uuid, entries jsonb, unpack boolean default false) returns void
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
      or (entry->>'source'='generated' and (entry->>'recommendationKey' is null or public.packmate_trim(entry->>'recommendationKey')='')) then raise exception using errcode='23514',message='Invalid checklist entry'; end if;
    insert into public.packing_items(list_id,name,category,quantity,is_packed,source,recommendation_key,position)
      values(target,public.packmate_trim(entry->>'name'),entry->>'category',(entry->>'quantity')::numeric,case when unpack then false else (entry->>'isPacked')::boolean end,entry->>'source',entry->>'recommendationKey',index);
    index := index+1;
  end loop;
end;
$$;

create or replace function public.packmate_list_json(target uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'ownerId',p.owner_id,'title',p.title,'destination',p.destination,
    'startDate',to_char(p.start_date,'YYYY-MM-DD'),'endDate',to_char(p.end_date,'YYYY-MM-DD'),'durationDays',p.duration_days,
    'season',p.season,'lifecycle',p.lifecycle,'tripInputs',p.trip_inputs,'formInputs',p.legacy_form_inputs,'generatedFor',p.generated_context,
    'generated',p.generation_marker,'revision',p.revision,'createdAt',p.created_at,'updatedAt',p.updated_at,
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'category',i.category,'quantity',i.quantity,'isPacked',i.is_packed,'source',i.source,'recommendationKey',i.recommendation_key,'position',i.position) order by i.position,i.id) from public.packing_items i where i.list_id=p.id),'[]'::jsonb))
  from public.packing_lists p where p.id=target and p.owner_id=auth.uid();
$$;

revoke all on function public.packmate_keys(jsonb,text[]), public.packmate_settings(jsonb), public.packmate_details(jsonb,public.packing_lists), public.packmate_generated_items(jsonb,uuid,bigint), public.packmate_replace_items(uuid,jsonb,boolean) from public, anon, authenticated;
