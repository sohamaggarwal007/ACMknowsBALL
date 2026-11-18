import { getTypeEffectiveness } from "./calculateEffectiveness.js";

/**
 * Calculates attack damage following Section 3 & 4 of pokemon_pvp_attack_logic.md:
 * BaseDamage = floor((((2 * Level / 5) + 2) * Power * (AttackStat / DefenseStat)) / 50) + 2
 * STAB = 1.5 if move type matches attacker type, else 1.0
 * FinalDamage = floor(BaseDamage * STAB * Effectiveness), minimum 1 if effectiveness > 0
 */
export function calculateDamage(params) {
  const {
    level,
    power,
    category = "physical",
    attackStat,
    defenseStat,
    moveType,
    attackerType1,
    attackerType2,
    defenderType1,
    defenderType2,
  } = params;

  if (category === "status" || power <= 0) {
    return {
      baseDamage: 0,
      stab: 1.0,
      effectiveness: 1.0,
      finalDamage: 0,
      effectivenessDesc: "normal",
    };
  }

  // Defending stat guard: minimum 1, guaranteed numeric from database stats
  const def = Math.max(1, Number(defenseStat || 1));
  const atk = Math.max(1, Number(attackStat || 1));
  const lvl = Math.max(1, Number(level || 1));
  const pwr = Number(power ?? 0);

  // Base Damage Formula
  const levelPart = (2 * lvl) / 5 + 2;
  const statRatio = atk / def;
  const baseDamage = Math.floor((levelPart * pwr * statRatio) / 50) + 10;

  // STAB (Same Type Attack Bonus): 1.5 if move matches attacker type
  const mType = (moveType || "normal").toLowerCase().trim();
  const aT1 = (attackerType1 || "").toLowerCase().trim();
  const aT2 = (attackerType2 || "").toLowerCase().trim();
  const isStab = (aT1 && aT1 === mType) || (aT2 && aT2 === mType);
  const stab = isStab ? 1.5 : 1.0;

  // Type Effectiveness
  const effectiveness = getTypeEffectiveness(mType, defenderType1, defenderType2);

  let effectivenessDesc = "normal";
  if (effectiveness === 0) {
    effectivenessDesc = "immune";
  } else if (effectiveness > 1.0) {
    effectivenessDesc = "super";
  } else if (effectiveness < 1.0) {
    effectivenessDesc = "not_very";
  }

  // Final Damage: floor(BaseDamage * STAB * Effectiveness)
  // If effectiveness > 0, minimum damage is 1
  const rawDamage = Math.floor(baseDamage * stab * effectiveness);
  const finalDamage = effectiveness === 0 ? 0 : Math.max(1, isNaN(rawDamage) ? 1 : rawDamage);

  return {
    baseDamage,
    stab,
    effectiveness,
    finalDamage,
    effectivenessDesc,
  };
}
