
import type { Pokemon, PokemonMove } from "./types";
import { getTypeEffectiveness } from "./typeChart";

export function calculateDamage(
  attacker: Pokemon,
  defender: Pokemon,
  move: PokemonMove
) {
  if (move.category === "status" || move.power <= 0) {
    return {
      damage: 0,
      effectiveness: 1,
      message: "This move does not deal direct damage.",
    };
  }

  const effectiveness = getTypeEffectiveness(
    move.type,
    defender.types
  );

  if (effectiveness === 0) {
    return {
      damage: 0,
      effectiveness: 0,
      message: "It has no effect!",
    };
  }

  const attackStat =
    move.category === "physical"
      ? attacker.stats.attack
      : attacker.stats.specialAttack;

  const defenseStat =
    move.category === "physical"
      ? defender.stats.defense
      : defender.stats.specialDefense;

  const level = 50;
  const randomFactor = 0.85 + Math.random() * 0.15;

  const sameTypeBonus = attacker.types.includes(move.type)
    ? 1.5
    : 1;

  const baseDamage =
    (((2 * level / 5 + 2) *
      move.power *
      attackStat) /
      Math.max(1, defenseStat) /
      50) +
    2;

  const damage = Math.max(
    1,
    Math.floor(
      baseDamage *
      effectiveness *
      sameTypeBonus *
      randomFactor
    )
  );

  let message = "A normal hit!";

  if (effectiveness > 1) {
    message = "It's super effective!";
  } else if (effectiveness < 1) {
    message = "It's not very effective...";
  }

  return {
    damage,
    effectiveness,
    message,
  };
}
