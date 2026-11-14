
export const HEALING_INTERVAL_MINUTES = 5;
export const HEALING_AMOUNT = 1;

export interface PokemonHealingData {
  current_hp: number;
  max_hp: number;
  last_healed_at: string | null;
}

export interface PokemonHealingResult {
  current_hp: number;
  max_hp: number;
  healed_amount: number;
  minutes_until_next_heal: number;
  is_fully_healed: boolean;
}

export function calculatePokemonHealing(
  pokemon: PokemonHealingData,
  now: Date = new Date()
): PokemonHealingResult {
  const maxHP = Math.max(0, pokemon.max_hp);

  const currentHP = Math.max(
    0,
    Math.min(pokemon.current_hp, maxHP)
  );

  if (maxHP === 0 || currentHP >= maxHP) {
    return {
      current_hp: maxHP,
      max_hp: maxHP,
      healed_amount: 0,
      minutes_until_next_heal: 0,
      is_fully_healed: true,
    };
  }

  const lastHealedAt = pokemon.last_healed_at
    ? new Date(pokemon.last_healed_at)
    : now;

  const elapsed = Math.max(
    0,
    now.getTime() - lastHealedAt.getTime()
  );

  const interval = HEALING_INTERVAL_MINUTES * 60 * 1000;

  const intervalsPassed = Math.floor(elapsed / interval);

  const healedAmount = Math.min(
    intervalsPassed * HEALING_AMOUNT,
    maxHP - currentHP
  );

  const updatedHP = currentHP + healedAmount;

  const remainingTime = elapsed % interval;

  return {
    current_hp: updatedHP,
    max_hp: maxHP,
    healed_amount: healedAmount,
    minutes_until_next_heal:
      updatedHP >= maxHP
        ? 0
        : Math.ceil((interval - remainingTime) / 60000),
    is_fully_healed: updatedHP >= maxHP,
  };
}
