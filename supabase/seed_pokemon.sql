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
    s.isstarter,
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'
        || s.pokedex_id || '.png'
FROM (
    VALUES
    -- Charmander evolution line
    (4,'charmander',39,52,43,60,50,65,'fire',NULL,true),
    (5,'charmeleon',58,64,58,80,65,80,'fire',NULL,false),
    (6,'charizard',78,84,78,109,85,100,'fire','flying',false),

    -- Bulbasaur evolution line
    (1,'bulbasaur',45,49,49,65,65,45,'grass','poison',true),
    (2,'ivysaur',60,62,63,80,80,60,'grass','poison',false),
    (3,'venusaur',80,82,83,100,100,80,'grass','poison',false),

    -- Squirtle evolution line
    (7,'squirtle',44,48,65,50,64,43,'water',NULL,true),
    (8,'wartortle',59,63,80,65,80,58,'water',NULL,false),
    (9,'blastoise',79,83,100,85,105,78,'water',NULL,false),

    -- Pichu evolution line
    (172,'pichu',20,40,15,35,35,60,'electric',NULL,false),
    (25,'pikachu',35,55,40,50,50,90,'electric',NULL,false),
    (26,'raichu',60,90,55,90,80,110,'electric',NULL,false),

    -- Psyduck evolution line
    (54,'psyduck',50,52,48,65,50,55,'water',NULL,false),
    (55,'golduck',80,82,78,95,80,85,'water',NULL,false),

    -- Eevee and evolutions
    (133,'eevee',55,55,50,45,65,55,'normal',NULL,false),
    (134,'vaporeon',130,65,60,110,95,65,'water',NULL,false),
    (135,'jolteon',65,65,60,110,95,130,'electric',NULL,false),
    (136,'flareon',65,130,60,95,110,65,'fire',NULL,false),
    (196,'espeon',65,65,60,130,95,110,'psychic',NULL,false),
    (197,'umbreon',95,65,110,60,130,65,'dark',NULL,false),
    (470,'leafeon',65,110,130,60,65,95,'grass',NULL,false),
    (471,'glaceon',65,60,110,130,95,65,'ice',NULL,false),
    (700,'sylveon',95,65,65,110,130,60,'fairy',NULL,false),

    -- Pidgey evolution line
    (16,'pidgey',40,45,40,35,35,56,'normal','flying',false),
    (17,'pidgeotto',63,60,55,50,50,71,'normal','flying',false),
    (18,'pidgeot',83,80,75,70,70,101,'normal','flying',false),

    -- Gastly evolution line
    (92,'gastly',30,35,30,100,35,80,'ghost','poison',false),
    (93,'haunter',45,50,45,115,55,95,'ghost','poison',false),
    (94,'gengar',60,65,60,130,75,110,'ghost','poison',false),

    -- Onix evolution line
    (95,'onix',35,45,160,30,45,70,'rock','ground',false),
    (208,'steelix',75,85,200,55,65,30,'steel','ground',false),

    -- Dratini evolution line
    (147,'dratini',41,64,45,50,50,50,'dragon',NULL,false),
    (148,'dragonair',61,84,65,70,70,70,'dragon',NULL,false),
    (149,'dragonite',91,134,95,100,100,80,'dragon','flying',false),

    -- Grookey evolution line
    (810,'grookey',50,65,50,40,40,65,'grass',NULL,true),
    (811,'thwackey',70,85,70,55,60,80,'grass',NULL,false),
    (812,'rillaboom',100,125,90,60,70,85,'grass',NULL,false),

    -- Scorbunny evolution line
    (813,'scorbunny',50,71,40,40,40,69,'fire',NULL,true),
    (814,'raboot',65,86,60,55,60,94,'fire',NULL,false),
    (815,'cinderace',80,116,75,65,75,119,'fire',NULL,false),

    -- Froakie evolution line
    (656,'froakie',41,56,40,62,44,71,'water',NULL,true),
    (657,'frogadier',54,63,52,83,56,97,'water',NULL,false),
    (658,'greninja',72,95,67,103,71,122,'water','dark',false),

    -- Chimchar evolution line
    (390,'chimchar',44,58,44,58,44,61,'fire',NULL,true),
    (391,'monferno',64,78,52,78,52,81,'fire','fighting',false),
    (392,'infernape',76,104,71,104,71,108,'fire','fighting',false),

    -- Treecko evolution line
    (252,'treecko',40,45,35,65,55,70,'grass',NULL,true),
    (253,'grovyle',50,65,45,85,65,95,'grass',NULL,false),
    (254,'sceptile',70,85,65,105,85,120,'grass',NULL,false),

    -- Cyndaquil evolution line
    (155,'cyndaquil',39,52,43,60,50,65,'fire',NULL,true),
    (156,'quilava',58,64,58,80,65,80,'fire',NULL,false),
    (157,'typhlosion',78,84,78,109,85,100,'fire',NULL,false),

    -- Chikorita evolution line
    (152,'chikorita',45,49,65,49,65,45,'grass',NULL,true),
    (153,'bayleef',60,62,80,63,80,60,'grass',NULL,false),
    (154,'meganium',80,82,100,83,100,80,'grass',NULL,false),

    -- Totodile evolution line
    (158,'totodile',50,65,64,44,48,43,'water',NULL,true),
    (159,'croconaw',65,80,80,59,63,58,'water',NULL,false),
    (160,'feraligatr',85,105,100,79,83,78,'water',NULL,false),

    -- Munchlax and Snorlax
    (446,'munchlax',135,85,40,40,85,5,'normal',NULL,false),
    (143,'snorlax',160,110,65,65,110,30,'normal',NULL,false),

    -- Abra evolution line
    (63,'abra',25,20,15,105,55,90,'psychic',NULL,false),
    (64,'kadabra',40,35,30,120,70,105,'psychic',NULL,false),
    (65,'alakazam',55,50,45,135,95,120,'psychic',NULL,false),

    -- Riolu evolution line
    (447,'riolu',40,70,40,35,40,60,'fighting',NULL,false),
    (448,'lucario',70,110,70,115,70,90,'fighting','steel',false),

    -- Goomy evolution line
    (704,'goomy',45,50,35,55,75,40,'dragon',NULL,false),
    (705,'sliggoo',68,75,53,83,113,60,'dragon',NULL,false),
    (706,'goodra',90,100,70,110,150,80,'dragon',NULL,false)

) AS s(
    pokedex_id,
    name,
    hp,
    attack,
    defense,
    special_attack,
    special_defense,
    speed,
    type1,
    type2,
    isstarter
)
JOIN public.pokemon_types t1
    ON LOWER(t1.name) = s.type1
LEFT JOIN public.pokemon_types t2
    ON LOWER(t2.name) = s.type2

ON CONFLICT (name)
DO UPDATE SET
    hp = EXCLUDED.hp,
    attack = EXCLUDED.attack,
    defense = EXCLUDED.defense,
    special_attack = EXCLUDED.special_attack,
    special_defense = EXCLUDED.special_defense,
    speed = EXCLUDED.speed,
    type1_id = EXCLUDED.type1_id,
    type2_id = EXCLUDED.type2_id,
    isstarter = EXCLUDED.isstarter,
    sprite_url = EXCLUDED.sprite_url;