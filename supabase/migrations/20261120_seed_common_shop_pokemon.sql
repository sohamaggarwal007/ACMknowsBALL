-- ==============================================================================
-- Migration: Seed Common Tier Pokémon for Shop
-- Date: 2026-11-20
-- Description: Adds 20 Common-tier Pokémon to public.pokemon and public.shop_pokemon
--              with base stats, level 1 starting moves, and fair prices (15-35 coins).
-- ==============================================================================

-- 1. Ensure essential basic attacks exist in public.attacks
INSERT INTO public.attacks (name, type_id, damage, category, accuracy, pp, effect, description)
SELECT
    m.name,
    t.id,
    m.damage,
    m.category,
    m.accuracy,
    m.pp,
    m.effect,
    m.description
FROM (
    VALUES
    -- Normal Attacks
    ('tackle', 'normal', 40, 'physical', 100, 35, NULL, 'A full-body charge attack.'),
    ('scratch', 'normal', 40, 'physical', 100, 35, NULL, 'Scratches the target with sharp claws.'),
    ('quick attack', 'normal', 40, 'physical', 100, 30, 'priority:1', 'An extremely quick attack that strikes first.'),
    ('headbutt', 'normal', 70, 'physical', 100, 15, 'flinch:30', 'A hard headbutt that may cause flinching.'),
    ('bite', 'dark', 60, 'physical', 100, 25, 'flinch:30', 'Bites the target with vicious fangs.'),
    ('peck', 'flying', 35, 'physical', 100, 35, NULL, 'Jabs the target with a sharp beak.'),
    ('gust', 'flying', 40, 'special', 100, 35, NULL, 'Strikes the target with a gust of wind whipped up by wings.'),
    ('wing attack', 'flying', 60, 'physical', 100, 35, NULL, 'Strikes the target with wide wings.'),
    ('poison sting', 'poison', 15, 'physical', 100, 35, 'poison:30', 'May poison the target.'),
    ('string shot', 'bug', 0, 'status', 95, 40, 'lower_speed:1', 'Binds the target with silk to reduce speed.'),
    ('bug bite', 'bug', 60, 'physical', 100, 20, NULL, 'Bites the target with bug mandibles.'),
    ('water gun', 'water', 40, 'special', 100, 25, NULL, 'Squirts water to attack the target.'),
    ('bubble', 'water', 40, 'special', 100, 30, 'lower_speed:10', 'A spray of bubbles that may lower speed.'),
    ('ember', 'fire', 40, 'special', 100, 25, 'burn:10', 'A small flame that may cause a burn.'),
    ('vine whip', 'grass', 45, 'physical', 100, 25, NULL, 'Strikes the target with slender, whiplike vines.'),
    ('absorb', 'grass', 20, 'special', 100, 25, 'drain:50', 'Absorbs half the damage dealt to restore HP.'),
    ('thunder shock', 'electric', 40, 'special', 100, 30, 'paralyze:10', 'A jolt of electricity that may paralyze.'),
    ('confusion', 'psychic', 50, 'special', 100, 25, 'confuse:10', 'A weak telekinetic attack that may confuse.'),
    ('lick', 'ghost', 30, 'physical', 100, 30, 'paralyze:30', 'Licks the target with a long tongue to inflict damage.'),
    ('sand attack', 'ground', 0, 'status', 100, 15, 'lower_accuracy:1', 'Hurls sand into the target face to reduce accuracy.'),
    ('mud-slap', 'ground', 20, 'special', 100, 10, 'lower_accuracy:100', 'Hurls mud in the target face to inflict damage and lower accuracy.'),
    ('rock throw', 'rock', 50, 'physical', 90, 15, NULL, 'Picks up and throws a small rock at the target.'),
    ('karate chop', 'fighting', 50, 'physical', 100, 25, 'crit:1', 'A sharp chop with a high critical-hit ratio.'),
    ('low kick', 'fighting', 50, 'physical', 100, 20, NULL, 'A powerful kick that trips the opponent.')
) AS m(name, type_name, damage, category, accuracy, pp, effect, description)
JOIN public.pokemon_types t ON LOWER(t.name) = m.type_name
ON CONFLICT (name) DO UPDATE SET
    damage = EXCLUDED.damage,
    accuracy = EXCLUDED.accuracy,
    pp = EXCLUDED.pp,
    category = EXCLUDED.category,
    effect = EXCLUDED.effect,
    description = EXCLUDED.description;

-- 2. Insert or update 20 Common-tier Pokémon in public.pokemon
INSERT INTO public.pokemon (
    name,
    hp,
    attack,
    defense,
    special_attack,
    special_defense,
    speed,
    type1_id,
    type2_id,
    isstarter,
    sprite_url
)
SELECT
    s.name,
    s.hp,
    s.attack,
    s.defense,
    s.special_attack,
    s.special_defense,
    s.speed,
    t1.id,
    t2.id,
    false,
    s.pokedex_id
FROM (
    VALUES
    -- Flying & Normal Commons
    (16, 'pidgey', 40, 45, 40, 35, 35, 56, 'normal', 'flying'),
    (19, 'rattata', 30, 56, 35, 25, 35, 72, 'normal', NULL),
    (21, 'spearow', 40, 60, 30, 31, 31, 70, 'normal', 'flying'),

    -- Bug Commons
    (10, 'caterpie', 45, 30, 35, 20, 20, 45, 'bug', NULL),
    (13, 'weedle', 40, 35, 30, 20, 20, 50, 'bug', 'poison'),

    -- Electric & Baby Commons
    (172, 'pichu', 20, 40, 15, 35, 35, 60, 'electric', NULL),

    -- Water Commons
    (54, 'psyduck', 50, 52, 48, 65, 50, 55, 'water', NULL),
    (60, 'poliwag', 40, 50, 40, 40, 40, 90, 'water', NULL),

    -- Grass & Poison Commons
    (43, 'oddish', 45, 50, 55, 75, 65, 30, 'grass', 'poison'),
    (41, 'zubat', 40, 45, 35, 30, 40, 55, 'poison', 'flying'),

    -- Ground & Rock Commons
    (27, 'sandshrew', 50, 75, 85, 20, 30, 40, 'ground', NULL),
    (74, 'geodude', 40, 80, 100, 30, 30, 20, 'rock', 'ground'),
    (95, 'onix', 35, 45, 160, 30, 45, 70, 'rock', 'ground'),

    -- Fighting Commons
    (66, 'machop', 70, 80, 50, 35, 35, 35, 'fighting', NULL),
    (447, 'riolu', 40, 70, 40, 35, 40, 60, 'fighting', NULL),

    -- Psychic & Ghost Commons
    (63, 'abra', 25, 20, 15, 105, 55, 90, 'psychic', NULL),
    (92, 'gastly', 30, 35, 30, 100, 35, 80, 'ghost', 'poison'),

    -- Fan-Favorite Companions
    (133, 'eevee', 55, 55, 50, 45, 65, 55, 'normal', NULL),
    (446, 'munchlax', 135, 85, 40, 40, 85, 5, 'normal', NULL),
    (704, 'goomy', 45, 50, 35, 55, 75, 40, 'dragon', NULL)
) AS s(pokedex_id, name, hp, attack, defense, special_attack, special_defense, speed, type1, type2)
JOIN public.pokemon_types t1 ON LOWER(t1.name) = s.type1
LEFT JOIN public.pokemon_types t2 ON LOWER(t2.name) = s.type2
ON CONFLICT (name) DO UPDATE SET
    hp = EXCLUDED.hp,
    attack = EXCLUDED.attack,
    defense = EXCLUDED.defense,
    special_attack = EXCLUDED.special_attack,
    special_defense = EXCLUDED.special_defense,
    speed = EXCLUDED.speed,
    type1_id = EXCLUDED.type1_id,
    type2_id = EXCLUDED.type2_id,
    isstarter = false,
    sprite_url = EXCLUDED.sprite_url;

-- 3. Populate level_up moves in public.pokemon_attacks for all Common Pokémon
INSERT INTO public.pokemon_attacks (pokemon_id, attack_id, unlock_level, learn_method)
SELECT
    p.id,
    a.id,
    m.unlock_level,
    'level_up'
FROM (
    VALUES
    -- Pidgey
    ('pidgey', 'tackle', 1),
    ('pidgey', 'sand attack', 5),
    ('pidgey', 'gust', 9),
    ('pidgey', 'quick attack', 13),

    -- Rattata
    ('rattata', 'tackle', 1),
    ('rattata', 'quick attack', 4),
    ('rattata', 'bite', 10),
    ('rattata', 'headbutt', 16),

    -- Spearow
    ('spearow', 'peck', 1),
    ('spearow', 'gust', 8),
    ('spearow', 'quick attack', 12),

    -- Caterpie
    ('caterpie', 'tackle', 1),
    ('caterpie', 'string shot', 1),
    ('caterpie', 'bug bite', 9),

    -- Weedle
    ('weedle', 'poison sting', 1),
    ('weedle', 'string shot', 1),
    ('weedle', 'bug bite', 9),

    -- Pichu
    ('pichu', 'thunder shock', 1),
    ('pichu', 'quick attack', 5),
    ('pichu', 'headbutt', 10),

    -- Psyduck
    ('psyduck', 'scratch', 1),
    ('psyduck', 'water gun', 4),
    ('psyduck', 'confusion', 12),
    ('psyduck', 'headbutt', 16),

    -- Poliwag
    ('poliwag', 'water gun', 1),
    ('poliwag', 'bubble', 6),
    ('poliwag', 'mud-slap', 11),
    ('poliwag', 'headbutt', 15),

    -- Oddish
    ('oddish', 'absorb', 1),
    ('oddish', 'poison sting', 5),
    ('oddish', 'vine whip', 9),
    ('oddish', 'headbutt', 14),

    -- Zubat
    ('zubat', 'absorb', 1),
    ('zubat', 'gust', 5),
    ('zubat', 'bite', 10),
    ('zubat', 'quick attack', 15),

    -- Sandshrew
    ('sandshrew', 'scratch', 1),
    ('sandshrew', 'sand attack', 3),
    ('sandshrew', 'mud-slap', 7),
    ('sandshrew', 'headbutt', 14),

    -- Geodude
    ('geodude', 'tackle', 1),
    ('geodude', 'mud-slap', 4),
    ('geodude', 'rock throw', 11),

    -- Onix
    ('onix', 'tackle', 1),
    ('onix', 'mud-slap', 4),
    ('onix', 'rock throw', 8),
    ('onix', 'headbutt', 14),

    -- Machop
    ('machop', 'low kick', 1),
    ('machop', 'karate chop', 7),
    ('machop', 'headbutt', 13),

    -- Riolu
    ('riolu', 'quick attack', 1),
    ('riolu', 'low kick', 6),
    ('riolu', 'bite', 11),
    ('riolu', 'karate chop', 15),

    -- Abra
    ('abra', 'confusion', 1),
    ('abra', 'quick attack', 8),
    ('abra', 'headbutt', 14),

    -- Gastly
    ('gastly', 'lick', 1),
    ('gastly', 'confusion', 5),
    ('gastly', 'mud-slap', 10),

    -- Eevee
    ('eevee', 'tackle', 1),
    ('eevee', 'sand attack', 5),
    ('eevee', 'quick attack', 10),
    ('eevee', 'bite', 15),

    -- Munchlax
    ('munchlax', 'tackle', 1),
    ('munchlax', 'lick', 4),
    ('munchlax', 'bite', 9),
    ('munchlax', 'headbutt', 16),

    -- Goomy
    ('goomy', 'tackle', 1),
    ('goomy', 'bubble', 5),
    ('goomy', 'absorb', 9),
    ('goomy', 'mud-slap', 13)
) AS m(poke_name, attack_name, unlock_level)
JOIN public.pokemon p ON LOWER(p.name) = m.poke_name
JOIN public.attacks a ON LOWER(a.name) = m.attack_name
ON CONFLICT (pokemon_id, attack_id) DO NOTHING;

-- 4. Insert or update all 20 Common-tier Pokémon in public.shop_pokemon
INSERT INTO public.shop_pokemon (
    pokemon_id,
    price,
    is_available,
    rarity
)
SELECT
    p.id,
    sp.price,
    true,
    'common'
FROM (
    VALUES
    ('caterpie', 15),
    ('weedle', 15),
    ('rattata', 18),
    ('pidgey', 20),
    ('spearow', 20),
    ('zubat', 20),
    ('pichu', 22),
    ('oddish', 22),
    ('sandshrew', 22),
    ('poliwag', 24),
    ('psyduck', 25),
    ('abra', 25),
    ('gastly', 25),
    ('geodude', 25),
    ('machop', 28),
    ('eevee', 30),
    ('munchlax', 30),
    ('riolu', 30),
    ('goomy', 30),
    ('onix', 35)
) AS sp(name, price)
JOIN public.pokemon p ON LOWER(p.name) = sp.name
ON CONFLICT (pokemon_id) DO UPDATE SET
    price = EXCLUDED.price,
    is_available = true,
    rarity = 'common';
