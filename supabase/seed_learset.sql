INSERT INTO public.pokemon_attacks
    (pokemon_id, attack_id, unlock_level, learn_method)

SELECT
    p.id,
    a.id,
    s.unlock_level,
    s.learn_method

FROM (
    VALUES

    -- CHARMANDER LINE
    ('charmander', 'scratch', 1, 'level_up'),
    ('charmander', 'ember', 7, 'level_up'),
    ('charmander', 'fire fang', 16, 'level_up'),
    ('charmander', 'flamethrower', 30, 'level_up'),
    ('charmander', 'dragon claw', 1, 'tm'),
    ('charmeleon', 'scratch', 1, 'level_up'),
    ('charmeleon', 'flamethrower', 30, 'level_up'),
    ('charmeleon', 'fire blast', 42, 'level_up'),
    ('charmeleon', 'dragon claw', 1, 'tm'),
    ('charizard', 'flamethrower', 1, 'level_up'),
    ('charizard', 'air slash', 36, 'level_up'),
    ('charizard', 'flare blitz', 50, 'level_up'),
    ('charizard', 'dragon claw', 1, 'tm'),
    ('charizard', 'earthquake', 1, 'tm'),
    ('charizard', 'shadow claw', 1, 'tm'),

    -- BULBASAUR LINE
    ('bulbasaur', 'tackle', 1, 'level_up'),
    ('bulbasaur', 'vine whip', 7, 'level_up'),
    ('bulbasaur', 'razor leaf', 15, 'level_up'),
    ('bulbasaur', 'sleep powder', 20, 'level_up'),
    ('bulbasaur', 'sludge bomb', 1, 'tm'),
    ('ivysaur', 'vine whip', 1, 'level_up'),
    ('ivysaur', 'razor leaf', 20, 'level_up'),
    ('ivysaur', 'energy ball', 35, 'level_up'),
    ('ivysaur', 'sludge bomb', 1, 'tm'),
    ('venusaur', 'razor leaf', 1, 'level_up'),
    ('venusaur', 'solar beam', 45, 'level_up'),
    ('venusaur', 'sludge bomb', 1, 'tm'),
    ('venusaur', 'earthquake', 1, 'tm'),

    -- SQUIRTLE LINE
    ('squirtle', 'tackle', 1, 'level_up'),
    ('squirtle', 'water gun', 7, 'level_up'),
    ('squirtle', 'bubble beam', 16, 'level_up'),
    ('squirtle', 'waterfall', 1, 'tm'),
    ('squirtle', 'ice beam', 1, 'tm'),
    ('wartortle', 'water gun', 1, 'level_up'),
    ('wartortle', 'waterfall', 25, 'level_up'),
    ('wartortle', 'surf', 35, 'level_up'),
    ('wartortle', 'ice beam', 1, 'tm'),
    ('blastoise', 'waterfall', 1, 'level_up'),
    ('blastoise', 'hydro pump', 45, 'level_up'),
    ('blastoise', 'surf', 1, 'tm'),
    ('blastoise', 'ice beam', 1, 'tm'),
    ('blastoise', 'earthquake', 1, 'tm'),

    -- PICHU LINE
    ('pichu', 'thunder shock', 1, 'level_up'),
    ('pichu', 'quick attack', 10, 'level_up'),
    ('pichu', 'thunderbolt', 1, 'tm'),
    ('pikachu', 'thunder shock', 1, 'level_up'),
    ('pikachu', 'spark', 15, 'level_up'),
    ('pikachu', 'thunderbolt', 30, 'level_up'),
    ('pikachu', 'quick attack', 1, 'tm'),
    ('pikachu', 'iron tail', 1, 'tm'),
    ('raichu', 'thunderbolt', 1, 'level_up'),
    ('raichu', 'thunder', 45, 'level_up'),
    ('raichu', 'brick break', 1, 'tm'),

    -- PSYDUCK LINE
    ('psyduck', 'scratch', 1, 'level_up'),
    ('psyduck', 'water gun', 10, 'level_up'),
    ('psyduck', 'confusion', 20, 'level_up'),
    ('psyduck', 'ice beam', 1, 'tm'),
    ('golduck', 'waterfall', 1, 'level_up'),
    ('golduck', 'surf', 30, 'level_up'),
    ('golduck', 'hydro pump', 45, 'level_up'),
    ('golduck', 'ice beam', 1, 'tm'),
    ('golduck', 'psychic', 1, 'tm'),

    -- EEVEE LINE
    ('eevee', 'tackle', 1, 'level_up'),
    ('eevee', 'quick attack', 10, 'level_up'),
    ('eevee', 'swift', 20, 'level_up'),
    ('eevee', 'shadow ball', 1, 'tm'),
    ('eevee', 'protect', 1, 'tm'),

    ('vaporeon', 'water gun', 1, 'level_up'),
    ('vaporeon', 'waterfall', 20, 'level_up'),
    ('vaporeon', 'hydro pump', 45, 'level_up'),
    ('vaporeon', 'ice beam', 1, 'tm'),
    ('vaporeon', 'surf', 1, 'tm'),

    ('jolteon', 'thunder shock', 1, 'level_up'),
    ('jolteon', 'spark', 20, 'level_up'),
    ('jolteon', 'thunderbolt', 40, 'level_up'),
    ('jolteon', 'shadow ball', 1, 'tm'),

    ('flareon', 'ember', 1, 'level_up'),
    ('flareon', 'fire fang', 20, 'level_up'),
    ('flareon', 'flare blitz', 45, 'level_up'),
    ('flareon', 'shadow ball', 1, 'tm'),

    ('espeon', 'confusion', 1, 'level_up'),
    ('espeon', 'psybeam', 20, 'level_up'),
    ('espeon', 'psychic', 40, 'level_up'),
    ('espeon', 'shadow ball', 1, 'tm'),

    ('umbreon', 'bite', 1, 'level_up'),
    ('umbreon', 'pursuit', 20, 'level_up'),
    ('umbreon', 'crunch', 40, 'level_up'),
    ('umbreon', 'toxic', 1, 'tm'),

    ('leafeon', 'razor leaf', 1, 'level_up'),
    ('leafeon', 'leaf blade', 25, 'level_up'),
    ('leafeon', 'energy ball', 1, 'tm'),
    ('leafeon', 'swords dance', 1, 'tm'),

    ('glaceon', 'ice shard', 1, 'level_up'),
    ('glaceon', 'ice beam', 25, 'level_up'),
    ('glaceon', 'blizzard', 45, 'level_up'),
    ('glaceon', 'shadow ball', 1, 'tm'),

    ('sylveon', 'fairy wind', 1, 'level_up'),
    ('sylveon', 'disarming voice', 15, 'level_up'),
    ('sylveon', 'moonblast', 40, 'level_up'),
    ('sylveon', 'shadow ball', 1, 'tm'),

    -- PIDGEY LINE
    ('pidgey', 'tackle', 1, 'level_up'),
    ('pidgey', 'gust', 9, 'level_up'),
    ('pidgey', 'wing attack', 18, 'level_up'),
    ('pidgeotto', 'gust', 1, 'level_up'),
    ('pidgeotto', 'wing attack', 20, 'level_up'),
    ('pidgeotto', 'air slash', 35, 'level_up'),
    ('pidgeot', 'wing attack', 1, 'level_up'),
    ('pidgeot', 'air slash', 35, 'level_up'),
    ('pidgeot', 'brave bird', 50, 'level_up'),

    -- GASTLY LINE
    ('gastly', 'lick', 1, 'level_up'),
    ('gastly', 'confusion', 10, 'level_up'),
    ('gastly', 'shadow ball', 25, 'level_up'),
    ('gastly', 'sludge bomb', 1, 'tm'),
    ('haunter', 'lick', 1, 'level_up'),
    ('haunter', 'shadow ball', 25, 'level_up'),
    ('haunter', 'dark pulse', 1, 'tm'),
    ('gengar', 'shadow ball', 1, 'level_up'),
    ('gengar', 'sludge bomb', 35, 'level_up'),
    ('gengar', 'dark pulse', 1, 'tm'),
    ('gengar', 'psychic', 1, 'tm'),

    -- ONIX LINE
    ('onix', 'rock throw', 1, 'level_up'),
    ('onix', 'rock tomb', 15, 'level_up'),
    ('onix', 'earthquake', 1, 'tm'),
    ('steelix', 'rock throw', 1, 'level_up'),
    ('steelix', 'iron head', 25, 'level_up'),
    ('steelix', 'earthquake', 1, 'tm'),
    ('steelix', 'crunch', 1, 'tm'),

    -- DRATINI LINE
    ('dratini', 'dragon breath', 1, 'level_up'),
    ('dratini', 'aqua jet', 15, 'level_up'),
    ('dratini', 'dragon pulse', 1, 'tm'),
    ('dragonair', 'dragon breath', 1, 'level_up'),
    ('dragonair', 'dragon pulse', 30, 'level_up'),
    ('dragonair', 'surf', 1, 'tm'),
    ('dragonite', 'dragon claw', 1, 'level_up'),
    ('dragonite', 'outrage', 45, 'level_up'),
    ('dragonite', 'earthquake', 1, 'tm'),
    ('dragonite', 'fire blast', 1, 'tm'),
    ('dragonite', 'ice beam', 1, 'tm'),

    -- GROOKEY LINE
    ('grookey', 'scratch', 1, 'level_up'),
    ('grookey', 'vine whip', 8, 'level_up'),
    ('grookey', 'razor leaf', 16, 'level_up'),
    ('thwackey', 'vine whip', 1, 'level_up'),
    ('thwackey', 'razor leaf', 20, 'level_up'),
    ('thwackey', 'drum-beating', 35, 'level_up'),
    ('rillaboom', 'razor leaf', 1, 'level_up'),
    ('rillaboom', 'leaf blade', 35, 'level_up'),
    ('rillaboom', 'earthquake', 1, 'tm'),
    ('rillaboom', 'brick break', 1, 'tm'),

    -- SCORBUNNY LINE
    ('scorbunny', 'scratch', 1, 'level_up'),
    ('scorbunny', 'ember', 8, 'level_up'),
    ('scorbunny', 'quick attack', 15, 'level_up'),
    ('raboot', 'ember', 1, 'level_up'),
    ('raboot', 'flame wheel', 20, 'level_up'),
    ('raboot', 'flamethrower', 35, 'level_up'),
    ('cinderace', 'flamethrower', 1, 'level_up'),
    ('cinderace', 'flare blitz', 45, 'level_up'),
    ('cinderace', 'high jump kick', 1, 'tm'),

    -- FROAKIE LINE
    ('froakie', 'pound', 1, 'level_up'),
    ('froakie', 'water gun', 8, 'level_up'),
    ('froakie', 'aqua jet', 15, 'level_up'),
    ('frogadier', 'water gun', 1, 'level_up'),
    ('frogadier', 'waterfall', 25, 'level_up'),
    ('frogadier', 'surf', 1, 'tm'),
    ('greninja', 'waterfall', 1, 'level_up'),
    ('greninja', 'hydro pump', 40, 'level_up'),
    ('greninja', 'dark pulse', 1, 'tm'),
    ('greninja', 'ice beam', 1, 'tm'),

    -- CHIMCHAR LINE
    ('chimchar', 'scratch', 1, 'level_up'),
    ('chimchar', 'ember', 7, 'level_up'),
    ('chimchar', 'flame wheel', 15, 'level_up'),
    ('monferno', 'flame wheel', 1, 'level_up'),
    ('monferno', 'close combat', 35, 'level_up'),
    ('monferno', 'brick break', 1, 'tm'),
    ('infernape', 'flamethrower', 1, 'level_up'),
    ('infernape', 'close combat', 40, 'level_up'),
    ('infernape', 'earthquake', 1, 'tm'),
    ('infernape', 'stone edge', 1, 'tm'),

    -- TREECKO LINE
    ('treecko', 'scratch', 1, 'level_up'),
    ('treecko', 'absorb', 7, 'level_up'),
    ('treecko', 'razor leaf', 16, 'level_up'),
    ('grovyle', 'razor leaf', 1, 'level_up'),
    ('grovyle', 'leaf blade', 30, 'level_up'),
    ('grovyle', 'x-scissor', 1, 'tm'),
    ('sceptile', 'leaf blade', 1, 'level_up'),
    ('sceptile', 'energy ball', 40, 'level_up'),
    ('sceptile', 'x-scissor', 1, 'tm'),
    ('sceptile', 'earthquake', 1, 'tm'),

    -- CYNDAQUIL LINE
    ('cyndaquil', 'tackle', 1, 'level_up'),
    ('cyndaquil', 'ember', 7, 'level_up'),
    ('cyndaquil', 'flame wheel', 16, 'level_up'),
    ('quilava', 'ember', 1, 'level_up'),
    ('quilava', 'flame wheel', 20, 'level_up'),
    ('quilava', 'flamethrower', 35, 'level_up'),
    ('typhlosion', 'flamethrower', 1, 'level_up'),
    ('typhlosion', 'fire blast', 40, 'level_up'),
    ('typhlosion', 'earthquake', 1, 'tm'),

    -- CHIKORITA LINE
    ('chikorita', 'tackle', 1, 'level_up'),
    ('chikorita', 'razor leaf', 10, 'level_up'),
    ('chikorita', 'magical leaf', 20, 'level_up'),
    ('bayleef', 'razor leaf', 1, 'level_up'),
    ('bayleef', 'energy ball', 30, 'level_up'),
    ('meganium', 'energy ball', 1, 'level_up'),
    ('meganium', 'solar beam', 45, 'level_up'),
    ('meganium', 'earthquake', 1, 'tm'),

    -- TOTODILE LINE
    ('totodile', 'scratch', 1, 'level_up'),
    ('totodile', 'water gun', 8, 'level_up'),
    ('totodile', 'waterfall', 20, 'level_up'),
    ('croconaw', 'water gun', 1, 'level_up'),
    ('croconaw', 'waterfall', 25, 'level_up'),
    ('feraligatr', 'waterfall', 1, 'level_up'),
    ('feraligatr', 'hydro pump', 45, 'level_up'),
    ('feraligatr', 'ice punch', 1, 'tm'),
    ('feraligatr', 'crunch', 1, 'tm'),

    -- MUNCHLAX / SNORLAX
    ('munchlax', 'tackle', 1, 'level_up'),
    ('munchlax', 'bite', 15, 'level_up'),
    ('munchlax', 'body slam', 25, 'level_up'),
    ('munchlax', 'earthquake', 1, 'tm'),
    ('snorlax', 'body slam', 1, 'level_up'),
    ('snorlax', 'crunch', 30, 'level_up'),
    ('snorlax', 'hyper beam', 45, 'level_up'),
    ('snorlax', 'earthquake', 1, 'tm'),

    -- ABRA LINE
    ('abra', 'confusion', 1, 'level_up'),
    ('abra', 'psybeam', 15, 'level_up'),
    ('abra', 'shadow ball', 1, 'tm'),
    ('kadabra', 'confusion', 1, 'level_up'),
    ('kadabra', 'psychic', 30, 'level_up'),
    ('kadabra', 'shadow ball', 1, 'tm'),
    ('alakazam', 'psychic', 1, 'level_up'),
    ('alakazam', 'psyshock', 40, 'level_up'),
    ('alakazam', 'shadow ball', 1, 'tm'),
    ('alakazam', 'energy ball', 1, 'tm'),

    -- RIOLU / LUCARIO
    ('riolu', 'quick attack', 1, 'level_up'),
    ('riolu', 'mach punch', 15, 'level_up'),
    ('riolu', 'brick break', 1, 'tm'),
    ('lucario', 'aura sphere', 1, 'level_up'),
    ('lucario', 'close combat', 40, 'level_up'),
    ('lucario', 'flash cannon', 1, 'tm'),
    ('lucario', 'shadow ball', 1, 'tm'),
    ('lucario', 'extreme speed', 1, 'tm'),

    -- GOOMY LINE
    ('goomy', 'tackle', 1, 'level_up'),
    ('goomy', 'dragon breath', 15, 'level_up'),
    ('goomy', 'dragon pulse', 1, 'tm'),
    ('sliggoo', 'dragon breath', 1, 'level_up'),
    ('sliggoo', 'dragon pulse', 30, 'level_up'),
    ('sliggoo', 'ice beam', 1, 'tm'),
    ('goodra', 'dragon pulse', 1, 'level_up'),
    ('goodra', 'outrage', 45, 'level_up'),
    ('goodra', 'ice beam', 1, 'tm'),
    ('goodra', 'sludge bomb', 1, 'tm'),

    -- SOBBLE LINE
    ('sobble', 'water gun', 1, 'level_up'),
    ('sobble', 'aqua jet', 15, 'level_up'),
    ('sobble', 'ice beam', 1, 'tm'),
    ('drizzile', 'water gun', 1, 'level_up'),
    ('drizzile', 'surf', 30, 'level_up'),
    ('drizzile', 'dark pulse', 1, 'tm'),
    ('inteleon', 'surf', 1, 'level_up'),
    ('inteleon', 'hydro pump', 45, 'level_up'),
    ('inteleon', 'ice beam', 1, 'tm'),
    ('inteleon', 'dark pulse', 1, 'tm')

) AS s(pokemon_name, attack_name, unlock_level, learn_method)

JOIN public.pokemon p
    ON LOWER(p.name) = s.pokemon_name

JOIN public.attacks a
    ON LOWER(a.name) = s.attack_name

ON CONFLICT (pokemon_id, attack_id)
DO UPDATE SET
    unlock_level = EXCLUDED.unlock_level,
    learn_method = EXCLUDED.learn_method;