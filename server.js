import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import { createClient } from "@supabase/supabase-js";
import {
  matchPlayer,
  leaveQueue,
  removeBySocketId,
  getBattleState,
  saveBattleState,
} from "./lib/redis.js";
import { resolveRound } from "./lib/battle/index.js";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const ROUND_TIME_LIMIT_MS = 20000; // 20 seconds per round time limit

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("[Server Error]", req.url, err);
      res.statusCode = 500;
      res.end("Internal Server Error");
    }
  });

  // Attach Socket.io
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // Track socket metadata and active round countdown timers
  const socketUserData = new Map();
  const roomTimers = new Map();

  // Helper to normalize player moves to an array
  function getPlayerMovesArray(player) {
    const currentPoke = player?.poke || player?.pokemon || {};
    const moves = currentPoke?.moves;
    if (Array.isArray(moves)) return moves;
    if (moves && typeof moves === "object") return Object.values(moves);
    return [];
  }

  // Helper to pick a safe fallback move if a player times out
  function getDefaultMoveForPlayer(player) {
    const moves = getPlayerMovesArray(player);
    const withPP = moves.find((m) => (m.current_pp ?? m.pp ?? 1) > 0);
    if (withPP) {
      return {
        name: withPP.name || "Tackle",
        damage: Number(withPP.damage || 40),
        accuracy: Number(withPP.accuracy ?? 100),
        priority: Number(withPP.priority || 0),
        category: withPP.category || "physical",
        type: withPP.type || "normal",
        current_pp: Number(withPP.current_pp ?? withPP.pp ?? 30),
        pp: Number(withPP.pp ?? 30),
        attack_id: withPP.attack_id || withPP.id,
      };
    }
    return {
      name: "Tackle",
      damage: 40,
      accuracy: 100,
      priority: 0,
      category: "physical",
      type: "normal",
      pp: 35,
      current_pp: 35,
    };
  }

  // Clear round timer for a room
  function clearRoundTimer(roomId) {
    if (roomTimers.has(roomId)) {
      clearTimeout(roomTimers.get(roomId));
      roomTimers.delete(roomId);
    }
  }

  // Settle battle coins at end of battle
  const settleBattleCoins = async (winnerId, loserId, coinBet, potWon) => {
    if (!supabase || !winnerId || !loserId) return;
    try {
      const { error: rpcErr } = await supabase.rpc("settle_battle_result", {
        p_winner_id: winnerId,
        p_loser_id: loserId,
        p_coin_bet: coinBet,
      });

      if (rpcErr) {
        const { data: loserUser } = await supabase
          .from("users")
          .select("coins")
          .eq("id", loserId)
          .maybeSingle();

        if (loserUser) {
          await supabase
            .from("users")
            .update({
              coins: Math.max(0, (loserUser.coins || 0) - coinBet),
              updated_at: new Date().toISOString(),
            })
            .eq("id", loserId);
        }

        const { data: winnerUser } = await supabase
          .from("users")
          .select("coins, score")
          .eq("id", winnerId)
          .maybeSingle();

        if (winnerUser) {
          await supabase
            .from("users")
            .update({
              coins: (winnerUser.coins || 0) + potWon,
              score: (winnerUser.score || 0) + 25,
              updated_at: new Date().toISOString(),
            })
            .eq("id", winnerId);
        }
      }
      console.log(`[Battle Settle] Transferred coins: Winner ${winnerId} (+${potWon}), Loser ${loserId} (-${coinBet})`);
    } catch (settleErr) {
      console.error("[Battle Coin Settlement Error]:", settleErr);
    }
  };

  // Execute simultaneous round resolution safely
  async function executeRoundResolution(roomId, battleState) {
    clearRoundTimer(roomId);
    battleState.phase = "RESOLVING";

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
        battleState.user1.selectedMove = null;
      }
      if (battleState.user2) {
        battleState.user2.ready = false;
        battleState.user2.selectedMove = null;
      }
      updatedState = battleState;
    }

    if (updatedState.status === "FINISHED") {
      clearRoundTimer(roomId);
      const winnerId = updatedState.winner;
      const loserId = updatedState.loser;
      const coinBet = Number(updatedState.coin_bet || updatedState.betAmount || 25);
      const potWon = Number(updatedState.pot || coinBet * 2);
      try {
        await settleBattleCoins(winnerId, loserId, coinBet, potWon);
      } catch (settleErr) {
        console.error("[Coin Settle Error]:", settleErr);
      }
    } else {
      // Schedule 20-second timer for the next round
      updatedState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
      scheduleRoundTimer(roomId);
    }

    await saveBattleState(roomId, updatedState);
    io.to(roomId).emit("battle_state", updatedState);
  }

  // Schedule a 20-second auto-attack timer for the round
  function scheduleRoundTimer(roomId) {
    clearRoundTimer(roomId);

    const timer = setTimeout(async () => {
      try {
        console.log(`[Timer Expired] Room ${roomId} round timed out. Auto-selecting moves for idle player(s).`);
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE") return;

        const p1 = battleState.user1 || battleState.player1;
        const p2 = battleState.user2 || battleState.player2;
        if (!p1 || !p2) return;

        if (!p1.ready || !p1.selectedMove) {
          p1.selectedMove = getDefaultMoveForPlayer(p1);
          p1.ready = true;
        }

        if (!p2.ready || !p2.selectedMove) {
          p2.selectedMove = getDefaultMoveForPlayer(p2);
          p2.ready = true;
        }

        battleState.user1 = p1;
        battleState.user2 = p2;
        battleState.player1 = p1;
        battleState.player2 = p2;

        await executeRoundResolution(roomId, battleState);
      } catch (err) {
        console.error("[Auto-Round Timer Error]:", err);
      }
    }, ROUND_TIME_LIMIT_MS);

    roomTimers.set(roomId, timer);
  }

  io.on("connection", (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Join Matchmaking Queue
    socket.on("join_queue", async (data) => {
      try {
        const { betAmount, userId, gameTag, pokemon } = data || {};
        if (!betAmount || !userId || !gameTag) {
          socket.emit("queue_error", { message: "Invalid matchmaking parameters" });
          return;
        }

        const validBets = [10, 25, 50];
        if (!validBets.includes(Number(betAmount))) {
          socket.emit("queue_error", { message: "Invalid bet amount. Choose 10, 25, or 50." });
          return;
        }

        socketUserData.set(socket.id, { userId, gameTag, betAmount });

        const result = await matchPlayer({
          betAmount: Number(betAmount),
          player: {
            userId,
            gameTag,
            socketId: socket.id,
            pokemon: pokemon || null,
          },
        });

        console.log(`[Matchmaking] ${gameTag} (${socket.id}) bet ${betAmount}:`, result.status);

        if (result.status === "MATCH_FOUND") {
          const { roomId, player1, player2, battleState } = result;

          // Join current socket to room
          socket.join(roomId);

          // Find waiting player's socket and join them to room
          const opponentSocket = io.sockets.sockets.get(player1.socketId);
          if (opponentSocket) {
            opponentSocket.join(roomId);
          }

          // Start 20-second timer for Round 1
          battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
          await saveBattleState(roomId, battleState);
          scheduleRoundTimer(roomId);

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
        }
        socketUserData.delete(socket.id);
        socket.emit("queue_status", { status: "IDLE" });
        console.log(`[Matchmaking] Player left queue: ${targetUserId || socket.id}`);
      } catch (err) {
        console.error("[Leave Queue Error]:", err);
      }
    });

    // Join Battle Arena Room
    socket.on("join_battle", async ({ roomId, userId }) => {
      try {
        if (!roomId) return;
        socket.join(roomId);

        const battleState = await getBattleState(roomId);
        if (battleState) {
          socket.emit("battle_state", battleState);
          socket.to(roomId).emit("player_reconnected", { userId, socketId: socket.id });

          // If active match has no timer running, start one
          if (battleState.status === "ACTIVE" && !roomTimers.has(roomId)) {
            if (!battleState.turnDeadline || battleState.turnDeadline < Date.now()) {
              battleState.turnDeadline = Date.now() + ROUND_TIME_LIMIT_MS;
              await saveBattleState(roomId, battleState);
            }
            scheduleRoundTimer(roomId);
          }
        } else {
          socket.emit("battle_error", { message: "Battle arena session expired or not found" });
        }
      } catch (err) {
        console.error("[Join Battle Error]:", err);
      }
    });

    // Simultaneous PvP Move Selection (Section 1 of pokemon_pvp_attack_logic.md)
    const handleMoveSelection = async ({ roomId, userId, move, moveName, attackId }) => {
      try {
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE") return;

        const p1 = battleState.user1 || battleState.player1;
        const p2 = battleState.user2 || battleState.player2;
        if (!p1 || !p2) return;

        const isU1 = (p1.userId || p1.id) === userId;
        const isU2 = (p2.userId || p2.id) === userId;
        if (!isU1 && !isU2) return;

        const currentPlayer = isU1 ? p1 : p2;
        const availableMoves = getPlayerMovesArray(currentPlayer);

        let chosenMove = availableMoves.find(
          (m) =>
            (attackId && (m.attack_id === attackId || m.id === attackId)) ||
            (move?.attack_id && (m.attack_id === move.attack_id || m.id === move.attack_id)) ||
            (moveName && m.name?.toLowerCase() === moveName.toLowerCase()) ||
            (move?.name && m.name?.toLowerCase() === move.name.toLowerCase())
        );

        if (!chosenMove && move) {
          chosenMove = {
            name: move.name || "Tackle",
            damage: Number(move.damage || 40),
            accuracy: Number(move.accuracy ?? 100),
            priority: Number(move.priority || 0),
            category: move.category || "physical",
            type: move.type || "normal",
            current_pp: Number(move.current_pp ?? move.pp ?? 30),
            pp: Number(move.pp ?? 30),
            attack_id: move.attack_id,
          };
        }

        if (!chosenMove) {
          chosenMove = getDefaultMoveForPlayer(currentPlayer);
        }

        // Lock in current player's chosen move
        currentPlayer.selectedMove = chosenMove;
        currentPlayer.ready = true;

        // Sync back to state
        if (isU1) {
          battleState.user1 = currentPlayer;
          battleState.player1 = currentPlayer;
        } else {
          battleState.user2 = currentPlayer;
          battleState.player2 = currentPlayer;
        }

        // Check if BOTH players have locked in their move
        const bothReady = Boolean(battleState.user1?.ready && battleState.user2?.ready);

        if (bothReady) {
          await executeRoundResolution(roomId, battleState);
        } else {
          // One player is ready, save state and notify room
          await saveBattleState(roomId, battleState);
          io.to(roomId).emit("battle_state", battleState);
        }
      } catch (err) {
        console.error("[Move Selection Error]:", err);
      }
    };

    socket.on("select_move", handleMoveSelection);
    socket.on("battle_action", handleMoveSelection);

    // Handle Disconnect
    socket.on("disconnect", async () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
      socketUserData.delete(socket.id);
      await removeBySocketId(socket.id);
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> Socket.io attached and ready for battles.`);
  });
});
