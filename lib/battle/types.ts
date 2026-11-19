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
  sprite_url?: string | number;
  moves: BattleMove[];
  is_fainted?: boolean;
}

export interface BattleAction {
  type: "ATTACK" | "SWITCH";
  moveId?: string;
  targetIndex?: number;
}

export interface BattlePlayer {
  id: string;
  userId: string;
  gameTag: string;
  socketId: string;
  activePokemonIndex: number;
  team: BattlePokemon[];
  ready: boolean;
  selectedAction?: BattleAction | null;
  // Legacy compatibility getters / fallbacks
  hp?: number;
  maxHp?: number;
  poke?: BattlePokemon;
  pokemon?: any;
}

export interface BattleRoundEvents {
  round: number;
  switches?: Array<{
    playerId: string;
    fromIndex: number;
    toIndex: number;
    fromPokemon: string;
    toPokemon: string;
  }>;
  first?: any;
  second?: any;
  forcedSwitchPlayers?: string[];
}

export interface BattleState {
  roomId: string;
  coin_bet: number;
  betAmount?: number;
  pot: number;
  status: "ACTIVE" | "FINISHED";
  round: number;
  lastResolvedRound?: number;
  phase: "SELECTION" | "RESOLVING" | "FORCED_SWITCH" | "FINISHED";
  turnDeadline?: number | null;
  forcedSwitchPlayers?: string[];
  disconnectedPlayerId?: string | null;
  disconnectDeadline?: number | null;
  finishReason?: "FAINT" | "FORFEIT" | "ABANDONED" | string;
  winner?: string;
  loser?: string;
  isDraw?: boolean;
  createdAt?: string | number;
  user1: BattlePlayer;
  user2: BattlePlayer;
  player1?: BattlePlayer;
  player2?: BattlePlayer;
  logs: string[];
  lastRoundEvents?: BattleRoundEvents | null;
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
