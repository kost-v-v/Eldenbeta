-- Keep assigned character sheets and the registered member directory live.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='campaign_characters') then
    alter publication supabase_realtime add table public.campaign_characters;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='campaign_members') then
    alter publication supabase_realtime add table public.campaign_members;
  end if;
end $$;
