import { checkAccuracy } from "./checkAccuracy.js";
import { determineTurnOrder } from "./determineTurnOrder.js";
import { calculateDamage } from "./calculateDamage.js";

/**
 * Normalizes moves to a safe array so `.find()` or `.map()` never crashes
 */
function normalizeMoves(moves) {
  if (Array.isArray(moves)) return moves;
  if (moves && typeof moves === "object") return Object.values(moves);
  return [];
}

/**
 * Resolves a simultaneous battle round according to Section 1 of pokemon_pvp_attack_logic.md
 */
export function resolveRound(battleState) {
  const roundLogs = [];
  const p1 = battleState.user1 || battleState.player1;
  const p2 = battleState.user2 || battleState.player2;

  if (!p1 || !p2) {
    return { battleState, roundLogs };
  }

  // Ensure poke objects exist safely
  p1.poke = p1.poke || p1.pokemon || {};
  p2.poke = p2.poke || p2.pokemon || {};

  p1.poke.moves = normalizeMoves(p1.poke.moves);
  p2.poke.moves = normalizeMoves(p2.poke.moves);

  p1.poke.name = p1.poke.name || p1.poke.nickname || p1.gameTag || "POKÉMON";
  p2.poke.name = p2.poke.name || p2.poke.nickname || p2.gameTag || "ENEMY";

  // Default moves if selectedMove is missing
  const defaultMove1 = p1.poke.moves[0] || {
    name: "Tackle",
    damage: 40,
    accuracy: 100,
    priority: 0,
    category: "physical",
    type: "normal",
    pp: 35,
    current_pp: 35,
  };
  const defaultMove2 = p2.poke.moves[0] || {
    name: "Tackle",
    damage: 40,
    accuracy: 100,
    priority: 0,
    category: "physical",
    type: "normal",
    pp: 35,
    current_pp: 35,
  };

  const m1 = p1.selectedMove || defaultMove1;
  const m2 = p2.selectedMove || defaultMove2;

  const roundNum = Number(battleState.round || 1);
  roundLogs.push(`--- Round ${roundNum} ---`);

  // Build ActionOrderParticipants
  const p1Speed = Number(p1.poke?.speed || p1.pokemon?.pokemon?.speed || p1.pokemon?.speed || 50);
  const p2Speed = Number(p2.poke?.speed || p2.pokemon?.pokemon?.speed || p2.pokemon?.speed || 50);
  const p1Priority = Number(m1.priority || 0);
  const p2Priority = Number(m2.priority || 0);

  const action1 = {
    playerId: p1.userId || p1.id,
    pokemonName: p1.poke?.name,
    gameTag: p1.gameTag,
    priority: p1Priority,
    speed: p1Speed,
    move: m1,
    isPlayer1: true,
  };

  const action2 = {
    playerId: p2.userId || p2.id,
    pokemonName: p2.poke?.name,
    gameTag: p2.gameTag,
    priority: p2Priority,
    speed: p2Speed,
    move: m2,
    isPlayer1: false,
  };

  // Determine Turn Order (Priority -> Speed -> Random Tie-breaker)
  const [firstActor, secondActor] = determineTurnOrder(action1, action2);

  // Helper to execute single attack
  function executeAttack(actor, attackerPlayer, defenderPlayer) {
    const move = actor.move;
    const attackerPoke = attackerPlayer.poke || attackerPlayer.pokemon || {};
    const defenderPoke = defenderPlayer.poke || defenderPlayer.pokemon || {};

    // 1. Consume 1 PP in attacker's moves (safely normalized)
    attackerPoke.moves = normalizeMoves(attackerPoke.moves);
    const foundMove = attackerPoke.moves.find(
      (m) =>
        (m.attack_id && m.attack_id === move.attack_id) ||
        (m.name && m.name.toLowerCase() === move.name.toLowerCase())
    );
    if (foundMove) {
      const curPP = Number(foundMove.current_pp ?? foundMove.pp ?? 30);
      foundMove.current_pp = Math.max(0, curPP - 1);
      if (!foundMove.pp) {
        foundMove.pp = Number(foundMove.pp ?? 30);
      }
    }

    // 2. Check Accuracy (Accuracy >= 100 always hits)
    const accuracy = move.accuracy != null ? Number(move.accuracy) : 100;
    const hits = checkAccuracy(accuracy);

    if (!hits) {
      roundLogs.push(
        `${attackerPoke.name} used ${move.name}! The attack missed!`
      );
      return {
        targetFainted: false,
        damage: 0,
        missed: true,
        moveName: move.name,
        effectivenessDesc: "miss",
      };
    }

    // 3. Determine Attack & Defense stats based on move category from database
    const isSpecial = (move.category || "").toLowerCase() === "special";
    const attackStat = isSpecial
      ? Number(attackerPoke.special_attack || attackerPoke.attack || 1)
      : Number(attackerPoke.attack || 1);
    const defenseStat = isSpecial
      ? Number(defenderPoke.special_defense || defenderPoke.defense || 1)
      : Number(defenderPoke.defense || 1);

    // 4. Calculate Damage (Base Damage, STAB, Type Effectiveness)
    const damageResult = calculateDamage({
      level: Number(attackerPoke.level || 1),
      power: Number(move.damage ?? 0),
      category: move.category || "physical",
      attackStat,
      defenseStat,
      moveType: move.type || "normal",
      attackerType1: attackerPoke.type1,
      attackerType2: attackerPoke.type2,
      defenderType1: defenderPoke.type1,
      defenderType2: defenderPoke.type2,
    });

    const damage = Math.max(1, Number(damageResult.finalDamage || 1));

    // 5. Deduct HP from Defender (Synchronize across all representations)
    const currentHp = Number(
      defenderPlayer.hp ?? defenderPoke.rem_hel ?? defenderPoke.hp ?? 100
    );
    const newHp = Math.max(0, currentHp - damage);

    defenderPlayer.hp = newHp;
    defenderPoke.hp = newHp;
    defenderPoke.rem_hel = newHp;
    if (defenderPlayer.pokemon) {
      defenderPlayer.pokemon.current_hp = newHp;
      defenderPlayer.pokemon.rem_hel = newHp;
    }

    // 6. Log attack details
    let logText = `${attackerPoke.name} used ${move.name}! Dealt ${damage} damage.`;
    if (damageResult.effectivenessDesc === "immune") {
      logText += ` It had no effect on ${defenderPoke.name}!`;
    } else if (damageResult.effectivenessDesc === "super") {
      logText += ` It's super effective!`;
    } else if (damageResult.effectivenessDesc === "not_very") {
      logText += ` It's not very effective...`;
    }
    roundLogs.push(logText);

    // 7. Check if target fainted
    if (newHp <= 0) {
      roundLogs.push(
        `Enemy ${defenderPoke.name} fainted! ${attackerPlayer.gameTag} won the battle!`
      );
      return {
        targetFainted: true,
        damage,
        missed: false,
        moveName: move.name,
        effectivenessDesc: damageResult.effectivenessDesc,
      };
    }

    return {
      targetFainted: false,
      damage,
      missed: false,
      moveName: move.name,
      effectivenessDesc: damageResult.effectivenessDesc,
    };
  }

  // --- Step 1: First Pokémon Acts ---
  const firstAttacker = firstActor.isPlayer1 ? p1 : p2;
  const firstDefender = firstActor.isPlayer1 ? p2 : p1;

  const firstResult = executeAttack(firstActor, firstAttacker, firstDefender);
  let secondResult = null;

  if (firstResult.targetFainted) {
    // Battle ends immediately: Second Pokémon cannot act!
    battleState.status = "FINISHED";
    battleState.phase = "FINISHED";
    battleState.winner = firstAttacker.userId || firstAttacker.id;
    battleState.loser = firstDefender.userId || firstDefender.id;
  } else {
    // --- Step 2: Second Pokémon Acts (if still alive) ---
    const secondAttacker = secondActor.isPlayer1 ? p1 : p2;
    const secondDefender = secondActor.isPlayer1 ? p2 : p1;

    secondResult = executeAttack(
      secondActor,
      secondAttacker,
      secondDefender
    );

    if (secondResult.targetFainted) {
      battleState.status = "FINISHED";
      battleState.phase = "FINISHED";
      battleState.winner = secondAttacker.userId || secondAttacker.id;
      battleState.loser = secondDefender.userId || secondDefender.id;
    } else {
      // Both survived: advance round
      battleState.round = roundNum + 1;
      battleState.phase = "SELECTION";
      roundLogs.push(`Round ${battleState.round}: Select your next attack!`);
    }
  }

  // Clear selections for next round
  p1.selectedMove = null;
  p1.ready = false;
  p2.selectedMove = null;
  p2.ready = false;

  // Mirror and synchronize to both user1/user2 and player1/player2
  battleState.user1 = p1;
  battleState.user2 = p2;
  battleState.player1 = p1;
  battleState.player2 = p2;

  // Store structured round events for client animations & visual feedback
  battleState.lastRoundEvents = {
    round: roundNum,
    first: {
      actorId: firstAttacker.userId || firstAttacker.id,
      targetId: firstDefender.userId || firstDefender.id,
      ...firstResult,
    },
    second: secondResult
      ? {
          actorId: (secondActor.isPlayer1 ? p1 : p2).userId || (secondActor.isPlayer1 ? p1 : p2).id,
          targetId: (secondActor.isPlayer1 ? p2 : p1).userId || (secondActor.isPlayer1 ? p2 : p1).id,
          ...secondResult,
        }
      : null,
  };

  // Prepend new round logs
  battleState.logs = [...roundLogs.slice().reverse(), ...(battleState.logs || [])];

  return {
    battleState,
    roundLogs,
  };
}
