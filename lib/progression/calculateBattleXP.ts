import type { BattleOutcome } from "./types.ts";

export interface CalculateTeamBattleXPParams {
  outcome: BattleOutcome;
  defeatedOpponentLevels?: number[];
  allOpponentLevels?: number[];
  opponentLevel?: number;
}

/**
 * Calculates XP reward based on match outcome and defeated opponent team Pokémon:
 * - Match Base Bonus:
 *   - WIN: 100 XP
 *   - DRAW: 75 XP
 *   - LOSS: 50 XP
 * - Knockout Scaling (for each defeated opponent Pokémon):
 *   - (Opponent Level * 20) XP, minimum 25 XP per KO.
 *   - Accounts for all 3 opponent Pokémon in the team!
 */
export function calculateBattleXP(
  params: CalculateTeamBattleXPParams | { outcome: BattleOutcome; opponentLevel: number }
): number {
  const outcome = params.outcome;
  let baseBonus = 50;
  if (outcome === "WIN") baseBonus = 100;
  else if (outcome === "DRAW") baseBonus = 75;

  const p = params as CalculateTeamBattleXPParams;
  let defeatedLevels: number[] = [];

  if (Array.isArray(p.defeatedOpponentLevels) && p.defeatedOpponentLevels.length > 0) {
    defeatedLevels = p.defeatedOpponentLevels;
  } else if (outcome === "WIN" && Array.isArray(p.allOpponentLevels) && p.allOpponentLevels.length > 0) {
    // If player won by forfeit/abandonment or clean sweep, all opponent team members count as defeated
    defeatedLevels = p.allOpponentLevels;
  } else if (p.opponentLevel != null) {
    // Backward compatibility for single opponent level
    defeatedLevels = [p.opponentLevel];
  }

  // Calculate KO XP: each defeated opponent yields (Level * 20), minimum 25 XP
  let koXP = 0;
  for (const lvl of defeatedLevels) {
    const safeLvl = Math.max(1, Math.min(100, Math.floor(lvl || 1)));
    koXP += Math.max(25, safeLvl * 20);
  }

  // If no opponent was defeated (e.g. quick loss with 0 KOs), grant participation scaling
  if (defeatedLevels.length === 0 && Array.isArray(p.allOpponentLevels) && p.allOpponentLevels.length > 0) {
    const minLvl = Math.min(...p.allOpponentLevels.map((l) => Math.max(1, Math.floor(l || 1))));
    koXP = Math.max(10, minLvl * 5);
  }

  return baseBonus + koXP;
}
