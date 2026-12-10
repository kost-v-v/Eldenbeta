-- Remove character sheets from the shared campaign JSON and prevent legacy clients
-- from reintroducing them. The rows already live in campaign_characters.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.strip_legacy_character_sheets()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.data is not null then
    new.data := new.data - 'chars';
  end if;
  return new;
end;
$$;
revoke all on function private.strip_legacy_character_sheets() from public, anon, authenticated;
drop trigger if exists strip_legacy_character_sheets_before_write on public.campaign_state;
create trigger strip_legacy_character_sheets_before_write
before insert or update of data on public.campaign_state
for each row execute function private.strip_legacy_character_sheets();
update public.campaign_state
set data = data - 'chars'
where id = 'main' and data ? 'chars';
