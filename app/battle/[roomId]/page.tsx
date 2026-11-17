"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { getSocket } from "@/lib/socket";

interface BattleMove {
  attack_id?: string;
  name: string;
  damage: number;
  accuracy: number;
  current_pp?: number;
  pp?: number;
  category?: string;
  type?: string;
}

interface PokeStats {
  id: string | number;
  name: string;
  rem_hel: number;
  max_hp: number;
  nickname?: string | null;
  pokemon_id?: string | number;
  sprite_url?: string;
  moves?: BattleMove[];
}

interface BattleUser {
  id: string;
  userId?: string;
  gameTag: string;
  socketId: string;
  hp?: number;
  maxHp?: number;
  poke: PokeStats;
  pokemon?: any;
}

interface BattleState {
  roomId: string;
  coin_bet?: number;
  betAmount?: number;
  pot: number;
  status: "ACTIVE" | "FINISHED";
  turn: string;
  winner?: string;
  loser?: string;
  user1: BattleUser;
  user2: BattleUser;
  player1?: BattleUser;
  player2?: BattleUser;
  logs: string[];
}

export default function BattleArenaPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params?.roomId as string;

  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [dialogueText, setDialogueText] = useState<string>("");

  // Animation states for battle action impacts
  const [attackingSide, setAttackingSide] = useState<"player" | "opponent" | null>(null);
  const [hitSide, setHitSide] = useState<"player" | "opponent" | null>(null);
  const [activeMoveName, setActiveMoveName] = useState<string | null>(null);

  // Load current user
  useEffect(() => {
    async function loadMe() {
      try {
        const res = await fetch("/api/user/me");
        if (res.ok) {
          const json = await res.json();
          const p = json.data?.player ?? json.player;
          if (p?.id) setCurrentUserId(p.id);
        }
      } catch (err) {
        console.error("Failed to load user profile in battle:", err);
      }
    }
    loadMe();
  }, []);

  const isPractice =
    roomId === "practice" || roomId === "demo" || roomId === "test";

  // Practice state init or live socket sync
  useEffect(() => {
    if (!roomId) return;

    if (isPractice) {
      const pId = currentUserId || "practice-trainer";
      setCurrentUserId(pId);
      setBattleState({
        roomId: "PRACTICE_MATCH",
        coin_bet: 25,
        betAmount: 25,
        pot: 50,
        status: "ACTIVE",
        turn: pId,
        user1: {
          id: pId,
          gameTag: "TRAINER",
          socketId: "local-player",
          poke: {
            id: 25,
            name: "Pikachu",
            rem_hel: 83,
            max_hp: 83,
            sprite_url: "25",
            moves: [
              { name: "THUNDERBOLT", damage: 30, accuracy: 100, pp: 15, current_pp: 15, type: "electric" },
              { name: "QUICK ATTACK", damage: 20, accuracy: 100, pp: 30, current_pp: 30, type: "normal" },
              { name: "IRON TAIL", damage: 35, accuracy: 75, pp: 15, current_pp: 15, type: "steel" },
              { name: "SLAM", damage: 25, accuracy: 75, pp: 20, current_pp: 20, type: "normal" },
            ],
          },
        },
        user2: {
          id: "practice-cpu",
          gameTag: "RIVAL BLUE",
          socketId: "local-cpu",
          poke: {
            id: 16,
            name: "Pidgey",
            rem_hel: 60,
            max_hp: 60,
            sprite_url: "16",
            moves: [
              { name: "GUST", damage: 20, accuracy: 100, pp: 35, current_pp: 35, type: "flying" },
              { name: "QUICK ATTACK", damage: 15, accuracy: 100, pp: 30, current_pp: 30, type: "normal" },
            ],
          },
        },
        logs: ["A wild Pidgey appeared!", "What will Pikachu do?"],
      });
      setDialogueText("What will Pikachu do?");
      return;
    }

    const socket = getSocket();
    if (!socket) return;

    socket.emit("join_battle", { roomId, userId: currentUserId });

    function onBattleState(state: BattleState) {
      setBattleState(state);
      if (state.logs && state.logs.length > 0) {
        setDialogueText(state.logs[0]);
      }
    }

    function onBattleError(err: { message: string }) {
      setError(err.message);
    }

    socket.on("battle_state", onBattleState);
    socket.on("battle_error", onBattleError);

    return () => {
      socket.off("battle_state", onBattleState);
      socket.off("battle_error", onBattleError);
    };
  }, [roomId, currentUserId, isPractice]);

  // Turn-by-turn attack action
  const handleAttack = (move: BattleMove) => {
    if (!battleState || battleState.status !== "ACTIVE") return;
    if (battleState.turn !== currentUserId) return;

    const damage = move.damage || 25;
    const moveName = move.name || "TACKLE";

    // Trigger visual attacking animations
    setActiveMoveName(moveName);
    setAttackingSide("player");

    setTimeout(() => {
      setHitSide("opponent");
    }, 250);

    setTimeout(() => {
      setAttackingSide(null);
      setHitSide(null);
      setActiveMoveName(null);
    }, 700);

    // Practice mode AI simulation
    if (isPractice) {
      const myPoke = battleState.user1.poke;
      const oppPoke = battleState.user2.poke;
      const newOppHp = Math.max(0, oppPoke.rem_hel - damage);
      const isFinished = newOppHp === 0;

      const playerAttackLog = `${myPoke.name} used ${moveName}! Dealt ${damage} damage!`;
      const winLog = `Enemy ${oppPoke.name} fainted! You won the battle and claimed ${battleState.pot} coins!`;

      if (isFinished) {
        setBattleState((prev) =>
          prev
            ? {
              ...prev,
              user2: { ...prev.user2, poke: { ...prev.user2.poke, rem_hel: 0 } },
              status: "FINISHED",
              winner: currentUserId,
              loser: "practice-cpu",
              logs: [winLog, playerAttackLog, ...prev.logs],
            }
            : null
        );
        setDialogueText(winLog);
        return;
      }

      // Player turn finished, update opponent HP and pass turn to CPU
      setBattleState((prev) =>
        prev
          ? {
            ...prev,
            user2: { ...prev.user2, poke: { ...prev.user2.poke, rem_hel: newOppHp } },
            turn: "practice-cpu",
            logs: [playerAttackLog, ...prev.logs],
          }
          : null
      );
      setDialogueText(playerAttackLog);

      // Opponent AI attacks back after short delay (turn-by-turn)
      setTimeout(() => {
        setBattleState((prev) => {
          if (!prev || prev.status === "FINISHED") return prev;

          // Trigger Opponent Attack Animation
          setActiveMoveName("GUST");
          setAttackingSide("opponent");
          setTimeout(() => setHitSide("player"), 250);
          setTimeout(() => {
            setAttackingSide(null);
            setHitSide(null);
            setActiveMoveName(null);
          }, 700);

          const oppDmg = Math.floor(Math.random() * 10) + 15;
          const newPlayerHp = Math.max(0, prev.user1.poke.rem_hel - oppDmg);
          const playerLost = newPlayerHp === 0;
          const oppAttackLog = `Enemy ${oppPoke.name} used GUST! Dealt ${oppDmg} damage!`;
          const loseLog = `Your ${myPoke.name} fainted! You lost ${prev.coin_bet || 25} coins!`;

          setDialogueText(playerLost ? loseLog : `What will ${myPoke.name} do?`);

          return {
            ...prev,
            user1: { ...prev.user1, poke: { ...prev.user1.poke, rem_hel: newPlayerHp } },
            turn: currentUserId,
            status: playerLost ? "FINISHED" : "ACTIVE",
            winner: playerLost ? "practice-cpu" : undefined,
            loser: playerLost ? currentUserId : undefined,
            logs: playerLost
              ? [loseLog, oppAttackLog, ...prev.logs]
              : [oppAttackLog, ...prev.logs],
          };
        });
      }, 1000);

      return;
    }

    // Live Socket Battle Action
    const socket = getSocket();
    socket.emit("battle_action", {
      roomId,
      userId: currentUserId,
      actionType: "ATTACK",
      moveName,
      damage,
    });
  };

  const handleForfeit = () => {
    if (confirm("Are you sure you want to forfeit this battle?")) {
      router.push("/dashboard");
    }
  };

  if (error) {
    return (
      <main className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-[#1a0f07] text-white select-none">
        <div className="max-w-md w-full rounded-2xl border-4 border-[#3e1d08] bg-[#6d3b14] p-6 text-center space-y-4 shadow-[0_8px_0_#2b1203]">
          <h1 className="text-xl font-black text-[#ef4444] uppercase">Arena Error</h1>
          <p className="text-sm text-[#fef3c7]/80">{error}</p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Link href="/battle/practice">
              <button className="w-full sm:w-auto px-5 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-white font-black rounded-xl border-2 border-[#14532d] shadow-[0_4px_0_#052e16] uppercase cursor-pointer">
                Play Practice Battle
              </button>
            </Link>
            <Link href="/dashboard">
              <button className="w-full sm:w-auto px-5 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#3e1d08] font-black rounded-xl border-2 border-[#3e1d08] shadow-[0_4px_0_#2b1203] uppercase cursor-pointer">
                Dashboard
              </button>
            </Link>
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

  const isMyTurn = battleState.status === "ACTIVE" && battleState.turn === currentUserId;
  const isWinner = battleState.status === "FINISHED" && battleState.winner === currentUserId;

  // Resolve Pokemon Stats { id, rem_hel, max_hp, moves }
  const myPoke = myUser?.poke || myUser?.pokemon || {};
  const myPokeName = myPoke.name || myPoke.nickname || "POKÉMON";
  const myPokeId = myPoke.id || myPoke.pokemon_id || 25;
  const myHp = myPoke.rem_hel ?? myUser?.hp ?? 100;
  const myMaxHp = myPoke.max_hp ?? myUser?.maxHp ?? 100;
  const myHpPct = Math.max(0, Math.min(100, (myHp / myMaxHp) * 100));

  const oppPoke = oppUser?.poke || oppUser?.pokemon || {};
  const oppPokeName = oppPoke.name || oppPoke.nickname || "ENEMY";
  const oppPokeId = oppPoke.id || oppPoke.pokemon_id || 16;
  const oppHp = oppPoke.rem_hel ?? oppUser?.hp ?? 100;
  const oppMaxHp = oppPoke.max_hp ?? oppUser?.maxHp ?? 100;
  const oppHpPct = Math.max(0, Math.min(100, (oppHp / oppMaxHp) * 100));

  // Direct Attacks List (4 moves)
  const myMoves: BattleMove[] =
    myPoke.moves && myPoke.moves.length > 0
      ? myPoke.moves.slice(0, 4)
      : [
        { name: "TACKLE", damage: 40, accuracy: 100, pp: 35, current_pp: 35, type: "normal" },
        { name: "QUICK ATTACK", damage: 40, accuracy: 100, pp: 30, current_pp: 30, type: "normal" },
        { name: "SLAM", damage: 50, accuracy: 75, pp: 20, current_pp: 20, type: "normal" },
        { name: "SWIFT", damage: 60, accuracy: 100, pp: 20, current_pp: 20, type: "normal" },
      ];

  const coinBet = battleState.coin_bet || battleState.betAmount || 25;
  const pot = battleState.pot || coinBet * 2;

  const getHpBarColor = (pct: number) => {
    if (pct > 50) return "bg-[#22c55e]";
    if (pct > 20) return "bg-[#eab308]";
    return "bg-[#ef4444]";
  };

  const getTypeColor = (type?: string) => {
    const t = (type || "normal").toLowerCase();
    switch (t) {
      case "fire": return "bg-[#ef4444] text-white";
      case "water": return "bg-[#3b82f6] text-white";
      case "grass": return "bg-[#22c55e] text-white";
      case "electric": return "bg-[#eab308] text-[#3e1d08]";
      case "flying": return "bg-[#0284c7] text-white";
      case "steel": return "bg-[#64748b] text-white";
      case "poison": return "bg-[#a855f7] text-white";
      default: return "bg-[#6b7280] text-white";
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/pokemon_battle_page.jpg')] bg-cover bg-center bg-no-repeat flex flex-col justify-between font-mono">
      {/* Inline Keyframe Animations */}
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

      {/* Top Header Bar */}
      <header className="fixed top-2 left-2 right-2 z-30 flex items-center justify-between px-2 sm:px-4 pointer-events-none">
        <button
          onClick={handleForfeit}
          className="pointer-events-auto px-3 py-1 bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-black rounded-lg border-2 border-[#7f1d1d] shadow-[0_2px_0_#450a0a] uppercase cursor-pointer"
        >
          &larr; FORFEIT
        </button>

        <div className="pointer-events-auto rounded-xl border-2 border-[#3e1d08] bg-[#6d3b14]/90 px-4 py-1 text-center shadow-[0_3px_0_#2b1203]">
          <span className="text-[10px] font-bold text-[#fef3c7] uppercase block">
            ROOM: {battleState.roomId} | WAGER: ${coinBet} | POT: ${pot}
          </span>
        </div>

        <div
          className={`pointer-events-auto rounded-xl border-2 px-3 py-1 text-center font-black text-xs uppercase shadow-[0_2px_0_#000] ${battleState.status === "FINISHED"
            ? isWinner
              ? "bg-[#22c55e] text-white border-[#15803d]"
              : "bg-[#ef4444] text-white border-[#991b1b]"
            : isMyTurn
              ? "bg-[#ffe272] text-[#3e1d08] border-[#b45309] animate-pulse"
              : "bg-[#334155] text-[#94a3b8] border-[#1e293b]"
            }`}
        >
          {battleState.status === "FINISHED"
            ? isWinner
              ? "VICTORY!"
              : "DEFEAT!"
            : isMyTurn
              ? "YOUR TURN"
              : "OPPONENT'S TURN"}
        </div>
      </header>

      {/* Attack FX Overlay */}
      {activeMoveName && (
        <div className="fixed inset-0 z-20 pointer-events-none flex items-center justify-center">
          <div className="bg-black/60 px-6 py-2 rounded-2xl border-2 border-[#ffe272] text-xl font-black text-[#ffe272] tracking-widest uppercase animate-bounce drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
            {activeMoveName}!
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* BATTLE STAGE: Two Pokémon Facing Each Other                    */}
      {/* ============================================================== */}
      <div className="relative flex-1 w-full max-w-4xl mx-auto flex flex-col justify-between pt-14 pb-2 px-3 sm:px-6">

        {/* ---------------- OPPONENT SECTION (Top Right) ---------------- */}
        <div className="relative w-full flex items-start justify-between min-h-[160px]">
          {/* Opponent HP HUD */}
          <div className="w-60 sm:w-72 bg-[#e2e8f0]/95 border-4 border-[#334155] rounded-tl-2xl rounded-br-2xl p-2.5 shadow-[4px_4px_0_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between border-b-2 border-[#94a3b8] pb-1 mb-1.5">
              <span className="text-sm sm:text-base font-black text-[#1e293b] uppercase truncate">
                {oppPokeName}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-xs font-black text-[#ef4444]">♀</span>
                <span className="text-xs font-black text-[#334155]">Lv.42</span>
              </div>
            </div>

            {/* HP Bar */}
            <div className="flex items-center gap-1.5 bg-[#475569] p-1 rounded-md border border-[#1e293b]">
              <span className="text-[10px] font-black bg-[#f59e0b] text-[#3e1d08] px-1 rounded font-mono">
                HP
              </span>
              <div className="flex-1 bg-[#1e293b] h-3 rounded-sm p-0.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-xs ${getHpBarColor(oppHpPct)}`}
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-bold text-[#64748b] mt-0.5 px-0.5">
              <span>{oppUser?.gameTag || "OPPONENT"}</span>
              <span className="font-mono">{oppHp} / {oppMaxHp}</span>
            </div>
          </div>

          {/* Opponent Sprite (Front View, Facing Bottom-Left) */}
          <div
            className={`relative flex flex-col items-center mr-4 sm:mr-14 transition-all ${attackingSide === "opponent" ? "anim-opp-lunge" : ""
              } ${hitSide === "opponent" ? "anim-hit-shake" : ""}`}
          >
            <PokemonSprite
              pokemonId={oppPokeId}
              name={oppPokeName}
              view="front"
              animated={true}
              size={145}
              className="drop-shadow-[0_10px_10px_rgba(0,0,0,0.6)]"
            />
          </div>
        </div>

        {/* ---------------- PLAYER SECTION (Bottom Left) ---------------- */}
        <div className="relative w-full flex items-end justify-between min-h-[180px]">
          {/* Player Sprite (Back View, Facing Top-Right) */}
          <div
            className={`relative flex flex-col items-center ml-4 sm:ml-12 transition-all ${attackingSide === "player" ? "anim-player-lunge" : ""
              } ${hitSide === "player" ? "anim-hit-shake" : ""}`}
          >
            <PokemonSprite
              pokemonId={myPokeId}
              name={myPokeName}
              view="back"
              animated={true}
              size={185}
              className="drop-shadow-[0_12px_12px_rgba(0,0,0,0.7)]"
            />
          </div>

          {/* Player HP HUD */}
          <div className="w-64 sm:w-80 bg-[#e2e8f0]/95 border-4 border-[#334155] rounded-tl-2xl rounded-br-2xl p-2.5 shadow-[4px_4px_0_rgba(0,0,0,0.5)] mb-2">
            <div className="flex items-center justify-between border-b-2 border-[#94a3b8] pb-1 mb-1.5">
              <span className="text-sm sm:text-base font-black text-[#1e293b] uppercase truncate">
                {myPokeName}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-xs font-black text-[#3b82f6]">♂</span>
                <span className="text-xs font-black text-[#334155]">Lv.50</span>
              </div>
            </div>

            {/* HP Bar */}
            <div className="flex items-center gap-1.5 bg-[#475569] p-1 rounded-md border border-[#1e293b]">
              <span className="text-[10px] font-black bg-[#f59e0b] text-[#3e1d08] px-1 rounded font-mono">
                HP
              </span>
              <div className="flex-1 bg-[#1e293b] h-3.5 rounded-sm p-0.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-xs ${getHpBarColor(myHpPct)}`}
                  style={{ width: `${myHpPct}%` }}
                />
              </div>
            </div>

            {/* Exact HP Numeric (e.g. 83 / 83) */}
            <div className="flex justify-between items-center text-xs font-black text-[#1e293b] mt-1 font-mono">
              <span className="text-[10px] font-bold text-[#64748b]">{myUser?.gameTag || "YOU"}</span>
              <span>{myHp} / {myMaxHp}</span>
            </div>

            {/* Blue EXP Bar */}
            <div className="w-full bg-[#1e293b] h-1.5 rounded-full overflow-hidden mt-1 border border-[#94a3b8]">
              <div className="bg-[#3b82f6] h-full w-[70%]" />
            </div>
          </div>
        </div>

      </div>

      {/* ============================================================== */}
      {/* BOTTOM ACTION CONSOLE: DIRECT ATTACKS ONLY (Turn-by-Turn)      */}
      {/* ============================================================== */}
      <footer className="w-full bg-[#262626]/95 border-t-4 border-[#171717] p-2.5 sm:p-3 shadow-[0_-4px_10px_rgba(0,0,0,0.5)]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row gap-3 min-h-[135px]">

          {/* Left Frame: Dialogue / Battle Narrative */}
          <div className="flex-1 bg-[#f8fafc] border-4 border-[#334155] rounded-2xl p-3 sm:p-4 flex flex-col justify-between shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]">
            <div className="space-y-1">
              <span className="text-sm sm:text-base font-black text-[#0f172a] uppercase tracking-wide block">
                {battleState.status === "FINISHED"
                  ? isWinner
                    ? `VICTORY! Enemy ${oppPokeName} fainted! You won ${pot} coins!`
                    : `DEFEAT! Your ${myPokeName} fainted! You lost ${coinBet} coins!`
                  : isMyTurn
                    ? dialogueText || `What will ${myPokeName} do? (YOUR TURN)`
                    : `Waiting for ${oppUser?.gameTag || "Opponent"} to attack...`}
              </span>
            </div>

            <div className="flex justify-between items-center text-[10px] font-bold text-[#64748b] border-t border-[#cbd5e1] pt-1.5 mt-1">
              <span className={isMyTurn ? "text-[#16a34a] font-black" : "text-[#d97706] font-black"}>
                {isMyTurn ? "YOUR TURN TO STRIKE" : "OPPONENT'S ACTION PHASE"}
              </span>
              <span className="font-mono uppercase">
                TURN: {isMyTurn ? "YOU" : oppUser?.gameTag || "OPPONENT"}
              </span>
            </div>
          </div>

          {/* Right Frame: ONLY ATTACKS in 2x2 Grid (Turn-by-Turn) */}
          <div className="w-full sm:w-[350px] bg-[#334155] border-4 border-[#1e293b] rounded-2xl p-2 flex items-center justify-center">
            {battleState.status === "FINISHED" ? (
              /* Battle Ended */
              <div className="w-full flex flex-col gap-2">
                <Link href="/dashboard" className="w-full block">
                  <button className="w-full py-3 bg-[#22c55e] hover:bg-[#16a34a] text-white font-black text-sm uppercase rounded-xl border-2 border-[#14532d] shadow-[0_4px_0_#052e16] cursor-pointer">
                    Return to Dashboard
                  </button>
                </Link>
              </div>
            ) : (
              /* Direct 4 Attacks Grid */
              <div className="w-full grid grid-cols-2 gap-2">
                {myMoves.map((m, idx) => (
                  <button
                    key={m.name + idx}
                    type="button"
                    disabled={!isMyTurn}
                    onClick={() => handleAttack(m)}
                    className={`
                      p-2 rounded-xl border-2 text-left flex flex-col justify-between transition-all select-none
                      ${!isMyTurn
                        ? "bg-[#475569] border-[#334155] opacity-50 cursor-not-allowed text-[#94a3b8]"
                        : "bg-[#f8fafc] hover:bg-[#ffe272] border-[#1e293b] shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none cursor-pointer hover:scale-102"
                      }
                    `}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-black text-[#0f172a] uppercase truncate">
                        {m.name}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] font-bold mt-1 w-full">
                      <span className={`px-1.5 py-0.2 rounded uppercase font-black ${getTypeColor(m.type)}`}>
                        {m.type || "NORMAL"}
                      </span>
                      <span className="text-[#64748b] font-mono">
                        PWR {m.damage || 40}
                      </span>
                    </div>

                    <div className="flex justify-end text-[8px] font-bold text-[#64748b] mt-0.5">
                      PP {m.current_pp ?? m.pp ?? 20}/{m.pp ?? 20}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>
      </footer>
    </main>
  );
}
