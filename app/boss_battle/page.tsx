"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import EvolutionModal from "@/components/dashboard/evolution-modal";
import { getTypeBadgeStyle } from "@/components/battle/battle-helpers";
import { io, Socket } from "socket.io-client";

interface PokeMove {
  name: string;
  damage: number;
  type: string;
  category: string;
  pp: number;
  current_pp: number;
}

interface TeamMember {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  spriteUrl: string | number;
  type: string;
  moves: PokeMove[];
}

const DEFAULT_MEWTWO_MAX_HP = 3500;
const DEFAULT_MEWTWO_LEVEL = 70;

export default function BossBattlePage() {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Mewtwo State
  const [mewtwoMaxHp, setMewtwoMaxHp] = useState(DEFAULT_MEWTWO_MAX_HP);
  const [mewtwoLevel, setMewtwoLevel] = useState(DEFAULT_MEWTWO_LEVEL);
  const [mewtwoHp, setMewtwoHp] = useState(DEFAULT_MEWTWO_MAX_HP);
  const [mewtwoStatus, setMewtwoStatus] = useState<string | null>(null);

  // Floating damage indicators
  const [floatingDamage, setFloatingDamage] = useState<{
    target: "mewtwo" | "player";
    amount: number;
    color: string;
  } | null>(null);

  // Animations & Turn States
  const [turn, setTurn] = useState<"player" | "boss">("player");
  const [animState, setAnimState] = useState<"none" | "player-attack" | "boss-attack" | "boss-hit" | "player-hit">("none");
  const [screenShake, setScreenShake] = useState(false);
  const [battleMessage, setBattleMessage] = useState<string>("Mewtwo appeared!");

  // Switch Drawer State
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);
  const [isForcedSwitch, setIsForcedSwitch] = useState(false);

  // Modals & Progression
  const [gameOver, setGameOver] = useState<"VICTORY" | "DEFEAT" | null>(null);
  const [victoryRewards, setVictoryRewards] = useState<{
    coins: number;
    score: number;
    xp: number;
  } | null>(null);
  const [teamProgression, setTeamProgression] = useState<any[]>([]);
  const [pendingEvolution, setPendingEvolution] = useState<any | null>(null);
  const [showEvolutionModal, setShowEvolutionModal] = useState<boolean>(false);

  const startBattle = async () => {
    try {
      setLoading(true);
      setGameOver(null);
      setVictoryRewards(null);
      setTeamProgression([]);
      setPendingEvolution(null);
      setShowEvolutionModal(false);

      const res = await fetch("/api/boss/start", { method: "POST" });
      const json = await res.json();

      if (!res.ok || !json.data?.success) {
        const err = json.error || json.data?.error || "Could not initialize boss battle.";
        setErrorMessage(err);
        return;
      }

      const session = json.data.session;
      setTeam(session.team || []);
      setActiveIdx(session.activeIdx || 0);
      if (session.mewtwoMaxHp) setMewtwoMaxHp(session.mewtwoMaxHp);
      if (session.mewtwoLevel) setMewtwoLevel(session.mewtwoLevel);
      setMewtwoHp(session.mewtwoHp ?? session.mewtwoMaxHp ?? DEFAULT_MEWTWO_MAX_HP);
      setTurn("player");
      setAnimState("none");
      setBattleMessage("Mewtwo appeared!");
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to connect to boss arena.");
    } finally {
      setLoading(false);
    }
  };

  // Initialize Socket.io and Load Server-Authoritative Boss State
  useEffect(() => {
    const socket = io({ path: "/socket.io" });
    socketRef.current = socket;

    startBattle();

    return () => {
      socket.disconnect();
    };
  }, []);

  const activePokemon = team[activeIdx];

  // Trigger screen shake animation
  const triggerShake = () => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 450);
  };

  // Trigger floating damage number
  const triggerFloatingNumber = (target: "mewtwo" | "player", amount: number, color = "text-amber-400") => {
    setFloatingDamage({ target, amount, color });
    setTimeout(() => setFloatingDamage(null), 900);
  };

  // Execute Player Attack Server-Authoritatively
  const handlePlayerAttack = async (moveIndex: number) => {
    if (turn !== "player" || gameOver || !activePokemon) return;

    const move = activePokemon.moves[moveIndex];
    if (!move || move.current_pp <= 0) return;

    setTurn("boss");
    setAnimState("player-attack");
    setBattleMessage(`${activePokemon.name} used ${move.name}!`);

    try {
      const res = await fetch("/api/boss/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moveIndex }),
      });
      const json = await res.json();
      const data = json.data;

      if (!res.ok || !data) {
        setTurn("player");
        setAnimState("none");
        return;
      }

      // Animate hit on Mewtwo
      setTimeout(() => {
        setAnimState("boss-hit");
        triggerShake();
        triggerFloatingNumber("mewtwo", data.playerDmg, "text-yellow-300");
        setMewtwoHp(data.mewtwoHp);

        if (data.effectiveness === "super_effective") {
          setBattleMessage("IT'S SUPER EFFECTIVE!");
        }

        // Check Victory
        if (data.outcome === "VICTORY") {
          setTimeout(() => {
            setGameOver("VICTORY");
            setBattleMessage("MEWTWO DEFEATED!");
            if (data.rewards) setVictoryRewards(data.rewards);
            if (data.progression) {
              setTeamProgression(data.progression);
              const evoCandidate = data.progression.find(
                (p: any) => p.evolution?.isEligible && p.evolution?.candidates?.length > 0
              );
              if (evoCandidate) setPendingEvolution(evoCandidate);
            }
          }, 800);
          return;
        }

        // Mewtwo Counter-Attack Reaction
        setTimeout(() => {
          if (data.bossHealed > 0) {
            setMewtwoStatus("+250 HP");
            setBattleMessage("MEWTWO used RECOVER!");
            setTimeout(() => {
              setMewtwoStatus(null);
              setAnimState("none");
              setTurn("player");
            }, 800);
          } else {
            setAnimState("boss-attack");
            setBattleMessage(`MEWTWO attacked with ${data.bossMove}!`);

            setTimeout(() => {
              setAnimState("player-hit");
              triggerShake();
              triggerFloatingNumber("player", data.bossDmg, "text-red-400");

              // Sync updated Pokémon HP and team
              if (data.team) setTeam(data.team);
              if (data.activeIdx !== undefined) setActiveIdx(data.activeIdx);

              if (data.outcome === "DEFEAT") {
                const evoCandidate = data.progression?.find(
                  (p: any) => p.evolution?.isEligible && p.evolution?.candidates?.length > 0
                );
                if (evoCandidate) {
                  setTeamProgression(data.progression);
                  setPendingEvolution(evoCandidate);
                  setShowEvolutionModal(true);
                  setBattleMessage(`Team fainted! Earned +${data.earnedXP || 400} XP! Your Pokémon is evolving!`);
                  return;
                }

                setTimeout(() => {
                  setAnimState("none");
                  const earned = data.earnedXP || data.rewards?.xp || 400;
                  setBattleMessage(`Team fainted! Earned +${earned} XP! Redirecting...`);
                  setTimeout(() => {
                    window.location.replace("/dashboard");
                  }, 1600);
                }, 600);
              } else if (data.needsSwitch) {
                setTimeout(() => {
                  setAnimState("none");
                  setBattleMessage(`${data.faintedPokemonName || "Your Pokémon"} fainted! Choose your next Pokémon!`);
                  setIsForcedSwitch(true);
                  setIsSwitchOpen(true);
                }, 700);
              } else {
                setTimeout(() => {
                  setAnimState("none");
                  setTurn("player");
                }, 700);
              }
            }, 500);
          }
        }, 900);
      }, 500);
    } catch {
      setTurn("player");
      setAnimState("none");
    }
  };

  // Execute Player Switch (Manual or Forced after Faint)
  const handleSelectSwitch = async (targetIndex: number) => {
    if (targetIndex === activeIdx) return;
    const targetPoke = team[targetIndex];
    if (!targetPoke || targetPoke.currentHp <= 0) return;

    setIsSwitchOpen(false);
    setTurn("boss");
    setAnimState("none");
    setBattleMessage(`Switching to ${targetPoke.name}...`);

    try {
      const res = await fetch("/api/boss/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetIdx: targetIndex }),
      });
      const json = await res.json();
      const data = json.data;

      if (!res.ok || !data) {
        setTurn("player");
        setIsForcedSwitch(false);
        return;
      }

      setActiveIdx(data.activeIdx);
      if (data.team) setTeam(data.team);
      setBattleMessage(data.message || `Go, ${targetPoke.name}!`);

      if (data.bossMove && data.bossDmg > 0) {
        setTimeout(() => {
          setAnimState("boss-attack");
          setBattleMessage(`MEWTWO attacked with ${data.bossMove}!`);

          setTimeout(() => {
            setAnimState("player-hit");
            triggerShake();
            triggerFloatingNumber("player", data.bossDmg, "text-red-400");

            if (data.outcome === "DEFEAT") {
              const evoCandidate = data.progression?.find(
                (p: any) => p.evolution?.isEligible && p.evolution?.candidates?.length > 0
              );
              if (evoCandidate) {
                setTeamProgression(data.progression);
                setPendingEvolution(evoCandidate);
                setShowEvolutionModal(true);
                setBattleMessage(`Team fainted! Earned +${data.earnedXP || 400} XP! Your Pokémon is evolving!`);
                return;
              }

              setTimeout(() => {
                setAnimState("none");
                const earned = data.earnedXP || data.rewards?.xp || 400;
                setBattleMessage(`Team fainted! Earned +${earned} XP! Redirecting...`);
                setTimeout(() => {
                  window.location.replace("/dashboard");
                }, 1600);
              }, 600);
            } else {
              setTimeout(() => {
                setAnimState("none");
                setTurn("player");
                setIsForcedSwitch(false);
              }, 600);
            }
          }, 500);
        }, 600);
      } else {
        setIsForcedSwitch(false);
        setTurn("player");
      }
    } catch {
      setTurn("player");
      setIsForcedSwitch(false);
    }
  };

  const mewtwoHpPct = Math.max(0, Math.min(100, (mewtwoHp / mewtwoMaxHp) * 100));
  const playerHpPct = activePokemon ? Math.max(0, Math.min(100, (activePokemon.currentHp / activePokemon.maxHp) * 100)) : 0;

  const getHpColor = (pct: number) => {
    if (pct > 50) return "bg-[#22c55e]";
    if (pct > 20) return "bg-[#eab308]";
    return "bg-[#ef4444]";
  };

  if (errorMessage) {
    return (
      <main className="min-h-screen w-full flex flex-col items-center justify-center bg-black/90 text-white font-mono p-4 gap-4">
        <div className="bg-red-950/80 border-2 border-red-500 rounded-xl p-6 max-w-md text-center shadow-lg">
          <p className="text-[#ffe272] text-xl font-black mb-2 uppercase">Arena Notice</p>
          <p className="text-red-300 font-bold mb-4">{errorMessage}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="bg-[#ffe272] hover:bg-[#ffd700] text-black font-black px-4 py-2 rounded-lg transition-transform active:scale-95 cursor-pointer"
          >
            ← BACK TO DASHBOARD
          </button>
        </div>
      </main>
    );
  }

  if (loading || !activePokemon) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-black text-[#ffe272] font-mono text-lg font-black uppercase tracking-widest">
        Summoning Mewtwo Arena...
      </main>
    );
  }

  return (
    <main
      className={`relative min-h-screen w-full select-none bg-[url('/boss_battle_background.png')] bg-cover bg-center bg-no-repeat flex flex-col justify-between overflow-hidden font-mono p-4 sm:p-6 ${screenShake ? "anim-screen-shake" : ""
        }`}
    >
      <style jsx>{`
        @keyframes playerLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(75px, -45px) scale(1.15); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes bossLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-75px, 45px) scale(1.18); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes hitShake {
          0%, 100% { transform: translate(0, 0); filter: none; }
          20% { transform: translate(-14px, 8px); filter: brightness(2.4) contrast(1.8); }
          40% { transform: translate(14px, -8px); filter: brightness(2.4) contrast(1.8); }
          60% { transform: translate(-10px, 6px); filter: brightness(1.8); }
          80% { transform: translate(10px, -6px); filter: none; }
        }
        @keyframes screenShake {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-8px, 6px); }
          40% { transform: translate(8px, -6px); }
          60% { transform: translate(-5px, 3px); }
          80% { transform: translate(5px, -3px); }
        }
        @keyframes floatDamage {
          0% { opacity: 0; transform: translateY(0) scale(0.8); }
          30% { opacity: 1; transform: translateY(-20px) scale(1.3); }
          100% { opacity: 0; transform: translateY(-50px) scale(1); }
        }
        @keyframes psychicAura {
          0%, 100% { filter: drop-shadow(0 0 20px rgba(168, 85, 247, 0.6)) drop-shadow(0 0 40px rgba(236, 72, 153, 0.4)); }
          50% { filter: drop-shadow(0 0 35px rgba(168, 85, 247, 0.9)) drop-shadow(0 0 60px rgba(236, 72, 153, 0.7)); }
        }
        .anim-player-lunge { animation: playerLunge 0.5s ease-out; }
        .anim-boss-lunge { animation: bossLunge 0.5s ease-out; }
        .anim-hit-shake { animation: hitShake 0.4s ease-out; }
        .anim-screen-shake { animation: screenShake 0.45s ease-out; }
        .anim-float-dmg { animation: floatDamage 0.9s ease-out forwards; }
        .anim-psychic-aura { animation: psychicAura 2s infinite ease-in-out; }
      `}</style>

      {/* TOP HEADER */}
      <header className="w-full flex items-center justify-between z-20">
        <button
          onClick={() => router.push("/dashboard")}
          className="bg-black/80 hover:bg-black/95 border-2 border-[#b45309] text-[#ffe272] px-3.5 py-1.5 rounded-lg text-xs font-black uppercase transition-transform active:scale-95 shadow-md"
        >
          ← FLEE
        </button>

        <div className="bg-black/85 border-2 border-[#7e22ce] px-4 py-1.5 rounded-xl shadow-[0_4px_0_#4c1d95] flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ec4899] animate-ping" />
          <span className="text-xs sm:text-sm font-black text-[#f5d0fe] tracking-widest uppercase">
            MEWTWO
          </span>
        </div>

        {/* 3 Pokeballs Team Health Tracker */}
        <div className="flex items-center gap-1.5 bg-black/80 px-3 py-1.5 rounded-lg border border-[#b45309]">
          {team.map((poke, i) => (
            <span
              key={poke.id}
              className={`w-3.5 h-3.5 rounded-full border border-black shadow-[0_1px_2px_rgba(0,0,0,0.8)] ${poke.currentHp > 0
                ? i === activeIdx
                  ? "bg-[#22c55e] animate-pulse"
                  : "bg-[#38bdf8]"
                : "bg-neutral-600"
                }`}
              title={`${poke.name} (${poke.currentHp}/${poke.maxHp} HP)`}
            />
          ))}
        </div>
      </header>

      {/* BATTLE ARENA */}
      <section className="relative flex-1 w-full max-w-5xl mx-auto flex flex-col justify-between my-2">
        {/* UPPER ROW: MEWTWO SECTION (Top Left: Stats, Top Right: Mewtwo Platform) */}
        <div className="relative w-full flex items-start justify-between min-h-[160px] sm:min-h-[190px]">
          {/* Mewtwo Stats Card (Left) */}
          <div className="bg-[#18181b]/95 border-[3px] border-black rounded-lg p-2.5 sm:p-3 shadow-[4px_4px_0_#000] min-w-[210px] sm:min-w-[260px] ml-2 sm:ml-6 mt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-[#f472b6] tracking-wider">MEWTWO</span>
              <span className="text-[10px] font-black bg-[#6b21a8] text-[#f5d0fe] px-2 py-0.5 border border-black">
                LV. {mewtwoLevel}
              </span>
            </div>

            {/* Boss HP Bar */}
            <div className="w-full bg-black/80 h-3 border-2 border-black mt-2 overflow-hidden p-0.5">
              <div
                className={`h-full transition-all duration-300 ${getHpColor(mewtwoHpPct)}`}
                style={{ width: `${mewtwoHpPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-bold text-neutral-300 mt-1">
              <span className="text-[#ec4899] font-black uppercase">PSYCHIC</span>
              <span className="font-mono">{mewtwoHp} / {mewtwoMaxHp} HP</span>
            </div>
          </div>

          {/* Mewtwo Sprite & Platform (Brought closer to center-right) */}
          <div
            className={`relative flex flex-col items-center mr-8 sm:mr-24 mt-2 sm:mt-4 ${animState === "boss-attack" ? "anim-boss-lunge" : animState === "boss-hit" ? "anim-hit-shake" : ""
              }`}
          >
            {/* Floating Damage Popup on Mewtwo */}
            {floatingDamage && floatingDamage.target === "mewtwo" && (
              <span className={`absolute -top-10 text-2xl font-black ${floatingDamage.color} anim-float-dmg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                -{floatingDamage.amount}
              </span>
            )}

            {mewtwoStatus && (
              <span className="absolute -top-7 text-sm font-black text-[#22c55e] animate-bounce bg-black/80 px-2 py-0.5 rounded border border-[#22c55e]">
                {mewtwoStatus}
              </span>
            )}

            <div className="anim-psychic-aura">
              <PokemonSprite
                pokemonId={150}
                name="Mewtwo"
                size={160}
                className="h-36 w-36 sm:h-48 sm:w-48 drop-shadow-[0_12px_12px_rgba(0,0,0,0.85)]"
              />
            </div>

            {/* Glowing Arena Platform Shadow */}
            <div className="-mt-4 h-6 w-36 sm:w-52 rounded-[50%] bg-[#581c87]/70 blur-[1px] border-2 border-[#7e22ce] shadow-[0_5px_0_#3b0764]" />
          </div>
        </div>

        {/* LOWER ROW: PLAYER SECTION & ACTION PANEL */}
        <div className="relative w-full flex items-end justify-between min-h-[200px] sm:min-h-[240px] gap-4">
          {/* Player Active Pokémon & Stats (Bottom Left) */}
          <div className="flex flex-col items-start gap-1 ml-2 sm:ml-6 mb-1">
            {/* Player Stats HUD */}
            <div className="bg-[#18181b]/95 border-[3px] border-black rounded-lg p-2.5 sm:p-3 shadow-[4px_4px_0_#000] min-w-[200px] sm:min-w-[250px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-black text-[#86efac] tracking-wider">{activePokemon.name}</span>
                <span className="text-[10px] font-black bg-[#166534] text-[#dcfce7] px-2 py-0.5 border border-black">
                  LV. {activePokemon.level}
                </span>
              </div>

              {/* HP Bar */}
              <div className="w-full bg-black/80 h-3 border-2 border-black mt-2 overflow-hidden p-0.5">
                <div
                  className={`h-full transition-all duration-300 ${getHpColor(playerHpPct)}`}
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-bold text-neutral-300 mt-1">
                <span className="uppercase text-emerald-400 font-black">{activePokemon.type}</span>
                <span className="font-mono">{activePokemon.currentHp} / {activePokemon.maxHp} HP</span>
              </div>
            </div>

            {/* Player Sprite Stage */}
            <div
              className={`relative flex flex-col items-center ml-2 sm:ml-4 ${animState === "player-attack" ? "anim-player-lunge" : animState === "player-hit" ? "anim-hit-shake" : ""
                }`}
            >
              {floatingDamage && floatingDamage.target === "player" && (
                <span className={`absolute -top-10 text-2xl font-black ${floatingDamage.color} anim-float-dmg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                  -{floatingDamage.amount}
                </span>
              )}

              <PokemonSprite
                pokemonId={activePokemon.spriteUrl}
                name={activePokemon.name}
                view="back"
                animated={true}
                size={175}
                className="h-36 w-36 sm:h-48 sm:w-48 drop-shadow-[0_12px_10px_rgba(0,0,0,0.8)]"
              />
              <div className="-mt-3 h-6 w-36 sm:w-48 rounded-[50%] bg-[#15803d]/75 blur-[1px] border-2 border-[#22c55e] shadow-[0_4px_0_#14532d]" />
            </div>
          </div>

          {/* Right Action Panel: Message + 4 Moves + Switch Button */}
          <div className="w-full sm:w-[420px] max-w-full flex flex-col gap-2 mr-2 sm:mr-6 mb-1">
            {/* Battle Message Toast */}
            <div className="bg-black/90 border-[3px] border-black text-[#ffe272] text-xs font-black px-3 py-1.5 rounded text-center uppercase tracking-wide shadow-[3px_3px_0_#000] flex items-center justify-center gap-2">
              {turn !== "player" && !gameOver && (
                <span className="inline-block w-3 h-3 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin shrink-0" />
              )}
              <span>{battleMessage}</span>
            </div>

            {/* 4 Attack Buttons Grid - Pixelated PvP Style */}
            <div className="bg-black/70 p-2 border-[3px] border-black shadow-[4px_4px_0_#000] grid grid-cols-2 gap-2">
              {activePokemon.moves.slice(0, 4).map((move, i) => {
                const noPP = move.current_pp <= 0;
                const isDisabled = turn !== "player" || Boolean(gameOver) || noPP;

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handlePlayerAttack(i)}
                    className={`
                      cursor-pointer p-2 sm:p-2.5 border-[3px] text-left flex flex-col justify-between transition-all select-none
                      ${noPP
                        ? "bg-[#64748b] border-black text-gray-400 opacity-60 cursor-not-allowed shadow-none"
                        : turn !== "player" || Boolean(gameOver)
                          ? "bg-gray-300 border-gray-500 text-gray-500 opacity-60 cursor-not-allowed shadow-none"
                          : "bg-[#f8fafc] hover:bg-[#fef08a] border-black text-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                      }
                    `}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs sm:text-sm font-black uppercase truncate text-black">
                        {move.name}
                      </span>
                      <span className="font-mono text-gray-600 font-bold text-[9px]">
                        PWR {move.damage}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] font-bold mt-1.5 w-full">
                      <span className={`px-1.5 py-0.5 uppercase text-[8px] font-black border border-black ${getTypeBadgeStyle(move.type)}`}>
                        {move.type || "NORMAL"}
                      </span>
                      <span className="font-mono font-bold text-gray-700 text-[9px]">
                        PP {move.current_pp}/{move.pp}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Manual Switch Button */}
            <button
              type="button"
              disabled={turn !== "player" || Boolean(gameOver)}
              onClick={() => {
                setIsForcedSwitch(false);
                setIsSwitchOpen(true);
              }}
              className="w-full cursor-pointer py-2 bg-[#38bdf8] hover:bg-[#0284c7] disabled:bg-gray-400 disabled:cursor-not-allowed text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 tracking-wider"
            >
              ⇄ SWITCH POKÉMON
            </button>
          </div>
        </div>
      </section>

      {/* SWITCH POKÉMON DRAWER MODAL */}
      {isSwitchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs select-none">
          <div className="relative w-full max-w-md bg-[#f8fafc] border-[4px] border-black p-4 sm:p-6 shadow-[8px_8px_0_#000] space-y-3">
            <div className="flex items-center justify-between border-b-2 border-black pb-2">
              <div>
                <h2 className="text-sm sm:text-base font-black uppercase text-black">
                  {isForcedSwitch ? "CHOOSE NEXT POKÉMON" : "SWITCH POKÉMON"}
                </h2>
                <p className="text-[10px] font-bold text-gray-600">
                  {isForcedSwitch
                    ? "Your Pokémon fainted! Select a conscious Pokémon to continue."
                    : "Switching uses your turn! Mewtwo will attack the incoming Pokémon."}
                </p>
              </div>
              {!isForcedSwitch && (
                <button
                  type="button"
                  onClick={() => setIsSwitchOpen(false)}
                  className="cursor-pointer px-2 py-0.5 bg-gray-200 hover:bg-gray-300 text-black text-xs font-black border-2 border-black"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Team Cards */}
            <div className="space-y-2">
              {team.map((poke, idx) => {
                const isActive = idx === activeIdx;
                const isFainted = poke.currentHp <= 0;

                return (
                  <div
                    key={poke.id || idx}
                    className={`p-2.5 border-[3px] border-black flex items-center justify-between ${isFainted
                      ? "bg-red-50/60 opacity-60"
                      : isActive
                        ? "bg-amber-100 border-amber-600"
                        : "bg-white hover:bg-amber-50"
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 flex items-center justify-center bg-gray-100 border-2 border-black">
                        <PokemonSprite
                          pokemonId={poke.spriteUrl}
                          name={poke.name}
                          view="front"
                          size={40}
                          animated={false}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black uppercase text-black">{poke.name}</span>
                          <span className="text-[9px] font-bold bg-black text-[#ffe272] px-1 py-0.2 rounded">
                            LV. {poke.level}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-gray-700 block">
                          {poke.currentHp} / {poke.maxHp} HP
                        </span>
                      </div>
                    </div>

                    <div>
                      {isActive ? (
                        <span className="text-[10px] font-black bg-amber-400 text-black px-2 py-1 border border-black uppercase">
                          ACTIVE
                        </span>
                      ) : isFainted ? (
                        <span className="text-[10px] font-black bg-red-600 text-white px-2 py-1 border border-black uppercase">
                          FAINTED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSelectSwitch(idx)}
                          className="cursor-pointer px-3 py-1 bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-xs uppercase border-2 border-black shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5"
                        >
                          SEND OUT
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal with Retry & Rewards */}
      {gameOver === "VICTORY" && !showEvolutionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
          <div className="w-full max-w-md bg-[#1e293b] border-4 border-[#ffe272] rounded-3xl p-6 text-center shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
            <span className="text-4xl block mb-2">🏆</span>

            <h2 className="text-2xl font-black uppercase tracking-wider mb-2 text-[#ffe272]">
              MEWTWO DEFEATED!
            </h2>

            <p className="text-xs font-bold text-white/90 mb-4">
              You won the battle!
            </p>

            {/* Victory Rewards Display */}
            {victoryRewards && (
              <div className="grid grid-cols-3 gap-2 bg-black/60 p-3 rounded-2xl border border-[#f59e0b]/50 mb-4 text-center">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase block">SCORE</span>
                  <span className="text-sm font-black text-[#ffe272]">+{victoryRewards.score}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase block">COINS</span>
                  <span className="text-sm font-black text-[#86efac]">+{victoryRewards.coins}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase block">XP</span>
                  <span className="text-sm font-black text-[#60a5fa]">+{victoryRewards.xp}</span>
                </div>
              </div>
            )}

            {/* Finalizing Stats Loading Indicator */}
            {teamProgression.length === 0 && (
              <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold animate-pulse mb-4">
                <span className="inline-block w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>Syncing battle rewards & team XP...</span>
              </div>
            )}

            {/* Leveled Up Summary */}
            {teamProgression.some((p) => p.levelUp?.leveledUp) && (
              <div className="bg-[#14532d]/60 border border-[#22c55e] p-2.5 rounded-xl mb-4 text-xs font-black text-[#86efac]">
                {teamProgression
                  .filter((p) => p.levelUp?.leveledUp)
                  .map((p) => `🌟 ${p.pokemonName} grew to LV. ${p.levelUp.newLevel}!`)
                  .join(" • ")}
              </div>
            )}

            {/* Learned Moves Summary */}
            {teamProgression.some((p) => p.newMovesAutoEquipped?.length > 0) && (
              <div className="bg-[#581c87]/60 border border-[#a855f7] p-2 rounded-xl mb-4 text-xs font-black text-[#d8b4fe]">
                {teamProgression
                  .flatMap((p) =>
                    (p.newMovesAutoEquipped || []).map(
                      (m: any) => `✨ ${p.pokemonName} learned ${m.name}!`
                    )
                  )
                  .join(" • ")}
              </div>
            )}

            {/* Evolution Alert & Action */}
            {pendingEvolution?.evolution?.candidates?.[0] && (
              <div className="bg-[#ec4899]/20 border-2 border-[#ec4899] p-3 rounded-2xl mb-4 text-center">
                <span className="text-sm font-black text-[#f472b6] block mb-1">
                  🧬 {pendingEvolution.pokemonName} CAN EVOLVE!
                </span>
                <p className="text-[10px] text-gray-300 mb-2">
                  Ready to evolve into {pendingEvolution.evolution.candidates[0].toPokemonName}!
                </p>
                <button
                  type="button"
                  onClick={() => setShowEvolutionModal(true)}
                  className="w-full py-2.5 bg-[#ec4899] hover:bg-[#db2777] text-white font-black text-xs uppercase rounded-xl transition-all shadow-[0_3px_0_#9d174d] cursor-pointer flex items-center justify-center gap-2 animate-pulse"
                >
                  <span>🌟</span>
                  <span>CONTINUE TO EVOLUTION</span>
                  <span>&rarr;</span>
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 mt-4">
              <button
                type="button"
                onClick={() => startBattle()}
                className="w-full py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-black font-black text-xs uppercase rounded-xl transition-all shadow-[0_3px_0_#78350f] cursor-pointer"
              >
                Fight Again ⚔️
              </button>

              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="w-full py-2 bg-transparent hover:bg-white/10 text-gray-300 font-bold text-xs uppercase rounded-xl transition-all cursor-pointer"
              >
                ← Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evolution Modal Trigger on Victory */}
      {showEvolutionModal && pendingEvolution?.evolution?.candidates?.[0] && (
        <EvolutionModal
          userPokemonId={pendingEvolution.userPokemonId}
          candidate={pendingEvolution.evolution.candidates[0]}
          onEvolutionComplete={(evolvedName, newSprite) => {
            setShowEvolutionModal(false);
            setTeam((prev) =>
              prev.map((p) =>
                p.id === pendingEvolution.userPokemonId
                  ? {
                      ...p,
                      name: evolvedName.toUpperCase(),
                      spriteUrl: newSprite || p.spriteUrl,
                    }
                  : p
              )
            );
            setBattleMessage(`🎉 ${pendingEvolution.pokemonName} evolved into ${evolvedName}!`);
            setPendingEvolution(null);
            if (gameOver !== "VICTORY") {
              setTimeout(() => {
                window.location.replace("/dashboard");
              }, 1600);
            }
          }}
          onDecline={() => {
            setShowEvolutionModal(false);
            if (gameOver !== "VICTORY") {
              window.location.replace("/dashboard");
            }
          }}
        />
      )}
    </main>
  );
}
