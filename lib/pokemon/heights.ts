// Generated Pokemon heights & physical data module from official Pokedex/PokeAPI stats
export interface PokemonPhysicalData {
  height: number; // meters
  weight: number; // kg
}

export const POKEMON_PHYSICAL_DATA: Record<number, PokemonPhysicalData> = {
  1: { height: 0.7, weight: 6.9 }, // bulbasaur
  2: { height: 1, weight: 13 }, // ivysaur
  3: { height: 2, weight: 100 }, // venusaur
  4: { height: 0.6, weight: 8.5 }, // charmander
  5: { height: 1.1, weight: 19 }, // charmeleon
  6: { height: 1.7, weight: 90.5 }, // charizard
  7: { height: 0.5, weight: 9 }, // squirtle
  8: { height: 1, weight: 22.5 }, // wartortle
  9: { height: 1.6, weight: 85.5 }, // blastoise
  10: { height: 0.3, weight: 2.9 }, // caterpie
  11: { height: 0.7, weight: 9.9 }, // metapod
  12: { height: 1.1, weight: 32 }, // butterfree
  13: { height: 0.3, weight: 3.2 }, // weedle
  14: { height: 0.6, weight: 10 }, // kakuna
  15: { height: 1, weight: 29.5 }, // beedrill
  16: { height: 0.3, weight: 1.8 }, // pidgey
  17: { height: 1.1, weight: 30 }, // pidgeotto
  18: { height: 1.5, weight: 39.5 }, // pidgeot
  19: { height: 0.3, weight: 3.5 }, // rattata
  20: { height: 0.7, weight: 18.5 }, // raticate
  21: { height: 0.3, weight: 2 }, // spearow
  22: { height: 1.2, weight: 38 }, // fearow
  23: { height: 2, weight: 6.9 }, // ekans
  24: { height: 3.5, weight: 65 }, // arbok
  25: { height: 0.4, weight: 6 }, // pikachu
  26: { height: 0.8, weight: 30 }, // raichu
  27: { height: 0.6, weight: 12 }, // sandshrew
  28: { height: 1, weight: 29.5 }, // sandslash
  29: { height: 0.4, weight: 7 }, // nidoran
  30: { height: 0.8, weight: 20 }, // nidorina
  31: { height: 1.3, weight: 60 }, // nidoqueen
  35: { height: 0.6, weight: 7.5 }, // clefairy
  36: { height: 1.3, weight: 40 }, // clefable
  37: { height: 0.6, weight: 9.9 }, // vulpix
  38: { height: 1.1, weight: 19.9 }, // ninetales
  39: { height: 0.5, weight: 5.5 }, // jigglypuff
  40: { height: 1, weight: 12 }, // wigglytuff
  41: { height: 0.8, weight: 7.5 }, // zubat
  42: { height: 1.6, weight: 55 }, // golbat
  43: { height: 0.5, weight: 5.4 }, // oddish
  44: { height: 0.8, weight: 8.6 }, // gloom
  45: { height: 1.2, weight: 18.6 }, // vileplume
  54: { height: 0.8, weight: 19.6 }, // psyduck
  55: { height: 1.7, weight: 76.6 }, // golduck
  56: { height: 0.5, weight: 28 }, // mankey
  57: { height: 1, weight: 32 }, // primeape
  58: { height: 0.7, weight: 19 }, // growlithe
  59: { height: 1.9, weight: 155 }, // arcanine
  60: { height: 0.6, weight: 12.4 }, // poliwag
  61: { height: 1, weight: 20 }, // poliwhirl
  62: { height: 1.3, weight: 54 }, // poliwrath
  63: { height: 0.9, weight: 19.5 }, // abra
  64: { height: 1.3, weight: 56.5 }, // kadabra
  65: { height: 1.5, weight: 48 }, // alakazam
  66: { height: 0.8, weight: 19.5 }, // machop
  67: { height: 1.5, weight: 70.5 }, // machoke
  68: { height: 1.6, weight: 130 }, // machamp
  92: { height: 1.3, weight: 0.1 }, // gastly
  93: { height: 1.6, weight: 0.1 }, // haunter
  94: { height: 1.5, weight: 40.5 }, // gengar
  95: { height: 8.8, weight: 210 }, // onix
  96: { height: 1, weight: 32.4 }, // drowzee
  97: { height: 1.6, weight: 75.6 }, // hypno
  98: { height: 0.4, weight: 6.5 }, // krabby
  99: { height: 1.3, weight: 60 }, // kingler
  100: { height: 0.5, weight: 10.4 }, // voltorb
  101: { height: 1.2, weight: 66.6 }, // electrode
  102: { height: 0.4, weight: 2.5 }, // exeggcute
  103: { height: 2, weight: 120 }, // exeggutor
  104: { height: 0.4, weight: 6.5 }, // cubone
  105: { height: 1, weight: 45 }, // marowak
  106: { height: 1.5, weight: 49.8 }, // hitmonlee
  107: { height: 1.4, weight: 50.2 }, // hitmonchan
  108: { height: 1.2, weight: 65.5 }, // lickitung
  109: { height: 0.6, weight: 1 }, // koffing
  110: { height: 1.2, weight: 9.5 }, // weezing
  111: { height: 1, weight: 115 }, // rhyhorn
  112: { height: 1.9, weight: 120 }, // rhydon
  113: { height: 1.1, weight: 34.6 }, // chansey
  114: { height: 1, weight: 35 }, // tangela
  115: { height: 2.2, weight: 80 }, // kangaskhan
  116: { height: 0.4, weight: 8 }, // horsea
  117: { height: 1.2, weight: 25 }, // seadra
  118: { height: 0.6, weight: 15 }, // goldeen
  119: { height: 1.3, weight: 39 }, // seaking
  120: { height: 0.8, weight: 34.5 }, // staryu
  121: { height: 1.1, weight: 80 }, // starmie
  123: { height: 1.5, weight: 56 }, // scyther
  124: { height: 1.4, weight: 40.6 }, // jynx
  125: { height: 1.1, weight: 30 }, // electabuzz
  126: { height: 1.3, weight: 44.5 }, // magmar
  127: { height: 1.5, weight: 55 }, // pinsir
  128: { height: 1.4, weight: 88.4 }, // tauros
  129: { height: 0.9, weight: 10 }, // magikarp
  130: { height: 6.5, weight: 235 }, // gyarados
  131: { height: 2.5, weight: 220 }, // lapras
  132: { height: 0.3, weight: 4 }, // ditto
  133: { height: 0.3, weight: 6.5 }, // eevee
  134: { height: 1, weight: 29 }, // vaporeon
  135: { height: 0.8, weight: 24.5 }, // jolteon
  136: { height: 0.9, weight: 25 }, // flareon
  137: { height: 0.8, weight: 36.5 }, // porygon
  138: { height: 0.4, weight: 7.5 }, // omanyte
  139: { height: 1, weight: 35 }, // omastar
  140: { height: 0.5, weight: 11.5 }, // kabuto
  141: { height: 1.3, weight: 40.5 }, // kabutops
  142: { height: 1.8, weight: 59 }, // aerodactyl
  143: { height: 2.1, weight: 460 }, // snorlax
  144: { height: 1.7, weight: 55.4 }, // articuno
  145: { height: 1.6, weight: 52.6 }, // zapdos
  146: { height: 2, weight: 60 }, // moltres
  147: { height: 1.8, weight: 3.3 }, // dratini
  148: { height: 4, weight: 16.5 }, // dragonair
  149: { height: 2.2, weight: 210 }, // dragonite
  150: { height: 2, weight: 122 }, // mewtwo
  151: { height: 0.4, weight: 4 }, // mew
  152: { height: 0.9, weight: 6.4 }, // chikorita
  153: { height: 1.2, weight: 15.8 }, // bayleef
  154: { height: 1.8, weight: 100.5 }, // meganium
  155: { height: 0.5, weight: 7.9 }, // cyndaquil
  156: { height: 0.9, weight: 19 }, // quilava
  157: { height: 1.7, weight: 79.5 }, // typhlosion
  158: { height: 0.6, weight: 9.5 }, // totodile
  159: { height: 1.1, weight: 25 }, // croconaw
  160: { height: 2.3, weight: 88.8 }, // feraligatr
  172: { height: 0.3, weight: 2 }, // pichu
  196: { height: 0.9, weight: 26.5 }, // espeon
  197: { height: 1, weight: 27 }, // umbreon
  208: { height: 9.2, weight: 400 }, // steelix
  252: { height: 0.5, weight: 5 }, // treecko
  253: { height: 0.9, weight: 21.6 }, // grovyle
  254: { height: 1.7, weight: 52.2 }, // sceptile
  255: { height: 0.4, weight: 2.5 }, // torchic
  258: { height: 0.4, weight: 7.6 }, // mudkip
  387: { height: 0.4, weight: 10.2 }, // turtwig
  390: { height: 0.5, weight: 6.2 }, // chimchar
  391: { height: 0.9, weight: 22 }, // monferno
  392: { height: 1.2, weight: 55 }, // infernape
  393: { height: 0.4, weight: 5.2 }, // piplup
  446: { height: 0.6, weight: 105 }, // munchlax
  447: { height: 0.7, weight: 20.2 }, // riolu
  448: { height: 1.2, weight: 54 }, // lucario
  470: { height: 1, weight: 25.5 }, // leafeon
  471: { height: 0.8, weight: 25.9 }, // glaceon
  656: { height: 0.3, weight: 7 }, // froakie
  657: { height: 0.6, weight: 10.9 }, // frogadier
  658: { height: 1.5, weight: 40 }, // greninja
  700: { height: 1, weight: 23.5 }, // sylveon
  704: { height: 0.3, weight: 2.8 }, // goomy
  705: { height: 0.8, weight: 17.5 }, // sliggoo
  706: { height: 2, weight: 150.5 }, // goodra
  810: { height: 0.3, weight: 5 }, // grookey
  811: { height: 0.7, weight: 14 }, // thwackey
  812: { height: 2.1, weight: 90 }, // rillaboom
  813: { height: 0.3, weight: 4.5 }, // scorbunny
  814: { height: 0.6, weight: 9 }, // raboot
  815: { height: 1.4, weight: 33 }, // cinderace
  816: { height: 0.3, weight: 4 }, // sobble
  817: { height: 0.7, weight: 11.5 }, // drizzile
  818: { height: 1.9, weight: 45.2 }, // inteleon
};

export const POKEMON_NAME_TO_POKEDEX_ID: Record<string, number> = {
  "bulbasaur": 1,
  "ivysaur": 2,
  "venusaur": 3,
  "charmander": 4,
  "charmeleon": 5,
  "charizard": 6,
  "squirtle": 7,
  "wartortle": 8,
  "blastoise": 9,
  "caterpie": 10,
  "metapod": 11,
  "butterfree": 12,
  "weedle": 13,
  "kakuna": 14,
  "beedrill": 15,
  "pidgey": 16,
  "pidgeotto": 17,
  "pidgeot": 18,
  "rattata": 19,
  "raticate": 20,
  "spearow": 21,
  "fearow": 22,
  "ekans": 23,
  "arbok": 24,
  "pikachu": 25,
  "raichu": 26,
  "sandshrew": 27,
  "sandslash": 28,
  "nidoran": 29,
  "nidorina": 30,
  "nidoqueen": 31,
  "clefairy": 35,
  "clefable": 36,
  "vulpix": 37,
  "ninetales": 38,
  "jigglypuff": 39,
  "wigglytuff": 40,
  "zubat": 41,
  "golbat": 42,
  "oddish": 43,
  "gloom": 44,
  "vileplume": 45,
  "psyduck": 54,
  "golduck": 55,
  "mankey": 56,
  "primeape": 57,
  "growlithe": 58,
  "arcanine": 59,
  "poliwag": 60,
  "poliwhirl": 61,
  "poliwrath": 62,
  "abra": 63,
  "kadabra": 64,
  "alakazam": 65,
  "machop": 66,
  "machoke": 67,
  "machamp": 68,
  "gastly": 92,
  "haunter": 93,
  "gengar": 94,
  "onix": 95,
  "drowzee": 96,
  "hypno": 97,
  "krabby": 98,
  "kingler": 99,
  "voltorb": 100,
  "electrode": 101,
  "exeggcute": 102,
  "exeggutor": 103,
  "cubone": 104,
  "marowak": 105,
  "hitmonlee": 106,
  "hitmonchan": 107,
  "lickitung": 108,
  "koffing": 109,
  "weezing": 110,
  "rhyhorn": 111,
  "rhydon": 112,
  "chansey": 113,
  "tangela": 114,
  "kangaskhan": 115,
  "horsea": 116,
  "seadra": 117,
  "goldeen": 118,
  "seaking": 119,
  "staryu": 120,
  "starmie": 121,
  "scyther": 123,
  "jynx": 124,
  "electabuzz": 125,
  "magmar": 126,
  "pinsir": 127,
  "tauros": 128,
  "magikarp": 129,
  "gyarados": 130,
  "lapras": 131,
  "ditto": 132,
  "eevee": 133,
  "vaporeon": 134,
  "jolteon": 135,
  "flareon": 136,
  "porygon": 137,
  "omanyte": 138,
  "omastar": 139,
  "kabuto": 140,
  "kabutops": 141,
  "aerodactyl": 142,
  "snorlax": 143,
  "articuno": 144,
  "zapdos": 145,
  "moltres": 146,
  "dratini": 147,
  "dragonair": 148,
  "dragonite": 149,
  "mewtwo": 150,
  "mew": 151,
  "chikorita": 152,
  "bayleef": 153,
  "meganium": 154,
  "cyndaquil": 155,
  "quilava": 156,
  "typhlosion": 157,
  "totodile": 158,
  "croconaw": 159,
  "feraligatr": 160,
  "pichu": 172,
  "espeon": 196,
  "umbreon": 197,
  "steelix": 208,
  "treecko": 252,
  "grovyle": 253,
  "sceptile": 254,
  "torchic": 255,
  "mudkip": 258,
  "turtwig": 387,
  "chimchar": 390,
  "monferno": 391,
  "infernape": 392,
  "piplup": 393,
  "munchlax": 446,
  "riolu": 447,
  "lucario": 448,
  "leafeon": 470,
  "glaceon": 471,
  "froakie": 656,
  "frogadier": 657,
  "greninja": 658,
  "sylveon": 700,
  "goomy": 704,
  "sliggoo": 705,
  "goodra": 706,
  "grookey": 810,
  "thwackey": 811,
  "rillaboom": 812,
  "scorbunny": 813,
  "raboot": 814,
  "cinderace": 815,
  "sobble": 816,
  "drizzile": 817,
  "inteleon": 818,
};

const SPRITE_VISUAL_COMPENSATION: Record<number, number> = {
  149: 1.08, // Dragonite: wings spread across canvas, torso was visually undersized
  94: 0.92,  // Gengar: round spherical sprite fills 90%+ of canvas, visually bulky
  6: 1.05,   // Charizard: wings spread
  150: 1.06, // Mewtwo: tall legendary stance
  143: 0.95, // Snorlax: wide belly
  93: 0.94,  // Haunter: wide hands
  92: 0.94,  // Gastly: gaseous cloud
};

export function resolvePokedexId(pokemonIdOrName?: number | string | null): number {
  if (!pokemonIdOrName) return 25; // Pikachu fallback
  if (typeof pokemonIdOrName === "number" && pokemonIdOrName > 0) return pokemonIdOrName;
  const str = String(pokemonIdOrName).trim().toLowerCase();
  if (/^\d+$/.test(str)) {
    const num = parseInt(str, 10);
    if (num > 0) return num;
  }
  // Try extracting number from URL or filename (e.g. "showdown/149.gif")
  const match = str.match(/(\d+)(?:\.[a-z]+)?$/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (num > 0 && num <= 1025) return num;
  }
  return POKEMON_NAME_TO_POKEDEX_ID[str] || 25;
}

export function getPokemonHeight(pokemonIdOrName?: number | string | null): number {
  const id = resolvePokedexId(pokemonIdOrName);
  return POKEMON_PHYSICAL_DATA[id]?.height ?? 1.2; // default 1.2m
}

export function getPokemonWeight(pokemonIdOrName?: number | string | null): number {
  const id = resolvePokedexId(pokemonIdOrName);
  return POKEMON_PHYSICAL_DATA[id]?.weight ?? 30.0; // default 30kg
}

/**
 * Calculates a calibrated scale factor based on official Pokemon height.
 * Uses a damped power curve centered at 1.4m reference height with floor and ceiling limits
 * so tiny Pokemon (Diglett, Pichu) remain legible (>= 0.72x) and colossal Pokemon (Onix, Steelix)
 * fit the battle arena (<= 1.45x) without overflowing HUDs or platforms.
 */
export function getPokemonScaleFactor(pokemonIdOrName?: number | string | null): number {
  const id = resolvePokedexId(pokemonIdOrName);
  const height = getPokemonHeight(id);
  const bias = SPRITE_VISUAL_COMPENSATION[id] || 1.0;
  // Power curve (0.38 exponent): gives natural scaling without linear extremes
  const raw = Math.pow(height / 1.4, 0.38) * bias;
  // Clamp between 0.72x and 1.45x
  return Math.min(1.45, Math.max(0.72, Math.round(raw * 100) / 100));
}

export function getScaledPokemonSize(
  baseSize: number,
  pokemonIdOrName?: number | string | null,
  minSize?: number,
  maxSize?: number
): number {
  const scale = getPokemonScaleFactor(pokemonIdOrName);
  let size = Math.round(baseSize * scale);
  if (minSize != null) size = Math.max(minSize, size);
  if (maxSize != null) size = Math.min(maxSize, size);
  return size;
}
