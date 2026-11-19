export type BagTab = "pokemon" | "items";

export interface UserOwnedPokemonMove {
  attack_id: string;
  slot: number;
  current_pp: number;
  pp: number;
  name: string;
  damage: number;
  accuracy: number;
  category: string;
  type: string;
  priority?: number;
  attacks?: {
    id?: string;
    name: string;
    pp: number;
    damage?: number;
    category?: string;
  };
}

export interface UserOwnedPokemonStats {
  maxHp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
}

export interface UserOwnedPokemon {
  id: string;
  user_id?: string;
  pokemon_id: string;
  nickname: string | null;
  level: number;
  xp?: number;
  is_active: boolean;
  current_hp: number;
  bonus_attack?: number;
  bonus_defense?: number;
  bonus_speed?: number;
  canEvolve?: boolean;
  evolutionCandidate?: any;
  stats?: UserOwnedPokemonStats;
  moves?: UserOwnedPokemonMove[];
  pokemon?: {
    id: string;
    name: string;
    hp: number;
    attack: number;
    defense: number;
    special_attack?: number;
    special_defense?: number;
    speed: number;
    sprite_url: number | string;
    type1?: string;
    type2?: string;
  };
}

export interface UserOwnedItem {
  id: string;
  user_id?: string;
  item_id: string;
  name?: string;
  quantity: number;
  item?: {
    id: string;
    name: string;
    description: string;
    category: string;
    effect?: any;
    sprite_url?: string;
  };
}

export interface BagModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins?: number;
  onCoinsChange?: (newCoins: number) => void;
  onInventoryChanged?: () => void;
}

export const BAG_ITEM_CATEGORIES = [
  { key: "all", label: "ALL" },
  { key: "healing", label: "MEDICINE & HEALING" },
  { key: "evolution", label: "EVOLUTION STONES" },
  { key: "tm", label: "TMS & MOVES" },
];

export const BAG_ITEM_CATEGORY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    badgeStyle: string;
  }
> = {
  potion: {
    label: "HEALING",
    icon: "💊",
    badgeStyle: "bg-[#064e3b] text-[#6ee7b7] border-[#10b981]",
  },
  revive: {
    label: "REVIVE",
    icon: "✨",
    badgeStyle: "bg-[#78350f] text-[#fde047] border-[#eab308]",
  },
  ether: {
    label: "ETHER",
    icon: "🧪",
    badgeStyle: "bg-[#0c4a6e] text-[#7dd3fc] border-[#0284c7]",
  },
  evolution_stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
  },
  stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
  },
  tm: {
    label: "TM MOVES",
    icon: "💿",
    badgeStyle: "bg-[#312e81] text-[#c7d2fe] border-[#6366f1]",
  },
};
