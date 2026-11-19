import { getActivePokemon } from "./battleState.js";

/**
 * Pure execution of switching a player's active Pokemon.
 * Updates player.activePokemonIndex, synchronizes active references, and returns log & event data.
 */
export function executeSwitch(player, targetIndex) {
  if (!player || !Array.isArray(player.team)) {
    return { success: false, error: "Invalid player or team state." };
  }

  const oldIndex = player.activePokemonIndex ?? 0;
  const newIndex = Number(targetIndex);

  if (newIndex < 0 || newIndex >= player.team.length) {
    return { success: false, error: "Target Pokemon index out of bounds." };
  }

  const oldPoke = player.team[oldIndex] || getActivePokemon(player);
  const newPoke = player.team[newIndex];

  const targetHp = Number(newPoke?.hp ?? newPoke?.rem_hel ?? 0);
  if (targetHp <= 0) {
    return { success: false, error: "Cannot switch to a fainted Pokemon." };
  }

  // Update authoritative pointer
  player.activePokemonIndex = newIndex;

  // Mirror convenience stats for backward compatibility
  newPoke.is_fainted = false;
  player.hp = targetHp;
  player.maxHp = Math.max(1, Number(newPoke.max_hp || newPoke.hp || 100));
  player.poke = newPoke;
  player.pokemon = newPoke;
  if (oldPoke && Number(oldPoke.hp ?? oldPoke.rem_hel ?? 0) <= 0) {
    oldPoke.is_fainted = true;
  }

  const oldName = oldPoke?.name || oldPoke?.nickname || "Pokémon";
  const newName = newPoke?.name || newPoke?.nickname || "Pokémon";
  const log = `${player.gameTag} withdrew ${oldName} and sent out ${newName}!`;

  return {
    success: true,
    log,
    event: {
      playerId: player.userId || player.id,
      fromIndex: oldIndex,
      toIndex: newIndex,
      fromPokemon: oldName,
      toPokemon: newName,
    },
  };
}
