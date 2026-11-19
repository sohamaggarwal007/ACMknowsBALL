import type { LevelUpResult } from "./types.ts";
import { getRequiredXP, MAX_POKEMON_LEVEL } from "./getRequiredXP.ts";

/**
 * Processes level progression:
 * 1. Add earned XP to current XP.
 * 2. Check if total XP satisfies required XP for next level.
 * 3. Deduct required XP, increment level, and repeat (multi-level support).
 * 4. Preserves leftover XP for subsequent progression.
 * 5. Maximum level is 100.
 */
export function processLevelUp(
  currentLevel: number,
  currentXP: number,
  earnedXP: number
): LevelUpResult {
  let level = Math.max(1, Math.min(MAX_POKEMON_LEVEL, Math.floor(currentLevel ?? 1)));
  const startingLevel = level;
  const startingXP = Math.max(0, Math.floor(currentXP || 0));
  const safeEarnedXP = Math.max(0, Math.floor(earnedXP || 0));

  // If already at max level, cap level at 100 and remaining XP at 0
  if (level >= MAX_POKEMON_LEVEL) {
    return {
      previousLevel: startingLevel,
      newLevel: MAX_POKEMON_LEVEL,
      levelsGained: 0,
      leveledUp: false,
      previousXP: startingXP,
      earnedXP: safeEarnedXP,
      remainingXP: 0,
      xpToNextLevel: 0,
    };
  }

  let totalXP = startingXP + safeEarnedXP;

  while (level < MAX_POKEMON_LEVEL) {
    const required = getRequiredXP(level);
    if (required > 0 && totalXP >= required) {
      totalXP -= required;
      level++;
    } else {
      break;
    }
  }

  // Enforce level 100 cap and reset progression XP to 0
  if (level >= MAX_POKEMON_LEVEL) {
    level = MAX_POKEMON_LEVEL;
    totalXP = 0;
  }

  return {
    previousLevel: startingLevel,
    newLevel: level,
    levelsGained: level - startingLevel,
    leveledUp: level > startingLevel,
    previousXP: startingXP,
    earnedXP: safeEarnedXP,
    remainingXP: totalXP,
    xpToNextLevel: getRequiredXP(level),
  };
}
