-- Registered participant directory for master-managed character ownership.
create table if not exists public.campaign_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.campaign_members enable row level security;
revoke all on public.campaign_members from anon;
grant select, insert, update on public.campaign_members to authenticated;
drop policy if exists "Members can read own profile and master can read all" on public.campaign_members;
create policy "Members can read own profile and master can read all"
on public.campaign_members for select to authenticated
using (user_id = (select auth.uid()) or (select auth.jwt()->'app_metadata'->>'role') = 'master');
drop policy if exists "Members can register own profile" on public.campaign_members;
create policy "Members can register own profile"
on public.campaign_members for insert to authenticated
with check (user_id = (select auth.uid()));
drop policy if exists "Members can update own profile" on public.campaign_members;
create policy "Members can update own profile"
on public.campaign_members for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
