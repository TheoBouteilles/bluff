-- 0029 : avatar Lapin chanceux (n° 11), débloqué par le trophée secret « Coup de chance »
--   - chaque mise d'au moins 1 jeton au Casino a 1 % de chance de le débloquer (gagnée ou perdue) ;
--     tirage fait par record_game_stats à la fin de la partie (hors debug) : rien ne se voit ni ne s'entend en partie ;
--   - avatar_trophy() : trophée qui débloque un avatar (aligné sur AVATAR_UNLOCK dans src/data/avatars.ts) ;
--   - lucky_roll() : le tirage à 1 %, isolé pour pouvoir le forcer dans les tests.

alter table public.players  drop constraint if exists players_avatar_check;
alter table public.players  add constraint players_avatar_check check (avatar >= 0 and avatar <= 11);
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar is null or (avatar >= 0 and avatar <= 11));

create or replace function public.avatar_trophy(p_avatar int)
returns text
language sql
immutable
set search_path = public
as $$
  select case p_avatar when 10 then 'neuf_vies' when 11 then 'coup_de_chance' end;
$$;

create or replace function public.lucky_roll()
returns boolean
language sql
volatile
set search_path = public
as $$
  select random() < 0.01;
$$;

revoke all on function public.avatar_trophy(int) from public, anon, authenticated;
revoke all on function public.lucky_roll() from public, anon, authenticated;

do $$
declare
  def text;
  old text;
begin
  def := pg_get_functiondef('public.record_game_stats(uuid)'::regprocedure);
  if position('coup_de_chance' in def) = 0 then
    old := 'case when t_screams >= 3 then ''neuf_vies'' end,';
    if position(old in def) = 0 then raise exception 'record_game_stats : neuf_vies introuvable'; end if;
    def := replace(def, old, old || '
      case when exists (select 1 from public.night_actions na
                        where na.room_id = p_room and na.player_id = p.id
                          and coalesce(public.try_int(na.result->''casino''->>''stake''), 0) >= 1
                          and public.lucky_roll()) then ''coup_de_chance'' end,');
    execute def;
  end if;

  def := pg_get_functiondef('public.save_my_profile(text, int, jsonb, jsonb)'::regprocedure);
  if position('avatar_trophy' in def) = 0 then
    old := '(p_avatar < 0 or p_avatar > 10)';
    if position(old in def) = 0 then raise exception 'save_my_profile : borne de l''avatar introuvable'; end if;
    def := replace(def, old, '(p_avatar < 0 or p_avatar > 11)');
    old := 'if p_avatar = 10 and not exists (
       select 1 from public.player_trophies where user_id = v_uid and trophy_id = ''neuf_vies'') then';
    if position(old in def) = 0 then raise exception 'save_my_profile : verrou du Chat noir introuvable'; end if;
    def := replace(def, old, 'if public.avatar_trophy(p_avatar) is not null and not exists (
       select 1 from public.player_trophies where user_id = v_uid and trophy_id = public.avatar_trophy(p_avatar)) then');
    execute def;
  end if;
end $$;
