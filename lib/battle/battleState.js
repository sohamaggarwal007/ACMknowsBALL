/**
 * Resolves the active Pokemon for a given player safely.
 */
export function getActivePokemon(player) {
  if (!player) return null;
  const team = Array.isArray(player.team) ? player.team : [];
  const idx = Number(player.activePokemonIndex ?? 0);
  if (team[idx]) return team[idx];
  // Fallback to first alive Pokemon, or first element, or player.poke
  const alive = team.find((p) => Number(p.hp ?? p.rem_hel ?? 0) > 0);
  if (alive) return alive;
  return team[0] || player.poke || player.pokemon || null;
}

/**
 * Checks whether all Pokemon in a player's team have fainted (hp <= 0).
 */
export function isTeamWiped(player) {
  if (!player) return true;
  const team = Array.isArray(player.team) ? player.team : [];
  if (team.length === 0) {
    const singleHp = Number(player.hp ?? player.poke?.hp ?? player.poke?.rem_hel ?? 0);
    return singleHp <= 0 || Boolean(player.is_fainted);
  }
  return team.every((p) => Number(p.hp ?? p.rem_hel ?? 0) <= 0 || Boolean(p.is_fainted));
}

/**
 * Returns the index of the next non-fainted Pokemon in party order,
 * or -1 if no alive Pokemon remain.
 */
export function getNextAliveIndex(player) {
  if (!player) return -1;
  const team = Array.isArray(player.team) ? player.team : [];
  for (let i = 0; i < team.length; i++) {
    if (i !== player.activePokemonIndex && Number(team[i]?.hp ?? team[i]?.rem_hel ?? 0) > 0) {
      return i;
    }
  }
  return -1;
}

/**
 * Normalizes player state ensuring team array and activePokemonIndex are consistent.
 */
export function normalizePlayerState(player) {
  if (!player) return player;
  if (!Array.isArray(player.team) || player.team.length === 0) {
    const single = player.poke || player.pokemon || {};
    player.team = [single];
    player.activePokemonIndex = 0;
  }

  if (player.activePokemonIndex == null || player.activePokemonIndex < 0 || player.activePokemonIndex >= player.team.length) {
    player.activePokemonIndex = 0;
  }

  // Ensure HP mirrors to player.hp and poke for backward-compatibility
  const active = getActivePokemon(player);
  if (active) {
    const curHp = Math.max(0, Number(active.hp ?? active.rem_hel ?? 100));
    const maxHp = Math.max(1, Number(active.max_hp || active.base_hp || (curHp > 0 ? curHp : 100)));
    player.hp = curHp;
    player.maxHp = maxHp;
    player.poke = active;
  }

  return player;
}
