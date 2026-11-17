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

  // Track socket metadata
  const socketUserData = new Map();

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
        } else {
          socket.emit("battle_error", { message: "Battle arena session expired or not found" });
        }
      } catch (err) {
        console.error("[Join Battle Error]:", err);
      }
    });

    // Player Move / Attack in Battle
    socket.on("battle_action", async ({ roomId, userId, actionType, moveName, damage = 20 }) => {
      try {
        const battleState = await getBattleState(roomId);
        if (!battleState || battleState.status !== "ACTIVE") return;
        if (battleState.turn !== userId) return;

        const isPlayer1 = battleState.player1.userId === userId;
        const attacker = isPlayer1 ? battleState.player1 : battleState.player2;
        const defender = isPlayer1 ? battleState.player2 : battleState.player1;

        if (actionType === "ATTACK") {
          const dmg = Math.max(1, Number(damage) || 20);
          
          // Deduct from defender hp and rem_hel
          defender.hp = Math.max(0, defender.hp - dmg);
          if (defender.poke) {
            defender.poke.rem_hel = defender.hp;
          }

          // Sync user1 / user2 if present
          if (battleState.user1 && battleState.user2) {
            const isU1 = (battleState.user1.id || battleState.user1.userId) === userId;
            const uAttacker = isU1 ? battleState.user1 : battleState.user2;
            const uDefender = isU1 ? battleState.user2 : battleState.user1;
            uDefender.hp = defender.hp;
            if (uDefender.poke) {
              uDefender.poke.rem_hel = defender.hp;
            }
          }

          const attackerPokeName =
            attacker.poke?.name || attacker.pokemon?.nickname || attacker.pokemon?.pokemon?.name || attacker.gameTag;
          const defenderPokeName =
            defender.poke?.name || defender.pokemon?.nickname || defender.pokemon?.pokemon?.name || defender.gameTag;

          const logMsg = `${attackerPokeName} used ${moveName || "Tackle"}! Dealt ${dmg} damage!`;
          battleState.logs.unshift(logMsg);

          if (defender.hp <= 0) {
            battleState.status = "FINISHED";
            const winnerId = attacker.id || attacker.userId;
            const loserId = defender.id || defender.userId;
            const coinBet = Number(battleState.coin_bet || battleState.betAmount || 25);
            const potWon = Number(battleState.pot || (coinBet * 2));

            battleState.winner = winnerId;
            battleState.loser = loserId;
            battleState.logs.unshift(
              `Enemy ${defenderPokeName} fainted! ${attacker.gameTag} won the battle and claimed ${potWon} coins!`
            );

            // Deduct coins from loser and credit to winner in PostgreSQL
            if (supabase && winnerId && loserId) {
              (async () => {
                try {
                  // 1. Try settlement stored procedure if present
                  const { error: rpcErr } = await supabase.rpc("settle_battle_result", {
                    p_winner_id: winnerId,
                    p_loser_id: loserId,
                    p_coin_bet: coinBet,
                  });

                  // 2. Direct fallback update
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
              })();
            }
          } else {
            battleState.turn = defender.userId || defender.id;
          }

          await saveBattleState(roomId, battleState);
          io.to(roomId).emit("battle_state", battleState);
        }
      } catch (err) {
        console.error("[Battle Action Error]:", err);
      }
    });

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
