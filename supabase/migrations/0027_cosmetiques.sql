-- 0027 : cosmétiques débloqués par les trophées
--   - 3 nouveaux trophées de Solitaires : roi_des_fous (Fou), fortune_faite (Capitaliste), girouette (Opportuniste),
--     ajoutés à record_game_stats (déblocage) et à get_game_recap (exploits de la partie) ;
--   - accessoires 7 à 23 réservés aux détenteurs d'un trophée (accessory_trophy, aligné sur ACCESSORY_UNLOCK
--     dans src/data/avatars.ts et tools/px/looks.py) ;
--   - clean_look vérifie le déblocage pour l'utilisateur courant (sinon accessoire retiré).

-- 1. Nouveaux trophées : on complète les fonctions actuelles sans les recopier
do $$
declare
  f   regprocedure;
  def text;
  old text := 'then ''fantome_rancunier'' end';
  add text := 'then ''fantome_rancunier'' end,
      case when p.team = ''solitaires'' and p.solo_won and p.role_id = ''fou'' then ''roi_des_fous'' end,
      case when p.team = ''solitaires'' and p.solo_won and p.role_id = ''capitaliste'' then ''fortune_faite'' end,
      case when p.team = ''solitaires'' and p.solo_won and p.role_id = ''opportuniste'' then ''girouette'' end';
begin
  foreach f in array array['public.record_game_stats(uuid)'::regprocedure,
                           'public.get_game_recap(uuid)'::regprocedure] loop
    def := pg_get_functiondef(f);
    if position('roi_des_fous' in def) > 0 then continue; end if; -- déjà appliqué
    if position(old in def) = 0 then raise exception 'fantome_rancunier introuvable dans %', f; end if;
    def := replace(def, old, add);
    if f = 'public.get_game_recap(uuid)'::regprocedure then
      if position('select pl.id, pl.user_id, pl.is_alive, s.team, s.tokens' in def) = 0 then
        raise exception 'boucle des joueurs introuvable dans get_game_recap';
      end if;
      def := replace(def, 'select pl.id, pl.user_id, pl.is_alive, s.team, s.tokens',
                          'select pl.id, pl.user_id, pl.is_alive, s.team, s.tokens, s.role_id, s.solo_won');
    end if;
    execute def;
  end loop;
end $$;

-- 2. Accessoire -> trophée qui le débloque (null = gratuit)
create or replace function public.accessory_trophy(p_a int)
returns text
language sql
immutable
set search_path = public
as $$
  select case when p_a between 7 and 23 then
    (array['veteran', 'pilier', 'fin_limier', 'loup_solitaire', 'massacre', 'jackpot', 'ruine', 'maire_vereux',
           'pere_noel', 'serrurier', 'medium', 'fantome_rancunier', 'bouc_emissaire', 'increvable',
           'roi_des_fous', 'fortune_faite', 'girouette'])[p_a - 6]
  end;
$$;

-- 3. Apparence valide : {"t": 0..7, "a": 0..23}, accessoire 7+ seulement si son trophée est débloqué
create or replace function public.clean_look(p_look jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_t int := greatest(0, least(7, coalesce(public.try_int(p_look->>'t'), 0)));
  v_a int := coalesce(public.try_int(p_look->>'a'), 0);
begin
  if v_a < 0 or v_a > 23 then v_a := 0; end if;
  if v_a >= 7 and not exists (
       select 1 from public.player_trophies
       where user_id = auth.uid() and trophy_id = public.accessory_trophy(v_a)) then
    v_a := 0;
  end if;
  return jsonb_build_object('t', v_t, 'a', v_a);
end $$;

revoke all on function public.accessory_trophy(int) from public, anon, authenticated;
revoke all on function public.clean_look(jsonb) from public, anon, authenticated;
