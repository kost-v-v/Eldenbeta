-- Eldenbeta: private character sheets with master override.
create table if not exists public.campaign_characters (
  id uuid primary key default gen_random_uuid(),
  slot integer not null unique check (slot between 1 and 6),
  owner_user_id uuid references auth.users(id) on delete set null,
  character_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.campaign_characters enable row level security;
revoke all on public.campaign_characters from anon;
grant select, insert, update, delete on public.campaign_characters to authenticated;
drop policy if exists "Owners and master can read characters" on public.campaign_characters;
create policy "Owners and master can read characters"
on public.campaign_characters for select to authenticated
using (owner_user_id = auth.uid() or (auth.jwt()->'app_metadata'->>'role') = 'master');
drop policy if exists "Owners and master can insert characters" on public.campaign_characters;
create policy "Owners and master can insert characters"
on public.campaign_characters for insert to authenticated
with check (owner_user_id = auth.uid() or (auth.jwt()->'app_metadata'->>'role') = 'master');
drop policy if exists "Owners and master can update characters" on public.campaign_characters;
create policy "Owners and master can update characters"
on public.campaign_characters for update to authenticated
using (owner_user_id = auth.uid() or (auth.jwt()->'app_metadata'->>'role') = 'master')
with check (owner_user_id = auth.uid() or (auth.jwt()->'app_metadata'->>'role') = 'master');
drop policy if exists "Master can delete characters" on public.campaign_characters;
create policy "Master can delete characters"
on public.campaign_characters for delete to authenticated
using ((auth.jwt()->'app_metadata'->>'role') = 'master');
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"master"}'::jsonb
where id = '276be5be-d2cc-480d-b41e-e18894923614';
insert into public.campaign_characters (slot, character_data)
select ordinality::integer, value
from public.campaign_state,
     jsonb_array_elements(coalesce(data->'chars', '[]'::jsonb)) with ordinality as x(value, ordinality)
where id = 'main'
on conflict (slot) do update set character_data = excluded.character_data;