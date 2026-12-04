-- 0026 : nouveau Solitaire, le Fou du village, et choix des rôles neutres par l'hôte
--   - Fou du village (role_id 'fou', camp Solitaires) : gagne s'il est éliminé au vote par le village
--     (départage et tirage au sort compris). Victoire personnelle, en plus du camp gagnant : la partie
--     continue après son élimination (seul son camp « Solitaire » est révélé, comme pour tout éliminé).
--     Tué la nuit, il a perdu. Il joue comme un Villageois (jetons, tuable, innocent aux rumeurs).
--   - Réglages solo_capitaliste_on, solo_opportuniste_on, solo_fou_on (1 par défaut) : rôles inclus
--     dans le tirage des Solitaires. S'il y a moins de rôles cochés que de places, on en distribue moins.
-- À garder aligné avec src/data/settings.ts.

-- 1 et 2. Valeurs par défaut et bornes (reprises de 0023, avec les trois nouveaux réglages)
create or replace function public.game_param(p_key text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case p_key
    when 'poste_garde_cost' then 2     -- avec un seul Saboteur dans la partie
    when 'poste_garde_cost_multi' then 1 -- avec 2 Saboteurs ou plus
    when 'planque_cost'     then 2
    when 'rumeur3_cost'     then 2
    when 'rumeur2_cost'     then 3
    when 'don_cost'         then 1
    when 'casino_max'       then 3
    when 'casino_win_pct'   then 60
    when 'mairie_cost'      then 2
    when 'kill_majority_pct' then 100  -- Saboteurs > Villageois dans un lieu
    when 'kill_tie_pct'     then 60    -- Saboteurs = Villageois
    when 'kill_minority_pct' then 0    -- Saboteurs < Villageois (au moins un Saboteur présent)
    when 'death_reveals_location' then 0
    when 'tokens_start_villager'  then 1
    when 'tokens_start_saboteur'  then 2   -- chaque Saboteur, quand ils sont plusieurs
    when 'tokens_start_saboteur_solo' then 3 -- Saboteur seul
    when 'tokens_income_villager' then 1   -- jetons gagnés chaque nuit (à partir de la nuit 2)
    when 'tokens_income_saboteur' then 1
    when 'saboteurs_count'  then 0     -- 0 = automatique (1 jusqu'à 5 joueurs, 2 à partir de 6)
    when 'vote_runoff_max'  then 2     -- nombre de nouveaux votes en cas d'égalité
    when 'cemetery_cost'    then 1     -- coût pour choisir une tombe au Cimetière
    when 'tomb_count'       then 3     -- nombre de tombes
    when 'mairie_boost'     then 1     -- voix ajoutées (ou retirées contre soi) par un trucage réussi à la Mairie
    when 'rumeur_solo_only' then 1     -- 1 = avec un seul Saboteur, rumeur sur 3 joueurs uniquement
    when 'rumeur_small_cost' then 3    -- prix de cette rumeur
    when 'sudden_death_on'  then 1     -- 1 = mort subite à égalité Saboteurs / autres, 0 = les Saboteurs gagnent aussitôt
    when 'timers_on'        then 0     -- 1 = minuteurs actifs
    when 'night_seconds'    then 120
    when 'day_seconds'      then 300
    when 'vote_seconds'     then 90
    when 'casino_sabotage_steal' then 1  -- casino saboté : le saboteur empoche la moitié des mises jouées
    when 'planque_kill_first'    then 1  -- Planque : le meurtre est résolu avant le sabotage
    when 'cemetery_named'        then 1  -- Cimetière : on choisit le fantôme par son nom (fantômes non saboteurs)
    when 'ghost_haunt_on'        then 1  -- fantôme saboteur : peut hanter le lieu d'un saboteur vivant
    when 'ghost_haunt_bonus_pct' then 25 -- points de chance de meurtre ajoutés par fantôme qui hante
    when 'saboteur_vision'       then 1  -- les Saboteurs (et fantômes saboteurs) voient les lieux validés de leurs alliés
    when 'solitaires_on'         then 1  -- 1 = Solitaires distribués selon le nombre de joueurs, 0 = jamais
    when 'solitaire1_min_players' then 7 -- 1 Solitaire à partir de ce nombre de joueurs
    when 'solitaire2_min_players' then 8 -- 2 Solitaires à partir de ce nombre de joueurs
    when 'capitaliste_goal'      then 10 -- jetons à détenir pour la victoire du Capitaliste
    when 'opportuniste_switch_cost' then 2 -- coût pour changer de camp (le premier choix est gratuit)
    when 'solo_capitaliste_on'   then 1  -- rôles neutres que l'hôte inclut dans le tirage des Solitaires
    when 'solo_opportuniste_on'  then 1
    when 'solo_fou_on'           then 1
  end;
$$;

-- 2. Bornes (la liste des réglages modifiables)
create or replace function public.setting_bounds()
returns table(key text, lo integer, hi integer)
language sql
immutable
set search_path = public
as $$
  values
    ('saboteurs_count', 0, 4), ('tokens_start_villager', 0, 10), ('tokens_start_saboteur', 0, 10),
    ('tokens_income_villager', 0, 5), ('tokens_income_saboteur', 0, 5),
    ('kill_majority_pct', 0, 100), ('kill_tie_pct', 0, 100), ('kill_minority_pct', 0, 100),
    ('death_reveals_location', 0, 1),
    ('poste_garde_cost', 0, 9), ('poste_garde_cost_multi', 0, 9),
    ('planque_cost', 0, 9), ('rumeur3_cost', 0, 9), ('rumeur2_cost', 0, 9),
    ('don_cost', 0, 9), ('mairie_cost', 0, 9), ('casino_max', 0, 9), ('casino_win_pct', 0, 100),
    ('cemetery_cost', 0, 9), ('tomb_count', 2, 6),
    ('mairie_boost', 1, 3), ('rumeur_solo_only', 0, 1), ('rumeur_small_cost', 0, 9), ('sudden_death_on', 0, 1),
    ('tokens_start_saboteur_solo', 0, 10),
    ('timers_on', 0, 1), ('night_seconds', 30, 600), ('day_seconds', 30, 900), ('vote_seconds', 30, 600),
    ('casino_sabotage_steal', 0, 1), ('planque_kill_first', 0, 1), ('cemetery_named', 0, 1),
    ('ghost_haunt_on', 0, 1), ('ghost_haunt_bonus_pct', 0, 100), ('saboteur_vision', 0, 1),
    ('vote_runoff_max', 0, 9),
    ('solitaires_on', 0, 1), ('solitaire1_min_players', 4, 10), ('solitaire2_min_players', 4, 10),
    ('capitaliste_goal', 3, 30), ('opportuniste_switch_cost', 0, 9),
    ('solo_capitaliste_on', 0, 1), ('solo_opportuniste_on', 0, 1), ('solo_fou_on', 0, 1)
$$;

-- 3. Distribution : Solitaires tirés parmi les rôles cochés par l'hôte
create or replace function public.start_game(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room  public.rooms;
  v_count int;
  v_s     int;
  v_sol   int := 0;
  v_pool  text[];
  v_solo  text[];
  v_roles text[];
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'room_not_found'; end if;
  if not exists (select 1 from public.players
                 where room_id = p_room_id and user_id = auth.uid() and is_host) then
    raise exception 'not_host';
  end if;
  if v_room.status <> 'lobby' then raise exception 'game_started'; end if;
  select count(*) into v_count from public.players where room_id = p_room_id;
  if v_count < 4 then raise exception 'not_enough_players'; end if;

  -- Saboteurs : réglage du salon, sinon 1 jusqu'à 5 joueurs, 2 au-delà
  v_s := case when public.room_param(p_room_id, 'saboteurs_count') > 0
              then least(public.room_param(p_room_id, 'saboteurs_count'), v_count - 1)
              else case when v_count <= 5 then 1 else 2 end end;

  -- Rôles neutres cochés par l'hôte
  v_pool := array_remove(array[
    case when public.room_param(p_room_id, 'solo_capitaliste_on') = 1 then 'capitaliste' end,
    case when public.room_param(p_room_id, 'solo_opportuniste_on') = 1 then 'opportuniste' end,
    case when public.room_param(p_room_id, 'solo_fou_on') = 1 then 'fou' end
  ], null);

  -- Solitaires (option) : 1 à partir de solitaire1_min_players, 2 à partir de solitaire2_min_players
  if public.room_param(p_room_id, 'solitaires_on') = 1 then
    v_sol := case when v_count >= public.room_param(p_room_id, 'solitaire2_min_players') then 2
                  when v_count >= public.room_param(p_room_id, 'solitaire1_min_players') then 1
                  else 0 end;
    v_sol := greatest(0, least(v_sol, v_count - v_s - 1, coalesce(cardinality(v_pool), 0))); -- toujours au moins un Villageois
  end if;

  select coalesce(array_agg(r), '{}'::text[]) into v_solo
  from (select r from unnest(v_pool) as r order by random() limit v_sol) x;

  v_roles := array(select 'saboteur_simple'::text from generate_series(1, v_s))
          || v_solo
          || array(select 'villageois_simple'::text from generate_series(1, v_count - v_s - v_sol));

  if coalesce(array_length(v_roles, 1), 0) <> v_count then
    raise exception 'distribution_error';
  end if;

  insert into public.player_secrets (player_id, role_id, team, tokens)
  select s.id, s.role_id, public.role_team(s.role_id),
         case when public.role_team(s.role_id) = 'saboteurs'
              then case when v_s = 1 then public.room_param(p_room_id, 'tokens_start_saboteur_solo')
                        else public.room_param(p_room_id, 'tokens_start_saboteur') end
              else public.room_param(p_room_id, 'tokens_start_villager') end
  from (
    select p.id, v_roles[(row_number() over (order by random()))::int] as role_id
    from public.players p
    where p.room_id = p_room_id
  ) s;

  -- Opportuniste bot : parie tout de suite sur un camp au hasard
  update public.player_secrets ps
  set side = case when random() < 0.5 then 'villageois' else 'saboteurs' end
  from public.players p
  where p.id = ps.player_id and p.room_id = p_room_id and p.is_bot and ps.role_id = 'opportuniste';

  update public.rooms
  set status = 'playing', round = 1, phase = 'night',
      phase_ends_at = now() + make_interval(secs => public.room_phase_seconds(p_room_id, 'night'))
  where id = p_room_id;
end $$;

-- 4. Fou du village : victoire acquise dès qu'il est éliminé au vote (avant la fin de partie et les stats)
create or replace function public.trg_fou_eliminated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.eliminated_id is not null then
    update public.player_secrets set solo_won = true
    where player_id = new.eliminated_id and role_id = 'fou';
  end if;
  return new;
end $$;

drop trigger if exists vote_results_fou on public.vote_results;
create trigger vote_results_fou
after insert on public.vote_results
for each row execute function public.trg_fou_eliminated();

revoke all on function public.trg_fou_eliminated() from public, anon, authenticated;
