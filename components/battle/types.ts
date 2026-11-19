export interface BattleMove {
  attack_id?: string;
  id?: string;
  name: string;
  damage: number;
  accuracy: number;
  priority?: number;
  current_pp?: number;
  pp?: number;
  category?: string;
  type?: string;
}

export interface PokeStats {
  id?: string | number;
  pokemon_id?: string | number;
  name: string;
  rem_hel?: number;
  hp?: number;
  max_hp?: number;
  level?: number;
  xp?: number;
  attack?: number;
  defense?: number;
  special_attack?: number;
  special_defense?: number;
  speed?: number;
  type1?: string | null;
  type2?: string | null;
  nickname?: string | null;
  sprite_url?: string | number;
  pokedex_id?: string | number;
  moves?: BattleMove[];
  is_fainted?: boolean;
  statusCondition?: string | null;
  statStages?: Record<string, number>;
  pokemon?: any;
}

export interface BattleAction {
  type: "ATTACK" | "SWITCH" | "FORCED_SWITCH";
  moveId?: string;
  targetIndex?: number;
  move?: BattleMove;
}

export interface BattlePlayerState {
  id?: string;
  userId: string;
  gameTag: string;
  socketId: string;
  activePokemonIndex: number;
  team: PokeStats[];
  ready?: boolean;
  selectedAction?: BattleAction | null;
  // Backward compatibility convenience fields
  hp: number;
  maxHp: number;
  poke: PokeStats;
  pokemon?: any;
  selectedMove?: BattleMove | null;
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
  coin_bet?: number;
  betAmount?: number;
  pot?: number;
  status: "ACTIVE" | "FINISHED";
  phase?: "SELECTION" | "RESOLVING" | "FORCED_SWITCH" | "FINISHED";
  round?: number;
  lastResolvedRound?: number;
  turnDeadline?: number | null;
  forcedSwitchPlayers?: string[];
  disconnectedPlayerId?: string | null;
  disconnectDeadline?: number | null;
  finishReason?: "FAINT" | "FORFEIT" | "ABANDONED" | string;
  winner?: string;
  loser?: string;
  isDraw?: boolean;
  user1: BattlePlayerState;
  user2: BattlePlayerState;
  player1?: BattlePlayerState;
  player2?: BattlePlayerState;
  logs: string[];
  lastRoundEvents?: BattleRoundEvents | null;
  progression?: any;
}

export interface DamageIndicator {
  text: string;
  color: string;
}
