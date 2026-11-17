INSERT INTO public.attacks
    (name, type_id, damage, category, accuracy, pp, effect, description)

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

    -- NORMAL
    ('tackle', 'normal', 40, 'physical', 100, 35, NULL, 'A physical attack using the whole body.'),
    ('scratch', 'normal', 40, 'physical', 100, 35, NULL, 'Scratches the opponent.'),
    ('quick attack', 'normal', 40, 'physical', 100, 30, 'priority:1', 'A fast attack that usually strikes first.'),
    ('body slam', 'normal', 85, 'physical', 100, 15, 'paralyze:30', 'May paralyze the opponent.'),
    ('hyper beam', 'normal', 150, 'special', 90, 5, 'recharge:1', 'A powerful beam requiring a recharge turn.'),
    ('swift', 'normal', 60, 'special', 100, 20, NULL, 'An attack that never misses under normal conditions.'),
    ('extreme speed', 'normal', 80, 'physical', 100, 5, 'priority:2', 'An extremely fast attack.'),
    ('protect', 'normal', 0, 'status', 100, 10, 'protect:1', 'Protects the user from attacks for one turn.'),
    ('swords dance', 'normal', 0, 'status', 100, 20, 'raise_attack:2', 'Sharply raises the users attack.'),

    -- FIRE
    ('ember', 'fire', 40, 'special', 100, 25, 'burn:10', 'May burn the opponent.'),
    ('fire fang', 'fire', 65, 'physical', 95, 15, 'burn:10', 'May burn or flinch the opponent.'),
    ('flame wheel', 'fire', 60, 'physical', 100, 25, 'burn:10', 'A fiery physical attack.'),
    ('flamethrower', 'fire', 90, 'special', 100, 15, 'burn:10', 'May burn the opponent.'),
    ('fire blast', 'fire', 110, 'special', 85, 5, 'burn:10', 'A powerful blast of fire.'),
    ('flare blitz', 'fire', 120, 'physical', 100, 15, 'burn:10;recoil:33', 'A powerful charge that damages the user too.'),
    ('heat wave', 'fire', 95, 'special', 90, 10, 'burn:10', 'Attacks with a wave of intense heat.'),

    -- WATER
    ('water gun', 'water', 40, 'special', 100, 25, NULL, 'Shoots water at the opponent.'),
    ('bubble beam', 'water', 65, 'special', 100, 20, 'lower_speed:10', 'May lower the opponents speed.'),
    ('aqua jet', 'water', 40, 'physical', 100, 20, 'priority:1', 'A fast water-based attack.'),
    ('waterfall', 'water', 80, 'physical', 100, 15, 'flinch:20', 'May cause the opponent to flinch.'),
    ('surf', 'water', 90, 'special', 100, 15, NULL, 'Attacks with a huge wave of water.'),
    ('hydro pump', 'water', 110, 'special', 80, 5, NULL, 'Blasts the opponent with water.'),
    ('ice beam', 'ice', 90, 'special', 100, 10, 'freeze:10', 'May freeze the opponent.'),

    -- ELECTRIC
    ('thunder shock', 'electric', 40, 'special', 100, 30, 'paralyze:10', 'May paralyze the opponent.'),
    ('spark', 'electric', 65, 'physical', 100, 20, 'paralyze:30', 'An electric physical attack.'),
    ('thunder punch', 'electric', 75, 'physical', 100, 15, 'paralyze:10', 'A punch charged with electricity.'),
    ('thunderbolt', 'electric', 90, 'special', 100, 15, 'paralyze:10', 'May paralyze the opponent.'),
    ('thunder', 'electric', 110, 'special', 70, 10, 'paralyze:30', 'A powerful lightning strike.'),
    ('volt switch', 'electric', 70, 'special', 100, 20, 'switch_out:1', 'Attacks and switches the user out.'),

    -- GRASS
    ('vine whip', 'grass', 45, 'physical', 100, 25, NULL, 'Strikes the opponent with vines.'),
    ('razor leaf', 'grass', 55, 'physical', 95, 25, 'high_critical:1', 'Sharp leaves attack the opponent.'),
    ('magical leaf', 'grass', 60, 'special', 100, 20, NULL, 'Attacks with magical leaves that do not miss under normal conditions.'),
    ('energy ball', 'grass', 90, 'special', 100, 10, 'lower_spdef:10', 'May lower special defense.'),
    ('solar beam', 'grass', 120, 'special', 100, 10, 'charge:1', 'Charges before releasing a powerful beam.'),
    ('leaf blade', 'grass', 90, 'physical', 100, 15, 'high_critical:1', 'A sharp leaf attack with a high critical-hit ratio.'),
    ('sleep powder', 'grass', 0, 'status', 75, 15, 'sleep:1', 'Puts the opponent to sleep.'),

    -- ICE
    ('ice shard', 'ice', 40, 'physical', 100, 30, 'priority:1', 'A quick attack using a shard of ice.'),
    ('icy wind', 'ice', 55, 'special', 95, 15, 'lower_speed:100', 'Lowers the opponents speed.'),
    ('ice punch', 'ice', 75, 'physical', 100, 15, 'freeze:10', 'May freeze the opponent.'),
    ('blizzard', 'ice', 110, 'special', 70, 5, 'freeze:10', 'A powerful snowstorm attack.'),

    -- FIGHTING
    ('mach punch', 'fighting', 40, 'physical', 100, 30, 'priority:1', 'A quick punching attack.'),
    ('brick break', 'fighting', 75, 'physical', 100, 15, 'break_screens:1', 'Breaks protective barriers before dealing damage.'),
    ('aura sphere', 'fighting', 80, 'special', 100, 20, NULL, 'An attack using aura energy.'),
    ('close combat', 'fighting', 120, 'physical', 100, 5, 'lower_defenses:1', 'A powerful attack that lowers the users defenses.'),
    ('drain punch', 'fighting', 75, 'physical', 100, 10, 'drain:50', 'Restores HP based on damage dealt.'),

    -- POISON
    ('poison sting', 'poison', 15, 'physical', 100, 35, 'poison:30', 'May poison the opponent.'),
    ('poison jab', 'poison', 80, 'physical', 100, 20, 'poison:30', 'May poison the opponent.'),
    ('sludge bomb', 'poison', 90, 'special', 100, 10, 'poison:30', 'May poison the opponent.'),
    ('toxic', 'poison', 0, 'status', 90, 10, 'badly_poison:1', 'Badly poisons the opponent.'),

    -- GROUND
    ('mud slap', 'ground', 20, 'special', 100, 10, 'lower_accuracy:100', 'Lowers the opponents accuracy.'),
    ('bulldoze', 'ground', 60, 'physical', 100, 20, 'lower_speed:100', 'Lowers the opponents speed.'),
    ('dig', 'ground', 80, 'physical', 100, 10, 'charge:1', 'Digs underground before attacking.'),
    ('earthquake', 'ground', 100, 'physical', 100, 10, NULL, 'A powerful ground-shaking attack.'),

    -- FLYING
    ('gust', 'flying', 40, 'special', 100, 35, NULL, 'Attacks with a gust of wind.'),
    ('wing attack', 'flying', 60, 'physical', 100, 35, NULL, 'Strikes the opponent with wings.'),
    ('aerial ace', 'flying', 60, 'physical', 100, 20, NULL, 'A swift attack that normally does not miss.'),
    ('air slash', 'flying', 75, 'special', 95, 15, 'flinch:30', 'May cause the opponent to flinch.'),
    ('brave bird', 'flying', 120, 'physical', 100, 15, 'recoil:33', 'A powerful attack that damages the user too.'),

    -- PSYCHIC
    ('confusion', 'psychic', 50, 'special', 100, 25, 'confuse:10', 'May confuse the opponent.'),
    ('psybeam', 'psychic', 65, 'special', 100, 20, 'confuse:10', 'May confuse the opponent.'),
    ('psychic', 'psychic', 90, 'special', 100, 10, 'lower_spdef:10', 'May lower special defense.'),
    ('psyshock', 'psychic', 80, 'special', 100, 10, NULL, 'Deals damage using the opponents physical defense.'),
    ('calm mind', 'psychic', 0, 'status', 100, 20, 'raise_spatk_spdef:1', 'Raises special attack and special defense.'),

    -- BUG
    ('bug bite', 'bug', 60, 'physical', 100, 20, NULL, 'Bites the opponent.'),
    ('fury cutter', 'bug', 40, 'physical', 95, 20, 'consecutive_power:1', 'Power increases when used consecutively.'),
    ('x-scissor', 'bug', 80, 'physical', 100, 15, NULL, 'Slashes the opponent with sharp claws.'),
    ('bug buzz', 'bug', 90, 'special', 100, 10, 'lower_spdef:10', 'May lower special defense.'),

    -- ROCK
    ('rock throw', 'rock', 50, 'physical', 90, 15, NULL, 'Throws rocks at the opponent.'),
    ('rock tomb', 'rock', 60, 'physical', 95, 15, 'lower_speed:100', 'Lowers the opponents speed.'),
    ('rock slide', 'rock', 75, 'physical', 90, 10, 'flinch:30', 'May cause the opponent to flinch.'),
    ('stone edge', 'rock', 100, 'physical', 80, 5, 'high_critical:1', 'A powerful rock attack with a high critical-hit ratio.'),

    -- GHOST
    ('lick', 'ghost', 30, 'physical', 100, 30, 'paralyze:30', 'May paralyze the opponent.'),
    ('shadow sneak', 'ghost', 40, 'physical', 100, 30, 'priority:1', 'Attacks from the shadows with priority.'),
    ('shadow claw', 'ghost', 70, 'physical', 100, 15, 'high_critical:1', 'A sharp claw attack with a high critical-hit ratio.'),
    ('shadow ball', 'ghost', 80, 'special', 100, 15, 'lower_spdef:20', 'May lower special defense.'),

    -- DRAGON
    ('dragon breath', 'dragon', 60, 'special', 100, 20, 'paralyze:30', 'May paralyze the opponent.'),
    ('dragon claw', 'dragon', 80, 'physical', 100, 15, NULL, 'Slashes the opponent with dragon claws.'),
    ('dragon pulse', 'dragon', 85, 'special', 100, 10, NULL, 'Attacks with a shockwave of dragon energy.'),
    ('outrage', 'dragon', 120, 'physical', 100, 10, 'confuse_after:1', 'A powerful attack that confuses the user afterwards.'),

    -- DARK
    ('bite', 'dark', 60, 'physical', 100, 25, 'flinch:30', 'May cause the opponent to flinch.'),
    ('pursuit', 'dark', 40, 'physical', 100, 20, NULL, 'A dark physical attack.'),
    ('crunch', 'dark', 80, 'physical', 100, 15, 'lower_defense:20', 'May lower the opponents defense.'),
    ('dark pulse', 'dark', 80, 'special', 100, 15, 'flinch:20', 'May cause the opponent to flinch.'),
    ('sucker punch', 'dark', 70, 'physical', 100, 5, 'priority:1', 'Strikes first if the opponent is preparing an attack.'),

    -- STEEL
    ('metal claw', 'steel', 50, 'physical', 95, 35, 'raise_attack:10', 'May raise the users attack.'),
    ('bullet punch', 'steel', 40, 'physical', 100, 30, 'priority:1', 'A quick steel punch.'),
    ('iron head', 'steel', 80, 'physical', 100, 15, 'flinch:30', 'May cause the opponent to flinch.'),
    ('flash cannon', 'steel', 80, 'special', 100, 10, 'lower_spdef:10', 'May lower special defense.'),

    -- FAIRY
    ('fairy wind', 'fairy', 40, 'special', 100, 30, NULL, 'Attacks with a fairy-like gust of wind.'),
    ('disarming voice', 'fairy', 40, 'special', 100, 15, NULL, 'A charming voice attack that normally does not miss.'),
    ('draining kiss', 'fairy', 50, 'special', 100, 10, 'drain:75', 'Restores HP based on damage dealt.'),
    ('dazzling gleam', 'fairy', 80, 'special', 100, 10, NULL, 'Attacks with a powerful flash of light.'),
    ('moonblast', 'fairy', 95, 'special', 100, 15, 'lower_spatk:30', 'May lower the opponents special attack.')

) AS m(name, type_name, damage, category, accuracy, pp, effect, description)

JOIN public.pokemon_types t
    ON LOWER(t.name) = m.type_name

ON CONFLICT (name)
DO UPDATE SET
    type_id = EXCLUDED.type_id,
    damage = EXCLUDED.damage,
    category = EXCLUDED.category,
    accuracy = EXCLUDED.accuracy,
    pp = EXCLUDED.pp,
    effect = EXCLUDED.effect,
    description = EXCLUDED.description;