-- ==============================================================================
-- Migration: Fix Row Level Security (RLS) Policies for `users` and related tables
-- ==============================================================================

-- 1. Table: public.users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view all profiles" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
DROP POLICY IF EXISTS "Allow all access to users" ON public.users;

-- Allow reading all profiles (for leaderboard and profile fetching)
CREATE POLICY "Users can view all profiles"
ON public.users
FOR SELECT
TO authenticated
USING (true);

-- Allow inserting own user row during onboarding (auth.uid() = id)
CREATE POLICY "Users can insert their own profile"
ON public.users
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Allow updating own user row (game_tag, coins, score, onboarding)
CREATE POLICY "Users can update their own profile"
ON public.users
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- 2. Table: public.user_pokemon
ALTER TABLE public.user_pokemon ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own pokemon" ON public.user_pokemon;
DROP POLICY IF EXISTS "Users can insert their own pokemon" ON public.user_pokemon;
DROP POLICY IF EXISTS "Users can update their own pokemon" ON public.user_pokemon;

CREATE POLICY "Users can view their own pokemon"
ON public.user_pokemon
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own pokemon"
ON public.user_pokemon
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pokemon"
ON public.user_pokemon
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- 3. Table: public.user_pokemon_moves
ALTER TABLE public.user_pokemon_moves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their pokemon moves" ON public.user_pokemon_moves;

CREATE POLICY "Users can manage their pokemon moves"
ON public.user_pokemon_moves
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_pokemon up
    WHERE up.id = user_pokemon_moves.user_pokemon_id
      AND up.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_pokemon up
    WHERE up.id = user_pokemon_moves.user_pokemon_id
      AND up.user_id = auth.uid()
  )
);


-- 4. Public reference tables (Pokemon, Attacks, Types)
ALTER TABLE public.pokemon ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pokemon_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pokemon_attacks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read access to pokemon" ON public.pokemon;
CREATE POLICY "Allow read access to pokemon" ON public.pokemon FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Allow read access to pokemon_types" ON public.pokemon_types;
CREATE POLICY "Allow read access to pokemon_types" ON public.pokemon_types FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Allow read access to attacks" ON public.attacks;
CREATE POLICY "Allow read access to attacks" ON public.attacks FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Allow read access to pokemon_attacks" ON public.pokemon_attacks;
CREATE POLICY "Allow read access to pokemon_attacks" ON public.pokemon_attacks FOR SELECT TO authenticated, anon USING (true);
