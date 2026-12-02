-- 0025 : un joueur connecté ne pouvait plus rejoindre un salon quand l'avatar de son profil
-- y était déjà pris (index unique players_room_avatar_uniq) : join_room échouait.
--   - trg_players_profile : l'avatar du profil n'est appliqué que s'il est libre dans le salon ;
--     sinon le joueur garde l'avatar libre choisi par pick_avatar. La tenue (look) s'applique toujours.
--   - save_my_profile : même règle pour les salons d'attente (sinon tout l'enregistrement échouait).

create or replace function public.trg_players_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_p public.profiles;
begin
  if new.user_id is not null then
    select * into v_p from public.profiles where user_id = new.user_id;
    if found then
      if v_p.avatar is not null and not exists (
           select 1 from public.players o where o.room_id = new.room_id and o.avatar = v_p.avatar) then
        new.avatar := v_p.avatar;
      end if;
      new.look := coalesce(v_p.look, '{}'::jsonb);
    end if;
  end if;
  return new;
end $$;

create or replace function public.save_my_profile(
  p_nickname text default null, p_avatar int default null, p_look jsonb default null, p_prefs jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_nick text := nullif(btrim(coalesce(p_nickname, '')), '');
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if v_nick is not null and char_length(v_nick) > 20 then raise exception 'invalid_nickname'; end if;
  if p_avatar is not null and (p_avatar < 0 or p_avatar > 9) then raise exception 'invalid_params'; end if;
  if p_prefs is not null and (jsonb_typeof(p_prefs) <> 'object' or length(p_prefs::text) > 4000) then
    raise exception 'invalid_params';
  end if;

  insert into public.profiles (user_id, nickname, avatar, look, prefs)
  values (v_uid, v_nick, p_avatar, coalesce(public.clean_look(p_look), '{}'::jsonb), coalesce(p_prefs, '{}'::jsonb))
  on conflict (user_id) do update set
    nickname   = coalesce(v_nick, public.profiles.nickname),
    avatar     = coalesce(p_avatar::smallint, public.profiles.avatar),
    look       = case when p_look is null then public.profiles.look else public.clean_look(p_look) end,
    prefs      = coalesce(p_prefs, public.profiles.prefs),
    updated_at = now();

  -- Salons d'attente : l'apparence suit le profil, l'avatar seulement s'il est libre dans le salon
  update public.players pl
  set avatar = case when p_avatar is not null and not exists (
                      select 1 from public.players o
                      where o.room_id = pl.room_id and o.id <> pl.id and o.avatar = p_avatar)
                    then p_avatar::smallint else pl.avatar end,
      look   = case when p_look is null then pl.look else public.clean_look(p_look) end
  from public.rooms r
  where r.id = pl.room_id and r.status = 'lobby' and pl.user_id = v_uid;

  return public.get_my_profile();
end $$;

revoke all on function public.trg_players_profile() from public, anon, authenticated;
revoke all on function public.save_my_profile(text, int, jsonb, jsonb) from public, anon;
grant execute on function public.save_my_profile(text, int, jsonb, jsonb) to authenticated;
