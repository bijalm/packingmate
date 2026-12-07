-- Trusted, all-owner lifecycle cleanup. No HTTP endpoint or service key is
-- needed: pg_cron runs as the migration administrator inside this database.
create function public.packmate_cleanup_all(moment timestamptz default now()) returns integer
language plpgsql set search_path = '' as $$
declare owner uuid; changed integer := 0;
begin
  if moment is null then raise exception 'Cleanup requires a timestamp'; end if;
  for owner in select distinct owner_id from public.packing_lists order by owner_id loop
    changed := changed + public.packmate_cleanup_owner(owner, moment);
  end loop;
  return changed;
end;
$$;
revoke all on function public.packmate_cleanup_all(timestamptz) from public, anon, authenticated, service_role;

-- pg_cron is tied to its configured database. Disposable migration-test
-- databases still install/validate the function but cannot own cron workers.
-- Never silently skip scheduling in the actual Supabase postgres database.
do $$
begin
  if current_database() = 'postgres' then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('packmate-weekly-cleanup', '0 3 * * 0',
      'select public.packmate_cleanup_all();');
  end if;
end;
$$;
