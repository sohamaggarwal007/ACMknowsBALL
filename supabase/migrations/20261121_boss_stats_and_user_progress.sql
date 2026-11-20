-- ==============================================================================
-- Migration: Add boss_stats table and boss_progress column on users table
-- Enables live real-time tuning of Mewtwo and Mini-Boss stats during events
-- and tracks per-user fought/defeated boss progression.
-- ==============================================================================

-- 1. Add boss_progress JSONB column to users table if it does not already exist
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS boss_progress JSONB DEFAULT '{"defeated": [], "fought": []}'::jsonb;

-- Optional index for faster JSONB queries if needed
CREATE INDEX IF NOT EXISTS idx_users_boss_progress ON public.users USING gin (boss_progress);

-- 2. Create boss_stats table for dynamic real-time tuning of Mewtwo and Mini-Bosses
CREATE TABLE IF NOT EXISTS public.boss_stats (
  id TEXT PRIMARY KEY, -- 'mewtwo', 'articuno', 'zapdos', 'moltres'
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  stage INT NOT NULL,
  pokedex_id INT NOT NULL,
  type TEXT NOT NULL,
  type2 TEXT,
  level INT NOT NULL,
  max_hp INT NOT NULL,
  attack INT NOT NULL,
  defense INT NOT NULL,
  special_attack INT NOT NULL,
  special_defense INT NOT NULL,
  speed INT NOT NULL,
  moves JSONB NOT NULL,
  rewards JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.boss_stats ENABLE ROW LEVEL SECURITY;

-- Allow public / authenticated users read access to boss stats
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'boss_stats' AND policyname = 'Allow public read access on boss_stats'
  ) THEN
    CREATE POLICY "Allow public read access on boss_stats"
    ON public.boss_stats FOR SELECT
    TO public
    USING (true);
  END IF;
END $$;

-- 3. Seed / Upsert the authoritative stats for all mini-bosses and Mewtwo
INSERT INTO public.boss_stats (
  id, name, title, stage, pokedex_id, type, type2, level, max_hp,
  attack, defense, special_attack, special_defense, speed, moves, rewards, updated_at
)
VALUES
  (
    'articuno',
    'ARTICUNO',
    'The Freeze Pokémon',
    1,
    144,
    'ice',
    'flying',
    25,
    1200,
    85,
    100,
    95,
    125,
    85,
    '[
      {"name": "ICE BEAM", "damage": 90, "type": "ice", "category": "special"},
      {"name": "BLIZZARD", "damage": 110, "type": "ice", "category": "special"},
      {"name": "AERIAL ACE", "damage": 60, "type": "flying", "category": "physical"},
      {"name": "ROOST", "damage": 0, "type": "flying", "category": "status", "heal": 150}
    ]'::jsonb,
    '{"score": 250, "coins": 150, "xp": 1800, "unlocksStage": 2}'::jsonb,
    NOW()
  ),
  (
    'zapdos',
    'ZAPDOS',
    'The Electric Pokémon',
    2,
    145,
    'electric',
    'flying',
    45,
    2000,
    90,
    85,
    125,
    90,
    100,
    '[
      {"name": "THUNDERBOLT", "damage": 90, "type": "electric", "category": "special"},
      {"name": "THUNDER", "damage": 110, "type": "electric", "category": "special"},
      {"name": "DRILL PECK", "damage": 80, "type": "flying", "category": "physical"},
      {"name": "CHARGE", "damage": 0, "type": "electric", "category": "status", "heal": 180}
    ]'::jsonb,
    '{"score": 500, "coins": 300, "xp": 2800, "unlocksStage": 3}'::jsonb,
    NOW()
  ),
  (
    'moltres',
    'MOLTRES',
    'The Flame Pokémon',
    3,
    146,
    'fire',
    'flying',
    60,
    2800,
    100,
    90,
    125,
    85,
    90,
    '[
      {"name": "FLAMETHROWER", "damage": 90, "type": "fire", "category": "special"},
      {"name": "FIRE BLAST", "damage": 110, "type": "fire", "category": "special"},
      {"name": "AIR SLASH", "damage": 75, "type": "flying", "category": "special"},
      {"name": "MORNING SUN", "damage": 0, "type": "normal", "category": "status", "heal": 200}
    ]'::jsonb,
    '{"score": 800, "coins": 500, "xp": 3800, "unlocksStage": 4}'::jsonb,
    NOW()
  ),
  (
    'mewtwo',
    'MEWTWO',
    'The Genetic Pokémon',
    4,
    150,
    'psychic',
    NULL,
    70,
    3500,
    110,
    90,
    154,
    90,
    130,
    '[
      {"name": "PSYSTRIKE", "damage": 95, "type": "psychic", "category": "special"},
      {"name": "SHADOW BALL", "damage": 85, "type": "ghost", "category": "special"},
      {"name": "AURA SPHERE", "damage": 80, "type": "fighting", "category": "special"},
      {"name": "RECOVER", "damage": 0, "type": "normal", "category": "status", "heal": 200}
    ]'::jsonb,
    '{"score": 1500, "coins": 1000, "xp": 4500}'::jsonb,
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  stage = EXCLUDED.stage,
  pokedex_id = EXCLUDED.pokedex_id,
  type = EXCLUDED.type,
  type2 = EXCLUDED.type2,
  level = EXCLUDED.level,
  max_hp = EXCLUDED.max_hp,
  attack = EXCLUDED.attack,
  defense = EXCLUDED.defense,
  special_attack = EXCLUDED.special_attack,
  special_defense = EXCLUDED.special_defense,
  speed = EXCLUDED.speed,
  moves = EXCLUDED.moves,
  rewards = EXCLUDED.rewards,
  updated_at = NOW();
