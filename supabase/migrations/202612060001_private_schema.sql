-- Additive, deny-by-default application schema. No hosted execution is implied.
create function public.packmate_trim(value text) returns text
language sql immutable strict set search_path = '' as $$
  select btrim(value, chr(9)||chr(10)||chr(11)||chr(12)||chr(13)||chr(32)||chr(160)||chr(5760)||chr(8192)||chr(8193)||chr(8194)||chr(8195)||chr(8196)||chr(8197)||chr(8198)||chr(8199)||chr(8200)||chr(8201)||chr(8202)||chr(8232)||chr(8233)||chr(8239)||chr(8287)||chr(12288)||chr(65279));
$$;

create function public.packmate_name_key(value text) returns text
language sql immutable strict set search_path = '' as $$
  select lower(public.packmate_trim(value) collate pg_catalog."und-x-icu");
$$;

create function public.packmate_destination_valid(value jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if value is null or jsonb_typeof(value) <> 'object' then return false; end if;
  if exists(select 1 from jsonb_object_keys(value) k where k not in ('id','name','latitude','longitude','timezone','region','country','countryCode')) then return false; end if;
  if jsonb_typeof(value->'name') <> 'string' or public.packmate_trim(value->>'name') = '' then return false; end if;
  if not (jsonb_typeof(value->'id') = 'string' and public.packmate_trim(value->>'id') <> ''
    or jsonb_typeof(value->'id') = 'number' and (value->>'id')::numeric = trunc((value->>'id')::numeric) and abs((value->>'id')::numeric) <= 9007199254740991) then return false; end if;
  if jsonb_typeof(value->'latitude') <> 'number' or jsonb_typeof(value->'longitude') <> 'number' then return false; end if;
  if abs((value->>'latitude')::numeric) > 90 or abs((value->>'longitude')::numeric) > 180 then return false; end if;
  if jsonb_typeof(value->'timezone') <> 'string' or not exists(select 1 from pg_catalog.pg_timezone_names where name = value->>'timezone') then return false; end if;
  if exists(select 1 from jsonb_each(value) e where e.key in ('region','country','countryCode') and jsonb_typeof(e.value) not in ('string','null')) then return false; end if;
  return coalesce(value ?& array['id','name','latitude','longitude','timezone'], false);
exception when others then return false;
end;
$$;

create function public.packmate_settings_valid(value jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare weather jsonb; laundry jsonb;
begin
  if value is null or jsonb_typeof(value) <> 'object' or not value ?& array['schemaVersion','tripType','weather','laundry'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(value) k where k not in ('schemaVersion','tripType','weather','laundry')) or value->>'schemaVersion' <> '1' then return false; end if;
  if value->'tripType' <> 'null'::jsonb and value->>'tripType' not in ('Beach','City','Hiking','Business') then return false; end if;
  weather := value->'weather'; laundry := value->'laundry';
  if jsonb_typeof(weather) <> 'object' or not weather ?& array['source','category','forecast'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(weather) k where k not in ('source','category','forecast')) then return false; end if;
  if weather->>'source' not in ('manual','forecast') or (weather->'category' <> 'null'::jsonb and weather->>'category' not in ('Hot','Mild','Cold')) then return false; end if;
  if weather->'forecast' <> 'null'::jsonb then
    if jsonb_typeof(weather->'forecast') <> 'object' then return false; end if;
    if exists(select 1 from jsonb_object_keys(weather->'forecast') k where k not in ('available','averageC','category','coverageStart','coverageEnd','fetchedAt','provider','dateProvenance')) then return false; end if;
    if (weather->'forecast'->>'available') is distinct from 'true' or jsonb_typeof(weather->'forecast'->'averageC') <> 'number' then return false; end if;
    if weather->'forecast'->>'category' not in ('Hot','Mild','Cold') then return false; end if;
  end if;
  if jsonb_typeof(laundry) <> 'object' or not laundry ?& array['enabled','interval'] then return false; end if;
  if exists(select 1 from jsonb_object_keys(laundry) k where k not in ('enabled','interval')) or jsonb_typeof(laundry->'enabled') <> 'boolean' then return false; end if;
  if laundry->>'enabled' = 'true' then
    if jsonb_typeof(laundry->'interval') <> 'number' or (laundry->>'interval')::numeric < 1 or (laundry->>'interval')::numeric > 9007199254740991 or (laundry->>'interval')::numeric <> trunc((laundry->>'interval')::numeric) then return false; end if;
  elsif laundry->'interval' <> 'null'::jsonb then return false;
  end if;
  return true;
exception when others then return false;
end;
$$;

create table public.packing_lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (title = public.packmate_trim(title) and char_length(title) between 1 and 100),
  destination jsonb check (destination is null or public.packmate_destination_valid(destination)),
  start_date date, end_date date,
  duration_days integer not null check (duration_days between 1 and 30),
  season text check (season in ('Spring','Summer','Fall','Winter')),
  lifecycle text not null check (lifecycle in ('dated','season-only','legacy')),
  trip_inputs jsonb not null check (public.packmate_settings_valid(trip_inputs)),
  generated_context jsonb,
  generation_marker boolean not null default false,
  revision bigint not null default 1 check (revision between 1 and 9007199254740991),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (generation_marker = (generated_context is not null)),
  check (generated_context is null or jsonb_typeof(generated_context) = 'object'),
  check (start_date is null or start_date between date '0001-01-01' and date '9999-12-31'),
  check (end_date is null or end_date between date '0001-01-01' and date '9999-12-31'),
  check ((lifecycle = 'dated' and destination is not null and start_date is not null and end_date is not null and end_date - start_date + 1 = duration_days and season is null)
    or (lifecycle = 'season-only' and destination is not null and start_date is null and end_date is null and season is not null)
    or (lifecycle = 'legacy' and start_date is null and end_date is null and season is null))
);
create index packing_lists_owner_updated on public.packing_lists(owner_id, updated_at desc, id);

create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.packing_lists(id) on delete cascade,
  name text not null check (name = public.packmate_trim(name) and char_length(name) > 0),
  name_key text generated always as (public.packmate_name_key(name)) stored,
  category text not null check (category in ('Clothing','Footwear','Toiletries','Documents','Accessories')),
  quantity numeric not null check (quantity between 1 and 9007199254740991 and quantity = trunc(quantity)),
  is_packed boolean not null default false,
  source text not null check (source in ('generated','custom')),
  recommendation_key text check (recommendation_key in ('shirts','socks','underwear','toothbrush','toothpaste','travel-documents','phone-charger','swimsuit','walking-shoes','hiking-shoes','water-bottle','formal-outfit','sunscreen','light-jacket','warm-coat','gloves')),
  position integer not null check (position >= 0),
  unique (list_id, name_key)
);
create index packing_items_parent_position on public.packing_items(list_id, position, id);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (title = public.packmate_trim(title) and char_length(title) between 1 and 100),
  revision bigint not null default 1 check (revision between 1 and 9007199254740991),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index templates_owner_title on public.templates(owner_id, title, id);

create table public.template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete cascade,
  name text not null check (name = public.packmate_trim(name) and char_length(name) > 0),
  name_key text generated always as (public.packmate_name_key(name)) stored,
  category text not null check (category in ('Clothing','Footwear','Toiletries','Documents','Accessories')),
  quantity numeric not null check (quantity between 1 and 9007199254740991 and quantity = trunc(quantity)),
  position integer not null check (position >= 0), unique (template_id, name_key)
);
create index template_items_parent_position on public.template_items(template_id, position, id);

create table public.import_receipts (
  owner_id uuid not null references auth.users(id) on delete cascade,
  import_key text not null check (import_key ~ '^[0-9a-f]{64}$'),
  list_id uuid references public.packing_lists(id) on delete set null,
  success boolean not null default true check (success), created_at timestamptz not null default now(),
  primary key (owner_id, import_key)
);

create function public.packmate_parent_guard() returns trigger
language plpgsql set search_path = '' as $$
declare count_rows integer;
begin
  if tg_op = 'UPDATE' then
    if new.owner_id is distinct from old.owner_id or new.id is distinct from old.id or new.created_at is distinct from old.created_at then raise exception 'Immutable record identity'; end if;
    new.updated_at := now();
  else
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.owner_id::text, 0));
    if tg_table_name = 'packing_lists' then
      select count(*) into count_rows from public.packing_lists where owner_id = new.owner_id;
      if count_rows >= 15 then raise exception 'List capacity reached'; end if;
    else
      select count(*) into count_rows from public.templates where owner_id = new.owner_id;
      if count_rows >= 10 then raise exception 'Template capacity reached'; end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger packing_lists_guard before insert or update on public.packing_lists for each row execute function public.packmate_parent_guard();
create trigger templates_guard before insert or update on public.templates for each row execute function public.packmate_parent_guard();

create function public.packmate_item_guard() returns trigger
language plpgsql set search_path = '' as $$
declare count_rows integer;
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id then raise exception 'Immutable item identity'; end if;
    if tg_table_name = 'packing_items' and new.list_id is distinct from old.list_id then raise exception 'Immutable item parent'; end if;
    if tg_table_name = 'template_items' and new.template_id is distinct from old.template_id then raise exception 'Immutable item parent'; end if;
  else
    if tg_table_name = 'packing_items' then
      perform 1 from public.packing_lists where id = new.list_id for update;
      select count(*) into count_rows from public.packing_items where list_id = new.list_id;
    else
      perform 1 from public.templates where id = new.template_id for update;
      select count(*) into count_rows from public.template_items where template_id = new.template_id;
    end if;
    if count_rows >= 200 then raise exception 'Item capacity reached'; end if;
  end if;
  return new;
end;
$$;
create trigger packing_items_guard before insert or update on public.packing_items for each row execute function public.packmate_item_guard();
create trigger template_items_guard before insert or update on public.template_items for each row execute function public.packmate_item_guard();

create function public.packmate_template_minimum() returns trigger
language plpgsql set search_path = '' as $$
declare parent uuid;
begin
  if tg_table_name = 'templates' then parent := new.id;
  elsif tg_op = 'DELETE' then parent := old.template_id;
  else parent := new.template_id;
  end if;
  if exists(select 1 from public.templates where id = parent) and not exists(select 1 from public.template_items where template_id = parent) then raise exception 'A saved template needs at least one item'; end if;
  return null;
end;
$$;
create constraint trigger templates_minimum after insert on public.templates deferrable initially deferred for each row execute function public.packmate_template_minimum();
create constraint trigger template_items_minimum after insert or update or delete on public.template_items deferrable initially deferred for each row execute function public.packmate_template_minimum();

create function public.packmate_receipt_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.owner_id is distinct from old.owner_id or new.import_key is distinct from old.import_key or new.created_at is distinct from old.created_at or new.list_id is not null and new.list_id is distinct from old.list_id) then raise exception 'Immutable import receipt'; end if;
  if new.list_id is not null and not exists(select 1 from public.packing_lists where id = new.list_id and owner_id = new.owner_id) then raise exception 'Invalid import target'; end if;
  return new;
end;
$$;
create trigger import_receipts_guard before insert or update on public.import_receipts for each row execute function public.packmate_receipt_guard();

alter table public.packing_lists enable row level security;
alter table public.packing_items enable row level security;
alter table public.templates enable row level security;
alter table public.template_items enable row level security;
alter table public.import_receipts enable row level security;
revoke all on public.packing_lists, public.packing_items, public.templates, public.template_items, public.import_receipts from anon, authenticated;
revoke all on function public.packmate_trim(text), public.packmate_name_key(text), public.packmate_destination_valid(jsonb), public.packmate_settings_valid(jsonb), public.packmate_parent_guard(), public.packmate_item_guard(), public.packmate_template_minimum(), public.packmate_receipt_guard() from public, anon, authenticated;
