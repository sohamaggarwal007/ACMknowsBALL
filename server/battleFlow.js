import {
  redis,
  getBattleState,
  saveBattleState,
  clearUserActiveBattle,
} from "../lib/redis.js";
import {
  resolveRound,
  executeSwitch,
  getActivePokemon,
  getNextAliveIndex,
  isTeamWiped,
} from "../lib/battle/index.js";
import {
  ROUND_TIME_LIMIT_MS,
  FORCED_SWITCH_TIME_LIMIT_MS,
  ANIMATION_BUFFER_MS,
  DISCONNECT_TIMEOUT_MS,
} from "./constants.js";
import { supabase, settleBattleCoins, persistBattlePokemonStats } from "./db.js";
import { awardBattleProgression } from "../lib/progression/index.ts";
import { getDefaultMoveForPlayer, getMatchBet } from "./pokemonHelper.js";

// Concurrency locks per room to prevent race conditions
export const roomLocks = new Map();
// Active timers per room
export const roomTimers = new Map();
// Active disconnect grace-period timers per room
export const disconnectTimers = new Map();

/**
 * Executes a function under a room lock to prevent concurrent state updates.
 */
export function withRoomLock(roomId, fn) {
  const prev = roomLocks.get(roomId) || Promise.resolve();
  const next = (async () => {
    try {
      await prev;
    } catch {}
    return fn();
  })();
  roomLocks.set(roomId, next);
  next.finally(() => {
    if (roomLocks.get(roomId) === next) {
      roomLocks.delete(roomId);
    }
  });
  return next;
}

/**
 * Clears the active round or forced switch timer for a room.
 */
export function clearRoundTimer(roomId) {
  if (roomTimers.has(roomId)) {
    clearTimeout(roomTimers.get(roomId));
    roomTimers.delete(roomId);
  }
}

/**
 * Clears the active disconnect countdown timer for a room.
 */
export function clearDisconnectTimer(roomId) {
  if (disconnectTimers.has(roomId)) {
    clearTimeout(disconnectTimers.get(roomId));
    disconnectTimers.delete(roomId);
  }
}

/**
 * Executes round resolution when both players have submitted actions or round timer expired.
 */
export async function executeRoundResolution(io, roomId, battleState) {
  clearRoundTimer(roomId);

  // Concurrency guard: reject duplicate resolution for the same round
  if (battleState.lastResolvedRound === battleState.round) {
    console.log(`[executeRoundResolution] Aborting duplicate resolution for room ${roomId}, round ${battleState.round}`);
    return;
  }

  battleState.phase = "RESOLVING";
  io.to(roomId).emit("battle_state", battleState);

  let updatedState;
  try {
    const result = resolveRound(battleState);
    updatedState = result.battleState;
  } catch (roundErr) {
    console.error("[resolveRound Execution Error]:", roundErr);
    // Safe fallback: increment round and reset flags so battle never freezes
    battleState.round = (battleState.round || 1) + 1;
    battleState.phase = "SELECTION";
    if (battleState.user1) {
      battleState.user1.ready = false;
      battleState.user1.selectedAction = null;
      battleState.user1.selectedMove = null;
    }
    if (battleState.user2) {
      battleState.user2.ready = false;
      battleState.user2.selectedAction = null;
      battleState.user2.selectedMove = null;
    }
    updatedState = battleState;
  }

  if (updatedState.status === "FINISHED") {
    clearRoundTimer(roomId);
    clearDisconnectTimer(roomId);
    const coinBet = getMatchBet(roomId, updatedState);
    updatedState.coin_bet = coinBet;
    updatedState.betAmount = coinBet;
    updatedState.pot = coinBet * 2;

    // Synchronously clear active battle mappings for both players immediately so they can re-queue!
    const p1 = updatedState.user1 || updatedState.player1;
    const p2 = updatedState.user2 || updatedState.player2;
    if (p1) await clearUserActiveBattle(p1.userId || p1.id);
    if (p2) await clearUserActiveBattle(p2.userId || p2.id);

    // 1. Immediately save and broadcast finished battle state so clients see final hit & faint instantly!
    await saveBattleState(roomId, updatedState);
    io.to(roomId).emit("battle_state", updatedState);

    // 2. Perform DB settlements asynchronously in the background without blocking client animations
    (async () => {
      try {
        if (!updatedState.isDraw) {
          const winnerId = updatedState.winner;
          const loserId = updatedState.loser;
          try {
            await settleBattleCoins(winnerId, loserId, coinBet);
          } catch (settleErr) {
            console.error("[Coin Settle Error]:", settleErr);
          }
        } else {
          console.log(`[Battle Settle] Room ${roomId} concluded in a DRAW. No coin transfers.`);
        }

        // Settle XP, Level-Up, Unlocked Moves, and Evolution Eligibility
        if (supabase) {
          try {
            const progression = await awardBattleProgression({
              roomId,
              battleState: updatedState,
              supabase,
              redisClient: redis,
            });
            updatedState.progression = progression;
            await saveBattleState(roomId, updatedState);
            io.to(roomId).emit("battle_settlement", progression);
            io.to(roomId).emit("battle_state", updatedState);
          } catch (progErr) {
            console.error("[Progression Settle Error]:", progErr);
          }
        }

        // Persist final HP and PP to Supabase for all Pokémon in both teams
        try {
          await persistBattlePokemonStats(updatedState);
        } catch (saveStatsErr) {
          console.error("[Persist Pokemon Stats Error]:", saveStatsErr);
        }
      } catch (bgErr) {
        console.error("[Background Battle Settlement Error]:", bgErr);
      }
    })();
    return;
  } else if (updatedState.phase === "FORCED_SWITCH") {
    // Schedule 10-second timer for forced replacement (+ animation buffer)
    updatedState.turnDeadline = Date.now() + FORCED_SWITCH_TIME_LIMIT_MS + ANIMATION_BUFFER_MS;
    scheduleForcedSwitchTimer(io, roomId);
  } else {
    // Schedule 20-second timer for the next round (+ animation buffer)
    updatedState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS + ANIMATION_BUFFER_MS;
    scheduleRoundTimer(io, roomId);
  }

  await saveBattleState(roomId, updatedState);
  io.to(roomId).emit("battle_state", updatedState);
}

/**
 * Schedules a 10-second auto-replacement timer for FORCED_SWITCH phase.
 */
export function scheduleForcedSwitchTimer(io, roomId) {
  clearRoundTimer(roomId);

  const timer = setTimeout(async () => {
    withRoomLock(roomId, async () => {
      try {
        console.log(`[Forced Switch Timeout] Room ${roomId}. Auto-replacing fainted Pokémon for idle player(s).`);
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE" || battleState.phase !== "FORCED_SWITCH") return;

        // Freeze autoplay if a player is disconnected
        if (battleState.disconnectedPlayerId) {
          console.log(`[Forced Switch Timer] Paused for room ${roomId} due to disconnected player.`);
          return;
        }

        const p1 = battleState.user1 || battleState.player1;
        const p2 = battleState.user2 || battleState.player2;
        const rawForced = battleState.forcedSwitchPlayers;
        const forcedList = Array.isArray(rawForced)
          ? rawForced
          : (rawForced && typeof rawForced === "object" ? Object.keys(rawForced) : []);

        for (const uid of forcedList) {
          const player = (p1.userId || p1.id) === uid ? p1 : (p2.userId || p2.id) === uid ? p2 : null;
          if (player) {
            const nextIdx = getNextAliveIndex(player);
            if (nextIdx !== -1) {
              executeSwitch(player, nextIdx);
              const newActive = getActivePokemon(player);
              player.poke = newActive;
              player.hp = Number(newActive.hp ?? newActive.rem_hel ?? 100);
              player.maxHp = Number(newActive.max_hp ?? 100);
              player.ready = false;
              player.selectedAction = null;
              player.selectedMove = null;
            }
          }
        }

        battleState.user1 = p1;
        battleState.player1 = p1;
        battleState.user2 = p2;
        battleState.player2 = p2;

        // Check if any team wiped during timeout replacement
        const p1Wiped = isTeamWiped(p1);
        const p2Wiped = isTeamWiped(p2);
        if (p1Wiped || p2Wiped) {
          clearRoundTimer(roomId);
          battleState.status = "FINISHED";
          battleState.phase = "FINISHED";
          if (p1Wiped && p2Wiped) {
            battleState.isDraw = true;
          } else if (p1Wiped) {
            battleState.winner = p2.userId || p2.id;
            battleState.loser = p1.userId || p1.id;
          } else {
            battleState.winner = p1.userId || p1.id;
            battleState.loser = p2.userId || p2.id;
          }
          const coinBet = getMatchBet(roomId, battleState);
          battleState.coin_bet = coinBet;
          battleState.betAmount = coinBet;
          battleState.pot = coinBet * 2;
          if (!battleState.isDraw) {
            await settleBattleCoins(battleState.winner, battleState.loser, coinBet);
          }
          await saveBattleState(roomId, battleState);
          io.to(roomId).emit("battle_state", battleState);
          return;
        }

        battleState.forcedSwitchPlayers = [];
        battleState.round = (battleState.round || 1) + 1;
        battleState.phase = "SELECTION";
        battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
        scheduleRoundTimer(io, roomId);

        await saveBattleState(roomId, battleState);
        io.to(roomId).emit("battle_state", battleState);
      } catch (err) {
        console.error("[Forced Switch Timer Error]:", err);
      }
    });
  }, FORCED_SWITCH_TIME_LIMIT_MS + ANIMATION_BUFFER_MS);

  roomTimers.set(roomId, timer);
}

/**
 * Schedules a disconnect grace-period countdown (Chess.com style).
 * If the disconnected player does not rejoin before DISCONNECT_TIMEOUT_MS,
 * the remaining player is authoritatively awarded the victory by abandonment.
 */
export function scheduleDisconnectTimer(io, roomId, disconnectedUserId) {
  clearDisconnectTimer(roomId);

  const timer = setTimeout(async () => {
    withRoomLock(roomId, async () => {
      try {
        console.log(`[Disconnect Timeout] Room ${roomId}. Player ${disconnectedUserId} failed to reconnect within timeout.`);
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE") return;

        // Ensure the player is still marked as disconnected
        if (String(battleState.disconnectedPlayerId) !== String(disconnectedUserId)) return;

        const p1 = battleState.user1 || battleState.player1;
        const p2 = battleState.user2 || battleState.player2;
        const p1Id = p1?.userId || p1?.id;
        const p2Id = p2?.userId || p2?.id;
        const isU1 = String(p1Id) === String(disconnectedUserId);
        const winnerId = isU1 ? p2Id : p1Id;
        const disconnectedName = isU1 ? p1?.gameTag : p2?.gameTag;
        const winnerName = isU1 ? p2?.gameTag : p1?.gameTag;

        clearRoundTimer(roomId);
        clearDisconnectTimer(roomId);

        battleState.status = "FINISHED";
        battleState.phase = "FINISHED";
        battleState.winner = winnerId;
        battleState.loser = disconnectedUserId;
        battleState.finishReason = "ABANDONED";
        battleState.disconnectedPlayerId = null;
        battleState.disconnectDeadline = null;
        battleState.logs = [
          `${disconnectedName} failed to reconnect in time. ${winnerName} wins by abandonment!`,
          ...(battleState.logs || [])
        ];

        const coinBet = getMatchBet(roomId, battleState);
        battleState.coin_bet = coinBet;
        battleState.betAmount = coinBet;
        battleState.pot = coinBet * 2;

        await clearUserActiveBattle(winnerId);
        await clearUserActiveBattle(disconnectedUserId);
        await saveBattleState(roomId, battleState);
        io.to(roomId).emit("battle_state", battleState);
        settleBattleCoins(winnerId, disconnectedUserId, coinBet).catch((err) =>
          console.error("[Disconnect Coin Settle Error]:", err)
        );
      } catch (err) {
        console.error("[Disconnect Timer Error]:", err);
      }
    });
  }, DISCONNECT_TIMEOUT_MS);

  disconnectTimers.set(roomId, timer);
}

/**
 * Schedules a 20-second auto-attack timer for SELECTION phase.
 */
export function scheduleRoundTimer(io, roomId) {
  clearRoundTimer(roomId);

  const timer = setTimeout(async () => {
    withRoomLock(roomId, async () => {
      try {
        console.log(`[Timer Expired] Room ${roomId} round timed out. Auto-selecting moves for idle player(s).`);
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE" || battleState.phase !== "SELECTION") return;

        // Freeze autoplay if a player is disconnected
        if (battleState.disconnectedPlayerId) {
          console.log(`[Auto-Round Timer] Paused for room ${roomId} because player ${battleState.disconnectedPlayerId} is disconnected.`);
          return;
        }

        const p1 = battleState.user1 || battleState.player1;
        const p2 = battleState.user2 || battleState.player2;
        if (!p1 || !p2) return;

        if (!p1.ready || !p1.selectedAction) {
          const defMove = getDefaultMoveForPlayer(p1);
          p1.selectedAction = { type: "ATTACK", move: defMove };
          p1.selectedMove = defMove;
          p1.ready = true;
        }

        if (!p2.ready || !p2.selectedAction) {
          const defMove = getDefaultMoveForPlayer(p2);
          p2.selectedAction = { type: "ATTACK", move: defMove };
          p2.selectedMove = defMove;
          p2.ready = true;
        }

        battleState.user1 = p1;
        battleState.user2 = p2;
        battleState.player1 = p1;
        battleState.player2 = p2;

        await executeRoundResolution(io, roomId, battleState);
      } catch (err) {
        console.error("[Auto-Round Timer Error]:", err);
      }
    });
  }, ROUND_TIME_LIMIT_MS);

  roomTimers.set(roomId, timer);
}
