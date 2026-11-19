import type { SupabaseClient } from "@supabase/supabase-js";
import type { UnlockedMove } from "./types.ts";

export interface CheckUnlockedMovesParams {
  supabase: SupabaseClient;
  userPokemonId: string;
  speciesId: string;
  previousLevel: number;
  newLevel: number;
  declinedAttackIds?: (string | number)[];
}

export interface UnlockedMovesResult {
  unlockedMoves: UnlockedMove[];
  autoEquipMoves: UnlockedMove[];
  replacementRequiredMoves: UnlockedMove[];
  currentEquippedMovesCount: number;
}

/**
 * Finds level-up moves unlocked between previousLevel and newLevel.
 * Excludes already equipped moves and session-declined moves.
 * Distinguishes between moves that can be auto-equipped (if < 4 equipped)
 * and moves requiring replacement choice (if 4 equipped).
 */
export async function getUnlockedMoves(
  params: CheckUnlockedMovesParams
): Promise<UnlockedMovesResult> {
  const { supabase, userPokemonId, speciesId, previousLevel, newLevel, declinedAttackIds } = params;

  if (newLevel <= previousLevel) {
    return {
      unlockedMoves: [],
      autoEquipMoves: [],
      replacementRequiredMoves: [],
      currentEquippedMovesCount: 0,
    };
  }

  // 1. Fetch currently equipped moves for this user_pokemon
  const { data: equippedRows } = await supabase
    .from("user_pokemon_moves")
    .select("attack_id, slot")
    .eq("user_pokemon_id", userPokemonId)
    .order("slot", { ascending: true });

  const knownAttackIds = new Set<string>((equippedRows || []).map((m: any) => String(m.attack_id)));
  const currentEquippedCount = equippedRows?.length || 0;

  // 2. Filter session-declined moves (in-memory / client session)
  const declinedSet = new Set<string>((declinedAttackIds || []).map(String));

  // 3. Query pokemon_attacks strictly with learn_method = 'level_up'
  // Exclude TM moves!
  const { data: attackRows, error: attackErr } = await supabase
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
    .eq("pokemon_id", speciesId)
    .eq("learn_method", "level_up")
    .gt("unlock_level", previousLevel)
    .lte("unlock_level", newLevel)
    .order("unlock_level", { ascending: true });

  if (attackErr || !attackRows || attackRows.length === 0) {
    return {
      unlockedMoves: [],
      autoEquipMoves: [],
      replacementRequiredMoves: [],
      currentEquippedMovesCount: currentEquippedCount,
    };
  }

  // 4. Fetch types for display
  const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
  const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

  // 5. Filter out already known and declined moves
  const availableMoves: UnlockedMove[] = [];
  for (const row of attackRows as any[]) {
    const attackId = String(row.attack_id);
    if (knownAttackIds.has(attackId) || declinedSet.has(attackId)) {
      continue;
    }

    const atk = row.attacks;
    availableMoves.push({
      attack_id: attackId,
      name: atk?.name ? String(atk.name).toUpperCase() : "MOVE",
      damage: Number(atk?.damage || 0),
      accuracy: Number(atk?.accuracy ?? 100),
      pp: Number(atk?.pp || 20),
      category: String(atk?.category || "physical"),
      type: atk?.type_id ? typeMap.get(Number(atk.type_id)) || "normal" : "normal",
      unlock_level: Number(row.unlock_level),
      learn_method: "level_up",
      priority: Number(atk?.priority || 0),
    });
  }

  // 6. Partition into auto-equip (< 4 moves) and replacement required (== 4 moves)
  const remainingSlots = Math.max(0, 4 - currentEquippedCount);
  const autoEquipMoves = availableMoves.slice(0, remainingSlots);
  const replacementRequiredMoves = availableMoves.slice(remainingSlots);

  return {
    unlockedMoves: availableMoves,
    autoEquipMoves,
    replacementRequiredMoves,
    currentEquippedMovesCount: currentEquippedCount,
  };
}
