import type { SupabaseClient } from "@supabase/supabase-js";
import type { EvolutionEligibilityResult, EvolutionCandidate } from "./types.ts";

export interface CheckEvolutionEligibilityParams {
  supabase: SupabaseClient;
  speciesId: string;
  currentLevel: number;
  userId: string;
  triggerItemId?: string; // Optional: when evaluating eligibility for a specific used item
}

/**
 * Evaluates whether a Pokémon is eligible to evolve based on its species and condition groups.
 *
 * Rules (from Section 1 & Section 5):
 * - Conditions in the same condition_group are combined with AND (all must be satisfied).
 * - Different condition_groups are combined with OR (any group satisfies evolution).
 * - Supported condition types: 'level' and 'item'.
 * - Item conditions verify items.id, required_item_id, and player inventory quantity >= 1 in user_items.
 * - TMs are reusable and are never treated as evolution items.
 */
export async function checkEvolutionEligibility(
  params: CheckEvolutionEligibilityParams
): Promise<EvolutionEligibilityResult> {
  const { supabase, speciesId, currentLevel, userId, triggerItemId } = params;

  // 1. Fetch all evolutions starting from this species
  const { data: evolutions, error: evoError } = await supabase
    .from("pokemon_evolutions")
    .select(`
      id,
      from_pokemon_id,
      to_pokemon_id,
      to_pokemon:pokemon!pokemon_evolutions_to_pokemon_id_fkey (
        id,
        name,
        hp,
        attack,
        defense,
        speed,
        sprite_url
      ),
      conditions:evolution_conditions (
        id,
        condition_type,
        condition_value,
        condition_group,
        required_item_id,
        item:items (
          id,
          name,
          category,
          evolution_item
        )
      )
    `)
    .eq("from_pokemon_id", speciesId);

  if (evoError || !evolutions || evolutions.length === 0) {
    return { isEligible: false, candidates: [] };
  }

  // 2. Fetch player's owned items with quantity > 0
  const { data: userItems } = await supabase
    .from("user_items")
    .select("item_id, quantity")
    .eq("user_id", userId)
    .gt("quantity", 0);

  const inventoryMap = new Map<string, number>();
  for (const it of userItems || []) {
    inventoryMap.set(String(it.item_id), Number(it.quantity || 0));
  }

  // 3. Evaluate each evolution candidate
  const eligibleCandidates: EvolutionCandidate[] = [];

  for (const evo of evolutions as any[]) {
    const toPokemon = evo.to_pokemon;
    if (!toPokemon) continue;

    const conditions: any[] = evo.conditions || [];
    if (conditions.length === 0) continue;

    // Group conditions by condition_group
    const groupsMap = new Map<number, any[]>();
    for (const cond of conditions) {
      const g = Number(cond.condition_group || 1);
      if (!groupsMap.has(g)) groupsMap.set(g, []);
      groupsMap.get(g)!.push(cond);
    }

    // Check each group (OR logic between groups)
    for (const [groupNum, groupConditions] of groupsMap.entries()) {
      let allGroupConditionsMet = true;
      let reqLevel: number | undefined;
      let reqItemId: string | undefined;
      let reqItemName: string | undefined;

      // Check each condition in this group (AND logic within group)
      for (const cond of groupConditions) {
        const cType = String(cond.condition_type || "").toLowerCase().trim();

        if (cType === "level") {
          const minLvl = parseInt(String(cond.condition_value || "1"), 10);
          reqLevel = minLvl;
          if (currentLevel < minLvl) {
            allGroupConditionsMet = false;
            break;
          }
        } else if (cType === "item") {
          const neededItemId = cond.required_item_id;
          reqItemId = neededItemId;
          reqItemName = cond.item?.name;

          // If evaluation is triggered by a specific item, that item must match
          if (triggerItemId && triggerItemId !== neededItemId) {
            allGroupConditionsMet = false;
            break;
          }

          // Item must not be a TM (TMs are reusable and never evolution items)
          if (cond.item?.category === "tm") {
            allGroupConditionsMet = false;
            break;
          }

          // Player must own the required item with quantity >= 1
          const ownedQty = inventoryMap.get(String(neededItemId)) || 0;
          if (ownedQty < 1) {
            allGroupConditionsMet = false;
            break;
          }
        } else {
          // Unsupported or unknown condition type fails safety check
          allGroupConditionsMet = false;
          break;
        }
      }

      if (allGroupConditionsMet) {
        eligibleCandidates.push({
          evolutionId: evo.id,
          fromPokemonId: speciesId,
          fromPokemonName: "",
          toPokemonId: toPokemon.id,
          toPokemonName: String(toPokemon.name || "").toUpperCase(),
          toSpriteUrl: toPokemon.sprite_url ?? 1,
          conditionGroup: groupNum,
          conditionType: reqItemId ? "item" : "level",
          requiredLevel: reqLevel,
          requiredItemId: reqItemId,
          requiredItemName: reqItemName,
        });
        // One satisfied group is sufficient for this evolution route
        break;
      }
    }
  }

  return {
    isEligible: eligibleCandidates.length > 0,
    candidates: eligibleCandidates,
  };
}
