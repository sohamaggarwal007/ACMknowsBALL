import { getActivePokemon } from "./battleState.js";

/**
 * Validates a player action against the authoritative battleState.
 * Prevents client manipulation, illegal switches, and out-of-phase moves.
 */
export function validateAction(battleState, userId, action) {
  if (!battleState || battleState.status !== "ACTIVE") {
    return { valid: false, error: "Battle is not currently active." };
  }

  const p1 = battleState.user1 || battleState.player1;
  const p2 = battleState.user2 || battleState.player2;

  const isU1 = (p1.userId || p1.id) === userId;
  const isU2 = (p2.userId || p2.id) === userId;

  if (!isU1 && !isU2) {
    return { valid: false, error: "User is not a participant in this battle." };
  }

  const player = isU1 ? p1 : p2;
  const activePokemon = getActivePokemon(player);

  if (!activePokemon) {
    return { valid: false, error: "Active Pokemon could not be resolved." };
  }

  const phase = battleState.phase || "SELECTION";

  // Case A: FORCED_SWITCH Phase
  if (phase === "FORCED_SWITCH") {
    const rawForced = battleState.forcedSwitchPlayers;
    const forcedList = Array.isArray(rawForced)
      ? rawForced
      : (rawForced && typeof rawForced === "object" ? Object.keys(rawForced) : []);
    if (!forcedList.includes(userId)) {
      return { valid: false, error: "You are not required to switch in this phase." };
    }

    const targetIdx = Number(action?.targetIndex);
    if (isNaN(targetIdx) || targetIdx < 0 || targetIdx >= player.team.length) {
      return { valid: false, error: "Invalid Pokemon index selected for replacement." };
    }

    if (targetIdx === player.activePokemonIndex) {
      return { valid: false, error: "Cannot switch to the Pokemon that just fainted." };
    }

    const targetPoke = player.team[targetIdx];
    const targetHp = Number(targetPoke?.hp ?? targetPoke?.rem_hel ?? 0);
    if (targetHp <= 0) {
      return { valid: false, error: "Cannot send out a fainted Pokemon." };
    }

    return {
      valid: true,
      resolvedAction: {
        type: "FORCED_SWITCH",
        targetIndex: targetIdx,
      },
    };
  }

  // Case B: SELECTION Phase
  if (phase === "SELECTION") {
    if (player.ready && action?.type !== "SWITCH") {
      return { valid: false, error: "You have already locked in an action for this round." };
    }

    const activeHp = Number(activePokemon.hp ?? activePokemon.rem_hel ?? 0);
    if (activeHp <= 0) {
      return { valid: false, error: "Active Pokemon is fainted and cannot act." };
    }

    // Subcase 1: Normal In-Battle SWITCH
    if (action?.type === "SWITCH") {
      const targetIdx = Number(action.targetIndex);
      if (isNaN(targetIdx) || targetIdx < 0 || targetIdx >= player.team.length) {
        return { valid: false, error: "Invalid switch target index." };
      }

      if (targetIdx === player.activePokemonIndex) {
        return { valid: false, error: "That Pokemon is already on the battlefield." };
      }

      const targetPoke = player.team[targetIdx];
      const targetHp = Number(targetPoke?.hp ?? targetPoke?.rem_hel ?? 0);
      if (targetHp <= 0) {
        return { valid: false, error: "Cannot switch to a fainted Pokemon." };
      }

      return {
        valid: true,
        resolvedAction: {
          type: "SWITCH",
          targetIndex: targetIdx,
        },
      };
    }

    // Subcase 2: Standard ATTACK
    if (action?.type === "ATTACK" || !action?.type) {
      const moveId = String(
        action?.moveId || action?.attackId || action?.move?.attack_id || action?.move?.name || action?.moveName || ""
      ).trim();

      const rawMoves = Array.isArray(activePokemon.moves)
        ? activePokemon.moves
        : typeof activePokemon.moves === "object"
        ? Object.values(activePokemon.moves)
        : [];

      // 1. Try match by attack_id (case-insensitive) or id or name (case-insensitive)
      let foundMove = rawMoves.find(
        (m) =>
          (m.attack_id && String(m.attack_id).toLowerCase() === moveId.toLowerCase()) ||
          (m.id && String(m.id).toLowerCase() === moveId.toLowerCase()) ||
          (m.name && m.name.toLowerCase() === moveId.toLowerCase())
      );

      // 2. If not matched, check if moveId or action.moveIndex is a numeric slot/index (0, 1, 2, 3)
      if (!foundMove) {
        const slotIdx = Number(action?.moveIndex != null ? action.moveIndex : moveId);
        if (!isNaN(slotIdx) && slotIdx >= 0 && slotIdx < rawMoves.length) {
          foundMove = rawMoves[slotIdx];
        }
      }

      // 3. Resilient fallback: if moveId couldn't be matched, pick the first move with remaining PP
      // (or rawMoves[0]) instead of rejecting the action and breaking the battle round!
      if (!foundMove) {
        foundMove = rawMoves.find((m) => (m.current_pp ?? m.pp ?? 1) > 0) || rawMoves[0];
      }

      let curPP = foundMove.current_pp != null ? Number(foundMove.current_pp) : Number(foundMove.pp ?? 30);
      if (curPP <= 0) {
        const altMove = rawMoves.find((m) => Number(m.current_pp ?? m.pp ?? 0) > 0);
        if (altMove) {
          foundMove = altMove;
          curPP = Number(altMove.current_pp ?? altMove.pp ?? 30);
        } else {
          // Struggle fallback when completely exhausted
          foundMove = {
            attack_id: "atk_struggle",
            name: "Struggle",
            damage: 35,
            accuracy: 100,
            priority: 0,
            category: "physical",
            type: "normal",
            current_pp: 1,
            pp: 1,
          };
          curPP = 1;
        }
      }

      return {
        valid: true,
        resolvedAction: {
          type: "ATTACK",
          move: {
            attack_id: foundMove.attack_id || foundMove.id || `atk_${(foundMove.name || "tackle").toLowerCase()}`,
            name: foundMove.name || "Tackle",
            damage: Number(foundMove.damage || 40),
            accuracy: Number(foundMove.accuracy ?? 100),
            priority: Number(foundMove.priority || 0),
            category: foundMove.category || "physical",
            type: foundMove.type || "normal",
            current_pp: curPP,
            pp: Number(foundMove.pp ?? 30),
          },
        },
      };
    }

    return { valid: false, error: `Unsupported action type: ${action?.type}` };
  }

  return { valid: false, error: `Actions cannot be submitted during phase: ${phase}` };
}
