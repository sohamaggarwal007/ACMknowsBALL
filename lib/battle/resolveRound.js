import { checkAccuracy } from "./checkAccuracy.js";
import { determineTurnOrder } from "./determineTurnOrder.js";
import { calculateDamage } from "./calculateDamage.js";
import { getActivePokemon, isTeamWiped, normalizePlayerState } from "./battleState.js";
import { executeSwitch } from "./switchPokemon.js";
import {
  ensureStatusState,
  checkPreTurnIncapacitation,
  executeStatusMove,
  applySecondaryEffects,
  applyEndOfRoundStatusDamage,
} from "./statusEffects.js";

/**
 * Normalizes moves to a safe array so `.find()` or `.map()` never crashes
 */
function normalizeMoves(moves) {
  if (Array.isArray(moves)) return moves;
  if (moves && typeof moves === "object") return Object.values(moves);
  return [];
}

/**
 * Resolves a simultaneous 3v3 battle round according to the authoritative engine:
 * 1. Process all in-battle SWITCH actions first (before any attacks).
 * 2. Order remaining ATTACK actions by move priority, then active Pokemon speed, then tie-breaker.
 * 3. Execute attacks against the opponent's currently active Pokemon.
 * 4. Check for active fainting, dual fainting, team wipes, or FORCED_SWITCH transitions.
 */
export function resolveRound(battleState) {
  const roundLogs = [];
  const p1 = battleState.user1 || battleState.player1;
  const p2 = battleState.user2 || battleState.player2;

  if (!p1 || !p2) {
    return { battleState, roundLogs };
  }

  normalizePlayerState(p1);
  normalizePlayerState(p2);

  const roundNum = Number(battleState.round || 1);
  battleState.lastResolvedRound = roundNum;
  roundLogs.push(`--- Round ${roundNum} ---`);

  const p1Active = getActivePokemon(p1);
  const p2Active = getActivePokemon(p2);

  // Fallback moves if an action is missing or corrupted
  const defaultMove1 = (p1Active?.moves && p1Active.moves[0]) || {
    name: "Tackle",
    damage: 40,
    accuracy: 100,
    priority: 0,
    category: "physical",
    type: "normal",
    pp: 35,
    current_pp: 35,
  };
  const defaultMove2 = (p2Active?.moves && p2Active.moves[0]) || {
    name: "Tackle",
    damage: 40,
    accuracy: 100,
    priority: 0,
    category: "physical",
    type: "normal",
    pp: 35,
    current_pp: 35,
  };

  const action1 = p1.selectedAction || (p1.selectedMove ? { type: "ATTACK", move: p1.selectedMove } : { type: "ATTACK", move: defaultMove1 });
  const action2 = p2.selectedAction || (p2.selectedMove ? { type: "ATTACK", move: p2.selectedMove } : { type: "ATTACK", move: defaultMove2 });

  const recordedSwitches = [];

  // ==========================================
  // STEP 1: Process In-Battle Switches First
  // ==========================================
  if (action1.type === "SWITCH" && action1.targetIndex != null) {
    const swResult = executeSwitch(p1, action1.targetIndex);
    if (swResult.success) {
      roundLogs.push(swResult.log);
      recordedSwitches.push(swResult.event);
    }
  }

  if (action2.type === "SWITCH" && action2.targetIndex != null) {
    const swResult = executeSwitch(p2, action2.targetIndex);
    if (swResult.success) {
      roundLogs.push(swResult.log);
      recordedSwitches.push(swResult.event);
    }
  }

  // Refresh active references after switches have executed
  const currentActive1 = getActivePokemon(p1);
  const currentActive2 = getActivePokemon(p2);

  // ==========================================
  // Helper: Execute a Single Attack
  // ==========================================
  function executeAttack(attackerPlayer, defenderPlayer, move) {
    const attackerPoke = getActivePokemon(attackerPlayer);
    const defenderPoke = getActivePokemon(defenderPlayer);

    ensureStatusState(attackerPoke);
    ensureStatusState(defenderPoke);

    attackerPoke.moves = normalizeMoves(attackerPoke.moves);

    const defenderName = defenderPoke.name || defenderPoke.nickname || "Pokémon";
    const attackerName = attackerPoke.name || attackerPoke.nickname || "Pokémon";
    const defId = defenderPlayer.userId || defenderPlayer.id;

    // 0. Pre-turn Incapacitation Check (Sleep, Paralysis, Freeze, Flinch)
    const canMoveCheck = checkPreTurnIncapacitation(attackerPoke, roundLogs);
    if (!canMoveCheck.canMove) {
      return {
        targetFainted: false,
        damage: 0,
        skipped: true,
        moveName: move.name,
        reason: canMoveCheck.reason,
      };
    }

    // 1. Consume 1 PP from the move
    const foundMove = attackerPoke.moves.find(
      (m) =>
        (m.attack_id && (m.attack_id === move.attack_id || m.attack_id === move.id)) ||
        (m.name && m.name.toLowerCase() === move.name.toLowerCase())
    );
    if (foundMove) {
      const curPP = Number(foundMove.current_pp ?? foundMove.pp ?? 30);
      foundMove.current_pp = Math.max(0, curPP - 1);
      if (!foundMove.pp) foundMove.pp = 30;
    }

    // 2. Check Accuracy (100+ always hits)
    const accuracy = move.accuracy != null ? Number(move.accuracy) : 100;
    const hits = checkAccuracy(accuracy);

    if (!hits) {
      roundLogs.push(`${attackerPoke.name} used ${move.name}! The attack missed!`);
      return {
        targetFainted: false,
        damage: 0,
        missed: true,
        moveName: move.name,
        effectivenessDesc: "miss",
      };
    }

    // 3. Handle Protect
    if (defenderPoke.isProtected && (move.name || "").toLowerCase() !== "protect") {
      roundLogs.push(`${attackerPoke.name} used ${move.name}! ${defenderName} protected itself!`);
      return {
        targetFainted: false,
        damage: 0,
        protected: true,
        moveName: move.name,
      };
    }

    // 4. Handle Pure Status Moves
    const isStatus = (move.category || "").toLowerCase() === "status";
    if (isStatus) {
      executeStatusMove(attackerPoke, defenderPoke, move, roundLogs);
      return {
        targetFainted: false,
        damage: 0,
        isStatus: true,
        moveName: move.name,
      };
    }

    // 5. Determine Attack & Defense stats based on move category + Stat Stages
    const isSpecial = (move.category || "").toLowerCase() === "special";
    const attackStat = isSpecial
      ? Number(attackerPoke.special_attack || attackerPoke.attack || 1)
      : Number(attackerPoke.attack || 1);
    const defenseStat = isSpecial
      ? Number(defenderPoke.special_defense || defenderPoke.defense || 1)
      : Number(defenderPoke.defense || 1);

    const attackStage = isSpecial
      ? (attackerPoke.statStages.special_attack || 0)
      : (attackerPoke.statStages.attack || 0);
    const defenseStage = isSpecial
      ? (defenderPoke.statStages.special_defense || 0)
      : (defenderPoke.statStages.defense || 0);

    // 6. Calculate Damage (Base, Stat Stages, STAB, Type Effectiveness, Burn)
    const damageResult = calculateDamage({
      level: Number(attackerPoke.level || 1),
      power: Number(move.damage ?? 0),
      category: move.category || "physical",
      attackStat,
      defenseStat,
      attackStage,
      defenseStage,
      attackerStatus: attackerPoke.statusCondition,
      moveType: move.type || "normal",
      attackerType1: attackerPoke.type1,
      attackerType2: attackerPoke.type2,
      defenderType1: defenderPoke.type1,
      defenderType2: defenderPoke.type2,
    });

    const damage = Math.max(1, Number(damageResult.finalDamage || 1));

    // 7. Apply Damage directly to Defender's active Pokemon in party
    const curHp = Number(defenderPoke.hp ?? defenderPoke.rem_hel ?? 100);
    const newHp = Math.max(0, curHp - damage);

    defenderPoke.hp = newHp;
    defenderPoke.rem_hel = newHp;
    defenderPlayer.hp = newHp;
    if (defenderPlayer.poke) {
      defenderPlayer.poke.hp = newHp;
      defenderPlayer.poke.rem_hel = newHp;
    }
    if (defenderPlayer.pokemon) {
      defenderPlayer.pokemon.current_hp = newHp;
      defenderPlayer.pokemon.rem_hel = newHp;
    }

    let logText = `${attackerPoke.name} used ${move.name}! Dealt ${damage} damage to ${defenderPoke.name}.`;
    if (damageResult.effectivenessDesc === "immune") {
      logText += ` It had no effect!`;
    } else if (damageResult.effectivenessDesc === "super") {
      logText += ` It's super effective!`;
    } else if (damageResult.effectivenessDesc === "not_very") {
      logText += ` It's not very effective...`;
    }
    roundLogs.push(logText);

    // 8. Apply Secondary Effects from the database (burn, paralyze, drain, recoil, stat drops)
    applySecondaryEffects(attackerPoke, defenderPoke, move, damage, roundLogs);

    if (newHp <= 0) {
      defenderPoke.is_fainted = true;
      if (defenderPlayer.poke) defenderPlayer.poke.is_fainted = true;
      if (defenderPlayer.pokemon) defenderPlayer.pokemon.is_fainted = true;
      roundLogs.push(`${defenderName} fainted!`);
      return {
        targetFainted: true,
        defenderId: defId,
        defenderPokemonName: defenderName,
        attackerPokemonName: attackerName,
        damage,
        missed: false,
        moveName: move.name,
        effectivenessDesc: damageResult.effectivenessDesc,
      };
    }

    return {
      targetFainted: false,
      defenderId: defId,
      defenderPokemonName: defenderName,
      attackerPokemonName: attackerName,
      damage,
      missed: false,
      moveName: move.name,
      effectivenessDesc: damageResult.effectivenessDesc,
    };
  }

  // ==========================================
  // STEP 2: Determine and Execute Attack Actions
  // ==========================================
  const p1Attacking = action1.type === "ATTACK";
  const p2Attacking = action2.type === "ATTACK";

  let firstResult = null;
  let secondResult = null;
  let firstActorId = null;
  let secondActorId = null;

  if (p1Attacking && p2Attacking) {
    // Both players attack: determine turn order purely between attacks
    const m1 = action1.move || defaultMove1;
    const m2 = action2.move || defaultMove2;

    ensureStatusState(currentActive1);
    ensureStatusState(currentActive2);

    const speedMult1 = (currentActive1.statStages?.speed ? Math.max(-6, Math.min(6, currentActive1.statStages.speed)) : 0);
    const speedMult2 = (currentActive2.statStages?.speed ? Math.max(-6, Math.min(6, currentActive2.statStages.speed)) : 0);
    const sFactor1 = speedMult1 >= 0 ? (2 + speedMult1) / 2 : 2 / (2 + Math.abs(speedMult1));
    const sFactor2 = speedMult2 >= 0 ? (2 + speedMult2) / 2 : 2 / (2 + Math.abs(speedMult2));
    let effSpeed1 = Number(currentActive1.speed || 50) * sFactor1;
    let effSpeed2 = Number(currentActive2.speed || 50) * sFactor2;
    if (currentActive1.statusCondition === "paralysis") effSpeed1 *= 0.5;
    if (currentActive2.statusCondition === "paralysis") effSpeed2 *= 0.5;

    const participant1 = {
      playerId: p1.userId || p1.id,
      pokemonName: currentActive1.name,
      gameTag: p1.gameTag,
      priority: Number(m1.priority || 0),
      speed: Math.floor(effSpeed1),
      move: m1,
      isPlayer1: true,
    };

    const participant2 = {
      playerId: p2.userId || p2.id,
      pokemonName: currentActive2.name,
      gameTag: p2.gameTag,
      priority: Number(m2.priority || 0),
      speed: Math.floor(effSpeed2),
      move: m2,
      isPlayer1: false,
    };

    const [firstParticipant, secondParticipant] = determineTurnOrder(participant1, participant2);

    const firstAttacker = firstParticipant.isPlayer1 ? p1 : p2;
    const firstDefender = firstParticipant.isPlayer1 ? p2 : p1;
    firstActorId = firstAttacker.userId || firstAttacker.id;
    firstResult = executeAttack(firstAttacker, firstDefender, firstParticipant.move);

    // If first attack faints defender, defender cannot act!
    if (!firstResult.targetFainted) {
      const secondAttacker = secondParticipant.isPlayer1 ? p1 : p2;
      const secondDefender = secondParticipant.isPlayer1 ? p2 : p1;
      secondActorId = secondAttacker.userId || secondAttacker.id;
      secondResult = executeAttack(secondAttacker, secondDefender, secondParticipant.move);
    }
  } else if (p1Attacking && !p2Attacking) {
    // P1 attacks P2 (who switched or skipped)
    firstActorId = p1.userId || p1.id;
    firstResult = executeAttack(p1, p2, action1.move || defaultMove1);
  } else if (!p1Attacking && p2Attacking) {
    // P2 attacks P1 (who switched or skipped)
    firstActorId = p2.userId || p2.id;
    firstResult = executeAttack(p2, p1, action2.move || defaultMove2);
  }

  // ==========================================
  // STEP 2.5: Apply End-of-Round Status Damage (Burn / Poison)
  // ==========================================
  applyEndOfRoundStatusDamage(p1, p2, roundLogs);

  // ==========================================
  // STEP 3: Check Team Status & Phase Transitions
  // ==========================================
  const p1FinalActive = getActivePokemon(p1);
  const p2FinalActive = getActivePokemon(p2);

  if (p1FinalActive && Number(p1FinalActive.hp ?? p1FinalActive.rem_hel ?? 0) <= 0) {
    p1FinalActive.is_fainted = true;
  }
  if (p2FinalActive && Number(p2FinalActive.hp ?? p2FinalActive.rem_hel ?? 0) <= 0) {
    p2FinalActive.is_fainted = true;
  }

  const p1Wiped = isTeamWiped(p1);
  const p2Wiped = isTeamWiped(p2);

  const forcedSwitchPlayers = [];

  if (p1Wiped && p2Wiped) {
    // Both wiped simultaneously: Draw
    battleState.status = "FINISHED";
    battleState.phase = "FINISHED";
    battleState.isDraw = true;
    roundLogs.push("Both trainers have no conscious Pokémon remaining! It's a DRAW!");
  } else if (p1Wiped) {
    // P1 wiped: P2 wins
    battleState.status = "FINISHED";
    battleState.phase = "FINISHED";
    battleState.winner = p2.userId || p2.id;
    battleState.loser = p1.userId || p1.id;
    roundLogs.push(`All of ${p1.gameTag}'s Pokémon have fainted! ${p2.gameTag} wins!`);
  } else if (p2Wiped) {
    // P2 wiped: P1 wins
    battleState.status = "FINISHED";
    battleState.phase = "FINISHED";
    battleState.winner = p1.userId || p1.id;
    battleState.loser = p2.userId || p2.id;
    roundLogs.push(`All of ${p2.gameTag}'s Pokémon have fainted! ${p1.gameTag} wins!`);
  } else {
    // Check if one or both active Pokémon fainted and require forced switch
    if (p1FinalActive && p1FinalActive.is_fainted) {
      forcedSwitchPlayers.push(p1.userId || p1.id);
    }
    if (p2FinalActive && p2FinalActive.is_fainted) {
      forcedSwitchPlayers.push(p2.userId || p2.id);
    }

    if (forcedSwitchPlayers.length > 0) {
      battleState.phase = "FORCED_SWITCH";
      battleState.forcedSwitchPlayers = forcedSwitchPlayers;
      roundLogs.push("Choose your replacement Pokémon!");
    } else {
      // Normal progression to next round selection
      battleState.round = roundNum + 1;
      battleState.phase = "SELECTION";
      roundLogs.push(`Round ${battleState.round}: Select your next attack or switch!`);
    }
  }

  // Clear selections for next phase
  p1.selectedAction = null;
  p1.selectedMove = null;
  p1.ready = false;
  p2.selectedAction = null;
  p2.selectedMove = null;
  p2.ready = false;

  // Mirror synchronized states
  battleState.user1 = p1;
  battleState.user2 = p2;
  battleState.player1 = p1;
  battleState.player2 = p2;

  // Store structured round events for client animation orchestrator
  battleState.lastRoundEvents = {
    round: roundNum,
    switches: recordedSwitches,
    first: firstResult
      ? {
          actorId: firstActorId,
          ...firstResult,
        }
      : null,
    second: secondResult
      ? {
          actorId: secondActorId,
          ...secondResult,
        }
      : null,
    forcedSwitchPlayers,
  };

  battleState.logs = [...roundLogs.slice().reverse(), ...(battleState.logs || [])];

  return {
    battleState,
    roundLogs,
  };
}
