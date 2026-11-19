export const MAX_POKEMON_LEVEL = 100;

/**
 * Returns XP required to reach the next level:
 * - Level 1 requires 100 XP to reach Level 2
 * - Level 2 requires 200 XP to reach Level 3
 * - Higher levels: Level * 100 XP
 * - At level 100 (maximum level), returns 0.
 */
export function getRequiredXP(level: number): number {
  const lvl = Math.max(1, Math.floor(level || 1));
  if (lvl >= MAX_POKEMON_LEVEL) {
    return 0;
  }
  return lvl * 100;
}
