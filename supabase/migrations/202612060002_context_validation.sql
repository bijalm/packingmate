create function public.packmate_date_valid(value text) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if value is null or value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or left(value,4) = '0000' then return false; end if;
  return to_char(value::date, 'YYYY-MM-DD') = value;
exception when others then return false;
end;
$$;

create or replace function public.packmate_settings_valid(value jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare weather jsonb; laundry jsonb; forecast jsonb; expected text;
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
    if jsonb_typeof(forecast) <> 'object' or not forecast ?& array['available','averageC','category','fetchedAt','provider'] then return false; end if;
    if exists(select 1 from jsonb_object_keys(forecast) k where k not in ('available','averageC','category','coverageStart','coverageEnd','fetchedAt','provider','dateProvenance')) then return false; end if;
    if forecast->'available' is distinct from 'true'::jsonb or jsonb_typeof(forecast->'averageC') <> 'number' or forecast->>'provider' is distinct from 'Open-Meteo' then return false; end if;
    expected := case when (forecast->>'averageC')::numeric < 10 then 'Cold' when (forecast->>'averageC')::numeric < 25 then 'Mild' else 'Hot' end;
    if forecast->>'category' is distinct from expected or jsonb_typeof(forecast->'fetchedAt') <> 'string' then return false; end if;
    perform (forecast->>'fetchedAt')::timestamptz;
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

create function public.packmate_context_valid(value jsonb) returns boolean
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
      and (value->>'endDate')::date - (value->>'startDate')::date + 1 = (value->>'durationDays')::integer and value->'season' = 'null'::jsonb;
  elsif value->>'dateProvenance' = 'removed' then
    return value->'startDate' = 'null'::jsonb and value->'endDate' = 'null'::jsonb and public.packmate_destination_valid(value->'destination') and coalesce(value->>'season' in ('Spring','Summer','Fall','Winter'),false);
  elsif value->>'dateProvenance' = 'legacy' then
    return value->'startDate' = 'null'::jsonb and value->'endDate' = 'null'::jsonb and value->'season' = 'null'::jsonb;
  end if;
  return false;
exception when others then return false;
end;
$$;
alter table public.packing_lists add constraint packing_lists_generated_contract check (generated_context is null or public.packmate_context_valid(generated_context));
revoke all on function public.packmate_date_valid(text), public.packmate_context_valid(jsonb) from public, anon, authenticated;
