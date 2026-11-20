import {
  matchPlayer,
  leaveQueue,
  removeBySocketId,
  removePlayerFromAllQueues,
  getBattleState,
  saveBattleState,
  deleteBattleState,
  getUserActiveBattle,
  setUserActiveBattle,
  clearUserActiveBattle,
} from "../lib/redis.js";
import {
  validateAction,
  executeSwitch,
  getActivePokemon,
} from "../lib/battle/index.js";
import {
  ROUND_TIME_LIMIT_MS,
  FORCED_SWITCH_TIME_LIMIT_MS,
  DISCONNECT_TIMEOUT_MS,
} from "./constants.js";
import { settleBattleCoins } from "./db.js";
import {
  normalizePokemonForBattle,
  getMatchBet,
} from "./pokemonHelper.js";
import {
  withRoomLock,
  roomTimers,
  clearRoundTimer,
  clearDisconnectTimer,
  scheduleRoundTimer,
  scheduleForcedSwitchTimer,
  scheduleDisconnectTimer,
  executeRoundResolution,
} from "./battleFlow.js";
import { initBossSession, processBossAttack } from "../lib/boss/index.js";
import { supabase } from "./db.js";

export function setupSocket(io) {
  // Track socket metadata for players
  const socketUserData = new Map();
  // Track socket active room mapping (socketId -> { roomId, userId })
  const socketRoomMap = new Map();

  io.on("connection", (socket) => {
    // Join Matchmaking Queue
    socket.on("join_queue", async (data) => {
      try {
        const { betAmount, userId, gameTag, pokemon, team } = data || {};
        if (!betAmount || !userId || !gameTag) {
          socket.emit("queue_error", { message: "Invalid matchmaking parameters" });
          return;
        }

        const validBets = [200, 500, 1000];
        if (!validBets.includes(Number(betAmount))) {
          socket.emit("queue_error", { message: "Invalid bet amount. Choose 200, 500, or 1000." });
          return;
        }

        // 1. Check if user is already in an ongoing active match
        const activeRoomId = await getUserActiveBattle(userId);
        if (activeRoomId) {
          const existingState = await getBattleState(activeRoomId);
          if (existingState && existingState.status === "ACTIVE") {
            socket.emit("queue_status", {
              status: "ACTIVE_BATTLE_EXISTS",
              roomId: activeRoomId,
              message: "You already have a battle in progress! Rejoin to continue.",
            });
            return;
          } else {
            // Battle is concluded, forfeited, or missing - clear stale mapping immediately!
            await clearUserActiveBattle(userId);
          }
        }

        // 2. Clean up any stale queue items for this user before queueing
        await removePlayerFromAllQueues(userId);

        socketUserData.set(socket.id, { userId, gameTag, betAmount });

        const rawTeam = Array.isArray(team) && team.length > 0 ? team : pokemon ? [pokemon] : [];
        const normalizedTeam = rawTeam.length > 0
          ? rawTeam.slice(0, 3).map((p, i) => normalizePokemonForBattle(p, String(25 + i * 3), `POKÉMON ${i + 1}`))
          : [normalizePokemonForBattle(null, "25", "POKÉMON")];

        const playerData = {
          userId,
          gameTag,
          socketId: socket.id,
          team: normalizedTeam,
          pokemon: normalizedTeam[0],
        };

        let result = await matchPlayer({
          betAmount: Number(betAmount),
          player: playerData,
        });

        // Discard any ghost/dead opponent sockets popped from the queue until a live opponent or empty queue is reached
        while (result.status === "MATCH_FOUND") {
          const opponentSocket = io.sockets.sockets.get(result.player1.socketId);
          if (opponentSocket && opponentSocket.connected) {
            // Valid live opponent found!
            break;
          }

          console.log(`[Matchmaking] Discarding dead ghost socket ${result.player1.socketId} for user ${result.player1.userId}`);
          await clearUserActiveBattle(result.player1.userId);
          await deleteBattleState(result.roomId);
          await removePlayerFromAllQueues(result.player1.userId);

          // Retry matching for current active player
          result = await matchPlayer({
            betAmount: Number(betAmount),
            player: playerData,
          });
        }

        console.log(`[Matchmaking] ${gameTag} (${socket.id}) bet ${betAmount}:`, result.status);

        if (result.status === "MATCH_FOUND") {
          const { roomId, player1, player2, battleState } = result;

          // Temporarily join dashboard sockets to room for match_found delivery
          socket.join(roomId);
          const opponentSocket = io.sockets.sockets.get(player1.socketId);
          if (opponentSocket) {
            opponentSocket.join(roomId);
          }

          // Register active battle room in Redis for both users
          await setUserActiveBattle(player1.userId, roomId);
          await setUserActiveBattle(player2.userId || userId, roomId);

          // Start 20-second timer for Round 1
          battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
          await saveBattleState(roomId, battleState);
          scheduleRoundTimer(io, roomId);

          // Notify both players in the room that match is found
          io.to(roomId).emit("match_found", {
            roomId,
            betAmount: Number(betAmount),
            battleState,
            players: [player1, player2],
          });
        } else if (result.status === "ALREADY_QUEUED") {
          socket.emit("queue_status", {
            status: "ALREADY_QUEUED",
            message: "You are already waiting in the matchmaking queue.",
          });
        } else {
          // Queued and waiting for an opponent
          socket.emit("queue_status", {
            status: "QUEUED",
            betAmount: Number(betAmount),
            message: `Searching for opponent with ${betAmount} coins bet...`,
          });
        }
      } catch (err) {
        console.error("[Matchmaking Error]:", err);
        socket.emit("queue_error", { message: "Matchmaking service failed" });
      }
    });

    // Leave Matchmaking Queue
    socket.on("leave_queue", async (data) => {
      try {
        const { betAmount, userId } = data || {};
        const meta = socketUserData.get(socket.id);
        const targetUserId = userId || meta?.userId;
        const targetBet = betAmount || meta?.betAmount;

        if (targetUserId) {
          await leaveQueue({ betAmount: targetBet, userId: targetUserId });
          await removePlayerFromAllQueues(targetUserId);
        }
        socketUserData.delete(socket.id);
        socket.emit("queue_status", { status: "IDLE" });
      } catch (err) {
        console.error("[Leave Queue Error]:", err);
      }
    });

    // Join Battle Arena Room
    socket.on("join_battle", async ({ roomId, userId }) => {
      try {
        if (!roomId) return;
        socket.join(roomId);
        socketRoomMap.set(socket.id, { roomId, userId });

        const battleState = await getBattleState(roomId);
        if (battleState) {
          await setUserActiveBattle(userId, roomId);

          const p1 = battleState.user1 || battleState.player1;
          const p2 = battleState.user2 || battleState.player2;
          const p1Id = p1?.userId || p1?.id;
          const p2Id = p2?.userId || p2?.id;

          const isDisconnectedUser =
            battleState.disconnectedPlayerId &&
            (String(battleState.disconnectedPlayerId) === String(userId) ||
             (String(battleState.disconnectedPlayerId) === String(p1Id) && String(userId) === String(p1Id)) ||
             (String(battleState.disconnectedPlayerId) === String(p2Id) && String(userId) === String(p2Id)));

          // If this user was marked as disconnected, clear the disconnect grace timer!
          if (isDisconnectedUser) {
            clearDisconnectTimer(roomId);
            const isU1 = String(p1Id) === String(userId);
            const reconnectedName = isU1 ? p1?.gameTag : p2?.gameTag;

            battleState.disconnectedPlayerId = null;
            battleState.disconnectDeadline = null;
            battleState.logs = [`${reconnectedName || "Trainer"} reconnected!`, ...(battleState.logs || [])];

            // Resume gameplay with appropriate phase timer
            if (battleState.status === "ACTIVE") {
              if (battleState.phase === "FORCED_SWITCH") {
                battleState.turnDeadline = Date.now() + FORCED_SWITCH_TIME_LIMIT_MS;
                scheduleForcedSwitchTimer(io, roomId);
              } else {
                battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
                scheduleRoundTimer(io, roomId);
              }
            }

            await saveBattleState(roomId, battleState);

            // Broadcast authoritatively to the entire room so the opponent's screen updates immediately
            io.to(roomId).emit("battle_state", battleState);
            io.to(roomId).emit("player_reconnected", { userId, socketId: socket.id, gameTag: reconnectedName });
          } else {
            socket.emit("battle_state", battleState);
          }

          // If active match has no timer running, start one
          if (battleState.status === "ACTIVE" && !roomTimers.has(roomId) && !battleState.disconnectedPlayerId) {
            if (!battleState.turnDeadline || battleState.turnDeadline < Date.now()) {
              battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
              await saveBattleState(roomId, battleState);
            }
            scheduleRoundTimer(io, roomId);
          }
        } else {
          socket.emit("battle_error", { message: "Battle arena session expired or not found" });
        }
      } catch (err) {
        console.error("[Join Battle Error]:", err);
      }
    });

    // Authoritative Action Selection (ATTACK or SWITCH) during SELECTION phase
    const handleActionSelection = async ({ roomId, userId, action, type, moveId, attackId, moveName, move, targetIndex }) => {
      if (!roomId || !userId) return;
      return withRoomLock(roomId, async () => {
        try {
          const battleState = await getBattleState(roomId);
          if (!battleState || battleState.status !== "ACTIVE") return;

          const actionPayload = action || {
            type: type || (targetIndex != null ? "SWITCH" : "ATTACK"),
            moveId: moveId || attackId || move?.attack_id || moveName || move?.name,
            moveName: moveName || move?.name || action?.moveName,
            targetIndex,
          };
          if (!actionPayload.moveName && (moveName || move?.name)) {
            actionPayload.moveName = moveName || move?.name;
          }

          const validation = validateAction(battleState, userId, actionPayload);
          if (!validation.valid) {
            socket.emit("battle_error", { message: validation.error });
            return;
          }

          const p1 = battleState.user1 || battleState.player1;
          const p2 = battleState.user2 || battleState.player2;
          const isU1 = (p1.userId || p1.id) === userId;
          const currentPlayer = isU1 ? p1 : p2;

          // INSTANT SWITCH BRANCH: Execute switch immediately without waiting for round or opponent
          if (validation.resolvedAction.type === "SWITCH") {
            const targetIdx = validation.resolvedAction.targetIndex;
            const switchResult = executeSwitch(currentPlayer, targetIdx);
            if (!switchResult.success) {
              socket.emit("battle_error", { message: switchResult.error });
              return;
            }

            const newActive = getActivePokemon(currentPlayer);
            currentPlayer.poke = newActive;
            currentPlayer.hp = Number(newActive.hp ?? newActive.rem_hel ?? 100);
            currentPlayer.maxHp = Number(newActive.max_hp ?? 100);
            currentPlayer.ready = false;
            currentPlayer.selectedAction = null;
            currentPlayer.selectedMove = null;

            if (isU1) {
              battleState.user1 = currentPlayer;
              battleState.player1 = currentPlayer;
            } else {
              battleState.user2 = currentPlayer;
              battleState.player2 = currentPlayer;
            }

            battleState.logs = [switchResult.log, ...(battleState.logs || [])];
            await saveBattleState(roomId, battleState);
            io.to(roomId).emit("battle_state", battleState);
            return;
          }

          currentPlayer.selectedAction = validation.resolvedAction;
          if (validation.resolvedAction.type === "ATTACK") {
            currentPlayer.selectedMove = validation.resolvedAction.move;
          } else {
            currentPlayer.selectedMove = null;
          }
          currentPlayer.ready = true;

          if (isU1) {
            battleState.user1 = currentPlayer;
            battleState.player1 = currentPlayer;
          } else {
            battleState.user2 = currentPlayer;
            battleState.player2 = currentPlayer;
          }

          const bothReady = Boolean(battleState.user1?.ready && battleState.user2?.ready);
          if (bothReady) {
            await executeRoundResolution(io, roomId, battleState);
          } else {
            await saveBattleState(roomId, battleState);
            io.to(roomId).emit("battle_state", battleState);
          }
        } catch (err) {
          console.error("[Action Selection Error]:", err);
        }
      });
    };

    // Forced Replacement Selection during FORCED_SWITCH phase
    const handleForcedSwitch = async ({ roomId, userId, targetIndex }) => {
      if (!roomId || !userId || targetIndex == null) return;
      return withRoomLock(roomId, async () => {
        try {
          const battleState = await getBattleState(roomId);
          if (!battleState || battleState.status !== "ACTIVE" || battleState.phase !== "FORCED_SWITCH") return;

          const validation = validateAction(battleState, userId, { type: "FORCED_SWITCH", targetIndex });
          if (!validation.valid) {
            socket.emit("battle_error", { message: validation.error });
            return;
          }

          const p1 = battleState.user1 || battleState.player1;
          const p2 = battleState.user2 || battleState.player2;
          const isU1 = (p1.userId || p1.id) === userId;
          const currentPlayer = isU1 ? p1 : p2;

          const switchResult = executeSwitch(currentPlayer, targetIndex);
          if (!switchResult.success) {
            socket.emit("battle_error", { message: switchResult.error });
            return;
          }

          const newActive = getActivePokemon(currentPlayer);
          currentPlayer.poke = newActive;
          currentPlayer.hp = Number(newActive.hp ?? newActive.rem_hel ?? 100);
          currentPlayer.maxHp = Number(newActive.max_hp ?? 100);
          currentPlayer.ready = false;
          currentPlayer.selectedAction = null;
          currentPlayer.selectedMove = null;

          if (isU1) {
            battleState.user1 = currentPlayer;
            battleState.player1 = currentPlayer;
          } else {
            battleState.user2 = currentPlayer;
            battleState.player2 = currentPlayer;
          }

          battleState.logs = [switchResult.log, ...(battleState.logs || [])];

          // Remove user from forcedSwitchPlayers
          const currentForced = Array.isArray(battleState.forcedSwitchPlayers)
            ? battleState.forcedSwitchPlayers
            : (battleState.forcedSwitchPlayers && typeof battleState.forcedSwitchPlayers === "object"
                ? Object.keys(battleState.forcedSwitchPlayers)
                : []);
          battleState.forcedSwitchPlayers = currentForced.filter((id) => id !== userId);

          // If all required forced switches are complete, advance to SELECTION
          if (battleState.forcedSwitchPlayers.length === 0) {
            clearRoundTimer(roomId);
            battleState.round = (battleState.round || 1) + 1;
            battleState.phase = "SELECTION";
            battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
            scheduleRoundTimer(io, roomId);
          }

          await saveBattleState(roomId, battleState);
          io.to(roomId).emit("battle_state", battleState);
        } catch (err) {
          console.error("[Forced Switch Error]:", err);
        }
      });
    };

    socket.on("select_action", handleActionSelection);
    socket.on("select_move", handleActionSelection);
    socket.on("battle_action", handleActionSelection);
    socket.on("forced_switch", handleForcedSwitch);

    // Handle Forfeit
    socket.on("forfeit", async ({ roomId, userId }) => {
      if (!roomId || !userId) return;
      return withRoomLock(roomId, async () => {
        try {
          const battleState = await getBattleState(roomId);
          if (!battleState || battleState.status !== "ACTIVE") return;

          const p1 = battleState.user1 || battleState.player1;
          const p2 = battleState.user2 || battleState.player2;
          const p1Id = p1?.userId || p1?.id;
          const p2Id = p2?.userId || p2?.id;
          const isU1 = String(p1Id) === String(userId);
          const winnerId = isU1 ? p2Id : p1Id;
          const forfeiterName = isU1 ? p1.gameTag : p2.gameTag;

          clearRoundTimer(roomId);
          clearDisconnectTimer(roomId);
          battleState.status = "FINISHED";
          battleState.phase = "FINISHED";
          battleState.finishReason = "FORFEIT";
          battleState.disconnectedPlayerId = null;
          battleState.disconnectDeadline = null;
          battleState.winner = winnerId;
          battleState.loser = userId;
          battleState.logs = [`${forfeiterName} forfeited the battle!`, ...(battleState.logs || [])];

          const coinBet = getMatchBet(roomId, battleState);
          battleState.coin_bet = coinBet;
          battleState.betAmount = coinBet;
          battleState.pot = coinBet * 2;

          await clearUserActiveBattle(winnerId);
          await clearUserActiveBattle(userId);
          await saveBattleState(roomId, battleState);
          io.to(roomId).emit("battle_state", battleState);
          settleBattleCoins(winnerId, userId, coinBet).catch((err) =>
            console.error("[Forfeit Coin Settle Error]:", err)
          );
        } catch (err) {
          console.error("[Forfeit Error]:", err);
        }
      });
    });

    // Handle Claim Abandoned Win (Client claims win once disconnect countdown expires)
    socket.on("claim_abandoned_win", async ({ roomId, userId }) => {
      if (!roomId || !userId) return;
      return withRoomLock(roomId, async () => {
        try {
          const battleState = await getBattleState(roomId);
          if (!battleState || battleState.status !== "ACTIVE") return;
          if (!battleState.disconnectedPlayerId || !battleState.disconnectDeadline) return;

          // Verify deadline has passed (with 500ms grace buffer)
          if (Date.now() + 500 < battleState.disconnectDeadline) {
            console.warn(`[Claim Win Ignored] Room ${roomId} deadline has not passed yet.`);
            return;
          }

          const disconnectedUserId = battleState.disconnectedPlayerId;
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
            `${disconnectedName} disconnected. ${winnerName} claimed victory by abandonment!`,
            ...(battleState.logs || []),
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
            console.error("[Claim Win Coin Settle Error]:", err)
          );
        } catch (err) {
          console.error("[Claim Abandoned Win Error]:", err);
        }
      });
    });

    // Boss Battle: Start Raid Session
    socket.on("start_boss_battle", async (data) => {
      try {
        const { userId, gameTag, team } = data || {};
        if (!userId) {
          socket.emit("boss_battle_error", { message: "User ID required" });
          return;
        }
        const res = await initBossSession({ userId, gameTag, team });
        socket.emit("boss_battle_init", res);
      } catch (err) {
        console.error("[Boss Start Error]:", err);
        socket.emit("boss_battle_error", { message: "Could not initialize boss battle" });
      }
    });

    // Boss Battle: Attack Mewtwo
    socket.on("boss_attack", async (data) => {
      try {
        const { userId, moveIndex } = data || {};
        if (!userId) return;

        const result = await processBossAttack({
          userId,
          moveIndex: Number(moveIndex || 0),
          supabase,
        });

        socket.emit("boss_turn_resolved", result);
      } catch (err) {
        console.error("[Boss Attack Error]:", err);
        socket.emit("boss_battle_error", { message: "Boss turn calculation failed" });
      }
    });

    // Handle Disconnect (Chess.com style reconnect grace period)
    socket.on("disconnect", async () => {
      const roomInfo = socketRoomMap.get(socket.id);
      const userData = socketUserData.get(socket.id);
      socketUserData.delete(socket.id);
      socketRoomMap.delete(socket.id);
      await removeBySocketId(socket.id);
      if (userData?.userId) {
        await removePlayerFromAllQueues(userData.userId);
      }

      if (roomInfo) {
        const { roomId, userId } = roomInfo;
        withRoomLock(roomId, async () => {
          try {
            const battleState = await getBattleState(roomId);
            if (!battleState || battleState.status !== "ACTIVE") {
              await clearUserActiveBattle(userId);
              return;
            }

            const p1 = battleState.user1 || battleState.player1;
            const p2 = battleState.user2 || battleState.player2;
            const p1Id = p1?.userId || p1?.id;
            const p2Id = p2?.userId || p2?.id;
            const isU1 = String(p1Id) === String(userId);
            const isU2 = String(p2Id) === String(userId);

            if ((isU1 || isU2) && !battleState.disconnectedPlayerId) {
              // Freeze round timer to prevent autoplay moves while disconnected
              clearRoundTimer(roomId);

              const disconnectedName = isU1 ? p1.gameTag : p2.gameTag;
              battleState.disconnectedPlayerId = userId;
              battleState.disconnectDeadline = Date.now() + DISCONNECT_TIMEOUT_MS;
              battleState.logs = [
                `${disconnectedName} disconnected! Waiting 60s for reconnect...`,
                ...(battleState.logs || [])
              ];

              await saveBattleState(roomId, battleState);
              scheduleDisconnectTimer(io, roomId, userId);
              io.to(roomId).emit("battle_state", battleState);
              io.to(roomId).emit("player_disconnected", { userId, deadline: battleState.disconnectDeadline });
            }
          } catch (err) {
            console.error("[Disconnect Handler Error]:", err);
          }
        });
      }
    });
  });
}
