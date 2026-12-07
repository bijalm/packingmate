-- Separate record-field branches: the two child tables have different parents.
create or replace function public.packmate_item_guard() returns trigger
language plpgsql set search_path = '' as $$
declare count_rows integer;
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id then raise exception 'Immutable item identity'; end if;
    if tg_table_name = 'packing_items' then
      if new.list_id is distinct from old.list_id then raise exception 'Immutable item parent'; end if;
    else
      if new.template_id is distinct from old.template_id then raise exception 'Immutable item parent'; end if;
    end if;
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
