-- 0030 : nouveau Casino et Résurrection au Cimetière
--   Casino : 40 % perdu, 50 % double (casino_double_pct), 10 % jackpot x5 (casino_jackpot_pct, casino_jackpot_mult) ;
--     remplace casino_win_pct. Résultat privé : {stake, won, mult, jackpot}. L'exploit « Jackpot » = un jackpot obtenu.
--   Résurrection : au Cimetière, 7 jetons (resurrect_cost) pour ramener un mort d'une nuit précédente (Saboteurs compris) ;
--     résolue après les meurtres, une seule par nuit, resurrect_max par partie (0 = désactivée).
--     Annonce publique à l'aube (get_dawn_report.revived), auteur anonyme jusqu'au récap (nights[].revivals).
--     rooms.revived_count (public) : nombre de résurrections de la partie, pour griser l'option côté client.
-- Aligné sur src/data/settings.ts et src/data/costs.ts.

-- 1. Résurrections (aucune lecture client : passer par get_dawn_report / get_game_recap)
create table if not exists public.resurrections (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  round      int  not null,
  player_id  uuid not null references public.players(id) on delete cascade,
  target_id  uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, round)
);
alter table public.resurrections enable row level security;
alter table public.rooms add column if not exists revived_count int not null default 0;
revoke all on table public.resurrections from public, anon, authenticated;

-- Anciennes valeurs du Casino dans les salons ouverts : sans objet désormais
update public.room_settings set vals = vals - 'casino_win_pct' where vals ? 'casino_win_pct';

-- 2. Fonctions actuelles complétées sans les recopier (même technique que 0023, 0027 à 0029)
do $$
declare
  def text;
  rep text[][];
  f   regprocedure;
begin
  -- 2a. Réglages par défaut et bornes
  def := pg_get_functiondef('public.game_param(text)'::regprocedure);
  if position('casino_double_pct' in def) = 0 then
    if position('when ''casino_win_pct''   then 60' in def) = 0 then raise exception 'game_param : casino_win_pct introuvable'; end if;
    def := replace(def, 'when ''casino_win_pct''   then 60',
      'when ''casino_double_pct'' then 50   -- Casino : chance de doubler la mise
    when ''casino_jackpot_pct'' then 10  -- Casino : chance de jackpot (en plus de la précédente)
    when ''casino_jackpot_mult'' then 5  -- Casino : multiplicateur du jackpot
    when ''resurrect_cost''    then 7    -- Cimetière : prix d''une résurrection
    when ''resurrect_max''     then 1    -- résurrections par partie (0 = désactivée)');
    execute def;
  end if;

  def := pg_get_functiondef('public.setting_bounds()'::regprocedure);
  if position('casino_double_pct' in def) = 0 then
    if position('(''casino_win_pct'', 0, 100)' in def) = 0 then raise exception 'setting_bounds : casino_win_pct introuvable'; end if;
    def := replace(def, '(''casino_win_pct'', 0, 100)',
      '(''casino_double_pct'', 0, 100), (''casino_jackpot_pct'', 0, 100), (''casino_jackpot_mult'', 2, 10),
    (''resurrect_cost'', 0, 20), (''resurrect_max'', 0, 5)');
    execute def;
  end if;

  -- 2b. resolve_night : Casino à deux paliers, Résurrection après les meurtres
  def := pg_get_functiondef('public.resolve_night(uuid)'::regprocedure);
  if position('resurrect_cost' in def) = 0 then
    rep := array[
      ['  v_tried   text[] := ''{}'';',
       '  v_tried   text[] := ''{}'';
  v_roll    numeric;
  v_mult    int;
  rv        record;'],
      ['          v_win := not (''casino'' = any(v_sab_locs))
                   and random() * 100 < public.room_param(p_room_id, ''casino_win_pct'');',
       '          -- tirage unique : [0, double[ = x2, [double, double + jackpot[ = jackpot, au-delà = perdu
          v_roll := random() * 100;
          v_mult := case when ''casino'' = any(v_sab_locs) then 0
                         when v_roll < public.room_param(p_room_id, ''casino_double_pct'') then 2
                         when v_roll < public.room_param(p_room_id, ''casino_double_pct'')
                                     + public.room_param(p_room_id, ''casino_jackpot_pct'')
                           then public.room_param(p_room_id, ''casino_jackpot_mult'')
                         else 0 end;
          v_win := v_mult > 0;'],
      ['update public.player_secrets set tokens = tokens + 2 * v_stake where player_id = a.player_id;',
       'update public.player_secrets set tokens = tokens + v_mult * v_stake where player_id = a.player_id;'],
      ['jsonb_build_object(''casino'', jsonb_build_object(''stake'', v_stake, ''won'', v_win)));',
       'jsonb_build_object(''casino'', jsonb_build_object(''stake'', v_stake, ''won'', v_win, ''mult'', v_mult,
              ''jackpot'', v_win and v_mult <> 2)));'],
      ['  -- 3b. Vision des fantômes',
       '  -- 3a. Résurrection (Cimetière) : après les meurtres ; une seule par nuit, resurrect_max par partie.
  --     Le premier arrivé paie et réussit ; les suivants gardent leurs jetons.
  for rv in
    select na.player_id, public.try_uuid(na.params->>''revive'') as target
    from public.night_actions na
    where na.room_id = p_room_id and na.round = v_round
      and na.location = ''cimetiere'' and na.params ? ''revive''
    order by na.created_at, na.player_id
  loop
    if exists (select 1 from public.resurrections where room_id = p_room_id and round = v_round) then
      perform public.add_night_result(p_room_id, v_round, rv.player_id,
        jsonb_build_object(''resurrection'', jsonb_build_object(''target'', rv.target, ''ok'', false, ''reason'', ''taken'')));
    elsif (select count(*) from public.resurrections where room_id = p_room_id) >= public.room_param(p_room_id, ''resurrect_max'')
       or not exists (select 1 from public.players where id = rv.target and room_id = p_room_id and not is_alive) then
      perform public.add_night_result(p_room_id, v_round, rv.player_id,
        jsonb_build_object(''resurrection'', jsonb_build_object(''target'', rv.target, ''ok'', false, ''reason'', ''unavailable'')));
    elsif public.spend_tokens(rv.player_id, public.room_param(p_room_id, ''resurrect_cost'')) then
      insert into public.resurrections (room_id, round, player_id, target_id) values (p_room_id, v_round, rv.player_id, rv.target);
      update public.players set is_alive = true where id = rv.target;
      update public.rooms set revived_count = revived_count + 1 where id = p_room_id;
      -- il n''est plus un fantôme : suspect, tombe et hantise effacés
      delete from public.ghost_hints where player_id = rv.target;
      delete from public.ghost_haunts where room_id = p_room_id and ghost_id = rv.target and round >= v_round;
      perform public.add_night_result(p_room_id, v_round, rv.player_id,
        jsonb_build_object(''resurrection'', jsonb_build_object(''target'', rv.target, ''ok'', true)));
    else
      perform public.add_night_result(p_room_id, v_round, rv.player_id,
        jsonb_build_object(''resurrection'', jsonb_build_object(''target'', rv.target, ''ok'', false, ''reason'', ''tokens'')));
    end if;
  end loop;

  -- 3b. Vision des fantômes']
    ];
    for i in 1..array_length(rep, 1) loop
      if position(rep[i][1] in def) = 0 then raise exception 'resolve_night : « % » introuvable', rep[i][1]; end if;
      def := replace(def, rep[i][1], rep[i][2]);
    end loop;
    execute def;
  end if;

  -- 2c. submit_night_action : action « revive » au Cimetière
  def := pg_get_functiondef('public.submit_night_action(uuid, text, uuid, jsonb)'::regprocedure);
  if position('revive' in def) = 0 then
    if position('  elsif p_location = ''cimetiere'' and v_params->>''ghost'' is not null then' in def) = 0 then
      raise exception 'submit_night_action : branche du Cimetière introuvable';
    end if;
    def := replace(def, '  elsif p_location = ''cimetiere'' and v_params->>''ghost'' is not null then',
      '  elsif p_location = ''cimetiere'' and v_params->>''revive'' is not null then
    if public.room_param(p_room_id, ''resurrect_max'') < 1 then raise exception ''invalid_params''; end if;
    v_t := public.try_uuid(v_params->>''revive'');
    if v_t is null or v_t = v_target.id or not exists (
         select 1 from public.players g where g.id = v_t and g.room_id = p_room_id and not g.is_alive) then
      raise exception ''invalid_target'';
    end if;
    if (select count(*) from public.resurrections where room_id = p_room_id) >= public.room_param(p_room_id, ''resurrect_max'') then
      raise exception ''resurrect_used'';
    end if;
    if v_tokens < public.room_param(p_room_id, ''resurrect_cost'') then raise exception ''not_enough_tokens''; end if;
    v_clean := jsonb_build_object(''revive'', v_t);
  elsif p_location = ''cimetiere'' and v_params->>''ghost'' is not null then');
    execute def;
  end if;

  -- 2d. Rapport d'aube : ressuscités de la nuit (public)
  def := pg_get_functiondef('public.get_dawn_report(uuid, int, uuid)'::regprocedure);
  if position('revived' in def) = 0 then
    if position('    ''closed_next'', coalesce(' in def) = 0 then raise exception 'get_dawn_report : closed_next introuvable'; end if;
    def := replace(def, '    ''closed_next'', coalesce(',
      '    ''revived'', coalesce((select jsonb_agg(rz.target_id) from public.resurrections rz
                           where rz.room_id = p_room_id and rz.round = p_round), ''[]''::jsonb),
    ''closed_next'', coalesce(');
    execute def;
  end if;

  -- 2e. Retour au salon : on efface aussi les résurrections
  def := pg_get_functiondef('public.reset_room(uuid)'::regprocedure);
  if position('resurrections' in def) = 0 then
    if position('  delete from public.night_deaths where room_id = p_room_id;' in def) = 0 then raise exception 'reset_room : night_deaths introuvable'; end if;
    def := replace(def, '  delete from public.night_deaths where room_id = p_room_id;',
      '  delete from public.night_deaths where room_id = p_room_id;
  delete from public.resurrections where room_id = p_room_id;');
    if position('sudden_death = false' in def) = 0 then raise exception 'reset_room : remise à zéro du salon introuvable'; end if;
    def := replace(def, 'sudden_death = false', 'sudden_death = false, revived_count = 0');
    execute def;
  end if;

  -- 2f. Statistiques et récap : gain réel du Casino, exploit « Jackpot » = jackpot obtenu
  foreach f in array array['public.record_game_stats(uuid)'::regprocedure, 'public.get_game_recap(uuid)'::regprocedure] loop
    def := pg_get_functiondef(f);
    if position('r.mult' in def) > 0 then continue; end if;
    rep := array[
      ['(na.result->''casino''->>''won'')::boolean as won',
       '(na.result->''casino''->>''won'')::boolean as won,
             coalesce(public.try_int(na.result->''casino''->>''mult''), 2) as mult,
             coalesce((na.result->''casino''->>''jackpot'')::boolean, false) as jp'],
      ['v_net := v_net + r.stake;', 'v_net := v_net + r.stake * (r.mult - 1);'],
      ['if r.stake >= v_casino_max then v_jackpot := true; end if;', 'if r.jp then v_jackpot := true; end if;']
    ];
    for i in 1..array_length(rep, 1) loop
      if position(rep[i][1] in def) = 0 then raise exception '% : « % » introuvable', f, rep[i][1]; end if;
      def := replace(def, rep[i][1], rep[i][2]);
    end loop;
    if f = 'public.record_game_stats(uuid)'::regprocedure then
      if position('v_bestwin := greatest(v_bestwin, r.stake);' in def) = 0 then raise exception 'record_game_stats : meilleur gain introuvable'; end if;
      def := replace(def, 'v_bestwin := greatest(v_bestwin, r.stake);', 'v_bestwin := greatest(v_bestwin, r.stake * (r.mult - 1));');
    else
      if position('      ''rigs'', coalesce(' in def) = 0 then raise exception 'get_game_recap : rigs introuvable'; end if;
      def := replace(def, '      ''rigs'', coalesce(',
        '      ''revivals'', coalesce((select jsonb_agg(jsonb_build_object(''player_id'', rz.player_id, ''target_id'', rz.target_id))
                            from public.resurrections rz where rz.room_id = p_room_id and rz.round = rd.round), ''[]''::jsonb),
      ''rigs'', coalesce(');
    end if;
    execute def;
  end loop;
end $$;
