"use client";

import React, { useEffect, useState, useRef } from "react";
<<<<<<< Updated upstream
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
=======
import { useParams } from "next/navigation";
import {
  BattleHeader,
  BattleHud,
  PokemonBattleStage,
  BattleActions,
  BattleCallout,
  BattleBenchDrawer,
  BattleForfeitModal,
  resolvePokedexId,
  resolveCleanName,
  BattleState,
  BattleMove,
  DamageIndicator,
  PokeStats,
} from "@/components/battle";
import { connectSocket, getSocket, disconnectSocket } from "@/lib/socket";
>>>>>>> Stashed changes

export default function BattleArenaPage() {
  const params = useParams();
  const roomId = params?.roomId as string;

  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isLockedIn, setIsLockedIn] = useState<boolean>(false);
  const [selectedMoveName, setSelectedMoveName] = useState<string | null>(null);
  const [selectedActionType, setSelectedActionType] = useState<"ATTACK" | "SWITCH" | "FORCED_SWITCH" | null>(null);

<<<<<<< Updated upstream
  // Progression & Evolution Modals
  const [settlementData, setSettlementData] = useState<any>(null);
  const [showEvolutionModal, setShowEvolutionModal] = useState<boolean>(false);
  const [showMoveLearnModal, setShowMoveLearnModal] = useState<boolean>(false);

  // 20s Attack Timer
=======
  // Bench Drawer state for switching
  const [isSwitchDrawerOpen, setIsSwitchDrawerOpen] = useState<boolean>(false);
  // Forfeit confirmation modal
  const [isForfeitModalOpen, setIsForfeitModalOpen] = useState<boolean>(false);

  // 20s Attack / 10s Forced Switch Timer
>>>>>>> Stashed changes
  const [timeLeft, setTimeLeft] = useState<number>(20);
  // Chess.com style disconnect grace countdown
  const [disconnectTimeLeft, setDisconnectTimeLeft] = useState<number>(60);

  // Auto-redirect countdown when battle is finished
  const [returnCountdown, setReturnCountdown] = useState<number>(5);

  // Animations & Floating damage popups
  const [attackingSide, setAttackingSide] = useState<"player" | "opponent" | null>(null);
  const [hitSide, setHitSide] = useState<"player" | "opponent" | null>(null);
  const [activeMoveName, setActiveMoveName] = useState<string | null>(null);
  const [playerDamageText, setPlayerDamageText] = useState<DamageIndicator | null>(null);
  const [oppDamageText, setOppDamageText] = useState<DamageIndicator | null>(null);

  // Impact-synced visual HP state
  const [visualMyHp, setVisualMyHp] = useState<number | null>(null);
  const [visualOppHp, setVisualOppHp] = useState<number | null>(null);

  // Faint visual animations
  const [isMyFainted, setIsMyFainted] = useState<boolean>(false);
  const [isOppFainted, setIsOppFainted] = useState<boolean>(false);

  const prevMyActiveIdxRef = useRef<number>(-1);
  const prevOppActiveIdxRef = useRef<number>(-1);

  const lastProcessedRoundRef = useRef<number>(0);
  const [isResolvingTurn, setIsResolvingTurn] = useState<boolean>(false);
  const animTimeoutsRef = useRef<NodeJS.Timeout[]>([]);

  const clearAnimTimeouts = () => {
    animTimeoutsRef.current.forEach((t) => clearTimeout(t));
    animTimeoutsRef.current = [];
  };

  const queueAnimTimeout = (fn: () => void, ms: number) => {
    const timer = setTimeout(fn, ms);
    animTimeoutsRef.current.push(timer);
    return timer;
  };

  const handleReturnToDashboard = () => {
    clearAnimTimeouts();
    disconnectSocket();
    window.location.href = "/dashboard";
  };

  // 1. Fetch current user and initial match state
  useEffect(() => {
    let isCancelled = false;

    const loadTimeout = setTimeout(() => {
      if (!isCancelled) {
        setBattleState((curr) => {
          if (!curr) {
            setError("Battle session expired or arena not found. Please return to dashboard.");
          }
          return curr;
        });
      }
    }, 15000);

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

              if (!fetchedUserId && fetchedGameTag) {
                if (state.user1?.gameTag === fetchedGameTag) {
                  setCurrentUserId(state.user1.userId || state.user1.id);
                } else if (state.user2?.gameTag === fetchedGameTag) {
                  setCurrentUserId(state.user2.userId || state.user2.id);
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
      clearAnimTimeouts();
    };
  }, [roomId]);

  // 2. Auto-redirect countdown to Dashboard when battle is finished and resolution ends
  const isFinished = battleState?.status === "FINISHED";
  const showFinishedBanner = isFinished && !isResolvingTurn;

  useEffect(() => {
<<<<<<< Updated upstream
    if (!isFinished || showEvolutionModal || showMoveLearnModal) return;
=======
    if (!showFinishedBanner) return;
>>>>>>> Stashed changes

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
<<<<<<< Updated upstream
  }, [isFinished, showEvolutionModal, showMoveLearnModal]);
=======
  }, [showFinishedBanner]);
>>>>>>> Stashed changes

  // 3. Real-time Countdown Timer Synchronizer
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
  }, [battleState?.turnDeadline, battleState?.status, battleState?.round, battleState?.phase]);

  // Chess.com style disconnect grace timer synchronizer
  const oppDisconnected = Boolean(
    battleState?.disconnectedPlayerId &&
    battleState.disconnectedPlayerId !== currentUserId &&
    battleState.status === "ACTIVE"
  );

  useEffect(() => {
    if (!battleState?.disconnectDeadline || !oppDisconnected) {
      return;
    }

    const updateDisconnectTimer = () => {
      const remaining = Math.max(0, Math.ceil((battleState.disconnectDeadline! - Date.now()) / 1000));
      setDisconnectTimeLeft(remaining);
    };

    updateDisconnectTimer();
    const interval = setInterval(updateDisconnectTimer, 500);
    return () => clearInterval(interval);
  }, [battleState?.disconnectDeadline, oppDisconnected]);

  // 4. Connect to real-time socket room and handle turns & switches
  useEffect(() => {
    if (!roomId || !currentUserId) return;

    const socket = connectSocket();
    if (!socket) return;

    socket.emit("join_battle", { roomId, userId: currentUserId });

    function onBattleState(state: BattleState) {
      if (!state) return;
      setError(null);

      const p1 = state.user1 || state.player1;
      const p2 = state.user2 || state.player2;

      const isU1 = (p1?.id || p1?.userId) === currentUserId;
      const myUser = isU1 ? p1 : p2;
      const oppUser = isU1 ? p2 : p1;

      const myActiveIdx = myUser?.activePokemonIndex ?? 0;
      const oppActiveIdx = oppUser?.activePokemonIndex ?? 0;
      const myActivePoke = (myUser?.team && myUser.team[myActiveIdx]) || myUser?.poke || {};
      const oppActivePoke = (oppUser?.team && oppUser.team[oppActiveIdx]) || oppUser?.poke || {};

      const serverMyHp = Math.max(0, Number(myActivePoke?.hp ?? myActivePoke?.rem_hel ?? 100));
      const serverOppHp = Math.max(0, Number(oppActivePoke?.hp ?? oppActivePoke?.rem_hel ?? 100));

      if (prevMyActiveIdxRef.current !== myActiveIdx) {
        prevMyActiveIdxRef.current = myActiveIdx;
        setVisualMyHp(serverMyHp);
        setIsMyFainted(false);
      } else {
        setVisualMyHp((curr) => (curr === null ? serverMyHp : curr));
      }

      if (prevOppActiveIdxRef.current !== oppActiveIdx) {
        prevOppActiveIdxRef.current = oppActiveIdx;
        setVisualOppHp(serverOppHp);
        setIsOppFainted(false);
        const oppIncomingName = resolveCleanName(oppActivePoke, "OPPONENT").toUpperCase();
        setActiveMoveName(`OPPONENT SENT OUT ${oppIncomingName}!`);
        queueAnimTimeout(() => {
          setActiveMoveName(null);
        }, 800);
      } else {
        setVisualOppHp((curr) => (curr === null ? serverOppHp : curr));
      }

      if (state.phase === "RESOLVING") {
        setIsResolvingTurn(true);
      }

      // Check if current user is required to pick a replacement in FORCED_SWITCH
      const forcedList = state.forcedSwitchPlayers || [];
      const eventRound = Number(state.lastRoundEvents?.round || 0);
      const willAnimateRound = Boolean(state.lastRoundEvents && eventRound > lastProcessedRoundRef.current);

      if (state.phase === "FORCED_SWITCH" && forcedList.includes(currentUserId) && !willAnimateRound) {
        setIsSwitchDrawerOpen(true);
      }

      // True Turn Order Animation Execution with deliberate pace
      if (state.lastRoundEvents && eventRound > lastProcessedRoundRef.current) {
        lastProcessedRoundRef.current = eventRound;
        setIsResolvingTurn(true);
        clearAnimTimeouts();

        const { switches, first, second } = state.lastRoundEvents;

        // Show switch callout if any switch occurred
        if (switches && switches.length > 0) {
          const firstSwitch = switches[0];
          setActiveMoveName(`SWAP: ${firstSwitch.toPokemon}`);
          queueAnimTimeout(() => {
            setActiveMoveName(null);
          }, 600);
        }

        const attackDelay = switches && switches.length > 0 ? 500 : 0;

        // Step 1: First Attacker Acts
        if (first) {
          queueAnimTimeout(() => {
            const isFirstPlayer = first.actorId === currentUserId;
            setAttackingSide(isFirstPlayer ? "player" : "opponent");
            setActiveMoveName(first.moveName || "ATTACK");

            // Step 1 Impact
            queueAnimTimeout(() => {
              setAttackingSide(null);
              setHitSide(isFirstPlayer ? "opponent" : "player");

              const text1 = first.missed
                ? "MISSED!"
                : `-${first.damage} HP${first.effectivenessDesc === "super" ? "!" : ""}`;
              const color1 = first.missed ? "text-red-400" : "text-[#fde047]";

              if (isFirstPlayer) {
                setOppDamageText({ text: text1, color: color1 });
                if (!first.missed) {
                  setVisualOppHp((prev) => Math.max(0, (prev ?? serverOppHp) - Number(first.damage || 0)));
                }
              } else {
                setPlayerDamageText({ text: text1, color: color1 });
                if (!first.missed) {
                  setVisualMyHp((prev) => Math.max(0, (prev ?? serverMyHp) - Number(first.damage || 0)));
                }
              }

              queueAnimTimeout(() => {
                setActiveMoveName(null);
                setHitSide(null);
                setOppDamageText(null);
                setPlayerDamageText(null);
              }, 650);

              // Step 1 Knockout / Faint Sequence
              if (first.targetFainted) {
                const targetSide = isFirstPlayer ? "opponent" : "player";
                const targetName = (
                  first.defenderPokemonName ||
                  (isFirstPlayer ? resolveCleanName(oppActivePoke, "OPPONENT") : resolveCleanName(myActivePoke, "POKÉMON"))
                ).toUpperCase();

                queueAnimTimeout(() => {
                  if (targetSide === "opponent") {
                    setIsOppFainted(true);
                  } else {
                    setIsMyFainted(true);
                  }
                  setActiveMoveName(`${targetName} FAINTED!`);
                }, 400);

                queueAnimTimeout(() => {
                  setActiveMoveName(null);
                  if (targetSide === "player" && forcedList.includes(currentUserId)) {
                    setIsSwitchDrawerOpen(true);
                  }
                }, 1250);
              }
            }, 450);
          }, attackDelay);
        }

        // Step 2: Second Attacker Acts
        if (second) {
          queueAnimTimeout(() => {
            const isSecondPlayer = second.actorId === currentUserId;
            setAttackingSide(isSecondPlayer ? "player" : "opponent");
            setActiveMoveName(second.moveName || "ATTACK");

            queueAnimTimeout(() => {
              setAttackingSide(null);
              setHitSide(isSecondPlayer ? "opponent" : "player");

              const text2 = second.missed
                ? "MISSED!"
                : `-${second.damage} HP${second.effectivenessDesc === "super" ? "!" : ""}`;
              const color2 = second.missed ? "text-red-400" : "text-[#fde047]";

              if (isSecondPlayer) {
                setOppDamageText({ text: text2, color: color2 });
                if (!second.missed) {
                  setVisualOppHp((prev) => Math.max(0, (prev ?? serverOppHp) - Number(second.damage || 0)));
                }
              } else {
                setPlayerDamageText({ text: text2, color: color2 });
                if (!second.missed) {
                  setVisualMyHp((prev) => Math.max(0, (prev ?? serverMyHp) - Number(second.damage || 0)));
                }
              }

              queueAnimTimeout(() => {
                setActiveMoveName(null);
                setHitSide(null);
                setOppDamageText(null);
                setPlayerDamageText(null);
              }, 650);

              // Step 2 Knockout / Faint Sequence
              if (second.targetFainted) {
                const targetSide = isSecondPlayer ? "opponent" : "player";
                const targetName = (
                  second.defenderPokemonName ||
                  (isSecondPlayer ? resolveCleanName(oppActivePoke, "OPPONENT") : resolveCleanName(myActivePoke, "POKÉMON"))
                ).toUpperCase();

                queueAnimTimeout(() => {
                  if (targetSide === "opponent") {
                    setIsOppFainted(true);
                  } else {
                    setIsMyFainted(true);
                  }
                  setActiveMoveName(`${targetName} FAINTED!`);
                }, 400);

                queueAnimTimeout(() => {
                  setActiveMoveName(null);
                  if (targetSide === "player" && forcedList.includes(currentUserId)) {
                    setIsSwitchDrawerOpen(true);
                  }
                }, 1250);
              }
            }, 450);
          }, 1350 + attackDelay);
        }

        const anyFainted = Boolean(first?.targetFainted || second?.targetFainted);
        const totalAnimMs = (second ? 2750 : first ? 1350 : 800) + (anyFainted ? 700 : 0) + attackDelay;
        queueAnimTimeout(() => {
          setVisualMyHp(serverMyHp);
          setVisualOppHp(serverOppHp);
          setIsResolvingTurn(false);
          if (state.status !== "FINISHED" && state.phase === "SELECTION") {
            setIsLockedIn(false);
            setSelectedMoveName(null);
            setSelectedActionType(null);
          }
        }, totalAnimMs);
      } else {
        setVisualMyHp(serverMyHp);
        setVisualOppHp(serverOppHp);
        if (!myUser?.ready || state.status === "FINISHED") {
          setIsLockedIn(false);
          setSelectedMoveName(null);
          setSelectedActionType(null);
        }
      }

<<<<<<< Updated upstream
      if (state.progression) {
        setSettlementData(state.progression);
=======
      if (!isResolvingTurn && state.phase === "SELECTION" && !myUser?.ready) {
        setIsLockedIn(false);
        setSelectedMoveName(null);
        setSelectedActionType(null);
>>>>>>> Stashed changes
      }

      setBattleState(state);
    }

    function onBattleSettlement(settlement: any) {
      if (settlement) {
        setSettlementData(settlement);
      }
    }

    function onBattleError(err: { message: string }) {
      console.warn("[Battle Notice]:", err?.message);
      // Unlock local action lock if the server reported an action issue
      setIsLockedIn(false);
      setSelectedMoveName(null);
      setSelectedActionType(null);
      if (err?.message?.includes("expired") || err?.message?.includes("not found")) {
        setError(err.message);
      }
    }

    function onPlayerReconnected(data: { userId?: string; gameTag?: string }) {
      console.log("[Battle Event]: Player reconnected:", data);
      const name = data?.gameTag ? data.gameTag.toUpperCase() : "OPPONENT";
      setActiveMoveName(`${name} RECONNECTED!`);
      queueAnimTimeout(() => {
        setActiveMoveName(null);
      }, 1500);
    }

    function onPlayerDisconnected(data: { userId?: string; deadline?: number }) {
      console.log("[Battle Event]: Player disconnected:", data);
      setActiveMoveName("OPPONENT DISCONNECTED!");
      queueAnimTimeout(() => {
        setActiveMoveName(null);
      }, 1500);
    }

    socket.on("battle_state", onBattleState);
    socket.on("battle_settlement", onBattleSettlement);
    socket.on("battle_error", onBattleError);
    socket.on("player_reconnected", onPlayerReconnected);
    socket.on("player_disconnected", onPlayerDisconnected);

    return () => {
      socket.off("battle_state", onBattleState);
      socket.off("battle_settlement", onBattleSettlement);
      socket.off("battle_error", onBattleError);
      socket.off("player_reconnected", onPlayerReconnected);
      socket.off("player_disconnected", onPlayerDisconnected);
      clearAnimTimeouts();
      disconnectSocket();
    };
  }, [roomId, currentUserId]);

  // Handle attack selection
  const handleSelectMove = (move: BattleMove) => {
    if (!battleState || battleState.status !== "ACTIVE" || isResolvingTurn || battleState.phase !== "SELECTION") return;
    if (isLockedIn) return;
    const currentPP = move.current_pp != null ? move.current_pp : (move.pp ?? 30);
    if (currentPP <= 0) return;

    setIsLockedIn(true);
    setSelectedMoveName(move.name);
    setSelectedActionType("ATTACK");

    const socket = getSocket();
    if (socket) {
      socket.emit("select_action", {
        roomId,
        userId: currentUserId,
        action: {
          type: "ATTACK",
          moveId: move.attack_id || move.id || move.name,
          moveName: move.name,
        },
      });
    }
  };

  // Handle in-battle switch or forced replacement selection (Instant on click)
  const handleSelectSwitch = (targetIndex: number) => {
    if (!battleState || battleState.status !== "ACTIVE") return;

    const socket = getSocket();
    if (!socket) return;

    // 1. Immediately close drawer and clear old animation locks
    setIsSwitchDrawerOpen(false);
    setIsMyFainted(false);
    clearAnimTimeouts();
    setIsResolvingTurn(false);

    // 2. Optimistically update local active Pokemon and visual HP immediately
    const targetPoke = myTeam[targetIndex];
    if (targetPoke) {
      prevMyActiveIdxRef.current = targetIndex;
      const targetHp = Math.max(0, Number(targetPoke.hp ?? targetPoke.rem_hel ?? 100));
      setVisualMyHp(targetHp);
      const incomingName = resolveCleanName(targetPoke, "POKÉMON").toUpperCase();
      setActiveMoveName(`GO! ${incomingName}!`);
      queueAnimTimeout(() => {
        setActiveMoveName(null);
      }, 700);
    }

    // 3. Keep controls unlocked so player can immediately act with the new Pokemon
    setIsLockedIn(false);
    setSelectedActionType(null);
    setSelectedMoveName(null);

    const isForced = battleState.phase === "FORCED_SWITCH";

    if (isForced) {
      socket.emit("forced_switch", {
        roomId,
        userId: currentUserId,
        targetIndex,
      });
    } else {
      socket.emit("select_action", {
        roomId,
        userId: currentUserId,
        action: {
          type: "SWITCH",
          targetIndex,
        },
      });
    }
  };

  const handleForfeit = () => {
    setIsForfeitModalOpen(true);
  };

  const handleConfirmForfeit = () => {
    setIsForfeitModalOpen(false);
    const socket = getSocket();
    if (socket) {
      socket.emit("forfeit", { roomId, userId: currentUserId });
    }
    handleReturnToDashboard();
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

  const isWinner =
    battleState.status === "FINISHED" &&
    (battleState.winner === currentUserId || battleState.winner === myUser?.id);

  // Extract 3-member teams
  const myTeam: PokeStats[] =
    Array.isArray(myUser?.team) && myUser.team.length > 0
      ? myUser.team
      : [myUser?.poke || myUser?.pokemon].filter(Boolean);

  const oppTeam: PokeStats[] =
    Array.isArray(oppUser?.team) && oppUser.team.length > 0
      ? oppUser.team
      : [oppUser?.poke || oppUser?.pokemon].filter(Boolean);

  const myActiveIndex = myUser?.activePokemonIndex ?? 0;
  const oppActiveIndex = oppUser?.activePokemonIndex ?? 0;

  const myPoke = myTeam[myActiveIndex] || myUser?.poke || {};
  const oppPoke = oppTeam[oppActiveIndex] || oppUser?.poke || {};

  const myPokeName = resolveCleanName(myPoke, myUser?.gameTag || "POKÉMON").toUpperCase();
  const myLevel = myPoke.level || 5;

  const oppPokeName = resolveCleanName(oppPoke, oppUser?.gameTag || "OPPONENT").toUpperCase();
  const oppLevel = oppPoke.level || 5;

  const serverMyHp = Math.max(0, Number(myPoke.hp ?? myPoke.rem_hel ?? 100));
  const myMaxHp = Math.max(1, Number(myPoke.max_hp ?? myPoke.hp ?? 100));
  const myHp = visualMyHp !== null ? visualMyHp : serverMyHp;
  const myHpPct = Math.max(0, Math.min(100, (myHp / myMaxHp) * 100));

  const serverOppHp = Math.max(0, Number(oppPoke.hp ?? oppPoke.rem_hel ?? 100));
  const oppMaxHp = Math.max(1, Number(oppPoke.max_hp ?? oppPoke.hp ?? 100));
  const oppHp = visualOppHp !== null ? visualOppHp : serverOppHp;
  const oppHpPct = Math.max(0, Math.min(100, (oppHp / oppMaxHp) * 100));

  const myPokedexNum = resolvePokedexId(myPoke, 25);
  const oppPokedexNum = resolvePokedexId(oppPoke, 16);

  // Check if player has conscious bench Pokémon available for switch
  const hasAliveBench = myTeam.some(
    (p, idx) => idx !== myActiveIndex && Number(p?.hp ?? p?.rem_hel ?? 0) > 0
  );

  const isForcedSwitchPhase = battleState.phase === "FORCED_SWITCH";
  const iNeedForcedSwitch =
    isForcedSwitchPhase && (battleState.forcedSwitchPlayers || []).includes(currentUserId);
  const oppNeedsForcedSwitch =
    isForcedSwitchPhase && !iNeedForcedSwitch;

  // Normalize moves array safely for currently active Pokémon directly from database record
  const rawMoves = Array.isArray(myPoke.moves)
    ? myPoke.moves
    : myPoke.moves && typeof myPoke.moves === "object"
    ? Object.values(myPoke.moves)
    : [];

  const myMoves: BattleMove[] = rawMoves.slice(0, 4).map((m: any) => {
    const maxPp = Number(m.pp || m.attacks?.pp || 30);
    const curPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
    const mName = String(m.attacks?.name || m.name || "").toUpperCase();
    return {
      attack_id: m.attack_id || m.id || m.attacks?.id || "",
      name: mName,
      damage: Number(m.damage != null ? m.damage : m.attacks?.damage != null ? m.attacks.damage : 0),
      accuracy: Number(m.attacks?.accuracy ?? m.accuracy ?? 100),
      priority: Number(m.attacks?.priority ?? m.priority ?? 0),
      pp: maxPp,
      current_pp: curPp,
      type: String(m.attacks?.type?.name || m.attacks?.type || m.type || "normal").toLowerCase(),
      category: String(m.attacks?.category || m.category || "physical").toLowerCase(),
    };
  });

  const roomBetMatch = String(roomId || "").match(/battle_(\d+)_/);
  const roomBet = roomBetMatch ? parseInt(roomBetMatch[1], 10) : null;
  const coinBet = Number(battleState.coin_bet ?? battleState.betAmount ?? roomBet ?? 10);
  const roundNum = battleState.round || 1;

<<<<<<< Updated upstream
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

=======
>>>>>>> Stashed changes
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
          animation: playerLunge 0.45s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .anim-opp-lunge {
          animation: oppLunge 0.45s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .anim-hit-shake {
          animation: hitShake 0.45s ease-in-out;
        }
        @keyframes faintSink {
          0% { transform: translateY(0); opacity: 1; filter: grayscale(0); }
          50% { transform: translateY(20px); opacity: 0.5; filter: grayscale(0.7); }
          100% { transform: translateY(45px); opacity: 0; filter: grayscale(1); }
        }
        .anim-faint-sink {
          animation: faintSink 0.8s forwards ease-in-out;
          pointer-events: none;
        }
      `}</style>

      {/* Floating Attack / Switch Callout FX Banner */}
      <BattleCallout activeMoveName={activeMoveName} />

      {/* Top Header Bar */}
      <BattleHeader
        roundNum={roundNum}
        coinBet={coinBet}
        timeLeft={timeLeft}
        isResolvingTurn={isResolvingTurn}
        isForcedSwitch={iNeedForcedSwitch}
        oppNeedsForcedSwitch={oppNeedsForcedSwitch}
        oppDisconnected={oppDisconnected}
        disconnectTimeLeft={disconnectTimeLeft}
        myReady={myReady}
        onForfeit={handleForfeit}
      />

      {/* Main Battle Scene (Full Screen Arena) */}
      <div className="relative flex-1 w-full max-w-6xl mx-auto flex flex-col justify-between p-4 sm:p-8">
        {/* Opponent Section (Top Right) */}
        <div className="relative w-full flex items-start justify-between min-h-[170px]">
          <BattleHud
            pokeName={oppPokeName}
            level={oppLevel}
            hp={oppHp}
            maxHp={oppMaxHp}
            hpPct={oppHpPct}
            gameTag={oppUser?.gameTag || "OPPONENT"}
            team={oppTeam}
            activePokemonIndex={oppActiveIndex}
            isReady={oppReady}
            readyLabel="OPPONENT READY"
            isFainted={isOppFainted || oppHp <= 0}
          />

          <PokemonBattleStage
            pokedexId={oppPokedexNum}
            pokeName={oppPokeName}
            view="front"
            size={145}
            isAttacking={attackingSide === "opponent"}
            isHit={hitSide === "opponent"}
            isFainted={isOppFainted || oppHp <= 0}
            damageText={oppDamageText}
            variant="opponent"
            className="mt-10 sm:mt-16 mr-8 sm:mr-24"
          />
        </div>

        {/* Player Section (Bottom Left) */}
        <div className="relative w-full flex items-end justify-between min-h-[220px]">
          <div className="flex flex-col items-start gap-2">
            <BattleHud
              pokeName={myPokeName}
              level={myLevel}
              hp={myHp}
              maxHp={myMaxHp}
              hpPct={myHpPct}
              gameTag={myUser?.gameTag || "YOU"}
              team={myTeam}
              activePokemonIndex={myActiveIndex}
              isFainted={isMyFainted || myHp <= 0}
            />

            <PokemonBattleStage
              pokedexId={myPokedexNum}
              pokeName={myPokeName}
              view="back"
              size={185}
              isAttacking={attackingSide === "player"}
              isHit={hitSide === "player"}
              isFainted={isMyFainted || myHp <= 0}
              damageText={playerDamageText}
              variant="player"
              className="ml-4 sm:ml-12 mb-2"
            />
          </div>

<<<<<<< Updated upstream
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
=======
          {/* Action Buttons & Victory/Defeat Banner */}
          <BattleActions
            showFinishedBanner={showFinishedBanner}
            isWinner={isWinner}
            isDraw={battleState.isDraw}
            finishReason={battleState.finishReason}
            coinBet={coinBet}
            returnCountdown={returnCountdown}
            onReturnToDashboard={handleReturnToDashboard}
            moves={myMoves}
            selectedMoveName={selectedMoveName}
            selectedActionType={selectedActionType}
            myReady={myReady}
            isLockedIn={isLockedIn}
            isResolvingTurn={isResolvingTurn}
            myUserSelectedMoveName={myUser?.selectedMove?.name}
            myPoke={myPoke}
            oppPoke={oppPoke}
            myLevel={myLevel}
            hasAliveBench={hasAliveBench}
            isForcedSwitchPhase={isForcedSwitchPhase}
            onOpenSwitchDrawer={() => setIsSwitchDrawerOpen(true)}
            onSelectMove={handleSelectMove}
          />
>>>>>>> Stashed changes
        </div>
      </div>

<<<<<<< Updated upstream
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
=======
      {/* Bench Pokemon Selection Drawer (Manual Switch & Forced Faint Replacement) */}
      <BattleBenchDrawer
        isOpen={isSwitchDrawerOpen}
        onClose={() => setIsSwitchDrawerOpen(false)}
        team={myTeam}
        activePokemonIndex={myActiveIndex}
        isForcedSwitch={iNeedForcedSwitch}
        timeLeft={timeLeft}
        onSelectSwitch={handleSelectSwitch}
      />

      {/* Forfeit Confirmation Modal */}
      <BattleForfeitModal
        isOpen={isForfeitModalOpen}
        coinBet={coinBet}
        onConfirm={handleConfirmForfeit}
        onCancel={() => setIsForfeitModalOpen(false)}
      />
>>>>>>> Stashed changes
    </main>
  );
}
