"use client";

// Canonical Pokémon Sprite & Trainer Avatar URLs
export const getPokemonSpriteUrl = (speciesId: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`;

export const getTrainerAvatarUrl = (avatarId: string) =>
  `https://play.pokemonshowdown.com/sprites/trainers/${avatarId}.png`;

export interface SpeciesData {
  id: number;
  name: string;
  types: string[];
  baseHp: number;
  attack: number;
  defense: number;
  speed: number;
  price?: number; // Market buy price
  description: string;
  evolvesAtLevel?: number;
  evolvesToId?: number;
  evolvesToName?: string;
}

export interface PokemonInstance {
  instanceId: string;
  speciesId: number;
  name: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  currentHp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  types: string[];
  moves: { name: string; power: number; type: string }[];
  evolvesAtLevel?: number;
  evolvesToId?: number;
  evolvesToName?: string;
}

export interface TrainerProfile {
  id: string;
  name: string;
  avatar: string; // e.g. "red", "ash", "dawn"
  balance: number;
  wins: number;
  losses: number;
  party: PokemonInstance[];
  storage: PokemonInstance[];
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string;
  wins: number;
  title: string;
  isCurrentPlayer?: boolean;
}

// Canonical Pokemon Species Directory
export const CANONICAL_SPECIES: Record<number, SpeciesData> = {
  // Starters & Evolutions
  1: {
    id: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    baseHp: 45,
    attack: 49,
    defense: 49,
    speed: 45,
    price: 300,
    description: "A strange seed was planted on its back at birth. The plant sprouts and grows with this Pokémon.",
    evolvesAtLevel: 16,
    evolvesToId: 2,
    evolvesToName: "Ivysaur",
  },
  2: {
    id: 2,
    name: "Ivysaur",
    types: ["Grass", "Poison"],
    baseHp: 60,
    attack: 62,
    defense: 63,
    speed: 60,
    description: "When the bulb on its back grows large, it appears to lose the ability to stand on its hind legs.",
    evolvesAtLevel: 32,
    evolvesToId: 3,
    evolvesToName: "Venusaur",
  },
  3: {
    id: 3,
    name: "Venusaur",
    types: ["Grass", "Poison"],
    baseHp: 80,
    attack: 82,
    defense: 83,
    speed: 80,
    description: "The plant blooms when it is absorbing solar energy. It stays on the move to seek sunlight.",
  },
  4: {
    id: 4,
    name: "Charmander",
    types: ["Fire"],
    baseHp: 39,
    attack: 52,
    defense: 43,
    speed: 65,
    price: 300,
    description: "Obviously prefers hot places. When it rains, steam is said to spout from the tip of its tail.",
    evolvesAtLevel: 16,
    evolvesToId: 5,
    evolvesToName: "Charmeleon",
  },
  5: {
    id: 5,
    name: "Charmeleon",
    types: ["Fire"],
    baseHp: 58,
    attack: 64,
    defense: 58,
    speed: 80,
    description: "When it swings its burning tail, it elevates the temperature to unbearably high levels.",
    evolvesAtLevel: 36,
    evolvesToId: 6,
    evolvesToName: "Charizard",
  },
  6: {
    id: 6,
    name: "Charizard",
    types: ["Fire", "Flying"],
    baseHp: 78,
    attack: 84,
    defense: 78,
    speed: 100,
    description: "Spits fire that is hot enough to melt boulders. Known to cause forest fires unintentionally.",
  },
  7: {
    id: 7,
    name: "Squirtle",
    types: ["Water"],
    baseHp: 44,
    attack: 48,
    defense: 65,
    speed: 43,
    price: 300,
    description: "After birth, its back swells and hardens into a shell. Powerfully sprays foam from its mouth.",
    evolvesAtLevel: 16,
    evolvesToId: 8,
    evolvesToName: "Wartortle",
  },
  8: {
    id: 8,
    name: "Wartortle",
    types: ["Water"],
    baseHp: 59,
    attack: 63,
    defense: 80,
    speed: 58,
    description: "Often hides in water to stalk unwary prey. For swimming fast, it moves its ears to maintain balance.",
    evolvesAtLevel: 36,
    evolvesToId: 9,
    evolvesToName: "Blastoise",
  },
  9: {
    id: 9,
    name: "Blastoise",
    types: ["Water"],
    baseHp: 79,
    attack: 83,
    defense: 100,
    speed: 78,
    description: "A brutal Pokémon with pressurized water jets on its shell used for high-speed tackles.",
  },

  // Market Pokémon
  25: {
    id: 25,
    name: "Pikachu",
    types: ["Electric"],
    baseHp: 35,
    attack: 55,
    defense: 40,
    speed: 90,
    price: 500,
    description: "When several of these Pokémon gather, their electricity could build and cause lightning storms.",
    evolvesAtLevel: 22,
    evolvesToId: 26,
    evolvesToName: "Raichu",
  },
  26: {
    id: 26,
    name: "Raichu",
    types: ["Electric"],
    baseHp: 60,
    attack: 90,
    defense: 55,
    speed: 110,
    description: "Its long tail serves as a ground to protect itself from its own high-voltage power.",
  },
  133: {
    id: 133,
    name: "Eevee",
    types: ["Normal"],
    baseHp: 55,
    attack: 55,
    defense: 50,
    speed: 55,
    price: 650,
    description: "Its genetic code is irregular. It may mutate if it is exposed to radiation from element stones.",
    evolvesAtLevel: 20,
    evolvesToId: 135,
    evolvesToName: "Jolteon",
  },
  135: {
    id: 135,
    name: "Jolteon",
    types: ["Electric"],
    baseHp: 65,
    attack: 65,
    defense: 60,
    speed: 130,
    description: "It accumulates negative ions in the atmosphere to blast out 10,000-volt lightning bolts.",
  },
  92: {
    id: 92,
    name: "Gastly",
    types: ["Ghost", "Poison"],
    baseHp: 30,
    attack: 35,
    defense: 30,
    speed: 80,
    price: 400,
    description: "Almost invisible, this gaseous Pokémon cloaks the target and puts it to sleep without notice.",
    evolvesAtLevel: 25,
    evolvesToId: 93,
    evolvesToName: "Haunter",
  },
  93: {
    id: 93,
    name: "Haunter",
    types: ["Ghost", "Poison"],
    baseHp: 45,
    attack: 50,
    defense: 45,
    speed: 95,
    description: "Because of its ability to slip through block walls, it is said to be from another dimension.",
  },
  66: {
    id: 66,
    name: "Machop",
    types: ["Fighting"],
    baseHp: 70,
    attack: 80,
    defense: 50,
    speed: 35,
    price: 350,
    description: "Loves to build its muscles. It trains in all styles of martial arts to become even stronger.",
    evolvesAtLevel: 28,
    evolvesToId: 67,
    evolvesToName: "Machoke",
  },
  67: {
    id: 67,
    name: "Machoke",
    types: ["Fighting"],
    baseHp: 80,
    attack: 100,
    defense: 70,
    speed: 45,
    description: "Its muscular body is so powerful, it must wear a power-save belt to be able to regulate its motions.",
  },
  63: {
    id: 63,
    name: "Abra",
    types: ["Psychic"],
    baseHp: 25,
    attack: 20,
    defense: 15,
    speed: 90,
    price: 450,
    description: "Using its ability to read minds, it will identify impending danger and Teleport to safety.",
    evolvesAtLevel: 16,
    evolvesToId: 64,
    evolvesToName: "Kadabra",
  },
  64: {
    id: 64,
    name: "Kadabra",
    types: ["Psychic"],
    baseHp: 40,
    attack: 35,
    defense: 30,
    speed: 105,
    description: "It emits special alpha waves from its body that induce headaches just by being close by.",
  },
  129: {
    id: 129,
    name: "Magikarp",
    types: ["Water"],
    baseHp: 20,
    attack: 10,
    defense: 55,
    speed: 80,
    price: 150,
    description: "In the distant past, it was somewhat stronger than the horribly weak descendants that exist today.",
    evolvesAtLevel: 20,
    evolvesToId: 130,
    evolvesToName: "Gyarados",
  },
  130: {
    id: 130,
    name: "Gyarados",
    types: ["Water", "Flying"],
    baseHp: 95,
    attack: 125,
    defense: 79,
    speed: 81,
    description: "Rarely seen in the wild. Huge and vicious, it is capable of destroying entire cities in a rage.",
  },
  147: {
    id: 147,
    name: "Dratini",
    types: ["Dragon"],
    baseHp: 41,
    attack: 64,
    defense: 45,
    speed: 50,
    price: 1000,
    description: "Long considered a mythical Pokémon until recently, when a small colony was found living underwater.",
    evolvesAtLevel: 30,
    evolvesToId: 148,
    evolvesToName: "Dragonair",
  },
  148: {
    id: 148,
    name: "Dragonair",
    types: ["Dragon"],
    baseHp: 61,
    attack: 84,
    defense: 65,
    speed: 70,
    description: "A mystical Pokémon that exudes a gentle aura. Has the ability to change climate freely.",
  },
  143: {
    id: 143,
    name: "Snorlax",
    types: ["Normal"],
    baseHp: 160,
    attack: 110,
    defense: 65,
    speed: 30,
    price: 1200,
    description: "Very lazy. Just eats and sleeps. As its enormous bulk builds, it becomes steadily more inactive.",
  },
  16: {
    id: 16,
    name: "Pidgey",
    types: ["Normal", "Flying"],
    baseHp: 40,
    attack: 45,
    defense: 40,
    speed: 56,
    price: 200,
    description: "A common sight in forests and woods. It flaps its wings at ground level to kick up blinding sand.",
    evolvesAtLevel: 18,
    evolvesToId: 17,
    evolvesToName: "Pidgeotto",
  },
  17: {
    id: 17,
    name: "Pidgeotto",
    types: ["Normal", "Flying"],
    baseHp: 63,
    attack: 60,
    defense: 55,
    speed: 71,
    description: "Very protective of its sprawling territorial area, this Pokémon will fiercely peck at any intruder.",
  },
  74: {
    id: 74,
    name: "Geodude",
    types: ["Rock", "Ground"],
    baseHp: 40,
    attack: 80,
    defense: 100,
    speed: 20,
    price: 300,
    description: "Found in fields and mountains. Mistaking them for boulders, people often step or trip on them.",
    evolvesAtLevel: 25,
    evolvesToId: 75,
    evolvesToName: "Graveler",
  },
  75: {
    id: 75,
    name: "Graveler",
    types: ["Rock", "Ground"],
    baseHp: 55,
    attack: 95,
    defense: 115,
    speed: 35,
    description: "Rolls down slopes to move. It rolls over any obstacle without slowing or changing its direction.",
  },
};

// Available Trainer Avatars from Pokemon Showdown
export const TRAINER_AVATARS = [
  { id: "red", name: "Red", title: "Kanto Champion" },
  { id: "blue", name: "Blue", title: "Elite Rival" },
  { id: "ash", name: "Ash", title: "Pallet Town Trainer" },
  { id: "dawn", name: "Dawn", title: "Sinnoh Ace" },
  { id: "brendan", name: "Brendan", title: "Hoenn Adventurer" },
  { id: "may", name: "May", title: "Hoenn Coordinator" },
  { id: "ethan", name: "Ethan", title: "Johto Champion" },
  { id: "cynthia", name: "Cynthia", title: "Master Champion" },
  { id: "lucas", name: "Lucas", title: "Sinnoh Researcher" },
  { id: "rosa", name: "Rosa", title: "Unova Champion" },
];

// Starter Pokemon choices
export const STARTER_CHOICES = [
  { speciesId: 1, name: "Bulbasaur", type: "Grass", color: "#22c55e", desc: "Seed Pokémon • Balanced & resilient" },
  { speciesId: 4, name: "Charmander", type: "Fire", color: "#ef4444", desc: "Lizard Pokémon • High speed & attack" },
  { speciesId: 7, name: "Squirtle", type: "Water", color: "#3b82f6", desc: "Tiny Turtle • High defense & endurance" },
];

// Market Pokemon Catalog
export const MARKET_CATALOG = [
  CANONICAL_SPECIES[25],  // Pikachu
  CANONICAL_SPECIES[133], // Eevee
  CANONICAL_SPECIES[92],  // Gastly
  CANONICAL_SPECIES[66],  // Machop
  CANONICAL_SPECIES[63],  // Abra
  CANONICAL_SPECIES[129], // Magikarp
  CANONICAL_SPECIES[147], // Dratini
  CANONICAL_SPECIES[143], // Snorlax
  CANONICAL_SPECIES[16],  // Pidgey
  CANONICAL_SPECIES[74],  // Geodude
];

// Base Leaderboard sorted by number of wins
export const BASE_LEADERBOARD_RECORDS = [
  { name: "RED", avatar: "red", wins: 54, title: "LIVING LEGEND" },
  { name: "BLUE", avatar: "blue", wins: 48, title: "VIRIDIAN GYM LEADER" },
  { name: "CYNTHIA", avatar: "cynthia", wins: 42, title: "SINNOH CHAMPION" },
  { name: "ASH", avatar: "ash", wins: 36, title: "WORLD MONARCH" },
  { name: "ETHAN", avatar: "ethan", wins: 29, title: "JOHTO CHAMPION" },
  { name: "DAWN", avatar: "dawn", wins: 24, title: "SINNOH MASTER" },
  { name: "BRENDAN", avatar: "brendan", wins: 18, title: "HOENN CHAMPION" },
  { name: "MAY", avatar: "may", wins: 14, title: "TOP COORDINATOR" },
  { name: "ROSA", avatar: "rosa", wins: 10, title: "PWT CHAMPION" },
];

export const STORAGE_KEY = "POKEMON_GAME_STATE_V1";

// Helper to create a new Pokemon instance
export function createPokemonInstance(speciesId: number, level: number = 5): PokemonInstance {
  const species = CANONICAL_SPECIES[speciesId];
  if (!species) throw new Error(`Unknown species id: ${speciesId}`);

  const maxHp = Math.floor((species.baseHp * 2 * level) / 100) + level + 10;
  const attack = Math.floor((species.attack * 2 * level) / 100) + 5;
  const defense = Math.floor((species.defense * 2 * level) / 100) + 5;
  const speed = Math.floor((species.speed * 2 * level) / 100) + 5;

  const moves: { name: string; power: number; type: string }[] = [];
  if (species.types.includes("Fire")) {
    moves.push({ name: "Ember", power: 40, type: "Fire" });
  } else if (species.types.includes("Water")) {
    moves.push({ name: "Water Gun", power: 40, type: "Water" });
  } else if (species.types.includes("Grass")) {
    moves.push({ name: "Vine Whip", power: 45, type: "Grass" });
  } else if (species.types.includes("Electric")) {
    moves.push({ name: "Thunder Shock", power: 40, type: "Electric" });
  } else {
    moves.push({ name: "Quick Attack", power: 40, type: "Normal" });
  }
  moves.push({ name: "Tackle", power: 35, type: "Normal" });

  return {
    instanceId: `pk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    speciesId,
    name: species.name,
    level,
    xp: 0,
    xpToNextLevel: level * 50,
    currentHp: maxHp,
    maxHp,
    attack,
    defense,
    speed,
    types: species.types,
    moves,
    evolvesAtLevel: species.evolvesAtLevel,
    evolvesToId: species.evolvesToId,
    evolvesToName: species.evolvesToName,
  };
}

// Load Game State from LocalStorage
export function loadGameState(): TrainerProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Save Game State to LocalStorage
export function saveGameState(state: TrainerProfile): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    // Also keep trainer_name synced for backwards compatibility
    localStorage.setItem("trainer_name", state.name);
  } catch (err) {
    console.error("Failed to save game state:", err);
  }
}

// Initialize New Trainer
export function initNewTrainer(name: string, avatar: string, starterSpeciesId: number): TrainerProfile {
  const starter = createPokemonInstance(starterSpeciesId, 5);
  const newProfile: TrainerProfile = {
    id: `trainer_${Date.now()}`,
    name: name.trim() || "S0ham",
    avatar: avatar || "red",
    balance: 500, // starting coins
    wins: 0,
    losses: 0,
    party: [starter],
    storage: [],
    createdAt: new Date().toISOString(),
  };

  saveGameState(newProfile);
  return newProfile;
}

// Heal Specific Pokemon: Cost is 1 currency per 2 HP missing (min 1 if missing > 0)
export function calculateHealCost(currentHp: number, maxHp: number): number {
  const missing = maxHp - currentHp;
  if (missing <= 0) return 0;
  return Math.max(1, Math.ceil(missing / 2));
}

// Heal a single Pokemon
export function healPokemon(state: TrainerProfile, instanceId: string): { newState: TrainerProfile; healed: boolean; cost: number; message: string } {
  const target = state.party.find((p) => p.instanceId === instanceId);
  if (!target) {
    return { newState: state, healed: false, cost: 0, message: "Pokémon not found in party." };
  }

  const cost = calculateHealCost(target.currentHp, target.maxHp);
  if (cost === 0) {
    return { newState: state, healed: false, cost: 0, message: `${target.name} is already at full health!` };
  }

  if (state.balance < cost) {
    return { newState: state, healed: false, cost, message: `Not enough coins! Need $${cost}, but you have $${state.balance}.` };
  }

  const updatedParty = state.party.map((p) =>
    p.instanceId === instanceId ? { ...p, currentHp: p.maxHp } : p
  );

  const newState: TrainerProfile = {
    ...state,
    balance: state.balance - cost,
    party: updatedParty,
  };

  saveGameState(newState);
  return { newState, healed: true, cost, message: `${target.name} was fully healed for $${cost} coins!` };
}

// Heal All Pokemon
export function healAllPokemon(state: TrainerProfile): { newState: TrainerProfile; healed: boolean; totalCost: number; message: string } {
  let totalCost = 0;
  let injuredCount = 0;

  state.party.forEach((p) => {
    const cost = calculateHealCost(p.currentHp, p.maxHp);
    if (cost > 0) {
      totalCost += cost;
      injuredCount++;
    }
  });

  if (injuredCount === 0) {
    return { newState: state, healed: false, totalCost: 0, message: "All your Pokémon are already in peak condition!" };
  }

  if (state.balance < totalCost) {
    return { newState: state, healed: false, totalCost, message: `Not enough coins! Need $${totalCost}, but you have $${state.balance}.` };
  }

  const updatedParty = state.party.map((p) => ({
    ...p,
    currentHp: p.maxHp,
  }));

  const newState: TrainerProfile = {
    ...state,
    balance: state.balance - totalCost,
    party: updatedParty,
  };

  saveGameState(newState);
  return { newState, healed: true, totalCost, message: `All ${injuredCount} Pokémon restored to full health for $${totalCost} coins!` };
}

// Buy a Pokemon from the Market
export function buyPokemon(state: TrainerProfile, speciesId: number): { newState: TrainerProfile; success: boolean; message: string } {
  const species = CANONICAL_SPECIES[speciesId];
  if (!species || !species.price) {
    return { newState: state, success: false, message: "This Pokémon is not available in the market." };
  }

  if (state.balance < species.price) {
    return { newState: state, success: false, message: `Insufficient coins! Need $${species.price}, you have $${state.balance}.` };
  }

  const newPokemon = createPokemonInstance(speciesId, 5);
  let updatedParty = [...state.party];
  let updatedStorage = [...state.storage];

  // If party has less than 3, add directly to party; otherwise to storage
  if (updatedParty.length < 3) {
    updatedParty.push(newPokemon);
  } else {
    updatedStorage.push(newPokemon);
  }

  const newState: TrainerProfile = {
    ...state,
    balance: state.balance - species.price,
    party: updatedParty,
    storage: updatedStorage,
  };

  saveGameState(newState);
  return {
    newState,
    success: true,
    message: `Congratulations! You adopted ${species.name} for $${species.price} coins!`,
  };
}

// Sell a Pokemon to the Market
export function sellPokemon(state: TrainerProfile, instanceId: string): { newState: TrainerProfile; success: boolean; refund: number; message: string } {
  if (state.party.length <= 1 && state.storage.length === 0) {
    return { newState: state, success: false, refund: 0, message: "You cannot sell your only companion Pokémon!" };
  }

  const inParty = state.party.find((p) => p.instanceId === instanceId);
  const inStorage = state.storage.find((p) => p.instanceId === instanceId);
  const target = inParty || inStorage;

  if (!target) {
    return { newState: state, success: false, refund: 0, message: "Pokémon not found." };
  }

  // Calculate refund: base price * 0.7 + level bonus
  const species = CANONICAL_SPECIES[target.speciesId];
  const basePrice = species?.price || 300;
  const refund = Math.floor(basePrice * 0.7) + (target.level - 5) * 20;

  const updatedParty = state.party.filter((p) => p.instanceId !== instanceId);
  const updatedStorage = state.storage.filter((p) => p.instanceId !== instanceId);

  // If party became empty and storage has pokemon, promote one to party
  if (updatedParty.length === 0 && updatedStorage.length > 0) {
    updatedParty.push(updatedStorage.shift()!);
  }

  const newState: TrainerProfile = {
    ...state,
    balance: state.balance + refund,
    party: updatedParty,
    storage: updatedStorage,
  };

  saveGameState(newState);
  return {
    newState,
    success: true,
    refund,
    message: `Sold ${target.name} (Lv. ${target.level}) to the market for $${refund} coins.`,
  };
}

// Check and evolve Pokemon
export function checkAndEvolvePokemon(pokemon: PokemonInstance): { canEvolve: boolean; nextSpecies?: SpeciesData } {
  if (!pokemon.evolvesAtLevel || !pokemon.evolvesToId) {
    return { canEvolve: false };
  }
  if (pokemon.level >= pokemon.evolvesAtLevel) {
    const next = CANONICAL_SPECIES[pokemon.evolvesToId];
    return { canEvolve: true, nextSpecies: next };
  }
  return { canEvolve: false };
}

// Execute Evolution
export function evolvePokemon(state: TrainerProfile, instanceId: string): { newState: TrainerProfile; evolved: boolean; evolvedPokemon?: PokemonInstance; message: string } {
  const target = state.party.find((p) => p.instanceId === instanceId);
  if (!target || !target.evolvesToId) {
    return { newState: state, evolved: false, message: "Cannot evolve this Pokémon." };
  }

  const nextSpecies = CANONICAL_SPECIES[target.evolvesToId];
  if (!nextSpecies) {
    return { newState: state, evolved: false, message: "Evolution data missing." };
  }

  const oldName = target.name;
  const maxHp = Math.floor((nextSpecies.baseHp * 2 * target.level) / 100) + target.level + 15;
  const attack = Math.floor((nextSpecies.attack * 2 * target.level) / 100) + 10;
  const defense = Math.floor((nextSpecies.defense * 2 * target.level) / 100) + 10;
  const speed = Math.floor((nextSpecies.speed * 2 * target.level) / 100) + 10;

  const evolvedPokemon: PokemonInstance = {
    ...target,
    speciesId: nextSpecies.id,
    name: nextSpecies.name,
    maxHp,
    currentHp: maxHp, // Evolution fully restores HP
    attack,
    defense,
    speed,
    types: nextSpecies.types,
    evolvesAtLevel: nextSpecies.evolvesAtLevel,
    evolvesToId: nextSpecies.evolvesToId,
    evolvesToName: nextSpecies.evolvesToName,
  };

  const updatedParty = state.party.map((p) => (p.instanceId === instanceId ? evolvedPokemon : p));
  const newState: TrainerProfile = {
    ...state,
    party: updatedParty,
  };

  saveGameState(newState);
  return {
    newState,
    evolved: true,
    evolvedPokemon,
    message: `Congratulations! Your ${oldName} evolved into ${nextSpecies.name}!`,
  };
}

// Award Battle Win: +1 win, coins, exp, level up, battle damage
export function awardBattleWin(
  state: TrainerProfile,
  battlingInstanceId: string,
  coinsEarned: number,
  xpGained: number,
  damageTaken: number
): {
  newState: TrainerProfile;
  didLevelUp: boolean;
  canEvolve: boolean;
  evolvedToName?: string;
  updatedPokemon?: PokemonInstance;
} {
  let didLevelUp = false;
  let canEvolve = false;
  let evolvedToName: string | undefined = undefined;

  const updatedParty = state.party.map((p) => {
    if (p.instanceId !== battlingInstanceId) return p;

    let newXp = p.xp + xpGained;
    let newLevel = p.level;
    let newMaxHp = p.maxHp;
    let newHp = Math.max(1, p.currentHp - damageTaken); // Ensure doesn't completely faint so player can heal
    let nextThreshold = p.xpToNextLevel;

    while (newXp >= nextThreshold) {
      newXp -= nextThreshold;
      newLevel += 1;
      didLevelUp = true;
      newMaxHp += 4;
      nextThreshold = newLevel * 50;
    }

    const updated: PokemonInstance = {
      ...p,
      level: newLevel,
      xp: newXp,
      xpToNextLevel: nextThreshold,
      maxHp: newMaxHp,
      currentHp: Math.min(newMaxHp, newHp),
      attack: p.attack + (didLevelUp ? 2 : 0),
      defense: p.defense + (didLevelUp ? 2 : 0),
      speed: p.speed + (didLevelUp ? 2 : 0),
    };

    if (updated.evolvesAtLevel && updated.level >= updated.evolvesAtLevel && updated.evolvesToName) {
      canEvolve = true;
      evolvedToName = updated.evolvesToName;
    }

    return updated;
  });

  const targetPk = updatedParty.find((p) => p.instanceId === battlingInstanceId);

  const newState: TrainerProfile = {
    ...state,
    balance: state.balance + coinsEarned,
    wins: state.wins + 1,
    party: updatedParty,
  };

  saveGameState(newState);

  return {
    newState,
    didLevelUp,
    canEvolve,
    evolvedToName,
    updatedPokemon: targetPk,
  };
}

// Compute Leaderboard sorted strictly by `wins`
export function getLeaderboard(currentPlayer?: TrainerProfile | null): LeaderboardEntry[] {
  const records = [...BASE_LEADERBOARD_RECORDS];

  if (currentPlayer) {
    records.push({
      name: currentPlayer.name.toUpperCase(),
      avatar: currentPlayer.avatar,
      wins: currentPlayer.wins,
      title: currentPlayer.wins > 30 ? "POKÉMON MASTER" : currentPlayer.wins > 15 ? "ACE TRAINER" : "RISING TRAINER",
    });
  }

  // Sort strictly by most number of wins
  records.sort((a, b) => b.wins - a.wins);

  // Map to LeaderboardEntry with rank
  return records.map((entry, index) => ({
    rank: index + 1,
    name: entry.name,
    avatar: entry.avatar,
    wins: entry.wins,
    title: entry.title,
    isCurrentPlayer: currentPlayer ? entry.name === currentPlayer.name.toUpperCase() : false,
  }));
}

