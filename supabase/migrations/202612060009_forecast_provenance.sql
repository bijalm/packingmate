-- Bind automatic recommendations to the location actually forecast. No item regeneration on details saves.
create or replace function public.packmate_settings_valid(value jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare weather jsonb; laundry jsonb; forecast jsonb; location jsonb; expected text;
begin
  if value is null or jsonb_typeof(value) <> 'object' or not value ?& array['schemaVersion','tripType','weather','laundry'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(value) k where k not in ('schemaVersion','tripType','weather','laundry')) or value->'schemaVersion' is distinct from '1'::jsonb then return false; end if;
  if not (value->'tripType' = 'null'::jsonb or coalesce(value->>'tripType' in ('Beach','City','Hiking','Business'),false)) then return false; end if;
  weather := value->'weather'; laundry := value->'laundry';
  if jsonb_typeof(weather) <> 'object' or not weather ?& array['source','category','forecast'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(weather) k where k not in ('source','category','forecast')) then return false; end if;
  if not coalesce(weather->>'source' in ('manual','forecast'),false) or not (weather->'category' = 'null'::jsonb or coalesce(weather->>'category' in ('Hot','Mild','Cold'),false)) then return false; end if;
  forecast := weather->'forecast';
  if forecast <> 'null'::jsonb then
    if jsonb_typeof(forecast) <> 'object' or not forecast ?& array['available','averageC','category','fetchedAt','provider','location'] then return false; end if;
    if exists(select 1 from jsonb_object_keys(forecast) k where k not in ('available','averageC','category','coverageStart','coverageEnd','fetchedAt','provider','dateProvenance','location')) then return false; end if;
    if forecast->'available' is distinct from 'true'::jsonb or jsonb_typeof(forecast->'averageC') <> 'number' or forecast->>'provider' is distinct from 'Open-Meteo' then return false; end if;
    location := forecast->'location';
    if jsonb_typeof(location) <> 'object' or not location ?& array['latitude','longitude','timezone']
      or exists(select 1 from jsonb_object_keys(location) k where k not in ('latitude','longitude','timezone'))
      or jsonb_typeof(location->'latitude') <> 'number' or jsonb_typeof(location->'longitude') <> 'number'
      or (location->>'latitude')::numeric not between -90 and 90 or (location->>'longitude')::numeric not between -180 and 180
      or not exists(select 1 from pg_catalog.pg_timezone_names where name=location->>'timezone') then return false; end if;
    if abs((forecast->>'averageC')::numeric) > 1.7976931348623157e308 then return false; end if;
    expected := case when (forecast->>'averageC')::numeric < 10 then 'Cold' when (forecast->>'averageC')::numeric < 25 then 'Mild' else 'Hot' end;
    if forecast->>'category' is distinct from expected or jsonb_typeof(forecast->'fetchedAt') <> 'string' then return false; end if;
    if not isfinite((forecast->>'fetchedAt')::timestamptz) then return false; end if;
    if weather->>'source' = 'forecast' and weather->>'category' is distinct from forecast->>'category' then return false; end if;
    if forecast->>'dateProvenance' = 'removed' then
      if forecast ? 'coverageStart' or forecast ? 'coverageEnd' then return false; end if;
    else
      if not public.packmate_date_valid(forecast->>'coverageStart') or not public.packmate_date_valid(forecast->>'coverageEnd') or (forecast->>'coverageEnd')::date < (forecast->>'coverageStart')::date then return false; end if;
    end if;
  end if;
  if jsonb_typeof(laundry) <> 'object' or not laundry ?& array['enabled','interval'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(laundry) k where k not in ('enabled','interval')) or jsonb_typeof(laundry->'enabled') <> 'boolean' then return false; end if;
  if laundry->'enabled' = 'true'::jsonb then
    if jsonb_typeof(laundry->'interval') <> 'number' or (laundry->>'interval')::numeric < 1 or (laundry->>'interval')::numeric > 9007199254740991 or (laundry->>'interval')::numeric <> trunc((laundry->>'interval')::numeric) then return false; end if;
  elsif laundry->'interval' <> 'null'::jsonb then return false;
  end if;
  return true;
exception when others then return false;
end;
$$;

create or replace function public.packmate_context_valid(value jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
declare settings jsonb;
begin
  if value is null or jsonb_typeof(value) <> 'object' or not value ?& array['schemaVersion','destination','startDate','endDate','durationDays','season','dateProvenance','tripType','weather','laundry'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(value) k where k not in ('schemaVersion','destination','startDate','endDate','durationDays','season','dateProvenance','tripType','weather','laundry')) then return false; end if;
  settings := jsonb_build_object('schemaVersion',value->'schemaVersion','tripType',value->'tripType','weather',value->'weather','laundry',value->'laundry');
  if not public.packmate_settings_valid(settings) or jsonb_typeof(value->'durationDays') <> 'number' or (value->>'durationDays')::numeric not between 1 and 30 or (value->>'durationDays')::numeric <> trunc((value->>'durationDays')::numeric) then return false; end if;
  if value->'destination' <> 'null'::jsonb and not public.packmate_destination_valid(value->'destination') then return false; end if;
  if value->>'dateProvenance' = 'available' then
    return public.packmate_destination_valid(value->'destination') and public.packmate_date_valid(value->>'startDate') and public.packmate_date_valid(value->>'endDate')
      and (value->>'endDate')::date - (value->>'startDate')::date + 1 = (value->>'durationDays')::numeric::integer and value->'season' = 'null'::jsonb;
  elsif value->>'dateProvenance' = 'removed' then
    return value->'startDate' = 'null'::jsonb and value->'endDate' = 'null'::jsonb and public.packmate_destination_valid(value->'destination') and coalesce(value->>'season' in ('Spring','Summer','Fall','Winter'),false);
  elsif value->>'dateProvenance' = 'legacy' then
    return value->'startDate' = 'null'::jsonb and value->'endDate' = 'null'::jsonb and value->'season' = 'null'::jsonb;
  end if;
  return false;
exception when others then return false;
end;
$$;

create or replace function public.packmate_generated_items(context jsonb, template uuid default null, expected_template_revision bigint default null) returns jsonb
language plpgsql set search_path = '' as $$
declare result jsonb := '[]'; row record; definition record; entry jsonb; matching integer; daily numeric; weather text := context->'weather'->>'category'; trip_type text := context->>'tripType'; template_revision bigint;
begin
  if not public.packmate_context_valid(context) or context->>'dateProvenance' <> 'available' or weather not in ('Hot','Mild','Cold') then raise exception using errcode='23514',message='Invalid generation context'; end if;
  if context->'weather'->>'source'='forecast' and (context->'weather'->'forecast'->>'coverageStart' is distinct from context->>'startDate' or context->'weather'->'forecast'->>'coverageEnd' is distinct from context->>'endDate') then raise exception using errcode='23514',message='Complete forecast coverage or manual weather is required'; end if;
  if context->'weather'->>'source'='forecast' and (
    context->'weather'->'forecast'->'location'->'latitude' is distinct from context->'destination'->'latitude'
    or context->'weather'->'forecast'->'location'->'longitude' is distinct from context->'destination'->'longitude'
    or context->'weather'->'forecast'->'location'->>'timezone' is distinct from context->'destination'->>'timezone'
  ) then raise exception using errcode='23514',message='Forecast location must match the destination'; end if;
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
