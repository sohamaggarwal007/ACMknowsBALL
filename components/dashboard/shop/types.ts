export type ShopTab = "pokemon" | "evolve";
export type RarityKey = "premium" | "rare" | "starter" | "uncommon" | "common";

export interface EeveeEvolution {
  evolutionId: string;
  fromPokemonId: string;
  targetPokemon: {
    id: string;
    pokedex_id: number;
    name: string;
    types: string[];
    hp: number;
    attack: number;
    defense: number;
    special_attack?: number;
    special_defense?: number;
    speed: number;
    sprite_url: number | string;
  };
  stone: {
    id: string;
    name: string;
    category: string;
    sprite_url: string;
    evolution_item?: string | null;
  };
  price: number;
}

export interface AvailableMove {
  id: string;
  name: string;
  type: string;
  category: string;
  damage: number;
  accuracy: number;
  pp: number;
  unlock_level: number;
}

export interface ShopPokemon {
  id: string;
  pokedex_id: number;
  name: string;
  types: string[];
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  price: number;
  rarity: string;
  level?: number;
  available_moves?: AvailableMove[];
}

export interface ShopItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sprite_url: string;
  effect_type: string;
  effect_value: number | string;
  effects?: {
    pokemon_name: string;
    target_pokemon_name: string;
    description?: string;
  }[];
}

export interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins?: number;
  onCoinsChange?: (newCoins: number) => void;
  ownedPokemonIds?: (string | number)[];
  onPokemonBought?: (pokemon: any) => void;
  onPokemonEvolved?: (result: any) => void;
  onPotionBought?: (potion: any) => void;
  onGemStoneBought?: (stone: any) => void;
}

export const RARITY_ORDER: RarityKey[] = [
  "premium",
  "rare",
  "starter",
  "uncommon",
  "common",
];

export const RARITY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    badgeStyle: string;
    borderStyle: string;
    separatorTitle: string;
  }
> = {
  premium: {
    label: "PREMIUM",
    icon: "★",
    badgeStyle:
      "bg-[#78350f] text-[#fef08a] border-[#f59e0b] shadow-[0_0_8px_rgba(251,191,36,0.55)]",
    borderStyle: "border-[#d97706]/70 hover:border-[#fbbf24]",
    separatorTitle: "★ PREMIUM TIER (Top Evolution & Elite Champions)",
  },
  rare: {
    label: "RARE",
    icon: "✦",
    badgeStyle:
      "bg-[#581c87] text-[#f3e8ff] border-[#c084fc] shadow-[0_0_6px_rgba(192,132,252,0.4)]",
    borderStyle: "border-[#9333ea]/70 hover:border-[#a855f7]",
    separatorTitle: "✦ RARE TIER (Pre-Dragon & Pseudo-Legendary)",
  },
  starter: {
    label: "STARTER",
    icon: "◆",
    badgeStyle: "bg-[#0c4a6e] text-[#bae6fd] border-[#38bdf8]",
    borderStyle: "border-[#0284c7]/70 hover:border-[#38bdf8]",
    separatorTitle: "◆ STARTER POKÉMON (Regional Legends)",
  },
  uncommon: {
    label: "UNCOMMON",
    icon: "●",
    badgeStyle: "bg-[#064e3b] text-[#a7f3d0] border-[#34d399]",
    borderStyle: "border-[#059669]/70 hover:border-[#10b981]",
    separatorTitle: "● UNCOMMON TIER (Battle Heavyweights)",
  },
  common: {
    label: "COMMON",
    icon: "○",
    badgeStyle: "bg-[#1e293b] text-[#cbd5e1] border-[#94a3b8]",
    borderStyle: "border-[#475569]/70 hover:border-[#64748b]",
    separatorTitle: "○ COMMON TIER (Loyal Companions)",
  },
};

export const ITEM_CATEGORIES = [
  { key: "all", label: "ALL" },
  { key: "healing", label: "MEDICINE & HEALING" },
  { key: "evolution", label: "EVOLUTION STONES" },
  { key: "tm", label: "TMS & MOVES" },
];

export const ITEM_CATEGORY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    badgeStyle: string;
    separatorTitle: string;
  }
> = {
  potion: {
    label: "HEALING",
    icon: "💊",
    badgeStyle: "bg-[#064e3b] text-[#6ee7b7] border-[#10b981]",
    separatorTitle: "💊 POTIONS & MEDICINE (HP Recovery)",
  },
  revive: {
    label: "REVIVE",
    icon: "✨",
    badgeStyle: "bg-[#78350f] text-[#fde047] border-[#eab308]",
    separatorTitle: "✨ REVIVE ITEMS (Faint Recovery)",
  },
  ether: {
    label: "ETHER",
    icon: "🧪",
    badgeStyle: "bg-[#0c4a6e] text-[#7dd3fc] border-[#0284c7]",
    separatorTitle: "🧪 ETHER & PP RESTORE",
  },
  evolution_stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
    separatorTitle: "💎 EVOLUTION STONES & CATALYSTS",
  },
  stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
    separatorTitle: "💎 EVOLUTION STONES & CATALYSTS",
  },
  tm: {
    label: "TM MOVES",
    icon: "💿",
    badgeStyle: "bg-[#312e81] text-[#c7d2fe] border-[#6366f1]",
    separatorTitle: "💿 TECHNICAL MACHINES (TMs)",
  },
};

export const typePillColors: Record<string, string> = {
  NORMAL: "bg-[#9ca3af] text-black",
  FLYING: "bg-[#60a5fa] text-white",
  ROCK: "bg-[#a89050] text-white",
  WATER: "bg-[#38bdf8] text-black",
  ELECTRIC: "bg-[#facc15] text-black",
  DRAGON: "bg-[#818cf8] text-white",
  FIRE: "bg-[#ef4444] text-white",
  GRASS: "bg-[#22c55e] text-white",
  POISON: "bg-[#a855f7] text-white",
  GHOST: "bg-[#6366f1] text-white",
  PSYCHIC: "bg-[#f43f5e] text-white",
  FIGHTING: "bg-[#b91c1c] text-white",
  GROUND: "bg-[#d97706] text-black",
  STEEL: "bg-[#94a3b8] text-black",
  ICE: "bg-[#67e8f9] text-black",
  BUG: "bg-[#84cc16] text-black",
  DARK: "bg-[#334155] text-white",
  FAIRY: "bg-[#f472b6] text-black",
  HEALING: "bg-[#34d399] text-black",
  EVOLUTION: "bg-[#a855f7] text-white",
};
