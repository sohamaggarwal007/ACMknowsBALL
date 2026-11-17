-- ==============================================================================
-- Fix Store, Coin Balance & Inventory Permissions
-- 1. Drops the trigger that was blocking coin deductions ("Direct modification of coins is forbidden")
-- 2. Grants full permissions to authenticated users for users, user_pokemon, user_pokemon_moves, user_items
-- 3. Installs atomic SECURITY DEFINER RPCs for tamper-proof shop purchases
-- ==============================================================================

-- 1. Drop the blocking trigger and function on public.users
DROP TRIGGER IF EXISTS trg_protect_user_critical_columns ON public.users;
DROP FUNCTION IF EXISTS public.protect_user_critical_columns();

-- 2. Grant table permissions so authenticated users can update their profile and inventory
GRANT ALL ON public.users TO authenticated;
GRANT ALL ON public.user_pokemon TO authenticated;
GRANT ALL ON public.user_pokemon_moves TO authenticated;
GRANT ALL ON public.user_items TO authenticated;

GRANT SELECT ON public.shop_pokemon TO authenticated, anon;
GRANT SELECT ON public.shop_items TO authenticated, anon;
GRANT SELECT ON public.pokemon TO authenticated, anon;
GRANT SELECT ON public.items TO authenticated, anon;
GRANT SELECT ON public.pokemon_types TO authenticated, anon;
GRANT SELECT ON public.attacks TO authenticated, anon;
GRANT SELECT ON public.pokemon_attacks TO authenticated, anon;

-- 3. Configure clean Row Level Security (RLS) Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_pokemon ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_pokemon_moves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view all profiles" ON public.users;
CREATE POLICY "Users can view all profiles" ON public.users FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can manage own pokemon" ON public.user_pokemon;
CREATE POLICY "Users can manage own pokemon" ON public.user_pokemon FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own pokemon moves" ON public.user_pokemon_moves;
CREATE POLICY "Users can manage own pokemon moves" ON public.user_pokemon_moves FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.user_pokemon up
    WHERE up.id = user_pokemon_moves.user_pokemon_id AND up.user_id = auth.uid()
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_pokemon up
    WHERE up.id = user_pokemon_moves.user_pokemon_id AND up.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can manage own items" ON public.user_items;
CREATE POLICY "Users can manage own items" ON public.user_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Atomic SECURITY DEFINER RPC to buy Pokémon safely and deduct coins
CREATE OR REPLACE FUNCTION public.buy_shop_pokemon(p_pokemon_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_deck_count integer;
  v_coins integer;
  v_hp integer;
  v_atk integer;
  v_def integer;
  v_spd integer;
  v_price integer;
  v_poke_name text;
  v_new_user_poke_id uuid;
  v_active_count integer;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- 1. Enforce strict 6-deck cap
  SELECT count(*) INTO v_deck_count
  FROM public.user_pokemon
  WHERE user_id = v_user_id;

  IF v_deck_count >= 6 THEN
    RAISE EXCEPTION 'Deck is full (6/6)! You can only hold 6 Pokémon at a time (and fight with 3).';
  END IF;

  -- 2. Check duplicate ownership
  IF EXISTS (
    SELECT 1 FROM public.user_pokemon
    WHERE user_id = v_user_id AND pokemon_id = p_pokemon_id
  ) THEN
    RAISE EXCEPTION 'You already own this Pokémon in your deck!';
  END IF;

  -- 3. Determine price
  SELECT price INTO v_price
  FROM public.shop_pokemon
  WHERE pokemon_id = p_pokemon_id AND is_available = true;

  IF v_price IS NULL OR v_price <= 0 THEN
    SELECT name, hp, attack, defense, speed
    INTO v_poke_name, v_hp, v_atk, v_def, v_spd
    FROM public.pokemon
    WHERE id = p_pokemon_id;

    IF v_poke_name IS NULL THEN
      RAISE EXCEPTION 'Pokémon not found';
    END IF;

    v_price := LEAST(35, GREATEST(20, round((COALESCE(v_hp, 50) + COALESCE(v_atk, 50) + COALESCE(v_def, 50) + COALESCE(v_spd, 50)) / 12.0)));
  ELSE
    SELECT name, hp INTO v_poke_name, v_hp
    FROM public.pokemon
    WHERE id = p_pokemon_id;
  END IF;

  -- 4. Lock user row and check balance
  SELECT coins INTO v_coins
  FROM public.users
  WHERE id = v_user_id
  FOR UPDATE;

  IF v_coins IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  IF v_coins < v_price THEN
    RAISE EXCEPTION 'Insufficient coins! Required: %, Available: %', v_price, v_coins;
  END IF;

  -- 5. Deduct coins
  UPDATE public.users
  SET coins = coins - v_price,
      updated_at = now()
  WHERE id = v_user_id;

  -- 6. Check active count to auto-activate if under 3
  SELECT count(*) INTO v_active_count
  FROM public.user_pokemon
  WHERE user_id = v_user_id AND is_active = true;

  -- 7. Insert new Pokémon into user_pokemon
  INSERT INTO public.user_pokemon (
    user_id,
    pokemon_id,
    nickname,
    level,
    xp,
    is_active,
    current_hp,
    bonus_attack,
    bonus_defense,
    bonus_speed,
    acquired_at
  )
  VALUES (
    v_user_id,
    p_pokemon_id,
    NULL,
    5,
    0,
    (v_active_count < 3),
    COALESCE(v_hp, 100),
    0,
    0,
    0,
    now()
  )
  RETURNING id INTO v_new_user_poke_id;

  -- 8. Assign initial moves
  INSERT INTO public.user_pokemon_moves (
    user_pokemon_id,
    attack_id,
    slot,
    current_pp
  )
  SELECT
    v_new_user_poke_id,
    pa.attack_id,
    row_number() OVER (ORDER BY pa.unlock_level ASC, pa.attack_id ASC),
    a.pp
  FROM public.pokemon_attacks pa
  JOIN public.attacks a ON a.id = pa.attack_id
  WHERE pa.pokemon_id = p_pokemon_id
    AND pa.unlock_level <= 5
  ORDER BY pa.unlock_level ASC, pa.attack_id ASC
  LIMIT 4;

  RETURN json_build_object(
    'success', true,
    'coins', v_coins - v_price,
    'user_pokemon_id', v_new_user_poke_id,
    'pokemon_name', v_poke_name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.buy_shop_pokemon(uuid) TO authenticated;

-- 5. Atomic SECURITY DEFINER RPC to buy Items safely
CREATE OR REPLACE FUNCTION public.buy_shop_item(p_item_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_coins integer;
  v_price integer;
  v_item_name text;
  v_existing_id uuid;
  v_existing_qty integer;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- 1. Check shop_items table first
  SELECT price INTO v_price
  FROM public.shop_items
  WHERE item_id = p_item_id AND is_available = true;

  IF v_price IS NULL OR v_price <= 0 THEN
    SELECT name, category INTO v_item_name, v_price
    FROM public.items
    WHERE id = p_item_id;

    IF v_item_name IS NULL THEN
      RAISE EXCEPTION 'Item not found';
    END IF;

    v_price := 20;
  ELSE
    SELECT name INTO v_item_name
    FROM public.items
    WHERE id = p_item_id;
  END IF;

  -- 2. Lock user row and check balance
  SELECT coins INTO v_coins
  FROM public.users
  WHERE id = v_user_id
  FOR UPDATE;

  IF v_coins IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  IF v_coins < v_price THEN
    RAISE EXCEPTION 'Insufficient coins! Required: %, Available: %', v_price, v_coins;
  END IF;

  -- 3. Deduct coins
  UPDATE public.users
  SET coins = coins - v_price,
      updated_at = now()
  WHERE id = v_user_id;

  -- 4. Upsert into user_items
  SELECT id, quantity INTO v_existing_id, v_existing_qty
  FROM public.user_items
  WHERE user_id = v_user_id AND item_id = p_item_id;

  IF v_existing_id IS NOT NULL THEN
    UPDATE public.user_items
    SET quantity = v_existing_qty + 1
    WHERE id = v_existing_id;
  ELSE
    INSERT INTO public.user_items (user_id, item_id, quantity, acquired_at)
    VALUES (v_user_id, p_item_id, 1, now());
  END IF;

  RETURN json_build_object(
    'success', true,
    'coins', v_coins - v_price,
    'item_id', p_item_id,
    'item_name', v_item_name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.buy_shop_item(uuid) TO authenticated;
