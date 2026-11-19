import { apiHandler, requireAuth, BadRequestError, NotFoundError } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const POST = apiHandler(async (request: Request) => {
  const { supabase, user } = await requireAuth();
  const userId = user.id;
  const body = await request.json().catch(() => ({}));
  const { userPokemonId, attackId, replaceSlot } = body;

  if (!userPokemonId || !attackId) {
    throw new BadRequestError("Missing required parameters: userPokemonId and attackId.");
  }

  // 1. Verify that user owns this user_pokemon
  const { data: userPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id, pokemon_id, level")
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!userPoke || userPoke.user_id !== userId) {
    throw new BadRequestError("You do not own this Pokémon.");
  }

  // 2. Verify attack exists and fetch its PP
  const { data: attackData } = await supabase
    .from("attacks")
    .select("id, name, pp")
    .eq("id", attackId)
    .maybeSingle();

  if (!attackData) {
    throw new NotFoundError("Attack not found.");
  }

  // 3. Verify attack is learnable by species via level_up at or below current level
  const { data: learnable } = await supabase
    .from("pokemon_attacks")
    .select("attack_id")
    .eq("pokemon_id", userPoke.pokemon_id)
    .eq("attack_id", attackId)
    .eq("learn_method", "level_up")
    .lte("unlock_level", userPoke.level || 1)
    .maybeSingle();

  if (!learnable) {
    throw new BadRequestError("This Pokémon cannot learn this move at its current level.");
  }

  // 4. Fetch current equipped moves
  const { data: currentMoves } = await supabase
    .from("user_pokemon_moves")
    .select("user_pokemon_id, attack_id, slot")
    .eq("user_pokemon_id", userPokemonId)
    .order("slot", { ascending: true });

  const alreadyLearned = currentMoves?.some((m) => m.attack_id === attackId);
  if (alreadyLearned) {
    throw new BadRequestError("This Pokémon already knows this move.");
  }

  const movesCount = currentMoves?.length || 0;
  const maxPp = Number(attackData.pp || 20);

  if (movesCount < 4) {
    // Determine the lowest available slot between 1 and 4
    const occupiedSlots = new Set((currentMoves || []).map((m) => Number(m.slot)));
    let targetSlot = 1;
    while (occupiedSlots.has(targetSlot) && targetSlot <= 4) {
      targetSlot++;
    }

    const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
      user_pokemon_id: userPokemonId,
      attack_id: attackId,
      slot: targetSlot,
      current_pp: maxPp,
    });

    if (insErr) {
      throw new Error(`Failed to learn move: ${insErr.message}`);
    }

    return {
      success: true,
      message: `Learned ${attackData.name.toUpperCase()} in slot ${targetSlot}!`,
      slot: targetSlot,
    };
  } else {
    // 4 moves already equipped: replacement slot is mandatory (1 - 4)
    const slot = Number(replaceSlot);
    if (!slot || slot < 1 || slot > 4) {
      throw new BadRequestError("All 4 move slots are full! Please specify replaceSlot (1 to 4).");
    }

    // Delete existing move in this slot
    await supabase
      .from("user_pokemon_moves")
      .delete()
      .eq("user_pokemon_id", userPokemonId)
      .eq("slot", slot);

    // Insert new move into this slot
    const { error: repErr } = await supabase.from("user_pokemon_moves").insert({
      user_pokemon_id: userPokemonId,
      attack_id: attackId,
      slot,
      current_pp: maxPp,
    });

    if (repErr) {
      throw new Error(`Failed to replace move: ${repErr.message}`);
    }

    return {
      success: true,
      message: `Replaced slot ${slot} with ${attackData.name.toUpperCase()}!`,
      slot,
    };
  }
});
