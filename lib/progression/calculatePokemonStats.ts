import type { CalculatedStats } from "./types.ts";
import { MAX_POKEMON_LEVEL } from "./getRequiredXP.ts";

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  special_attack?: number | null;
  special_defense?: number | null;
  speed: number;
}

export interface StatBonuses {
  bonus_attack?: number | null;
  bonus_defense?: number | null;
  bonus_speed?: number | null;
}

/**
 * Calculates current Pokemon stats from species base stats and level.
 * Reuses base stats consistently without mutating the species table:
 * At level 1, stats equal base species stats + bonuses.
 * As level increases up to 100, stats scale smoothly (+2% per level).
 */
export function calculatePokemonStats(
  base: BaseStats,
  level: number,
  bonuses?: StatBonuses
): CalculatedStats {
  const lvl = Math.min(MAX_POKEMON_LEVEL, Math.max(1, Math.floor(level || 1)));
  const scale = 1 + (lvl - 1) * 0.02;

  const maxHp = Math.floor(Number(base.hp || 50) * scale) + (lvl - 1);
  const attack = Math.floor(Number(base.attack || 50) * scale) + Number(bonuses?.bonus_attack || 0);
  const defense = Math.floor(Number(base.defense || 50) * scale) + Number(bonuses?.bonus_defense || 0);
  const spAtk = Number(base.special_attack ?? base.attack ?? 50);
  const spDef = Number(base.special_defense ?? base.defense ?? 50);
  const special_attack = Math.floor(spAtk * scale);
  const special_defense = Math.floor(spDef * scale);
  const speed = Math.floor(Number(base.speed || 50) * scale) + Number(bonuses?.bonus_speed || 0);

  return {
    maxHp,
    attack,
    defense,
    special_attack,
    special_defense,
    speed,
  };
}

/**
 * Updates current HP upon level-up or evolution:
 * Increases current HP by the exact amount maximum HP increased,
 * without fully healing the Pokémon, and never exceeding the new max HP.
 */
export function calculateUpdatedHp(params: {
  oldBaseHp: number;
  oldLevel: number;
  newBaseHp: number;
  newLevel: number;
  currentHp: number;
}): { currentHp: number; maxHp: number; hpIncrease: number } {
  const oldStats = calculatePokemonStats({ hp: params.oldBaseHp, attack: 0, defense: 0, speed: 0 }, params.oldLevel);
  const newStats = calculatePokemonStats({ hp: params.newBaseHp, attack: 0, defense: 0, speed: 0 }, params.newLevel);

  const hpIncrease = Math.max(0, newStats.maxHp - oldStats.maxHp);
  const safeCurrentHp = Math.max(0, params.currentHp ?? oldStats.maxHp);
  const updatedCurrentHp = Math.min(newStats.maxHp, safeCurrentHp + hpIncrease);

  return {
    currentHp: updatedCurrentHp,
    maxHp: newStats.maxHp,
    hpIncrease,
  };
}
