-- Migration: Create RPC to atomically assign starter pokemon and initial moves
-- Supports both UUID and BIGINT pokemon_id schemas seamlessly

-- 1. Drop the old conflicting overloaded versions (bigint)
drop function if exists public.assign_starter_pokemon(bigint, text, uuid);
drop function if exists public.assign_starter_pokemon(bigint, text);
drop function if exists public.assign_starter_pokemon(bigint);
drop function if exists public.assign_starter_pokemon(uuid, text, uuid);

-- 2. Create the canonical function with UUID pokemon_id
create or replace function assign_starter_pokemon(
  p_pokemon_id uuid,
  p_nickname text default null,
  p_user_id uuid default null
)
returns json
language plpgsql
security definer
as $$
declare
  v_user_id uuid;
  v_base_hp integer;
  v_user_pokemon_id uuid;
  v_moves json;
  v_result json;
begin
  -- 1. Secure user identification:
  -- Only trusted server-side callers (service_role) may specify an explicit p_user_id.
  -- All client/browser calls MUST use the authenticated session (auth.uid()).
  if auth.role() = 'service_role' then
    v_user_id := coalesce(p_user_id, auth.uid());
  else
    v_user_id := auth.uid();
  end if;

  if v_user_id is null then
    raise exception 'Unauthorized: No active user session found.';
  end if;

  -- 2. Fetch base HP from the species
  select hp into v_base_hp
  from public.pokemon
  where id = p_pokemon_id;

  if v_base_hp is null then
    raise exception 'Pokemon species with ID % not found.', p_pokemon_id;
  end if;

  -- 3. Insert into public.user_pokemon with current_hp set to species base HP
  insert into public.user_pokemon (
    user_id,
    pokemon_id,
    nickname,
    level,
    xp,
    current_hp,
    is_active
  ) values (
    v_user_id,
    p_pokemon_id,
    p_nickname,
    1,
    0,
    v_base_hp,
    true
  )
  returning id into v_user_pokemon_id;

  -- 4. Assign the first 4 eligible unlocked attacks
  insert into public.user_pokemon_moves (
    user_pokemon_id,
    attack_id,
    slot,
    current_pp
  )
  select
    v_user_pokemon_id,
    pa.attack_id,
    row_number() over (order by pa.unlock_level asc, pa.attack_id asc),
    coalesce(a.pp, 20)
  from public.pokemon_attacks pa
  join public.attacks a on a.id = pa.attack_id
  where pa.pokemon_id = p_pokemon_id
    and pa.unlock_level <= 1
    and pa.learn_method = 'level_up'
  order by pa.unlock_level asc, pa.attack_id asc
  limit 4;

  -- 5. Collect assigned moves
  select coalesce(
    json_agg(
      json_build_object(
        'attack_id', upm.attack_id,
        'slot', upm.slot,
        'current_pp', upm.current_pp
      )
    ),
    '[]'::json
  ) into v_moves
  from public.user_pokemon_moves upm
  where upm.user_pokemon_id = v_user_pokemon_id;

  -- 6. Return created pokemon record
  select json_build_object(
    'id', v_user_pokemon_id,
    'user_id', v_user_id,
    'pokemon_id', p_pokemon_id,
    'nickname', p_nickname,
    'level', 1,
    'xp', 0,
    'current_hp', v_base_hp,
    'is_active', true,
    'moves', v_moves
  ) into v_result;

  return v_result;
end;
$$;
