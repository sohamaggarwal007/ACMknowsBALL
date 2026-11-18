export interface BattleMove {
  attack_id?: string;
  name: string;
  damage: number; // Base power
  accuracy: number; // 0 - 100
  current_pp?: number;
  pp?: number;
  category?: "physical" | "special" | "status" | string;
  type?: string;
  priority?: number;
}

export interface BattlePokemon {
  id: string | number;
  pokemon_id?: string | number;
  name: string;
  nickname?: string | null;
  level: number;
  hp: number;
  rem_hel?: number;
  max_hp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  type1?: string | null;
  type2?: string | null;
  sprite_url?: string;
  moves: BattleMove[];
}

export interface BattlePlayer {
  id: string;
  userId: string;
  gameTag: string;
  socketId: string;
  hp: number;
  maxHp: number;
  poke: BattlePokemon;
  pokemon?: any;
  ready?: boolean;
  selectedMove?: BattleMove | null;
}

export interface BattleState {
  roomId: string;
  coin_bet: number;
  betAmount?: number;
  pot: number;
  status: "ACTIVE" | "FINISHED";
  round: number;
  phase: "SELECTION" | "RESOLVING" | "FINISHED";
  turn?: string; // Legacy compatibility
  winner?: string;
  loser?: string;
  createdAt?: string | number;
  user1: BattlePlayer;
  user2: BattlePlayer;
  player1?: BattlePlayer;
  player2?: BattlePlayer;
  logs: string[];
}

export interface ActionOrderParticipant {
  playerId: string;
  pokemonName: string;
  gameTag: string;
  priority: number;
  speed: number;
  move: BattleMove;
  isPlayer1: boolean;
}

export interface DamageResult {
  baseDamage: number;
  stab: number;
  effectiveness: number;
  finalDamage: number;
  effectivenessDesc: "super" | "not_very" | "immune" | "normal";
}
