import { SupabaseClient } from "@supabase/supabase-js";
import { executeEvolution } from "@/lib/progression";
import { BadRequestError, NotFoundError } from "@/lib/api";

export interface UsePotionParams {
  itemId: string;
  userPokemonId: string;
}

export interface UseEtherParams {
  itemId: string;
  userPokemonId: string;
  moveSlot?: number;
}

export interface UseEvolutionStoneParams {
  itemId: string;
  userPokemonId: string;
}

export interface UseTmParams {
  itemId: string;
  userPokemonId: string;
  replaceSlot?: number;
}

async function decrementUserItem(supabase: SupabaseClient, userItemId: string, currentQty: number) {
  if (currentQty > 1) {
    await supabase.from("user_items").update({ quantity: currentQty - 1 }).eq("id", userItemId);
  } else {
    await supabase.from("user_items").delete().eq("id", userItemId);
  }
}

/**
 * Resiliently fetches an item owned by the user, querying `items` directly
 * to prevent failures if foreign key relations are missing in Supabase schema cache.
 */
async function getOwnedItemWithDetails(
  supabase: SupabaseClient,
  userId: string,
  itemId: string
) {
  const { data: ownedItem, error: itemErr } = await supabase
    .from("user_items")
    .select("id, item_id, quantity")
    .eq("user_id", userId)
    .eq("item_id", itemId)
    .maybeSingle();

  if (itemErr || !ownedItem || (ownedItem.quantity || 0) < 1) {
    throw new NotFoundError("Item not found in your bag!");
  }

  const { data: itemData, error: metaErr } = await supabase
    .from("items")
    .select("id, name, description, category, effect, sprite_url")
    .eq("id", itemId)
    .maybeSingle();

  if (metaErr || !itemData) {
    throw new NotFoundError("Item registry data not found!");
  }

  return {
    ...ownedItem,
    item: itemData,
  };
}

/**
 * Handles Potions (healing) and Revives.
 */
export async function usePotionItem(
  supabase: SupabaseClient,
  userId: string,
  { itemId, userPokemonId }: UsePotionParams
) {
  // 1. Verify item ownership & details
  const ownedItem = await getOwnedItemWithDetails(supabase, userId, itemId);

  // 2. Verify Pokémon ownership
  const { data: ownedPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id, current_hp, nickname, pokemon:pokemon(name, hp)")
    .eq("user_id", userId)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!ownedPoke) {
    throw new NotFoundError("Target Pokémon not found in your deck!");
  }

  const itm: any = ownedItem.item;
  const effect: any = itm?.effect || {};
  const isRevive = itm?.category === "revive" || effect.type === "revive";
  const isHeal = itm?.category === "potion" || effect.type === "heal";

  const targetPoke: any = ownedPoke;
  const pokeSpecies: any = Array.isArray(targetPoke.pokemon) ? targetPoke.pokemon[0] : targetPoke.pokemon;
  const pokeName = (targetPoke.nickname || pokeSpecies?.name || "Pokémon").toUpperCase();
  const maxHp = Number(pokeSpecies?.hp ?? 100);
  const currentHp = Number(targetPoke.current_hp ?? maxHp);

  let newHp = currentHp;
  let message = "";

  if (isRevive) {
    if (currentHp > 0) {
      throw new BadRequestError(`${pokeName} has not fainted! Revives only work on fainted Pokémon.`);
    }
    const pct = (Number(effect.hp_percentage) || 50) / 100;
    newHp = Math.max(1, Math.round(maxHp * pct));
    message = `${pokeName} was revived with ${newHp}/${maxHp} HP!`;
  } else if (isHeal) {
    if (currentHp <= 0) {
      throw new BadRequestError(`${pokeName} is fainted! Use a Revive first.`);
    }
    if (currentHp >= maxHp) {
      throw new BadRequestError(`${pokeName} is already at full HP!`);
    }
    const healAmount =
      effect.amount === "full" || Number(effect.amount) >= 999
        ? maxHp
        : Number(effect.amount) || 20;
    newHp = Math.min(maxHp, currentHp + healAmount);
    message = `${pokeName} was healed to ${newHp}/${maxHp} HP (+${newHp - currentHp} HP)!`;
  } else {
    throw new BadRequestError(`This item is neither a potion nor a revive.`);
  }

  // 3. Save new HP
  const { error: updateErr } = await supabase
    .from("user_pokemon")
    .update({ current_hp: newHp })
    .eq("id", userPokemonId);

  if (updateErr) {
    throw new Error(`Failed to update Pokémon HP: ${updateErr.message}`);
  }

  // 4. Consume item
  await decrementUserItem(supabase, ownedItem.id, ownedItem.quantity);

  return {
    success: true,
    message,
    currentHp: newHp,
    maxHp,
    remainingQuantity: Math.max(0, ownedItem.quantity - 1),
  };
}

/**
 * Handles Ethers (single move PP restore) and Elixirs (all moves PP restore).
 */
export async function useEtherItem(
  supabase: SupabaseClient,
  userId: string,
  { itemId, userPokemonId, moveSlot }: UseEtherParams
) {
  // 1. Verify item ownership & details
  const ownedItem = await getOwnedItemWithDetails(supabase, userId, itemId);

  // 2. Verify Pokémon ownership
  const { data: ownedPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id, nickname, pokemon:pokemon(name)")
    .eq("user_id", userId)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!ownedPoke) {
    throw new NotFoundError("Target Pokémon not found in your deck!");
  }

  const itm: any = ownedItem.item;
  const effect: any = itm?.effect || {};
  const isRestoreSingle = effect.type === "restore_pp";

  const targetPoke: any = ownedPoke;
  const pokeSpecies: any = Array.isArray(targetPoke.pokemon) ? targetPoke.pokemon[0] : targetPoke.pokemon;
  const pokeName = (targetPoke.nickname || pokeSpecies?.name || "Pokémon").toUpperCase();

  // 3. Fetch equipped moves
  const { data: movesData, error: movesErr } = await supabase
    .from("user_pokemon_moves")
    .select("user_pokemon_id, attack_id, slot, current_pp, attacks(id, name, pp)")
    .eq("user_pokemon_id", userPokemonId)
    .order("slot", { ascending: true });

  if (movesErr || !movesData || movesData.length === 0) {
    throw new BadRequestError(`${pokeName} has no equipped moves to restore PP for!`);
  }

  const typedMoves = movesData as any[];
  let message = "";

  if (isRestoreSingle) {
    // Specific single move restoration (requires moveSlot 1..4)
    if (!moveSlot || moveSlot < 1 || moveSlot > 4) {
      throw new BadRequestError("Please specify which move slot (1 to 4) to restore PP for.");
    }

    const targetMove = typedMoves.find((m) => Number(m.slot) === Number(moveSlot));
    if (!targetMove) {
      throw new NotFoundError(`No move found in slot ${moveSlot}!`);
    }

    const maxPp = Number(targetMove.attacks?.pp || 20);
    const curPp = Number(targetMove.current_pp ?? maxPp);
    const moveName = String(targetMove.attacks?.name || "Move").toUpperCase();

    if (curPp >= maxPp) {
      throw new BadRequestError(`${moveName} is already at max PP (${curPp}/${maxPp})!`);
    }

    const addPp = effect.amount === "full" ? maxPp : Number(effect.amount) || 10;
    const newPp = Math.min(maxPp, curPp + addPp);

    const { error: ppErr } = await supabase
      .from("user_pokemon_moves")
      .update({ current_pp: newPp })
      .eq("user_pokemon_id", userPokemonId)
      .eq("slot", moveSlot);

    if (ppErr) {
      throw new Error(`Failed to restore PP: ${ppErr.message}`);
    }

    message = `Restored ${moveName}'s PP to ${newPp}/${maxPp}!`;
  } else {
    // Restore all moves (Elixir / Max Elixir)
    const anyNeedsRestore = typedMoves.some((m) => {
      const maxPp = Number(m.attacks?.pp || 20);
      const curPp = Number(m.current_pp ?? maxPp);
      return curPp < maxPp;
    });

    if (!anyNeedsRestore) {
      throw new BadRequestError(`All of ${pokeName}'s moves are already at max PP!`);
    }

    for (const m of typedMoves) {
      const maxPp = Number(m.attacks?.pp || 20);
      const curPp = Number(m.current_pp ?? maxPp);
      const addPp = effect.amount === "full" ? maxPp : Number(effect.amount) || 10;
      const newPp = Math.min(maxPp, curPp + addPp);

      await supabase
        .from("user_pokemon_moves")
        .update({ current_pp: newPp })
        .eq("user_pokemon_id", userPokemonId)
        .eq("slot", m.slot);
    }

    message = `Restored PP for all of ${pokeName}'s moves!`;
  }

  // 4. Consume item
  await decrementUserItem(supabase, ownedItem.id, ownedItem.quantity);

  return {
    success: true,
    message,
    remainingQuantity: Math.max(0, ownedItem.quantity - 1),
  };
}

/**
 * Handles Evolution Stones.
 */
export async function useEvolutionStoneItem(
  supabase: SupabaseClient,
  userId: string,
  { itemId, userPokemonId }: UseEvolutionStoneParams
) {
  // 1. Verify item ownership & details
  const ownedItem = await getOwnedItemWithDetails(supabase, userId, itemId);

  // 2. Verify Pokémon ownership
  const { data: ownedPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id, pokemon_id, nickname, pokemon:pokemon(id, name)")
    .eq("user_id", userId)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!ownedPoke) {
    throw new NotFoundError("Target Pokémon not found in your deck!");
  }

  const targetPoke: any = ownedPoke;
  const pokeSpecies: any = Array.isArray(targetPoke.pokemon) ? targetPoke.pokemon[0] : targetPoke.pokemon;
  const pokeName = (targetPoke.nickname || pokeSpecies?.name || "Pokémon").toUpperCase();

  const itm: any = ownedItem.item;
  const stoneName = (itm?.name || "Evolution Stone").toUpperCase();

  // 3. Verify evolution condition
  const { data: condData } = await supabase
    .from("evolution_conditions")
    .select(`
      evolution:pokemon_evolutions!inner (
        from_pokemon_id,
        to_pokemon_id,
        to:pokemon!to_pokemon_id (
          id,
          name,
          hp,
          attack,
          defense,
          speed,
          sprite_url
        )
      )
    `)
    .eq("required_item_id", itemId)
    .eq("evolution.from_pokemon_id", ownedPoke.pokemon_id)
    .maybeSingle();

  const evoObj: any = condData?.evolution;
  if (!evoObj || !evoObj.to_pokemon_id) {
    // Check if the Pokémon evolves via level-up instead
    const { data: levelEvo } = await supabase
      .from("evolution_conditions")
      .select(`
        condition_type,
        condition_value,
        evolution:pokemon_evolutions!inner (
          to:pokemon!to_pokemon_id(name)
        )
      `)
      .eq("evolution.from_pokemon_id", ownedPoke.pokemon_id)
      .maybeSingle();

    const evoData: any = levelEvo;
    if (evoData?.condition_type === "level") {
      const nextSpecies = (evoData.evolution?.to?.name || "its evolved form").toUpperCase();
      throw new BadRequestError(
        `${pokeName} does not evolve with ${stoneName}! ${pokeName} evolves into ${nextSpecies} at Level ${evoData.condition_value} by leveling up in battle.`
      );
    }

    throw new BadRequestError(`This ${stoneName} cannot evolve ${pokeName}!`);
  }

  // 4. Execute evolution
  const evoResult = await executeEvolution({
    supabase,
    userId,
    userPokemonId,
    targetPokemonId: evoObj.to_pokemon_id,
    itemId,
  });

  return {
    success: true,
    message: `${pokeName} evolved into ${evoResult.newSpeciesName}!`,
    remainingQuantity: evoResult.itemConsumed?.remainingQuantity ?? Math.max(0, ownedItem.quantity - 1),
    evolution: evoResult,
  };
}

/**
 * Handles Technical Machines (TMs).
 */
export async function useTmItem(
  supabase: SupabaseClient,
  userId: string,
  { itemId, userPokemonId, replaceSlot }: UseTmParams
) {
  // 1. Verify item ownership & details
  const ownedItem = await getOwnedItemWithDetails(supabase, userId, itemId);

  // 2. Verify Pokémon ownership
  const { data: ownedPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id, pokemon_id, nickname, pokemon:pokemon(name)")
    .eq("user_id", userId)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!ownedPoke) {
    throw new NotFoundError("Target Pokémon not found in your deck!");
  }

  const targetPoke: any = ownedPoke;
  const pokeSpecies: any = Array.isArray(targetPoke.pokemon) ? targetPoke.pokemon[0] : targetPoke.pokemon;
  const pokeName = (targetPoke.nickname || pokeSpecies?.name || "Pokémon").toUpperCase();

  const itm: any = ownedItem.item;
  const tmEffect: any = itm?.effect || {};
  const moveNameQuery = String(tmEffect.teaches_attack || "").trim().toLowerCase();

  if (!moveNameQuery) {
    throw new BadRequestError("This TM has no associated attack.");
  }

  // 3. Lookup attack record
  const { data: attackData } = await supabase
    .from("attacks")
    .select("id, name, pp, damage, category, type_id")
    .ilike("name", moveNameQuery)
    .maybeSingle();

  if (!attackData) {
    throw new NotFoundError(`Move "${moveNameQuery}" not found in attacks registry.`);
  }

  const attackName = attackData.name.toUpperCase();

  // 4. Verify compatibility with species in pokemon_attacks
  const { data: canLearn } = await supabase
    .from("pokemon_attacks")
    .select("attack_id")
    .eq("pokemon_id", ownedPoke.pokemon_id)
    .eq("attack_id", attackData.id)
    .eq("learn_method", "tm")
    .maybeSingle();

  if (!canLearn) {
    throw new BadRequestError(`${pokeName} is incompatible with this TM (${attackName})!`);
  }

  // 5. Fetch equipped moves
  const { data: currentMoves } = await supabase
    .from("user_pokemon_moves")
    .select("user_pokemon_id, attack_id, slot, current_pp, attacks(id, name)")
    .eq("user_pokemon_id", userPokemonId)
    .order("slot", { ascending: true });

  const moves = currentMoves || [];

  // Check if Pokémon already knows this move
  if (moves.some((m) => m.attack_id === attackData.id)) {
    throw new BadRequestError(`${pokeName} already knows ${attackName}!`);
  }

  const maxPp = Number(attackData.pp || 20);
  let finalSlot = 1;
  let message = "";

  if (moves.length < 4) {
    // Assign to lowest available slot
    const occupied = new Set(moves.map((m) => Number(m.slot)));
    while (occupied.has(finalSlot) && finalSlot <= 4) {
      finalSlot++;
    }

    const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
      user_pokemon_id: userPokemonId,
      attack_id: attackData.id,
      slot: finalSlot,
      current_pp: maxPp,
    });

    if (insErr) {
      throw new Error(`Failed to learn move: ${insErr.message}`);
    }

    message = `${pokeName} learned ${attackName} in slot ${finalSlot}!`;
  } else {
    // 4 moves already known - replaceSlot is mandatory
    const slotNum = Number(replaceSlot);
    if (!slotNum || slotNum < 1 || slotNum > 4) {
      throw new BadRequestError(`All 4 move slots are full! Please specify replaceSlot (1 to 4) to overwrite.`);
    }

    finalSlot = slotNum;
    const oldMove = moves.find((m) => Number(m.slot) === finalSlot);
    const oldMoveName = String((oldMove as any)?.attacks?.name || "old move").toUpperCase();

    // Delete existing move in this slot
    await supabase
      .from("user_pokemon_moves")
      .delete()
      .eq("user_pokemon_id", userPokemonId)
      .eq("slot", finalSlot);

    // Insert new move into this slot
    const { error: repErr } = await supabase.from("user_pokemon_moves").insert({
      user_pokemon_id: userPokemonId,
      attack_id: attackData.id,
      slot: finalSlot,
      current_pp: maxPp,
    });

    if (repErr) {
      throw new Error(`Failed to replace move: ${repErr.message}`);
    }

    message = `${pokeName} forgot ${oldMoveName} and learned ${attackName}!`;
  }

  // 6. Consume TM item
  await decrementUserItem(supabase, ownedItem.id, ownedItem.quantity);

  return {
    success: true,
    message,
    learnedMove: attackName,
    slot: finalSlot,
    remainingQuantity: Math.max(0, ownedItem.quantity - 1),
  };
}
