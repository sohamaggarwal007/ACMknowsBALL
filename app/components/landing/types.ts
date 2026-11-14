export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  avatarUrl?: string;
  badge?: string;
  isCurrentUser?: boolean;
}

export interface PlayerProfile {
  name: string;
  title: string;
  level: number;
  xp: number;
  maxXp: number;
  coins: number;
  tickets: number;
  avatarUrl?: string;
  battlesWon: number;
  battlesTotal: number;
  badges: string[];
}

export interface ShopItem {
  id: string;
  name: string;
  category: "balls" | "potions" | "items" | "boosts";
  price: number;
  description: string;
  icon: string;
  popular?: boolean;
}

