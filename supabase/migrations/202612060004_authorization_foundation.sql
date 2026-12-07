-- Historical schema-v1 recommendation keys are nonempty text, not an enum.
-- Current generation still uses its fixed rule keys; imports retain valid keys.
alter table public.packing_items drop constraint packing_items_recommendation_key_check;
alter table public.packing_items add constraint packing_items_recommendation_key_check check (recommendation_key is null or char_length(public.packmate_trim(recommendation_key)) > 0);

create function public.packmate_live_owner(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner = auth.uid() and exists(select 1 from auth.users where id = owner);
$$;
revoke all on function public.packmate_live_owner(uuid) from public, anon;
grant execute on function public.packmate_live_owner(uuid) to authenticated;

create policy owner_rows on public.packing_lists for all to authenticated using (public.packmate_live_owner(owner_id)) with check (public.packmate_live_owner(owner_id));
create policy owner_rows on public.templates for all to authenticated using (public.packmate_live_owner(owner_id)) with check (public.packmate_live_owner(owner_id));
create policy owner_rows on public.import_receipts for all to authenticated using (public.packmate_live_owner(owner_id)) with check (public.packmate_live_owner(owner_id));
create policy owner_children on public.packing_items for all to authenticated
  using (exists(select 1 from public.packing_lists p where p.id = list_id and public.packmate_live_owner(p.owner_id)))
  with check (exists(select 1 from public.packing_lists p where p.id = list_id and public.packmate_live_owner(p.owner_id)));
create policy owner_children on public.template_items for all to authenticated
  using (exists(select 1 from public.templates p where p.id = template_id and public.packmate_live_owner(p.owner_id)))
  with check (exists(select 1 from public.templates p where p.id = template_id and public.packmate_live_owner(p.owner_id)));

create function public.packmate_season(start_day date, latitude numeric) returns text
language sql immutable strict set search_path = '' as $$
  select (case when latitude < 0 then array['Summer','Summer','Fall','Fall','Fall','Winter','Winter','Winter','Spring','Spring','Spring','Summer']
    else array['Winter','Winter','Spring','Spring','Spring','Summer','Summer','Summer','Fall','Fall','Fall','Winter'] end)[extract(month from start_day)::integer];
$$;

create function public.packmate_scrub_weather(settings jsonb, timezone text, moment timestamptz) returns jsonb
language plpgsql stable set search_path = '' as $$
declare forecast jsonb := settings->'weather'->'forecast';
begin
  if public.packmate_date_valid(forecast->>'coverageEnd') and (forecast->>'coverageEnd')::date < (moment at time zone timezone)::date then
    forecast := (forecast - 'coverageStart' - 'coverageEnd') || '{"dateProvenance":"removed"}'::jsonb;
    return jsonb_set(settings, '{weather,forecast}', forecast);
  end if;
  return settings;
end;
$$;

create function public.packmate_cleanup_owner(target uuid, moment timestamptz) returns integer
language plpgsql set search_path = '' as $$
declare row public.packing_lists; context jsonb; settings jsonb; current_start date; current_end date; current_season text; current_lifecycle text; changed integer := 0; zone text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target::text, 0));
  for row in select * from public.packing_lists where owner_id = target order by id for update loop
    current_start := row.start_date; current_end := row.end_date; current_season := row.season; current_lifecycle := row.lifecycle;
    zone := coalesce(row.destination->>'timezone','UTC');
    settings := public.packmate_scrub_weather(row.trip_inputs, zone, moment);
    if row.lifecycle = 'dated' and row.end_date < (moment at time zone zone)::date then
      current_season := public.packmate_season(row.start_date, (row.destination->>'latitude')::numeric);
      current_start := null; current_end := null; current_lifecycle := 'season-only';
    end if;
    context := row.generated_context;
    if context is not null then
      zone := coalesce(context->'destination'->>'timezone','UTC');
      context := public.packmate_scrub_weather(context, zone, moment);
      if context->>'dateProvenance' = 'available' and (context->>'endDate')::date < (moment at time zone zone)::date then
        context := context || jsonb_build_object('startDate',null,'endDate',null,'dateProvenance','removed','season',public.packmate_season((context->>'startDate')::date,(context->'destination'->>'latitude')::numeric));
      end if;
    end if;
    if (current_start,current_end,current_season,current_lifecycle,settings,context) is distinct from (row.start_date,row.end_date,row.season,row.lifecycle,row.trip_inputs,row.generated_context) then
      update public.packing_lists set start_date=current_start,end_date=current_end,season=current_season,lifecycle=current_lifecycle,trip_inputs=settings,generated_context=context,revision=revision+1 where id=row.id;
      changed := changed + 1;
    end if;
  end loop;
  return changed;
end;
$$;

create function public.packmate_list_json(target uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'ownerId',p.owner_id,'title',p.title,'destination',p.destination,
    'startDate',to_char(p.start_date,'YYYY-MM-DD'),'endDate',to_char(p.end_date,'YYYY-MM-DD'),'durationDays',p.duration_days,
    'season',p.season,'lifecycle',p.lifecycle,'tripInputs',p.trip_inputs,'generatedFor',p.generated_context,
    'generated',p.generation_marker,'revision',p.revision,'createdAt',p.created_at,'updatedAt',p.updated_at,
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'category',i.category,'quantity',i.quantity,'isPacked',i.is_packed,'source',i.source,'recommendationKey',i.recommendation_key,'position',i.position) order by i.position,i.id) from public.packing_items i where i.list_id=p.id),'[]'::jsonb))
  from public.packing_lists p where p.id=target and p.owner_id=auth.uid();
$$;
create function public.packmate_template_json(target uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'ownerId',p.owner_id,'title',p.title,'revision',p.revision,'createdAt',p.created_at,'updatedAt',p.updated_at,
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'category',i.category,'quantity',i.quantity,'position',i.position) order by i.position,i.id) from public.template_items i where i.template_id=p.id),'[]'::jsonb))
  from public.templates p where p.id=target and p.owner_id=auth.uid();
$$;

revoke all on function public.packmate_season(date,numeric), public.packmate_scrub_weather(jsonb,text,timestamptz), public.packmate_cleanup_owner(uuid,timestamptz), public.packmate_list_json(uuid), public.packmate_template_json(uuid) from public, anon, authenticated;
