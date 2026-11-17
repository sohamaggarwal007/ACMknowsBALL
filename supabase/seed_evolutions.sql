BEGIN;

CREATE TEMP TABLE evolution_seed (
    from_name TEXT,
    to_name TEXT,
    condition_type TEXT,
    condition_value TEXT,
    condition_group SMALLINT DEFAULT 1
) ON COMMIT DROP;

INSERT INTO evolution_seed
    (from_name, to_name, condition_type, condition_value)
VALUES

-- Charmander
('charmander', 'charmeleon', 'level', '16'),
('charmeleon', 'charizard', 'level', '36'),

-- Bulbasaur
('bulbasaur', 'ivysaur', 'level', '16'),
('ivysaur', 'venusaur', 'level', '32'),

-- Squirtle
('squirtle', 'wartortle', 'level', '16'),
('wartortle', 'blastoise', 'level', '36'),

-- Pichu
('pichu', 'pikachu', 'level', '10'),
('pikachu', 'raichu', 'item', 'thunder_stone'),

-- Psyduck
('psyduck', 'golduck', 'level', '33'),

-- Eevee
('eevee', 'vaporeon', 'item', 'water_stone'),
('eevee', 'jolteon', 'item', 'thunder_stone'),
('eevee', 'flareon', 'item', 'fire_stone'),
('eevee', 'espeon', 'level', '20'),
('eevee', 'umbreon', 'level', '20'),
('eevee', 'leafeon', 'item', 'leaf_stone'),
('eevee', 'glaceon', 'item', 'ice_stone'),
('eevee', 'sylveon', 'level', '20'),

-- Pidgey
('pidgey', 'pidgeotto', 'level', '18'),
('pidgeotto', 'pidgeot', 'level', '36'),

-- Gastly
('gastly', 'haunter', 'level', '25'),
('haunter', 'gengar', 'level', '40'),

-- Onix
('onix', 'steelix', 'item', 'metal_coat'),

-- Dratini
('dratini', 'dragonair', 'level', '30'),
('dragonair', 'dragonite', 'level', '55'),

-- Grookey
('grookey', 'thwackey', 'level', '16'),
('thwackey', 'rillaboom', 'level', '35'),

-- Scorbunny
('scorbunny', 'raboot', 'level', '16'),
('raboot', 'cinderace', 'level', '35'),

-- Sobble
('sobble', 'drizzile', 'level', '16'),
('drizzile', 'inteleon', 'level', '35'),

-- Froakie
('froakie', 'frogadier', 'level', '16'),
('frogadier', 'greninja', 'level', '36'),

-- Chimchar
('chimchar', 'monferno', 'level', '14'),
('monferno', 'infernape', 'level', '36'),

-- Treecko
('treecko', 'grovyle', 'level', '16'),
('grovyle', 'sceptile', 'level', '36'),

-- Cyndaquil
('cyndaquil', 'quilava', 'level', '14'),
('quilava', 'typhlosion', 'level', '36'),

-- Chikorita
('chikorita', 'bayleef', 'level', '16'),
('bayleef', 'meganium', 'level', '32'),

-- Totodile
('totodile', 'croconaw', 'level', '18'),
('croconaw', 'feraligatr', 'level', '30'),

-- Munchlax
('munchlax', 'snorlax', 'level', '20'),

-- Abra
('abra', 'kadabra', 'level', '16'),
('kadabra', 'alakazam', 'level', '40'),

-- Riolu
('riolu', 'lucario', 'level', '25'),

-- Goomy
('goomy', 'sliggoo', 'level', '40'),
('sliggoo', 'goodra', 'level', '50');


-- Insert evolution relationships
INSERT INTO public.pokemon_evolutions (
    from_pokemon_id,
    to_pokemon_id
)
SELECT
    source.id,
    target.id
FROM evolution_seed e
JOIN public.pokemon source
    ON LOWER(source.name) = e.from_name
JOIN public.pokemon target
    ON LOWER(target.name) = e.to_name
WHERE NOT EXISTS (
    SELECT 1
    FROM public.pokemon_evolutions existing
    WHERE existing.from_pokemon_id = source.id
      AND existing.to_pokemon_id = target.id
);


-- Insert evolution conditions
INSERT INTO public.evolution_conditions (
    evolution_id,
    condition_type,
    condition_value,
    condition_group
)
SELECT
    pe.id,
    e.condition_type,
    e.condition_value,
    e.condition_group
FROM evolution_seed e
JOIN public.pokemon source
    ON LOWER(source.name) = e.from_name
JOIN public.pokemon target
    ON LOWER(target.name) = e.to_name
JOIN public.pokemon_evolutions pe
    ON pe.from_pokemon_id = source.id
    AND pe.to_pokemon_id = target.id
WHERE NOT EXISTS (
    SELECT 1
    FROM public.evolution_conditions ec
    WHERE ec.evolution_id = pe.id
      AND ec.condition_type = e.condition_type
      AND ec.condition_value IS NOT DISTINCT FROM e.condition_value
      AND ec.condition_group = e.condition_group
);

COMMIT;