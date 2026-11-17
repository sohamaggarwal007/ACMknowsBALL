-- ==============================================================================
-- Dynamic & Secure User State Management
-- Zero hardcoded coins/score. Everything is derived dynamically from database
-- defaults and gameplay events (bets & wins).
-- ==============================================================================

-- 1. Enable RLS and lock public.users to READ-ONLY for direct client queries
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
DROP POLICY IF EXISTS "Allow all access to users" ON public.users;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.users;

-- Only SELECT is permitted for clients (for leaderboard & profile loading)
CREATE POLICY "Users can view all profiles"
ON public.users
FOR SELECT
TO authenticated, anon
USING (true);


-- 2. Secure Onboarding RPC: No hardcoded coins or score
-- Uses the database table's own column defaults and preserves existing balances
CREATE OR REPLACE FUNCTION complete_user_onboarding(
  p_game_tag text,
  p_starter_pokemon_id uuid,
  p_nickname text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_base_hp integer;
  v_user_pokemon_id uuid;
  v_user_record json;
  v_moves json;
  v_pokemon_record json;
BEGIN
  -- Authenticate user from session token
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: No active authentication session found.';
  END IF;

  -- Validate game tag length
  IF p_game_tag IS NULL OR length(trim(p_game_tag)) < 3 OR length(trim(p_game_tag)) > 20 THEN
    RAISE EXCEPTION 'Game tag must be between 3 and 20 characters.';
  END IF;

  -- Ensure game tag is unique
  IF EXISTS (SELECT 1 FROM public.users WHERE game_tag = trim(p_game_tag) AND id <> v_user_id) THEN
    RAISE EXCEPTION 'This game tag is already taken.';
  END IF;

  -- Dynamic Insert: Does NOT hardcode coins or score!
  -- Uses the table definition's DEFAULT constraint for initial values.
  -- On conflict, preserves existing coins and score dynamically.
  INSERT INTO public.users (
    id,
    game_tag,
    onboarding,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    trim(p_game_tag),
    true,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    game_tag = EXCLUDED.game_tag,
    onboarding = true,
    updated_at = now();

  -- Fetch updated user row
  SELECT json_build_object(
    'id', id,
    'game_tag', game_tag,
    'coins', coins,
    'score', score,
    'onboarding', onboarding
  ) INTO v_user_record
  FROM public.users
  WHERE id = v_user_id;

  -- Fetch starter Pokemon species HP dynamically from the pokemon table
  SELECT hp INTO v_base_hp
  FROM public.pokemon
  WHERE id = p_starter_pokemon_id;

  IF v_base_hp IS NULL THEN
    RAISE EXCEPTION 'Starter Pokemon not found in database.';
  END IF;

  -- Assign starter Pokemon
  INSERT INTO public.user_pokemon (
    user_id,
    pokemon_id,
    nickname,
    level,
    xp,
    current_hp,
    is_active
  ) VALUES (
    v_user_id,
    p_starter_pokemon_id,
    p_nickname,
    1,
    0,
    v_base_hp,
    true
  )
  RETURNING id INTO v_user_pokemon_id;

  -- Assign initial level 1 moves dynamically from pokemon_attacks and attacks tables
  INSERT INTO public.user_pokemon_moves (
    user_pokemon_id,
    attack_id,
    slot,
    current_pp
  )
  SELECT
    v_user_pokemon_id,
    pa.attack_id,
    row_number() OVER (ORDER BY pa.unlock_level ASC, pa.attack_id ASC),
    a.pp
  FROM public.pokemon_attacks pa
  JOIN public.attacks a ON a.id = pa.attack_id
  WHERE pa.pokemon_id = p_starter_pokemon_id
    AND pa.unlock_level <= 1
  ORDER BY pa.unlock_level ASC, pa.attack_id ASC
  LIMIT 4;

  -- Collect moves dynamically
  SELECT coalesce(
    json_agg(
      json_build_object(
        'attack_id', upm.attack_id,
        'slot', upm.slot,
        'current_pp', upm.current_pp
      )
    ),
    '[]'::json
  ) INTO v_moves
  FROM public.user_pokemon_moves upm
  WHERE upm.user_pokemon_id = v_user_pokemon_id;

  -- Build pokemon record
  SELECT json_build_object(
    'id', v_user_pokemon_id,
    'user_id', v_user_id,
    'pokemon_id', p_starter_pokemon_id,
    'nickname', p_nickname,
    'level', 1,
    'xp', 0,
    'current_hp', v_base_hp,
    'is_active', true,
    'moves', v_moves
  ) INTO v_pokemon_record;

  RETURN json_build_object(
    'user', v_user_record,
    'pokemon', v_pokemon_record
  );
END;
$$;


-- 3. Dynamic Battle Settlement RPCs: updates coins & score dynamically from battles
CREATE OR REPLACE FUNCTION deduct_user_coins(
  p_user_id uuid,
  p_amount integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining integer;
BEGIN
  UPDATE public.users
  SET coins = coins - p_amount,
      updated_at = now()
  WHERE id = p_user_id AND coins >= p_amount
  RETURNING coins INTO v_remaining;

  IF v_remaining IS NULL THEN
    RAISE EXCEPTION 'Insufficient coins balance.';
  END IF;

  RETURN v_remaining;
END;
$$;

CREATE OR REPLACE FUNCTION award_battle_winner(
  p_winner_id uuid,
  p_pot integer,
  p_score_gain integer DEFAULT 25
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result json;
BEGIN
  UPDATE public.users
  SET coins = coins + p_pot,
      score = score + p_score_gain,
      updated_at = now()
  WHERE id = p_winner_id
  RETURNING json_build_object(
    'id', id,
    'game_tag', game_tag,
    'coins', coins,
    'score', score
  ) INTO v_result;

  RETURN v_result;
END;
$$;
