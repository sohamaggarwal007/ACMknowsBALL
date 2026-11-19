export interface PokedexAttack {
  id: string;
  name: string;
  damage: number | null;
  accuracy: number | null;
  pp: number;
  type: string;
  category: "physical" | "special" | "status" | string;
  effect: string | null;
  description: string | null;
  unlock_level: number;
  learn_method: "level_up" | "tm" | string;
  priority?: number;
}

export interface PokedexEvolutionRequirement {
  condition_type: "level" | "item" | string;
  condition_value: string | null;
  required_item?: {
    id: string;
    name: string;
    category: string;
    sprite_url: string | null;
  } | null;
}

export interface PokedexEvolutionTreeNode {
  pokemon_id: string;
  name: string;
  pokedex_id: number;
  types: string[];
  requirement?: PokedexEvolutionRequirement | null;
  evolves_to: PokedexEvolutionTreeNode[];
}

export interface PokedexPokemon {
  id: string;
  pokedex_id: number;
  name: string;
  types: string[];
  type1: string;
  type2: string | null;
  hp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  total_stats: number;
  isstarter: boolean;
  sprite_url: number;

  initial_attacks: PokedexAttack[];
  level_up_attacks: PokedexAttack[];
  tm_attacks: PokedexAttack[];
  all_attacks: PokedexAttack[];

  evolution_tree: PokedexEvolutionTreeNode | null;
  evolves_from?: {
    pokemon_id: string;
    name: string;
    pokedex_id: number;
    requirement: PokedexEvolutionRequirement;
  } | null;
  evolves_to: Array<{
    pokemon_id: string;
    name: string;
    pokedex_id: number;
    requirement: PokedexEvolutionRequirement;
  }>;
}

export interface PokedexModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPokemonId?: string | number;
}

export const POKEMON_TYPES = [
  "ALL",
  "NORMAL",
  "FIRE",
  "WATER",
  "GRASS",
  "ELECTRIC",
  "ICE",
  "FIGHTING",
  "POISON",
  "GROUND",
  "FLYING",
  "PSYCHIC",
  "BUG",
  "ROCK",
  "GHOST",
  "DRAGON",
  "STEEL",
  "FAIRY",
] as const;

export const TYPE_BADGE_COLORS: Record<string, string> = {
  NORMAL: "bg-[#9ca3af] text-[#1c1917] border-[#d1d5db]",
  FIRE: "bg-[#ef4444] text-white border-[#fca5a5]",
  WATER: "bg-[#38bdf8] text-[#082f49] border-[#bae6fd]",
  GRASS: "bg-[#22c55e] text-white border-[#86efac]",
  ELECTRIC: "bg-[#eab308] text-[#422006] border-[#fef08a]",
  ICE: "bg-[#67e8f9] text-[#083344] border-[#cffafe]",
  FIGHTING: "bg-[#b91c1c] text-white border-[#fca5a5]",
  POISON: "bg-[#a855f7] text-white border-[#e9d5ff]",
  GROUND: "bg-[#ca8a04] text-white border-[#fef08a]",
  FLYING: "bg-[#60a5fa] text-white border-[#bfdbfe]",
  PSYCHIC: "bg-[#ec4899] text-white border-[#fbcfe8]",
  BUG: "bg-[#84cc16] text-[#1a2e05] border-[#d9f99d]",
  ROCK: "bg-[#a89050] text-white border-[#e7e5e4]",
  GHOST: "bg-[#7c3aed] text-white border-[#ddd6fe]",
  DRAGON: "bg-[#6366f1] text-white border-[#c7d2fe]",
  STEEL: "bg-[#94a3b8] text-[#0f172a] border-[#cbd5e1]",
  FAIRY: "bg-[#f472b6] text-white border-[#fce7f3]",
  DARK: "bg-[#4b5563] text-white border-[#9ca3af]",
};

export const MOVE_CATEGORY_CONFIG: Record<
  string,
  { label: string; icon: string; style: string }
> = {
  physical: {
    label: "PHYSICAL",
    icon: "💥",
    style: "bg-[#7f1d1d] text-[#fca5a5] border-[#ef4444]",
  },
  special: {
    label: "SPECIAL",
    icon: "✨",
    style: "bg-[#1e3a8a] text-[#93c5fd] border-[#3b82f6]",
  },
  status: {
    label: "STATUS",
    icon: "🛡️",
    style: "bg-[#365314] text-[#bef264] border-[#84cc16]",
  },
};

