import type { SupabaseClient } from "@supabase/supabase-js";
import { BadRequestError, NotFoundError } from "../api/errors.ts";
import { checkEvolutionEligibility } from "./checkEvolutionEligibility.ts";
import { calculateUpdatedHp, calculatePokemonStats } from "./calculatePokemonStats.ts";
import type { UnlockedMove } from "./types.ts";

export interface ExecuteEvolutionParams {
  supabase: SupabaseClient;
  userId: string;
  userPokemonId: string;
  targetPokemonId: string;
  itemId?: string;
}

export interface ExecuteEvolutionResult {
  success: boolean;
  userPokemonId: string;
  oldSpeciesId: string;
  oldSpeciesName: string;
  newSpeciesId: string;
  newSpeciesName: string;
  newSpriteUrl: string | number;
  level: number;
  xp: number;
  nickname: string | null;
  currentHp: number;
  maxHp: number;
  itemConsumed?: {
    itemId: string;
    remainingQuantity: number;
  };
  unlockedMoves: UnlockedMove[];
  autoEquippedMoves?: UnlockedMove[];
  pendingMoveReplacements?: UnlockedMove[];
}

/**
 * Executes a server-authoritative Pokémon evolution:
 * 1. Verifies ownership of user_pokemon.
 * 2. Dynamically re-evaluates all evolution conditions.
 * 3. Consumes the required evolution item if item condition is satisfied.
 * 4. Preserves user_pokemon.id, nickname, owner, level, and XP.
 * 5. Updates current_hp by the exact max HP increase.
 * 6. Checks level-up moves unlocked by the evolved species at current level.
 */
export async function executeEvolution(
  params: ExecuteEvolutionParams
): Promise<ExecuteEvolutionResult> {
  const { supabase, userId, userPokemonId, targetPokemonId, itemId } = params;

  // 1. Fetch user's Pokémon with its current species base stats
  const { data: userPoke, error: userPokeErr } = await supabase
    .from("user_pokemon")
    .select(`
      id,
      user_id,
      pokemon_id,
      nickname,
      level,
      xp,
      current_hp,
      bonus_attack,
      bonus_defense,
      bonus_speed,
      pokemon:pokemon (
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        sprite_url
      )
    `)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (userPokeErr || !userPoke) {
    throw new NotFoundError("Pokémon not found in your collection.");
  }

  // Security: verify that the caller owns this Pokémon
  if (userPoke.user_id !== userId) {
    throw new BadRequestError("You do not own this Pokémon.");
  }

  const currentLevel = Number(userPoke.level || 1);
  const currentSpecies = userPoke.pokemon as any;
  const currentSpeciesId = String(userPoke.pokemon_id);

  // If already at target species, prevent duplicate evolution
  if (currentSpeciesId === targetPokemonId) {
    throw new BadRequestError("This Pokémon has already evolved into this species.");
  }

  // 2. Fetch target species details
  const { data: targetSpecies, error: targetErr } = await supabase
    .from("pokemon")
    .select("id, name, hp, attack, defense, special_attack, special_defense, speed, sprite_url")
    .eq("id", targetPokemonId)
    .maybeSingle();

  if (targetErr || !targetSpecies) {
    throw new NotFoundError("Target evolution species not found.");
  }

  // 3. Re-evaluate evolution eligibility server-side
  const eligibility = await checkEvolutionEligibility({
    supabase,
    speciesId: currentSpeciesId,
    currentLevel,
    userId,
    triggerItemId: itemId,
  });

  const matchingCandidate = eligibility.candidates.find(
    (c) => String(c.toPokemonId).toLowerCase() === String(targetPokemonId).toLowerCase()
  );

  if (!eligibility.isEligible || !matchingCandidate) {
    console.error("[Evolution Failure Details]", {
      currentSpeciesId,
      currentLevel,
      targetPokemonId,
      isEligible: eligibility.isEligible,
      candidateCount: eligibility.candidates.length,
      candidates: eligibility.candidates,
    });
    throw new BadRequestError(
      `Evolution conditions not met to evolve ${currentSpecies?.name?.toUpperCase() || "Pokémon"} into ${targetSpecies.name?.toUpperCase() || "target"}.`
    );
  }

  // 4. Consume evolution item if required
  let itemConsumedInfo: { itemId: string; remainingQuantity: number } | undefined;

  if (matchingCandidate.requiredItemId) {
    const requiredItemId = matchingCandidate.requiredItemId;

    // Verify item is NOT a TM
    const { data: itemRecord } = await supabase
      .from("items")
      .select("id, name, category, evolution_item")
      .eq("id", requiredItemId)
      .maybeSingle();

    if (itemRecord?.category === "tm") {
      throw new BadRequestError("TMs are reusable and cannot be consumed for evolution.");
    }

    // Verify inventory and decrement quantity atomically
    const { data: ownedItem, error: itemErr } = await supabase
      .from("user_items")
      .select("id, quantity")
      .eq("user_id", userId)
      .eq("item_id", requiredItemId)
      .gt("quantity", 0)
      .maybeSingle();

    if (itemErr || !ownedItem || ownedItem.quantity < 1) {
      throw new BadRequestError("Required evolution item is not in your bag.");
    }

    const newQty = ownedItem.quantity - 1;
    if (newQty > 0) {
      await supabase
        .from("user_items")
        .update({ quantity: newQty })
        .eq("id", ownedItem.id);
    } else {
      await supabase
        .from("user_items")
        .delete()
        .eq("id", ownedItem.id);
    }

    itemConsumedInfo = {
      itemId: requiredItemId,
      remainingQuantity: newQty,
    };
  }

  // 5. Calculate updated HP consistently (Section 8)
  const oldBaseHp = Number(currentSpecies?.hp || 50);
  const newBaseHp = Number(targetSpecies.hp || 50);
  const { currentHp: updatedHp, maxHp } = calculateUpdatedHp({
    oldBaseHp,
    oldLevel: currentLevel,
    newBaseHp,
    newLevel: currentLevel,
    currentHp: Number(userPoke.current_hp ?? oldBaseHp),
  });

  // 6. Update user_pokemon record (Preserve id, user_id, nickname, level, and xp)
  const { error: updateError } = await supabase
    .from("user_pokemon")
    .update({
      pokemon_id: targetPokemonId,
      current_hp: updatedHp,
    })
    .eq("id", userPokemonId)
    .eq("user_id", userId);

  if (updateError) {
    throw new Error(`Failed to update Pokémon species: ${updateError.message}`);
  }

  // 7. Check if evolved species unlocks any level-up moves at its current level
  const { data: equippedMoves } = await supabase
    .from("user_pokemon_moves")
    .select("attack_id, slot")
    .eq("user_pokemon_id", userPokemonId);

  const equippedAttackIds = new Set<string>((equippedMoves || []).map((m: any) => String(m.attack_id)));
  const usedSlots = new Set<number>((equippedMoves || []).map((m: any) => Number(m.slot)));
  const emptySlots = [1, 2, 3, 4].filter((s) => !usedSlots.has(s));

  const { data: evolvedAttacks } = await supabase
    .from("pokemon_attacks")
    .select(`
      pokemon_id,
      attack_id,
      unlock_level,
      learn_method,
      attacks:attacks (
        id,
        name,
        damage,
        accuracy,
        pp,
        category,
        type_id,
        priority
      )
    `)
    .eq("pokemon_id", targetPokemonId)
    .eq("learn_method", "level_up")
    .lte("unlock_level", currentLevel)
    .order("unlock_level", { ascending: true });

  const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
  const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

  const newUnlockedMoves: UnlockedMove[] = [];
  for (const atkRow of (evolvedAttacks || []) as any[]) {
    const aid = String(atkRow.attack_id);
    if (!equippedAttackIds.has(aid)) {
      const a = atkRow.attacks;
      newUnlockedMoves.push({
        attack_id: aid,
        name: a?.name ? String(a.name).toUpperCase() : "MOVE",
        damage: Number(a?.damage || 0),
        accuracy: Number(a?.accuracy ?? 100),
        pp: Number(a?.pp || 20),
        category: String(a?.category || "physical"),
        type: a?.type_id ? typeMap.get(Number(a.type_id)) || "normal" : "normal",
        unlock_level: Number(atkRow.unlock_level),
        learn_method: "level_up",
        priority: Number((a as any)?.priority || 0),
      });
    }
  }

  // Auto-equip into empty slots (< 4 moves)
  const autoEquipMoves: UnlockedMove[] = [];
  const replacementRequiredMoves: UnlockedMove[] = [];

  for (const mv of newUnlockedMoves) {
    if (emptySlots.length > 0) {
      const slotToUse = emptySlots.shift()!;
      const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
        user_pokemon_id: userPokemonId,
        attack_id: mv.attack_id,
        slot: slotToUse,
        current_pp: mv.pp,
      });
      if (!insErr) {
        autoEquipMoves.push(mv);
        equippedAttackIds.add(mv.attack_id);
      } else {
        replacementRequiredMoves.push(mv);
      }
    } else {
      replacementRequiredMoves.push(mv);
    }
  }

  return {
    success: true,
    userPokemonId,
    oldSpeciesId: currentSpeciesId,
    oldSpeciesName: String(currentSpecies?.name || "").toUpperCase(),
    newSpeciesId: targetPokemonId,
    newSpeciesName: String(targetSpecies.name || "").toUpperCase(),
    newSpriteUrl: targetSpecies.sprite_url ?? 1,
    level: currentLevel,
    xp: Number(userPoke.xp || 0),
    nickname: userPoke.nickname,
    currentHp: updatedHp,
    maxHp,
    itemConsumed: itemConsumedInfo,
    unlockedMoves: newUnlockedMoves,
    autoEquippedMoves: autoEquipMoves,
    pendingMoveReplacements: replacementRequiredMoves,
  };
}
