export const MAX_POKEMON_LEVEL = 100;

/**
 * Returns XP required to reach the next level:
 * Formula: XP required for next level = Current Level * 100
 *
 * Examples:
 * - Level 1 requires 100 XP
 * - Level 2 requires 200 XP
 * - Level 3 requires 300 XP
 * - Level 10 requires 1000 XP
 * - Level 50 requires 5000 XP
 * - At level 100 (maximum level), returns 0.
 */
export function getRequiredXP(level: number): number {
  const lvl = Math.floor(level);
  if (lvl >= MAX_POKEMON_LEVEL) {
    return 0;
  }
  return Math.max(1, lvl) * 100;
}
