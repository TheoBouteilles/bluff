-- 0028 : avatar Chat noir (n° 10), débloqué par le trophée « Neuf vies »
--   - Neuf vies : survivre 3 fois (toutes parties) à un meurtre commis sur son lieu, sans être Saboteur
--     (on n'entend que le cri) ; nouvelle colonne player_game_stats.screams_survived ;
--   - avatar 10 accepté en base, mais save_my_profile le refuse sans le trophée (avatar_locked) ;
--   - pick_avatar ne l'attribue jamais (il reste réservé à ceux qui l'ont choisi dans leur profil).
-- Aligné sur src/data/avatars.ts (AVATAR_UNLOCK) et src/data/trophies.ts.

alter table public.players  drop constraint if exists players_avatar_check;
alter table public.players  add constraint players_avatar_check check (avatar >= 0 and avatar <= 10);
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar is null or (avatar >= 0 and avatar <= 10));

alter table public.player_game_stats add column if not exists screams_survived int not null default 0;

-- Fonctions actuelles complétées sans les recopier (même technique que 0023 et 0027)
do $$
declare
  def text;
  rep text[][] := array[
    ['  v_trophies   text[];',
     '  v_trophies   text[];
  v_screams    int;
  t_screams    int;'],
    ['    insert into public.player_game_stats (',
     '    -- Neuf vies : présent (non Saboteur) sur un lieu où quelqu''un d''autre a été tué cette nuit-là
    select count(*) into v_screams
    from public.night_actions na
    join public.night_deaths d on d.room_id = na.room_id and d.round = na.round and d.location = na.location
    where na.room_id = p_room and na.player_id = p.id and d.victim_id <> p.id and p.team <> ''saboteurs'';

    insert into public.player_game_stats ('],
    ['ghost_suspect_right, cemetery_good_hints, locations)', 'ghost_suspect_right, cemetery_good_hints, locations, screams_survived)'],
    ['v_ghost_ok, v_hints, v_locs)', 'v_ghost_ok, v_hints, v_locs, v_screams)'],
    ['sum(sabotages_ok)
    into t_games, t_alive, t_gifts, t_sabok', 'sum(sabotages_ok), sum(screams_survived)
    into t_games, t_alive, t_gifts, t_sabok, t_screams'],
    ['case when t_sabok >= 3 then ''serrurier'' end,', 'case when t_sabok >= 3 then ''serrurier'' end,
      case when t_screams >= 3 then ''neuf_vies'' end,']
  ];
begin
  def := pg_get_functiondef('public.record_game_stats(uuid)'::regprocedure);
  if position('neuf_vies' in def) = 0 then
    for i in 1..array_length(rep, 1) loop
      if position(rep[i][1] in def) = 0 then raise exception 'record_game_stats : « % » introuvable', rep[i][1]; end if;
      def := replace(def, rep[i][1], rep[i][2]);
    end loop;
    execute def;
  end if;

  def := pg_get_functiondef('public.save_my_profile(text, int, jsonb, jsonb)'::regprocedure);
  if position('avatar_locked' in def) = 0 then
    if position('(p_avatar < 0 or p_avatar > 9)' in def) = 0 then raise exception 'save_my_profile : contrôle de l''avatar introuvable'; end if;
    def := replace(def, '(p_avatar < 0 or p_avatar > 9)', '(p_avatar < 0 or p_avatar > 10)');
    def := replace(def, '  insert into public.profiles (user_id, nickname, avatar, look, prefs)',
      '  if p_avatar = 10 and not exists (
       select 1 from public.player_trophies where user_id = v_uid and trophy_id = ''neuf_vies'') then
    raise exception ''avatar_locked'';
  end if;

  insert into public.profiles (user_id, nickname, avatar, look, prefs)');
    if position('avatar_locked' in def) = 0 then raise exception 'save_my_profile : insertion du profil introuvable'; end if;
    execute def;
  end if;
end $$;
