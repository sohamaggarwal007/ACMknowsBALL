export type BattleOutcome = "WIN" | "LOSS" | "DRAW";

export interface LevelUpResult {
  previousLevel: number;
  newLevel: number;
  levelsGained: number;
  leveledUp: boolean;
  previousXP: number;
  earnedXP: number;
  remainingXP: number;
  xpToNextLevel: number;
}

export interface CalculatedStats {
  maxHp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
}

export interface UnlockedMove {
  attack_id: string;
  name: string;
  damage: number;
  accuracy: number;
  pp: number;
  category: string;
  type?: string;
  unlock_level: number;
  learn_method: string;
  priority?: number;
}

export interface EvolutionCandidate {
  evolutionId: string;
  fromPokemonId: string;
  fromPokemonName: string;
  toPokemonId: string;
  toPokemonName: string;
  toSpriteUrl: string | number;
  conditionGroup: number;
  conditionType: string;
  requiredLevel?: number;
  requiredItemId?: string;
  requiredItemName?: string;
}

export interface EvolutionEligibilityResult {
  isEligible: boolean;
  candidates: EvolutionCandidate[];
}

export interface PlayerProgressionResult {
  userId: string;
  userPokemonId: string;
  pokemonName: string;
  pokemonId?: string | number;
  spriteUrl?: string | number;
  isBench?: boolean;
  outcome: BattleOutcome;
  earnedXP: number;
  levelUp: LevelUpResult;
  statsBefore: CalculatedStats;
  statsAfter: CalculatedStats;
  newMovesUnlocked: UnlockedMove[];
  newMovesAutoEquipped: UnlockedMove[];
  pendingMoveReplacements: UnlockedMove[];
  evolution: EvolutionEligibilityResult;
  teamProgression?: PlayerProgressionResult[];
}

export interface BattleSettlementResult {
  roomId: string;
  alreadySettled: boolean;
  settledAt: string;
  betAmount: number;
  winnerId: string | null;
  loserId: string | null;
  isDraw: boolean;
  players: Record<string, PlayerProgressionResult>;
}
