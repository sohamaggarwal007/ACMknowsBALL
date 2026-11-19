"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { getSocket, connectSocket, disconnectSocket } from "@/lib/socket";
import { calculateDamage } from "@/lib/battle";
import EvolutionModal from "@/components/dashboard/evolution-modal";
import MoveLearnModal from "@/components/dashboard/move-learn-modal";

interface BattleMove {
  attack_id?: string;
  name: string;
  damage: number;
  accuracy: number;
  priority?: number;
  current_pp?: number;
  pp?: number;
  category?: string;
  type?: string;
}

interface PokeStats {
  id?: string | number;
  pokemon_id?: string | number;
  name: string;
  rem_hel?: number;
  hp?: number;
  max_hp?: number;
  level?: number;
  attack?: number;
  defense?: number;
  special_attack?: number;
  special_defense?: number;
  speed?: number;
  type1?: string;
  type2?: string;
  nickname?: string | null;
  sprite_url?: string | number;
  pokedex_id?: string | number;
  moves?: BattleMove[];
  pokemon?: any;
}

interface BattlePlayerState {
  id?: string;
  userId: string;
  gameTag: string;
  socketId: string;
  hp: number;
  maxHp: number;
  ready?: boolean;
  selectedMove?: BattleMove | null;
  poke: PokeStats;
  pokemon?: any;
}

interface BattleState {
  roomId: string;
  coin_bet?: number;
  betAmount?: number;
  pot: number;
  status: "ACTIVE" | "FINISHED";
  phase?: "SELECTION" | "RESOLVING" | "FINISHED";
  round?: number;
  turnDeadline?: number | null;
  winner?: string;
  loser?: string;
  user1: BattlePlayerState;
  user2: BattlePlayerState;
  player1?: BattlePlayerState;
  player2?: BattlePlayerState;
  logs: string[];
  lastRoundEvents?: any;
  progression?: any;
}

export default function BattleArenaPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params?.roomId as string;

  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isLockedIn, setIsLockedIn] = useState<boolean>(false);
  const [selectedMoveName, setSelectedMoveName] = useState<string | null>(null);

  // Progression & Evolution Modals
  const [settlementData, setSettlementData] = useState<any>(null);
  const [showEvolutionModal, setShowEvolutionModal] = useState<boolean>(false);
  const [showMoveLearnModal, setShowMoveLearnModal] = useState<boolean>(false);

  // 20s Attack Timer
  const [timeLeft, setTimeLeft] = useState<number>(20);

  // Auto-redirect countdown when battle is finished
  const [returnCountdown, setReturnCountdown] = useState<number>(5);

  // Animations & Floating damage popups
  const [attackingSide, setAttackingSide] = useState<"player" | "opponent" | null>(null);
  const [hitSide, setHitSide] = useState<"player" | "opponent" | null>(null);
  const [activeMoveName, setActiveMoveName] = useState<string | null>(null);
  const [playerDamageText, setPlayerDamageText] = useState<{ text: string; color: string } | null>(null);
  const [oppDamageText, setOppDamageText] = useState<{ text: string; color: string } | null>(null);

  const prevRoundRef = useRef<number>(1);
  const lastProcessedRoundRef = useRef<number>(0);
  const [isResolvingTurn, setIsResolvingTurn] = useState<boolean>(false);
  const prevMyHpRef = useRef<number | null>(null);
  const prevOppHpRef = useRef<number | null>(null);

  const handleReturnToDashboard = () => {
    disconnectSocket();
    window.location.href = "/dashboard";
  };

  // 1. Fetch current user and initial match state
  useEffect(() => {
    let isCancelled = false;

    // Timeout fallback if match never loads to prevent infinite spinning
    const loadTimeout = setTimeout(() => {
      if (!isCancelled) {
        setBattleState((curr) => {
          if (!curr) {
            setError("Battle session expired or arena not found. Please return to dashboard.");
          }
          return curr;
        });
      }
    }, 7000);

    async function init() {
      try {
        const userRes = await fetch("/api/user/me");
        let fetchedUserId = "";
        let fetchedGameTag = "";

        if (userRes.ok) {
          const userJson = await userRes.json();
          const p = userJson.data?.player ?? userJson.player;
          fetchedUserId =
            userJson.data?.userId ||
            userJson.userId ||
            userJson.data?.player?.id ||
            userJson.player?.id ||
            userJson.data?.id ||
            "";
          fetchedGameTag = (typeof p === "object" ? p?.game_tag : "") || "";

          if (fetchedUserId && !isCancelled) {
            setCurrentUserId(fetchedUserId);
          }
        }

        if (roomId) {
          const matchRes = await fetch(`/api/match?roomId=${roomId}`);
          if (matchRes.ok) {
            const matchJson = await matchRes.json();
            const state =
              matchJson.data?.battleState ??
              matchJson.battleState ??
              (matchJson.data?.roomId ? matchJson.data : null);

            if (state && !isCancelled) {
              setBattleState(state);
              if (state.round) prevRoundRef.current = state.round;

              // Fallback resolve currentUserId if needed
              if (!fetchedUserId) {
                if (fetchedGameTag) {
                  if (state.user1?.gameTag === fetchedGameTag) setCurrentUserId(state.user1.userId || state.user1.id);
                  else if (state.user2?.gameTag === fetchedGameTag) setCurrentUserId(state.user2.userId || state.user2.id);
                }
              }
            }
          }
        }
      } catch (err: any) {
        console.error("Failed to load battle arena session:", err);
      }
    }

    init();
    return () => {
      isCancelled = true;
      clearTimeout(loadTimeout);
    };
  }, [roomId]);

  // 2. Auto-redirect countdown to Dashboard when battle finishes
  const isFinished = battleState?.status === "FINISHED";
  useEffect(() => {
    if (!isFinished || showEvolutionModal || showMoveLearnModal) return;

    const timer = setInterval(() => {
      setReturnCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleReturnToDashboard();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFinished, showEvolutionModal, showMoveLearnModal]);

  // 2. Real-time 20-second Round Timer Synchronizer
  useEffect(() => {
    if (!battleState?.turnDeadline || battleState.status !== "ACTIVE") {
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((battleState.turnDeadline! - Date.now()) / 1000));
      setTimeLeft(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 500);
    return () => clearInterval(interval);
  }, [battleState?.turnDeadline, battleState?.status, battleState?.round]);

  // 3. Connect to real-time socket room
  useEffect(() => {
    if (!roomId || !currentUserId) return;

    const socket = connectSocket();
    if (!socket) return;

    socket.emit("join_battle", { roomId, userId: currentUserId });

    function onBattleState(state: BattleState) {
      if (!state) return;

      const p1 = state.user1 || state.player1;
      const p2 = state.user2 || state.player2;

      const isU1 = (p1?.id || p1?.userId) === currentUserId;
      const myUser = isU1 ? p1 : p2;
      const oppUser = isU1 ? p2 : p1;

      // Check if server is in resolving phase
      if (state.phase === "RESOLVING") {
        setIsResolvingTurn(true);
      }

      // True Turn Order Animation Execution
      const eventRound = Number(state.lastRoundEvents?.round || 0);
      if (state.lastRoundEvents && state.lastRoundEvents.first && eventRound > lastProcessedRoundRef.current) {
        lastProcessedRoundRef.current = eventRound;
        setIsResolvingTurn(true);

        const { first, second } = state.lastRoundEvents;

        // Step 1: First Attacker Acts
        const isFirstPlayer = (first.actorId === currentUserId);
        setAttackingSide(isFirstPlayer ? "player" : "opponent");
        setActiveMoveName(first.moveName || "ATTACK");

        setTimeout(() => {
          setAttackingSide(null);
          setActiveMoveName(null);
          setHitSide(isFirstPlayer ? "opponent" : "player");

          const text1 = first.missed
            ? "MISSED!"
            : `-${first.damage} HP${first.effectivenessDesc === "super" ? "!" : ""}`;
          const color1 = first.missed ? "text-red-400" : "text-[#fde047]";

          if (isFirstPlayer) {
            setOppDamageText({ text: text1, color: color1 });
          } else {
            setPlayerDamageText({ text: text1, color: color1 });
          }

          setTimeout(() => {
            setHitSide(null);
            setOppDamageText(null);
            setPlayerDamageText(null);
          }, 600);
        }, 450);

        // Step 2: Second Attacker Acts (if alive and target did not faint)
        if (second) {
          setTimeout(() => {
            const isSecondPlayer = (second.actorId === currentUserId);
            setAttackingSide(isSecondPlayer ? "player" : "opponent");
            setActiveMoveName(second.moveName || "ATTACK");

            setTimeout(() => {
              setAttackingSide(null);
              setActiveMoveName(null);
              setHitSide(isSecondPlayer ? "opponent" : "player");

              const text2 = second.missed
                ? "MISSED!"
                : `-${second.damage} HP${second.effectivenessDesc === "super" ? "!" : ""}`;
              const color2 = second.missed ? "text-red-400" : "text-[#fde047]";

              if (isSecondPlayer) {
                setOppDamageText({ text: text2, color: color2 });
              } else {
                setPlayerDamageText({ text: text2, color: color2 });
              }

              setTimeout(() => {
                setHitSide(null);
                setOppDamageText(null);
                setPlayerDamageText(null);
              }, 600);
            }, 450);
          }, 1100);
        }

        // Step 3: Conclude round animation & unlock for next round
        const totalAnimMs = second ? 2200 : 1200;
        setTimeout(() => {
          setIsResolvingTurn(false);
          if (state.status !== "FINISHED") {
            setIsLockedIn(false);
            setSelectedMoveName(null);
          }
        }, totalAnimMs);
      } else if (!state.lastRoundEvents) {
        if (!myUser?.ready || state.status === "FINISHED") {
          setIsLockedIn(false);
          setSelectedMoveName(null);
        }
      }

      if (state.progression) {
        setSettlementData(state.progression);
      }

      setBattleState(state);
    }

    function onBattleSettlement(settlement: any) {
      if (settlement) {
        setSettlementData(settlement);
      }
    }

    function onBattleError(err: { message: string }) {
      setError(err.message);
    }

    socket.on("battle_state", onBattleState);
    socket.on("battle_settlement", onBattleSettlement);
    socket.on("battle_error", onBattleError);

    return () => {
      socket.off("battle_state", onBattleState);
      socket.off("battle_settlement", onBattleSettlement);
      socket.off("battle_error", onBattleError);
      disconnectSocket();
    };
  }, [roomId, currentUserId]);

  // Handle simultaneous move selection
  const handleSelectMove = (move: BattleMove) => {
    if (!battleState || battleState.status !== "ACTIVE" || isResolvingTurn) return;
    if (isLockedIn) return;
    const currentPP = move.current_pp != null ? move.current_pp : (move.pp ?? 30);
    if (currentPP <= 0) return;

    setIsLockedIn(true);
    setSelectedMoveName(move.name);

    const socket = getSocket();
    if (socket) {
      socket.emit("select_move", {
        roomId,
        userId: currentUserId,
        attackId: move.attack_id,
        moveName: move.name,
        move: {
          attack_id: move.attack_id,
          name: move.name,
          damage: Number(move.damage || 40),
          accuracy: Number(move.accuracy ?? 100),
          priority: Number(move.priority || 0),
          category: move.category || "physical",
          type: move.type || "normal",
          current_pp: currentPP,
          pp: move.pp || 30,
        },
      });
    }
  };

  const handleForfeit = () => {
    if (confirm("Are you sure you want to forfeit this battle?")) {
      handleReturnToDashboard();
    }
  };

  if (error) {
    return (
      <main className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-[#1a0f07] text-white select-none">
        <div className="max-w-md w-full rounded-2xl border-4 border-[#3e1d08] bg-[#6d3b14] p-6 text-center space-y-4 shadow-[0_8px_0_#2b1203]">
          <h1 className="text-xl font-black text-[#ef4444] uppercase">Arena Error</h1>
          <p className="text-sm text-[#fef3c7]/80">{error}</p>
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleReturnToDashboard}
              className="px-5 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#3e1d08] font-black rounded-xl border-2 border-[#3e1d08] shadow-[0_4px_0_#2b1203] uppercase cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!battleState) {
    return (
      <main className="min-h-screen w-full flex flex-col items-center justify-center bg-[#1a2f1c] gap-4 select-none">
        <div
          className="h-14 w-14 rounded-full border-2 border-[#18242b] animate-spin"
          style={{
            backgroundImage:
              "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
          }}
        />
        <span className="text-lg font-black tracking-widest text-[#ffe272] uppercase animate-pulse drop-shadow-[2px_2px_0_#000]">
          Entering Battle Arena...
        </span>
      </main>
    );
  }

  // Resolve Player 1 vs Player 2
  const p1 = battleState.user1 || battleState.player1;
  const p2 = battleState.user2 || battleState.player2;

  const isPlayer1 = currentUserId === (p1?.id || p1?.userId);
  const myUser = isPlayer1 ? p1 : p2;
  const oppUser = isPlayer1 ? p2 : p1;

  const isWinner = battleState.status === "FINISHED" && (battleState.winner === currentUserId || battleState.winner === myUser?.id);

  // Pokemon Stats & Info
  const myPoke = myUser?.poke || myUser?.pokemon || {};
  const myPokeName = (myPoke.name || myPoke.nickname || myUser?.gameTag || "POKÉMON").toUpperCase();
  const myLevel = myPoke.level || 5;
  const myHp = Math.max(0, Number(myUser?.hp ?? myPoke.rem_hel ?? myPoke.hp ?? 100));
  const myMaxHp = Math.max(1, Number(myUser?.maxHp ?? myPoke.max_hp ?? 100));
  const myHpPct = Math.max(0, Math.min(100, (myHp / myMaxHp) * 100));

  const oppPoke = oppUser?.poke || oppUser?.pokemon || {};
  const oppPokeName = (oppPoke.name || oppPoke.nickname || oppUser?.gameTag || "ENEMY").toUpperCase();
  const oppLevel = oppPoke.level || 5;
  const oppHp = Math.max(0, Number(oppUser?.hp ?? oppPoke.rem_hel ?? oppPoke.hp ?? 100));
  const oppMaxHp = Math.max(1, Number(oppUser?.maxHp ?? oppPoke.max_hp ?? 100));
  const oppHpPct = Math.max(0, Math.min(100, (oppHp / oppMaxHp) * 100));

  // Bulletproof Pokédex number resolution for sprites
  const resolvePokedexId = (poke: any, fallback: number): number | string => {
    const raw = poke?.sprite_url ?? poke?.pokemon?.sprite_url ?? poke?.pokedex_id;
    if (raw && !isNaN(Number(raw)) && Number(raw) > 0 && Number(raw) <= 1025) {
      return Number(raw);
    }
    const name = String(poke?.name || poke?.nickname || "").toLowerCase().trim();
    if (name) {
      return name;
    }
    return fallback;
  };

  const myPokedexNum = resolvePokedexId(myPoke, 25);
  const oppPokedexNum = resolvePokedexId(oppPoke, 16);

  // Normalize moves array safely
  const rawMoves = Array.isArray(myPoke.moves)
    ? myPoke.moves
    : myPoke.moves && typeof myPoke.moves === "object"
    ? Object.values(myPoke.moves)
    : [];

  const myMoves: BattleMove[] =
    rawMoves.length > 0
      ? rawMoves.slice(0, 4).map((m: any) => {
          const maxPp = Number(m.pp || m.attacks?.pp || 30);
          const curPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
          return {
            attack_id: m.attack_id || m.id || m.attacks?.id,
            name: (m.attacks?.name || m.name || "TACKLE").toUpperCase(),
            damage: Number(m.attacks?.damage || m.damage || 40),
            accuracy: Number(m.attacks?.accuracy ?? m.accuracy ?? 100),
            priority: Number(m.attacks?.priority ?? m.priority ?? 0),
            pp: maxPp,
            current_pp: curPp,
            type: String(m.attacks?.type?.name || m.attacks?.type || m.type || "normal").toLowerCase(),
            category: String(m.attacks?.category || m.category || "physical").toLowerCase(),
          };
        })
      : [
          { name: "TACKLE", damage: 40, accuracy: 100, priority: 0, pp: 35, current_pp: 35, type: "normal", category: "physical" },
          { name: "QUICK ATTACK", damage: 40, accuracy: 100, priority: 1, pp: 30, current_pp: 30, type: "normal", category: "physical" },
          { name: "SLAM", damage: 50, accuracy: 75, priority: 0, pp: 20, current_pp: 20, type: "normal", category: "physical" },
          { name: "SWIFT", damage: 60, accuracy: 100, priority: 0, pp: 20, current_pp: 20, type: "normal", category: "special" },
        ];

  // Extract coin bet accurately from battleState or roomId (never default to 25)
  const roomBetMatch = String(roomId || "").match(/battle_(\d+)_/);
  const roomBet = roomBetMatch ? parseInt(roomBetMatch[1], 10) : null;
  const coinBet = Number(battleState.coin_bet ?? battleState.betAmount ?? roomBet ?? 10);
  const pot = battleState.pot || coinBet * 2;
  const roundNum = battleState.round || 1;

  const myProgression = settlementData?.players?.[currentUserId] || battleState?.progression?.players?.[currentUserId];
  const effectiveOppLevel = Number(oppUser?.poke?.level || oppLevel || 1);
  const fallbackXP = isWinner ? effectiveOppLevel * 20 : effectiveOppLevel * 10;
  const displayXP = myProgression?.earnedXP ?? fallbackXP;

  const getHpBarColor = (pct: number) => {
    if (pct > 50) return "bg-[#22c55e]";
    if (pct > 20) return "bg-[#eab308]";
    return "bg-[#ef4444]";
  };

  const getTypeBadgeStyle = (type?: string) => {
    const t = (type || "normal").toLowerCase();
    switch (t) {
      case "fire": return "bg-[#ef4444] text-white";
      case "water": return "bg-[#3b82f6] text-white";
      case "grass": return "bg-[#22c55e] text-white";
      case "electric": return "bg-[#eab308] text-black";
      case "ice": return "bg-[#06b6d4] text-white";
      case "fighting": return "bg-[#b91c1c] text-white";
      case "poison": return "bg-[#a855f7] text-white";
      case "ground": return "bg-[#d97706] text-white";
      case "flying": return "bg-[#0284c7] text-white";
      case "psychic": return "bg-[#ec4899] text-white";
      case "bug": return "bg-[#84cc16] text-white";
      case "rock": return "bg-[#78716c] text-white";
      case "ghost": return "bg-[#6366f1] text-white";
      case "dragon": return "bg-[#7c3aed] text-white";
      case "dark": return "bg-[#334155] text-white";
      case "steel": return "bg-[#64748b] text-white";
      case "fairy": return "bg-[#f472b6] text-white";
      default: return "bg-[#6b7280] text-white";
    }
  };

  const myReady = Boolean(myUser?.ready || isLockedIn);
  const oppReady = Boolean(oppUser?.ready);

  return (
    <main className="relative min-h-screen w-full select-none bg-[url('/pokemon_battle_page.jpg')] bg-cover bg-center bg-no-repeat flex flex-col justify-between overflow-hidden font-mono">
      {/* Keyframe Animations */}
      <style jsx>{`
        @keyframes playerLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(60px, -35px) scale(1.12); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes oppLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-60px, 35px) scale(1.12); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes hitShake {
          0%, 100% { transform: translate(0, 0); filter: none; }
          20% { transform: translate(-10px, 6px); filter: brightness(2.2) contrast(1.6); }
          40% { transform: translate(10px, -6px); filter: brightness(2.2) contrast(1.6); }
          60% { transform: translate(-8px, 4px); filter: brightness(1.6); }
          80% { transform: translate(8px, -4px); filter: none; }
        }
        .anim-player-lunge {
          animation: playerLunge 0.5s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .anim-opp-lunge {
          animation: oppLunge 0.5s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .anim-hit-shake {
          animation: hitShake 0.55s ease-in-out;
        }
      `}</style>

      {/* Floating Attack Callout FX Banner */}
      {activeMoveName && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
          <div className="bg-black/85 px-8 py-3 border-[4px] border-[#ffe272] shadow-[0_8px_0_#000] text-2xl font-black text-[#ffe272] tracking-widest uppercase animate-bounce">
            {activeMoveName}!
          </div>
        </div>
      )}

      {/* Minimal Top Header Bar */}
      <header className="z-20 w-full flex items-center justify-between p-3 sm:p-5">
        <button
          onClick={handleForfeit}
          className="cursor-pointer px-4 py-1.5 bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-black uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
        >
          &larr; FORFEIT
        </button>

        {/* Center Round & 20s Countdown Timer */}
        <div className="flex items-center gap-2 sm:gap-3 bg-black/85 border-[3px] border-[#ffe272] px-3.5 py-1.5 shadow-[3px_3px_0_#000]">
          <span className="text-xs font-black text-[#ffe272] uppercase tracking-wider">
            ROUND {roundNum} • BET: {coinBet} COINS
          </span>
          <span className="text-gray-500 font-bold">|</span>
          <span
            className={`text-xs font-black font-mono tracking-wider ${
              timeLeft <= 5 ? "text-[#ef4444] animate-pulse" : "text-[#4ade80]"
            }`}
          >
            ⏳ {timeLeft}s
          </span>
        </div>

        <div className="bg-black/80 border-[3px] border-black px-3 py-1.5 shadow-[3px_3px_0_#000]">
          <span
            className={`text-xs font-black uppercase ${
              isResolvingTurn
                ? "text-[#38bdf8] animate-pulse"
                : myReady
                ? "text-[#4ade80]"
                : "text-[#fcd34d] animate-pulse"
            }`}
          >
            {isResolvingTurn
              ? "⚔️ RESOLVING ROUND..."
              : myReady
              ? "✓ LOCKED IN"
              : "SELECT ATTACK"}
          </span>
        </div>
      </header>

      {/* Main Battle Scene (Full Screen Arena) */}
      <div className="relative flex-1 w-full max-w-6xl mx-auto flex flex-col justify-between p-4 sm:p-8">

        {/* ----------------- OPPONENT SECTION (Top Right) ----------------- */}
        <div className="relative w-full flex items-start justify-between min-h-[170px]">
          {/* Opponent Sleek Pixel HUD (Top-Left) */}
          <div className="w-56 sm:w-72 bg-[#f8fafc] border-[3px] border-black p-2.5 shadow-[4px_4px_0_#000]">
            <div className="flex items-center justify-between border-b-2 border-black pb-1 mb-1.5">
              <span className="text-xs sm:text-sm font-black text-black uppercase truncate">
                {oppPokeName}
              </span>
              <span className="text-xs font-black text-gray-700">Lv.{oppLevel}</span>
            </div>

            {/* HP Bar */}
            <div className="flex items-center gap-1.5 bg-black p-1 border border-black">
              <span className="text-[9px] font-black bg-[#f59e0b] text-black px-1">
                HP
              </span>
              <div className="flex-1 bg-[#1e293b] h-3 p-0.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${getHpBarColor(oppHpPct)}`}
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-bold text-gray-700 mt-1">
              <span>{oppUser?.gameTag || "OPPONENT"}</span>
              <span className="font-mono font-black">{oppHp} / {oppMaxHp}</span>
            </div>

            {oppReady && (
              <div className="mt-1 flex items-center gap-1 text-[9px] font-black text-[#15803d]">
                <span className="h-2 w-2 rounded-full bg-[#22c55e] animate-ping" />
                OPPONENT READY
              </div>
            )}
          </div>

          {/* Opponent Pokémon Standing on Top-Right Dark Grass */}
          <div
            className={`relative flex flex-col items-center mt-10 sm:mt-16 mr-8 sm:mr-24 transition-all ${
              attackingSide === "opponent" ? "anim-opp-lunge" : ""
            } ${hitSide === "opponent" ? "anim-hit-shake" : ""}`}
          >
            {/* Floating Damage / Miss Indicator */}
            {oppDamageText && (
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-xs sm:text-sm font-black px-2 py-0.5 bg-black/90 border-2 border-black rounded shadow-[2px_2px_0_#000] animate-bounce whitespace-nowrap">
                <span className={oppDamageText.color}>{oppDamageText.text}</span>
              </div>
            )}

            <PokemonSprite
              pokemonId={oppPokedexNum}
              name={oppPokeName}
              view="front"
              animated={true}
              size={145}
              className="drop-shadow-[0_8px_6px_rgba(0,0,0,0.6)]"
            />
            {/* Ground shadow ellipse firmly planting opponent on dark grass */}
            <div className="w-24 sm:w-28 h-4 bg-black/45 rounded-full blur-[2px] -mt-2.5 pointer-events-none" />
          </div>
        </div>

        {/* ----------------- PLAYER SECTION (Bottom Left) ----------------- */}
        <div className="relative w-full flex items-end justify-between min-h-[220px]">
          {/* Player Pokémon Standing on Bottom-Left Dark Grass */}
          <div className="flex flex-col items-start gap-2">
            {/* Player Sleek Pixel HUD (Directly above Player) */}
            <div className="w-56 sm:w-72 bg-[#f8fafc] border-[3px] border-black p-2.5 shadow-[4px_4px_0_#000]">
              <div className="flex items-center justify-between border-b-2 border-black pb-1 mb-1.5">
                <span className="text-xs sm:text-sm font-black text-black uppercase truncate">
                  {myPokeName}
                </span>
                <span className="text-xs font-black text-gray-700">Lv.{myLevel}</span>
              </div>

              {/* HP Bar */}
              <div className="flex items-center gap-1.5 bg-black p-1 border border-black">
                <span className="text-[9px] font-black bg-[#f59e0b] text-black px-1">
                  HP
                </span>
                <div className="flex-1 bg-[#1e293b] h-3 p-0.5 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${getHpBarColor(myHpPct)}`}
                    style={{ width: `${myHpPct}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-between items-center text-[10px] font-bold text-gray-700 mt-1">
                <span>{myUser?.gameTag || "YOU"}</span>
                <span className="font-mono font-black">{myHp} / {myMaxHp}</span>
              </div>
            </div>

            {/* Player Sprite (Back View) */}
            <div
              className={`relative flex flex-col items-center ml-4 sm:ml-12 mb-2 transition-all ${
                attackingSide === "player" ? "anim-player-lunge" : ""
              } ${hitSide === "player" ? "anim-hit-shake" : ""}`}
            >
              {/* Floating Damage / Miss Indicator */}
              {playerDamageText && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-xs sm:text-sm font-black px-2 py-0.5 bg-black/90 border-2 border-black rounded shadow-[2px_2px_0_#000] animate-bounce whitespace-nowrap">
                  <span className={playerDamageText.color}>{playerDamageText.text}</span>
                </div>
              )}

              <PokemonSprite
                pokemonId={myPokedexNum}
                name={myPokeName}
                view="back"
                animated={true}
                size={185}
                className="drop-shadow-[0_12px_10px_rgba(0,0,0,0.7)]"
              />
              {/* Ground shadow ellipse beneath player */}
              <div className="w-28 sm:w-32 h-5 bg-black/50 rounded-full blur-[2px] -mt-3 pointer-events-none" />
            </div>
          </div>

          {/* ----------------- 4 RETRO PIXEL ATTACK BUTTONS (Beside Player) ----------------- */}
          <div className="w-full sm:w-[420px] max-w-full">
            {isFinished ? (
              /* Victory / Defeat Pixel Banner with XP & Level Progression */
              <div className="bg-[#1e293b] border-[4px] border-black p-4 sm:p-5 shadow-[6px_6px_0_#000] text-center space-y-2.5">
                <div className={`text-base sm:text-lg font-black uppercase tracking-wider ${isWinner ? "text-[#4ade80]" : "text-[#f87171]"}`}>
                  {isWinner ? "VICTORY! ENEMY FAINTED" : "DEFEAT! YOUR POKÉMON FAINTED"}
                </div>

                {/* Coins & XP Row */}
                <div className="flex items-center justify-center gap-3 text-xs font-bold text-[#fef3c7]">
                  <span className="text-[#ffe272]">
                    {isWinner ? `+${coinBet} Coins` : `-${coinBet} Coins`}
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-[#38bdf8] font-mono">
                    +{displayXP} XP
                  </span>
                </div>

                {/* Level Up Banner */}
                {myProgression?.levelUp?.leveledUp && (
                  <div className="py-1 px-2.5 rounded-lg bg-[#eab308]/20 border border-[#eab308] text-[#ffe272] text-[11px] font-black animate-pulse">
                    ⭐ LEVEL UP! Lv. {myProgression.levelUp.previousLevel} ➔ Lv. {myProgression.levelUp.newLevel}!
                  </div>
                )}

                {/* Evolution Ready Button */}
                {myProgression?.evolution?.isEligible && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowEvolutionModal(true)}
                      className="cursor-pointer px-4 py-2 rounded-xl bg-linear-to-r from-[#ffe272] to-[#f59e0b] border-2 border-black text-black font-press-start text-[10px] uppercase shadow-[0_4px_0_#92400e] animate-bounce"
                    >
                      ✨ EVOLUTION READY! ✨
                    </button>
                  </div>
                )}

                {/* Move Learning Button */}
                {myProgression?.pendingMoveReplacements && myProgression.pendingMoveReplacements.length > 0 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setShowMoveLearnModal(true)}
                      className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-[#38bdf8] hover:bg-[#0284c7] border-2 border-black text-black font-press-start text-[9px] uppercase shadow-[0_3px_0_#0284c7]"
                    >
                      NEW MOVE DISCOVERED!
                    </button>
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleReturnToDashboard}
                    className="cursor-pointer px-6 py-2.5 bg-[#ffe272] hover:bg-[#facc15] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                  >
                    Return to Dashboard ({returnCountdown}s)
                  </button>
                </div>
              </div>
            ) : (
              /* 2x2 Pixel Attack Move Buttons */
              <div className="bg-black/60 p-2 border-[3px] border-black shadow-[4px_4px_0_#000]">
                <div className="grid grid-cols-2 gap-2">
                  {myMoves.map((m, idx) => {
                    const maxPp = Number(m.pp || 30);
                    const curPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
                    const noPP = curPp <= 0;
                    const isSelected = selectedMoveName === m.name || myUser?.selectedMove?.name === m.name;

                    // Calculate real-time estimated inflicted damage against opponent
                    const estDamage = calculateDamage({
                      level: Number(myLevel || 5),
                      power: Number(m.damage || 40),
                      category: m.category || "physical",
                      attackStat: (m.category === "special" ? myPoke.special_attack : myPoke.attack) || myPoke.attack || 50,
                      defenseStat: (m.category === "special" ? oppPoke.special_defense : oppPoke.defense) || oppPoke.defense || 50,
                      moveType: m.type || "normal",
                      attackerType1: myPoke.type1,
                      attackerType2: myPoke.type2,
                      defenderType1: oppPoke.type1,
                      defenderType2: oppPoke.type2,
                    });

                    return (
                      <button
                        key={m.name + idx}
                        type="button"
                        disabled={isLockedIn || myReady || noPP || isResolvingTurn}
                        onClick={() => handleSelectMove(m)}
                        className={`
                          cursor-pointer p-2.5 border-[3px] text-left flex flex-col justify-between transition-all select-none
                          ${noPP
                            ? "bg-[#64748b] border-black text-gray-400 opacity-60 cursor-not-allowed shadow-none"
                            : isSelected
                              ? "bg-[#fde047] border-black text-black shadow-[1px_1px_0_#000] translate-x-0.5 translate-y-0.5"
                              : myReady || isResolvingTurn
                                ? "bg-gray-200 border-gray-400 text-gray-500 opacity-60 cursor-not-allowed shadow-none"
                                : "bg-[#f8fafc] hover:bg-[#fef08a] border-black text-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                          }
                        `}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-black uppercase truncate">
                            {m.name}
                          </span>
                          {m.priority && m.priority > 0 ? (
                            <span className="px-1 py-0.2 bg-amber-400 text-black text-[8px] font-black border border-black">
                              +{m.priority} PRIORITY
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between text-[9px] font-bold mt-1.5 w-full">
                          <span className={`px-1 py-0.2 uppercase text-[8px] font-black border border-black ${getTypeBadgeStyle(m.type)}`}>
                            {m.type || "NORMAL"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-gray-500 font-bold text-[8px]">
                              PWR {m.damage || 40}
                            </span>
                            {estDamage.effectiveness === 0 ? (
                              <span className="font-mono text-red-600 font-black text-[9px] bg-red-100 px-1 py-0.2 rounded border border-red-300">
                                0 DMG (IMMUNE)
                              </span>
                            ) : estDamage.effectiveness >= 2 ? (
                              <span className="font-mono text-emerald-800 font-black text-[9px] bg-emerald-100 px-1 py-0.2 rounded border border-emerald-400">
                                ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                              </span>
                            ) : estDamage.effectiveness < 1 ? (
                              <span className="font-mono text-amber-800 font-black text-[9px] bg-amber-100 px-1 py-0.2 rounded border border-amber-400">
                                ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                              </span>
                            ) : (
                              <span className="font-mono text-gray-900 font-black text-[9px] bg-gray-100 px-1 py-0.2 rounded border border-gray-300">
                                ~{estDamage.finalDamage} DMG
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-[8px] font-bold text-gray-700 mt-1">
                          <span>ACC {m.accuracy}%</span>
                          <span className={noPP ? "text-red-600 font-black bg-red-50 px-1 rounded border border-red-300" : "font-mono font-bold"}>
                            {noPP ? "0 PP (EMPTY)" : `PP ${curPp}/${maxPp}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Evolution Confirmation Modal */}
      {showEvolutionModal && myProgression?.evolution?.candidates?.[0] && (
        <EvolutionModal
          userPokemonId={myProgression.userPokemonId}
          candidate={myProgression.evolution.candidates[0]}
          onEvolutionComplete={(name, newSprite) => {
            setShowEvolutionModal(false);
            setBattleState((curr) => {
              if (!curr) return null;
              const copy = { ...curr };
              const p1 = copy.user1 || copy.player1;
              const p2 = copy.user2 || copy.player2;
              const me = (p1?.id || p1?.userId) === currentUserId ? p1 : p2;
              if (me?.poke) {
                me.poke.name = name;
                me.poke.sprite_url = newSprite;
              }
              return copy;
            });
          }}
          onDecline={() => setShowEvolutionModal(false)}
        />
      )}

      {/* Move Learn / Replace Modal */}
      {showMoveLearnModal && myProgression?.pendingMoveReplacements?.[0] && (
        <MoveLearnModal
          userPokemonId={myProgression.userPokemonId}
          pokemonName={myPokeName}
          unlockedMove={myProgression.pendingMoveReplacements[0]}
          equippedMoves={myMoves.map((m, idx) => ({
            slot: idx + 1,
            name: m.name,
            damage: m.damage,
            pp: m.pp,
            type: m.type,
          }))}
          onComplete={() => setShowMoveLearnModal(false)}
        />
      )}
    </main>
  );
}
