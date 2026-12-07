create or replace function public.packmate_parent_guard() returns trigger
language plpgsql set search_path = '' as $$
declare count_rows integer;
begin
  if tg_op='UPDATE' then
    if new.owner_id is distinct from old.owner_id or new.id is distinct from old.id or new.created_at is distinct from old.created_at then raise exception 'Immutable record identity'; end if;
    new.updated_at := now();
    -- Creation retry fingerprints are not history: discard them on every
    -- mutation/cleanup so they cannot retain a digest of removed trip dates.
    new.creation_fingerprint := null;
  else
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.owner_id::text,0));
    if tg_table_name='packing_lists' then
      select count(*) into count_rows from public.packing_lists where owner_id=new.owner_id;
      if count_rows>=15 then raise exception 'List capacity reached'; end if;
    else
      select count(*) into count_rows from public.templates where owner_id=new.owner_id;
      if count_rows>=10 then raise exception 'Template capacity reached'; end if;
    end if;
  end if;
  return new;
end;
$$;

create function public.packmate_legacy_valid(state jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare form jsonb := state->'formInputs'; generated jsonb := state->'generatedFor'; entry jsonb; ids text[] := '{}'; names text[] := '{}'; key text;
begin
  if jsonb_typeof(state)<>'object' or state->'schemaVersion' is distinct from '1'::jsonb or jsonb_typeof(form)<>'object' or not form ?& array['durationDays','tripType','weather'] or not state ? 'generatedFor' or jsonb_typeof(state->'items')<>'array' or jsonb_array_length(state->'items')>200 then return false; end if;
  if not (form->'durationDays'='null'::jsonb or jsonb_typeof(form->'durationDays')='number' and (form->>'durationDays')::numeric between 1 and 30 and trunc((form->>'durationDays')::numeric)=(form->>'durationDays')::numeric) then return false; end if;
  if not (form->'tripType'='null'::jsonb or coalesce(form->>'tripType' in ('Beach','City','Hiking','Business'),false)) or not (form->'weather'='null'::jsonb or coalesce(form->>'weather' in ('Hot','Mild','Cold'),false)) then return false; end if;
  if generated='null'::jsonb then return jsonb_array_length(state->'items')=0; end if;
  if jsonb_typeof(generated)<>'object' or not generated ?& array['durationDays','tripType','weather'] or jsonb_typeof(generated->'durationDays')<>'number' or (generated->>'durationDays')::numeric not between 1 and 30 or trunc((generated->>'durationDays')::numeric)<>(generated->>'durationDays')::numeric or not coalesce(generated->>'tripType' in ('Beach','City','Hiking','Business'),false) or not coalesce(generated->>'weather' in ('Hot','Mild','Cold'),false) then return false; end if;
  for entry in select value from jsonb_array_elements(state->'items') loop
    if jsonb_typeof(entry)<>'object' or not entry ?& array['id','name','category','quantity','isPacked','source','recommendationKey'] or jsonb_typeof(entry->'id')<>'string' or entry->>'id'='' or entry->>'id'=any(ids) or jsonb_typeof(entry->'name')<>'string' or entry->>'name'='' or entry->>'name'<>public.packmate_trim(entry->>'name') then return false; end if;
    key := public.packmate_name_key(entry->>'name');
    if key=any(names) or not coalesce(entry->>'category' in ('Clothing','Footwear','Toiletries','Documents','Accessories'),false) or jsonb_typeof(entry->'quantity')<>'number' or (entry->>'quantity')::numeric not between 1 and 9007199254740991 or trunc((entry->>'quantity')::numeric)<>(entry->>'quantity')::numeric or jsonb_typeof(entry->'isPacked')<>'boolean' then return false; end if;
    if entry->>'source'='custom' then
      if entry->'recommendationKey'<>'null'::jsonb then return false; end if;
    elsif entry->>'source'='generated' then
      if jsonb_typeof(entry->'recommendationKey')<>'string' or entry->>'recommendationKey'='' then return false; end if;
    else return false;
    end if;
    ids := array_append(ids,entry->>'id'); names := array_append(names,key);
  end loop;
  return true;
exception when others then return false;
end;
$$;
create function public.packmate_legacy_context(state jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare generated jsonb := state->'generatedFor';
begin
  if not public.packmate_legacy_valid(state) or generated='null'::jsonb then raise exception using errcode='23514',message='No valid generated legacy checklist to import'; end if;
  return jsonb_build_object('schemaVersion',1,'destination',null,'startDate',null,'endDate',null,'durationDays',generated->'durationDays','season',null,'dateProvenance','legacy',
    'tripType',generated->'tripType','weather',jsonb_build_object('source','manual','category',generated->'weather','forecast',null),'laundry',jsonb_build_object('enabled',false,'interval',null));
end;
$$;
create function public.packmate_expected(value jsonb) returns bigint
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(value) is distinct from 'number' or (value#>>'{}')::numeric not between 1 and 9007199254740991 or trunc((value#>>'{}')::numeric)<>(value#>>'{}')::numeric then raise exception using errcode='40001',message='A current revision is required'; end if;
  return (value#>>'{}')::numeric::bigint;
end;
$$;

create function public.packmate_api(action text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner uuid := auth.uid(); target uuid; source_id uuid; row public.packing_lists; source_row public.packing_lists; template_row public.templates;
  context jsonb; details jsonb; entries jsonb; entry jsonb; response jsonb; form jsonb; fingerprint text; marker jsonb; settings jsonb;
  source_revision bigint; expected bigint; position integer; existing_ids uuid[]; item_id uuid;
begin
  if owner is null then raise exception using errcode='42501',message='Sign in to access packing data'; end if;
  perform 1 from auth.users where id=owner for key share;
  if not found then raise exception using errcode='42501',message='Account unavailable'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text,0));
  if jsonb_typeof(payload) is distinct from 'object' then raise exception using errcode='23514',message='Invalid request'; end if;
  perform public.packmate_cleanup_owner(owner,now());

  if action='lists' then
    if payload<>'{}'::jsonb then raise exception using errcode='23514',message='Invalid request'; end if;
    select coalesce(jsonb_agg(public.packmate_list_json(id) order by updated_at desc,id),'[]'::jsonb) into response from public.packing_lists where owner_id=owner;
    return response;
  elsif action='templates' then
    if payload<>'{}'::jsonb then raise exception using errcode='23514',message='Invalid request'; end if;
    select coalesce(jsonb_agg(public.packmate_template_json(id) order by public.packmate_name_key(title),id),'[]'::jsonb) into response from public.templates where owner_id=owner;
    return response;
  elsif action='import_status' then
    if not public.packmate_keys(payload,array['importKey']) then raise exception using errcode='23514',message='Invalid request'; end if;
    return jsonb_build_object('imported',exists(select 1 from public.import_receipts where owner_id=owner and import_key=payload->>'importKey'));
  elsif action in ('get_list','get_template') then
    if not public.packmate_keys(payload,array['id']) then raise exception using errcode='23514',message='Invalid request'; end if;
    target := (payload->>'id')::uuid;
    response := case when action='get_list' then public.packmate_list_json(target) else public.packmate_template_json(target) end;
    if response is null then raise exception using errcode='42501',message='Record unavailable'; end if;
    return response;
  elsif action in ('create_list','duplicate_list','import_list') then
    if not public.packmate_keys(payload,array['id','title','details','mode','guestState','templateId','templateRevision','sourceId','sourceRevision','importKey','state','confirmed']) then raise exception using errcode='23514',message='Invalid request'; end if;
    target := (payload->>'id')::uuid;
    if target is null then raise exception using errcode='23514',message='A creation identifier is required'; end if;
    fingerprint := encode(sha256(convert_to(action||payload::text,'UTF8')),'hex');
    if action='import_list' then
      if payload->'confirmed' is distinct from 'true'::jsonb or payload->>'importKey' is null or payload->>'importKey' !~ '^[0-9a-f]{64}$' then raise exception using errcode='23514',message='Explicit import consent is required'; end if;
      select to_jsonb(r) into marker from public.import_receipts r where owner_id=owner and import_key=payload->>'importKey';
      if marker is not null then return jsonb_build_object('alreadyImported',true,'list',public.packmate_list_json((marker->>'list_id')::uuid)); end if;
    end if;
    select * into row from public.packing_lists where id=target and owner_id=owner for update;
    if found then
      if row.creation_fingerprint=fingerprint then return public.packmate_list_json(target); end if;
      raise exception using errcode='40001',message='Creation already exists or changed; reload before retrying';
    end if;
    if action='import_list' then
      context := public.packmate_legacy_context(payload->'state'); form := payload->'state'->'formInputs'; entries := payload->'state'->'items';
      settings := jsonb_build_object('schemaVersion',1,'tripType',form->'tripType','weather',jsonb_build_object('source','manual','category',form->'weather','forecast',null),'laundry',jsonb_build_object('enabled',false,'interval',null));
      insert into public.packing_lists(id,owner_id,title,duration_days,lifecycle,trip_inputs,generated_context,generation_marker,legacy_form_inputs)
        values(target,owner,public.packmate_trim(payload->>'title'),coalesce((form->>'durationDays')::numeric::integer,(context->>'durationDays')::integer),'legacy',settings,context,true,
          jsonb_build_object('durationDays',form->'durationDays','tripType',form->'tripType','weather',form->'weather'));
    else
      details := payload->'details';
      if action='duplicate_list' then
        source_id := (payload->>'sourceId')::uuid;
        select * into source_row from public.packing_lists where id=source_id and owner_id=owner for update;
        if not found then raise exception using errcode='42501',message='Source unavailable'; end if;
        if public.packmate_expected(payload->'sourceRevision')<>source_row.revision then raise exception using errcode='40001',message='Source changed; reload before copying'; end if;
        details := (source_row.trip_inputs-'schemaVersion') || jsonb_build_object('destination',source_row.destination,'startDate',to_char(source_row.start_date,'YYYY-MM-DD'),'endDate',to_char(source_row.end_date,'YYYY-MM-DD')) || coalesce(details,'{}'::jsonb);
      end if;
      context := public.packmate_details(details);
      if action='duplicate_list' then
        entries := public.packmate_list_json(source_id)->'items';
      elsif payload->>'mode'='guest' then
        perform public.packmate_legacy_context(payload->'guestState');
        entries := payload->'guestState'->'items';
      elsif coalesce(payload->>'mode','generate')='generate' then
        entries := public.packmate_generated_items(context,(payload->>'templateId')::uuid,case when payload ? 'templateId' and payload->>'templateId' is not null then public.packmate_expected(payload->'templateRevision') else null end);
      else raise exception using errcode='23514',message='Invalid creation mode';
      end if;
      insert into public.packing_lists(id,owner_id,title,destination,start_date,end_date,duration_days,lifecycle,trip_inputs,generated_context,generation_marker,creation_fingerprint)
        values(target,owner,public.packmate_trim(payload->>'title'),context->'destination',(context->>'startDate')::date,(context->>'endDate')::date,(context->>'durationDays')::integer,'dated',public.packmate_settings(context),
          case when action='duplicate_list' then source_row.generated_context when payload->>'mode'='guest' then public.packmate_legacy_context(payload->'guestState') else context end,true,fingerprint);
    end if;
    perform public.packmate_replace_items(target,entries,action='duplicate_list');
    if action='import_list' then
      insert into public.import_receipts(owner_id,import_key,list_id) values(owner,payload->>'importKey',target);
      return jsonb_build_object('alreadyImported',false,'list',public.packmate_list_json(target));
    end if;
    return public.packmate_list_json(target);

  elsif action in ('save_details','set_packed','add_item','remove_item','regenerate','delete_list') then
    if not public.packmate_keys(payload,case action when 'save_details' then array['id','revision','title','details'] when 'set_packed' then array['id','revision','itemId','isPacked'] when 'add_item' then array['id','revision','item'] when 'remove_item' then array['id','revision','itemId'] when 'regenerate' then array['id','revision','details','confirmed'] else array['id','revision','confirmed'] end) then raise exception using errcode='23514',message='Invalid request'; end if;
    target := (payload->>'id')::uuid;
    select * into row from public.packing_lists where id=target and owner_id=owner for update;
    if not found then raise exception using errcode='42501',message='Record unavailable'; end if;
    if public.packmate_expected(payload->'revision')<>row.revision then raise exception using errcode='40001',message='List changed; keep your draft and reload explicitly'; end if;
    if action='delete_list' then
      if payload->'confirmed' is distinct from 'true'::jsonb then raise exception using errcode='23514',message='Explicit deletion confirmation required'; end if;
      delete from public.packing_lists where id=target; return jsonb_build_object('deleted',true);
    elsif action='save_details' then
      if payload ? 'details' then
        context := public.packmate_details(payload->'details',row);
        update public.packing_lists set destination=nullif(context->'destination','null'::jsonb),start_date=(context->>'startDate')::date,end_date=(context->>'endDate')::date,duration_days=(context->>'durationDays')::integer,season=context->>'season',
          lifecycle=case context->>'dateProvenance' when 'available' then 'dated' when 'removed' then 'season-only' else 'legacy' end,trip_inputs=public.packmate_settings(context),
          legacy_form_inputs=case when context->>'dateProvenance'='legacy' and row.legacy_form_inputs is not null then row.legacy_form_inputs||jsonb_build_object('tripType',context->'tripType','weather',context->'weather'->'category') else null end where id=target;
      end if;
      if payload ? 'title' then update public.packing_lists set title=public.packmate_trim(payload->>'title') where id=target; end if;
    elsif action='regenerate' then
      if payload->'confirmed' is distinct from 'true'::jsonb then raise exception using errcode='23514',message='Explicit replacement confirmation required'; end if;
      context := public.packmate_details(payload->'details'); entries := public.packmate_generated_items(context);
      perform public.packmate_replace_items(target,entries);
      update public.packing_lists set destination=context->'destination',start_date=(context->>'startDate')::date,end_date=(context->>'endDate')::date,duration_days=(context->>'durationDays')::integer,season=null,lifecycle='dated',trip_inputs=public.packmate_settings(context),generated_context=context,generation_marker=true,legacy_form_inputs=null where id=target;
    elsif action='set_packed' then
      if jsonb_typeof(payload->'isPacked') is distinct from 'boolean' then raise exception using errcode='23514',message='Invalid packed state'; end if;
      update public.packing_items set is_packed=(payload->>'isPacked')::boolean where list_id=target and id=(payload->>'itemId')::uuid;
      if not found then raise exception using errcode='42501',message='Item unavailable'; end if;
    elsif action='remove_item' then
      delete from public.packing_items where list_id=target and id=(payload->>'itemId')::uuid;
      if not found then raise exception using errcode='42501',message='Item unavailable'; end if;
    else
      entry := payload->'item';
      if not public.packmate_keys(entry,array['name','category','quantity']) or jsonb_typeof(entry->'name') is distinct from 'string' or jsonb_typeof(entry->'quantity') is distinct from 'number' then raise exception using errcode='23514',message='Invalid custom item'; end if;
      select coalesce(max(i.position),-1)+1 into position from public.packing_items i where list_id=target;
      insert into public.packing_items(list_id,name,category,quantity,source,position) values(target,public.packmate_trim(entry->>'name'),entry->>'category',(entry->>'quantity')::numeric,'custom',position);
    end if;
    update public.packing_lists set revision=revision+1 where id=target;
    return public.packmate_list_json(target);

  elsif action in ('save_template','delete_template') then
    if not public.packmate_keys(payload,array['id','revision','title','items','sourceId','sourceRevision','confirmed']) then raise exception using errcode='23514',message='Invalid request'; end if;
    target := (payload->>'id')::uuid;
    if target is null then raise exception using errcode='23514',message='A template identifier is required'; end if;
    fingerprint := encode(sha256(convert_to(action||payload::text,'UTF8')),'hex');
    select * into template_row from public.templates where id=target and owner_id=owner for update;
    if found then
      if action='save_template' and not payload ? 'revision' and template_row.creation_fingerprint=fingerprint then return public.packmate_template_json(target); end if;
      if public.packmate_expected(payload->'revision')<>template_row.revision then raise exception using errcode='40001',message='Template changed; keep your draft and reload explicitly'; end if;
      if action='delete_template' then
        if payload->'confirmed' is distinct from 'true'::jsonb then raise exception using errcode='23514',message='Explicit deletion confirmation required'; end if;
        delete from public.templates where id=target; return jsonb_build_object('deleted',true);
      end if;
    elsif action='delete_template' or payload ? 'revision' then raise exception using errcode='42501',message='Template unavailable';
    end if;
    if payload ? 'sourceId' then
      source_id := (payload->>'sourceId')::uuid;
      select * into source_row from public.packing_lists where id=source_id and owner_id=owner for update;
      if not found then raise exception using errcode='42501',message='Source unavailable'; end if;
      if public.packmate_expected(payload->'sourceRevision')<>source_row.revision then raise exception using errcode='40001',message='Source changed; reload before copying'; end if;
      select coalesce(jsonb_agg(jsonb_build_object('name',i.name,'category',i.category,'quantity',i.quantity) order by i.position,i.id),'[]'::jsonb) into entries from public.packing_items i where list_id=source_id;
    else entries := payload->'items';
    end if;
    if jsonb_typeof(entries) is distinct from 'array' or jsonb_array_length(entries) not between 1 and 200 then raise exception using errcode='23514',message='A template needs 1 to 200 entries'; end if;
    select array_agg(id) into existing_ids from public.template_items where template_id=target;
    if template_row.id is null then
      insert into public.templates(id,owner_id,title,creation_fingerprint) values(target,owner,public.packmate_trim(payload->>'title'),fingerprint);
    else update public.templates set title=public.packmate_trim(payload->>'title'),revision=revision+1 where id=target;
    end if;
    delete from public.template_items where template_id=target;
    position := 0;
    for entry in select value from jsonb_array_elements(entries) loop
      if not public.packmate_keys(entry,array['id','name','category','quantity','position']) or jsonb_typeof(entry->'name') is distinct from 'string' or jsonb_typeof(entry->'quantity') is distinct from 'number' then raise exception using errcode='23514',message='Invalid template definition'; end if;
      item_id := null;
      if template_row.id is not null and entry->>'id' is not null then
        item_id := (entry->>'id')::uuid;
        if not coalesce(item_id=any(existing_ids),false) then raise exception using errcode='42501',message='Template item unavailable'; end if;
      end if;
      insert into public.template_items(id,template_id,name,category,quantity,position) values(coalesce(item_id,gen_random_uuid()),target,public.packmate_trim(entry->>'name'),entry->>'category',(entry->>'quantity')::numeric,position);
      position := position+1;
    end loop;
    return public.packmate_template_json(target);
  end if;
  raise exception using errcode='42501',message='Operation unavailable';
exception
  when unique_violation then raise exception using errcode='23505',message='Duplicate name or record identifier';
  when foreign_key_violation then raise exception using errcode='23514',message='Invalid packing relationship';
  when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then raise exception using errcode='23514',message='Invalid packing data';
end;
$$;
revoke all on function public.packmate_legacy_valid(jsonb),public.packmate_legacy_context(jsonb),public.packmate_expected(jsonb),public.packmate_api(text,jsonb) from public,anon,authenticated;
grant execute on function public.packmate_api(text,jsonb) to authenticated;
notify pgrst,'reload schema';
