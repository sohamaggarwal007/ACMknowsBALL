import type { BattleOutcome } from "./types.ts";

/**
 * Calculates XP reward based on PvP outcome and opponent Pokemon level:
 * - WIN: Opponent Level * 20
 * - LOSS: Opponent Level * 10
 * - DRAW: Opponent Level * 12
 */
export function calculateBattleXP(params: {
  outcome: BattleOutcome;
  opponentLevel: number;
}): number {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(params.opponentLevel || 1)));

  switch (params.outcome) {
    case "WIN":
      return safeLevel * 20;
    case "LOSS":
      return safeLevel * 10;
    case "DRAW":
      return safeLevel * 12;
    default:
      return safeLevel * 10;
  }
}
