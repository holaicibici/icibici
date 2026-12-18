-- Enable Supabase Realtime events (with old.status via REPLICA IDENTITY FULL)
-- on public.bike_transfers so cyclist dashboards update instantaneously.
-- Existing RLS policy bike_transfers_participant_select restricts visibility
-- strictly to from_user_id and to_user_id.

alter table public.bike_transfers replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bike_transfers'
  ) then
    alter publication supabase_realtime add table public.bike_transfers;
  end if;
end;
$$;
