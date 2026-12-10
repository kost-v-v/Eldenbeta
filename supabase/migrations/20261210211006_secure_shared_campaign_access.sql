-- Eldenbeta: authenticated participants share one campaign state.
-- All signed-in campaign participants have identical read/write rights.
alter table public.campaign_state enable row level security;
alter table public.change_history enable row level security;

revoke all privileges on table public.campaign_state from anon;
revoke all privileges on table public.change_history from anon;
grant usage on schema public to authenticated;
grant select, insert, update on table public.campaign_state to authenticated;
grant select on table public.change_history to authenticated;

drop policy if exists "Authenticated users can read campaign" on public.campaign_state;
drop policy if exists "Authenticated users can insert campaign" on public.campaign_state;
drop policy if exists "Authenticated users can update campaign" on public.campaign_state;
create policy "Participants can read shared campaign"
  on public.campaign_state for select to authenticated
  using (id = 'main');
create policy "Participants can create shared campaign"
  on public.campaign_state for insert to authenticated
  with check (id = 'main');
create policy "Participants can edit shared campaign"
  on public.campaign_state for update to authenticated
  using (id = 'main')
  with check (id = 'main');

drop policy if exists "Authenticated users can read history" on public.change_history;
create policy "Participants can read change history"
  on public.change_history for select to authenticated
  using (true);

-- Trigger execution remains internal; do not expose the SECURITY DEFINER
-- audit function as a callable Data API RPC.
revoke all on function public.log_campaign_changes() from public, anon, authenticated;

-- Realtime sends committed campaign_state changes to authenticated clients.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'campaign_state'
  ) then
    alter publication supabase_realtime add table public.campaign_state;
  end if;
end
$$;

insert into public.campaign_state (id, data)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;
