-- 0031 : vote blanc
--   Si plus de la moitié des votants s'abstiennent (vote blanc, ou humain qui n'a pas voté), personne n'est éliminé.
--   Réglage blank_vote_on (1 par défaut, 0 = l'abstention ne compte pas). S'applique aussi aux revotes.
--   vote_results.blanks (nombre d'abstentions, public comme le total des voix) et vote_results.blank (vote blanc majoritaire).
-- Aligné sur src/data/settings.ts.

alter table public.vote_results add column if not exists blanks int not null default 0;
alter table public.vote_results add column if not exists blank boolean not null default false;

do $$
declare
  def text;
  rep text[][];
begin
  -- Réglage par défaut et bornes
  def := pg_get_functiondef('public.game_param(text)'::regprocedure);
  if position('blank_vote_on' in def) = 0 then
    if position('when ''resurrect_max''     then 1' in def) = 0 then raise exception 'game_param : resurrect_max introuvable'; end if;
    def := replace(def, 'when ''resurrect_max''     then 1',
      'when ''blank_vote_on''     then 1    -- vote blanc majoritaire : personne n''est éliminé
    when ''resurrect_max''     then 1');
    execute def;
  end if;

  def := pg_get_functiondef('public.setting_bounds()'::regprocedure);
  if position('blank_vote_on' in def) = 0 then
    if position('(''resurrect_max'', 0, 5)' in def) = 0 then raise exception 'setting_bounds : resurrect_max introuvable'; end if;
    def := replace(def, '(''resurrect_max'', 0, 5)', '(''resurrect_max'', 0, 5), (''blank_vote_on'', 0, 1)');
    execute def;
  end if;

  -- resolve_vote : décompte des abstentions, vote blanc majoritaire = personne n'est éliminé
  def := pg_get_functiondef('public.resolve_vote(uuid)'::regprocedure);
  if position('v_blank' in def) = 0 then
    rep := array[
      ['  v_drawn  boolean := false;',
       '  v_drawn  boolean := false;
  v_blanks int;
  v_voters int;
  v_blank  boolean;'],
      ['  -- Voix effectives.',
       '  -- Vote blanc (0031) : plus de la moitié des votants se sont abstenus → personne n''est éliminé
  select count(*) filter (where target_id is null), count(*) into v_blanks, v_voters
  from public.votes where room_id = p_room_id and round = v_round;
  v_blank := public.room_param(p_room_id, ''blank_vote_on'') = 1 and v_blanks * 2 > v_voters;

  -- Voix effectives.'],
      ['  if v_max is not null then', '  if v_max is not null and not v_blank then'],
      ['insert into public.vote_results (room_id, round, eliminated_id, eliminated_team, tied, tally, runoffs, drawn)
  values (p_room_id, v_round, v_elim, v_team, (v_max is not null and v_elim is null), v_tally, v_step, v_drawn);',
       'insert into public.vote_results (room_id, round, eliminated_id, eliminated_team, tied, tally, runoffs, drawn, blanks, blank)
  values (p_room_id, v_round, v_elim, v_team, (v_max is not null and v_elim is null and not v_blank), v_tally, v_step, v_drawn,
          v_blanks, v_blank);']
    ];
    for i in 1..array_length(rep, 1) loop
      if position(rep[i][1] in def) = 0 then raise exception 'resolve_vote : « % » introuvable', rep[i][1]; end if;
      def := replace(def, rep[i][1], rep[i][2]);
    end loop;
    execute def;
  end if;

  -- Récap de fin : vote blanc affiché nuit par nuit
  def := pg_get_functiondef('public.get_game_recap(uuid)'::regprocedure);
  if position('vr.blank' in def) = 0 then
    if position('''drawn'', vr.drawn)' in def) = 0 then raise exception 'get_game_recap : drawn introuvable'; end if;
    def := replace(def, '''drawn'', vr.drawn)', '''drawn'', vr.drawn, ''blank'', vr.blank)');
    execute def;
  end if;
end $$;
