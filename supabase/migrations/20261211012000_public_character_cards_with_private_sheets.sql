-- Public party cards expose only approved summary fields and the chosen portrait.
create table if not exists public.campaign_character_public (
  slot integer primary key check (slot between 1 and 6),
  name text not null default '',
  player text not null default '',
  race text not null default '',
  klass text not null default '',
  level integer not null default 1,
  hp integer not null default 0,
  maxhp integer not null default 0,
  avatar_data text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.campaign_character_public enable row level security;
revoke all on public.campaign_character_public from anon;
grant select on public.campaign_character_public to authenticated;
drop policy if exists "Participants can view public character cards" on public.campaign_character_public;
drop policy if exists "Authenticated participants can view public character cards" on public.campaign_character_public;
create policy "Participants can view public character cards"
on public.campaign_character_public for select to authenticated using (true);
create or replace function private.sync_public_character_card()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare d jsonb;
begin
 if tg_op='DELETE' then
  delete from public.campaign_character_public where slot=old.slot;
  return old;
 end if;
 d:=coalesce(new.character_data,'{}'::jsonb);
 insert into public.campaign_character_public(slot,name,player,race,klass,level,hp,maxhp,avatar_data,updated_at)
 values(new.slot,coalesce(d->>'name',''),coalesce(d->>'player',''),coalesce(d->>'race',''),coalesce(d->>'klass',''),
 coalesce(nullif(d->>'level','')::integer,1),coalesce(nullif(d->>'hp','')::integer,0),
 coalesce(nullif(d->>'maxhp','')::integer,0),coalesce(d->>'avatarData',''),now())
 on conflict(slot) do update set name=excluded.name,player=excluded.player,race=excluded.race,klass=excluded.klass,
 level=excluded.level,hp=excluded.hp,maxhp=excluded.maxhp,avatar_data=excluded.avatar_data,updated_at=excluded.updated_at;
 return new;
end $$;
revoke all on function private.sync_public_character_card() from public,anon,authenticated;
drop trigger if exists sync_character_public_card_after_write on public.campaign_characters;
drop trigger if exists sync_public_character_card_trigger on public.campaign_characters;
create trigger sync_public_character_card_trigger after insert or update of character_data or delete
on public.campaign_characters for each row execute function private.sync_public_character_card();
insert into public.campaign_character_public(slot,name,player,race,klass,level,hp,maxhp,avatar_data)
select slot,coalesce(character_data->>'name',''),coalesce(character_data->>'player',''),coalesce(character_data->>'race',''),
coalesce(character_data->>'klass',''),coalesce(nullif(character_data->>'level','')::integer,1),
coalesce(nullif(character_data->>'hp','')::integer,0),coalesce(nullif(character_data->>'maxhp','')::integer,0),
coalesce(character_data->>'avatarData','') from public.campaign_characters
on conflict(slot) do update set name=excluded.name,player=excluded.player,race=excluded.race,klass=excluded.klass,
level=excluded.level,hp=excluded.hp,maxhp=excluded.maxhp,avatar_data=excluded.avatar_data,updated_at=now();
