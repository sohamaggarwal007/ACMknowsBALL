"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import EvolutionModal from "@/components/dashboard/evolution-modal";
import MoveLearnModal from "@/components/dashboard/move-learn-modal";
import { BattleSummaryModal } from "@/components/battle/battle-summary-modal";
import { getTypeBadgeStyle } from "@/components/battle/battle-helpers";
import { calculateDamage } from "@/lib/battle";

interface PokeMove {
  name: string;
  damage: number;
  type: string;
  category: string;
  pp: number;
  current_pp: number;
  accuracy?: number;
  priority?: number;
}

interface TeamMember {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  special_attack?: number;
  special_defense?: number;
  speed?: number;
  spriteUrl: string | number;
  type: string;
  moves: PokeMove[];
}

interface BossInfo {
  id: "articuno" | "zapdos" | "moltres";
  name: string;
  stage: number;
  pokedexId: number;
  type: string;
  type2: string;
  level: number;
  maxHp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  rewards: {
    score: number;
    coins: number;
    xp: number;
    unlocksStage: number;
  };
}

const BOSS_LIST: BossInfo[] = [
  {
    id: "articuno",
    name: "ARTICUNO",
    stage: 1,
    pokedexId: 144,
    type: "ice",
    type2: "flying",
    level: 25,
    maxHp: 1200,
    attack: 85,
    defense: 100,
    special_attack: 95,
    special_defense: 125,
    speed: 85,
    rewards: { score: 250, coins: 150, xp: 1800, unlocksStage: 2 },
  },
  {
    id: "zapdos",
    name: "ZAPDOS",
    stage: 2,
    pokedexId: 145,
    type: "electric",
    type2: "flying",
    level: 45,
    maxHp: 2000,
    attack: 90,
    defense: 85,
    special_attack: 125,
    special_defense: 90,
    speed: 100,
    rewards: { score: 500, coins: 300, xp: 2800, unlocksStage: 3 },
  },
  {
    id: "moltres",
    name: "MOLTRES",
    stage: 3,
    pokedexId: 146,
    type: "fire",
    type2: "flying",
    level: 60,
    maxHp: 2800,
    attack: 100,
    defense: 90,
    special_attack: 125,
    special_defense: 85,
    speed: 90,
    rewards: { score: 800, coins: 500, xp: 3700, unlocksStage: 3 },
  },
];

export default function MiniBossBattlePage() {
  const router = useRouter();

  // Arena & Selection State
  const [selectedBossId, setSelectedBossId] = useState<"articuno" | "zapdos" | "moltres">("articuno");
  const [unlockedStage, setUnlockedStage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isInBattle, setIsInBattle] = useState<boolean>(false);

  // Battle session state
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [bossHp, setBossHp] = useState<number>(1200);
  const [bossMaxHp, setBossMaxHp] = useState<number>(1200);

  // Turn & animations
  const [turn, setTurn] = useState<"player" | "boss">("player");
  const [animState, setAnimState] = useState<"none" | "player-attack" | "boss-attack" | "boss-hit" | "player-hit">("none");
  const [screenShake, setScreenShake] = useState(false);
  const [battleMessage, setBattleMessage] = useState<string>("Mini Boss Battle");
  const [floatingDamage, setFloatingDamage] = useState<{
    target: "boss" | "player";
    amount: number;
    color: string;
  } | null>(null);

  // Switch drawer
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);
  const [isForcedSwitch, setIsForcedSwitch] = useState(false);

  // Game over & progression
  const [gameOver, setGameOver] = useState<"VICTORY" | "DEFEAT" | null>(null);
  const [isWinner, setIsWinner] = useState<boolean>(false);
  const [coinReward, setCoinReward] = useState<number>(0);
  const [victoryRewards, setVictoryRewards] = useState<{
    score: number;
    coins: number;
    xp: number;
  } | null>(null);
  const [teamProgression, setTeamProgression] = useState<any[]>([]);
  const [summaryProgression, setSummaryProgression] = useState<any | null>(null);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);
  const [pendingEvolution, setPendingEvolution] = useState<any | null>(null);
  const [showEvolutionModal, setShowEvolutionModal] = useState<boolean>(false);

  // Move learn / replace queue
  interface PendingMoveLearn {
    userPokemonId: string;
    pokemonName: string;
    move: any;
    equippedMoves: any[];
  }
  const [pendingMoveLearns, setPendingMoveLearns] = useState<PendingMoveLearn[]>([]);
  const [nextActionAfterMoves, setNextActionAfterMoves] = useState<"next" | "retry" | "dashboard" | "boss_select" | null>(null);

  const currentBoss = BOSS_LIST.find((b) => b.id === selectedBossId) || BOSS_LIST[0];
  const activePokemon = team[activeIdx];

  // Helper to extract pending move replacements from team progression
  const extractMoveReplacements = (prog: any[], currentTeam: any[]): PendingMoveLearn[] => {
    const list: PendingMoveLearn[] = [];
    (prog || []).forEach((p: any) => {
      if (p.pendingMoveReplacements && p.pendingMoveReplacements.length > 0) {
        const member = (currentTeam || []).find((t: any) => t.id === p.userPokemonId) || activePokemon;
        p.pendingMoveReplacements.forEach((mv: any) => {
          list.push({
            userPokemonId: p.userPokemonId,
            pokemonName: p.pokemonName,
            move: mv,
            equippedMoves: (member?.moves || []).map((m: any, idx: number) => ({
              slot: m.slot || idx + 1,
              name: m.name,
              damage: m.damage,
              pp: m.pp,
              type: m.type,
            })),
          });
        });
      }
    });
    return list;
  };

  const [defeatedBosses, setDefeatedBosses] = useState<string[]>([]);
  const [autoRedirectTimer, setAutoRedirectTimer] = useState<number | null>(null);

  useEffect(() => {
    if (autoRedirectTimer === null) return;
    if (autoRedirectTimer <= 0) {
      window.location.replace("/dashboard");
      return;
    }
    const interval = setInterval(() => {
      setAutoRedirectTimer((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [autoRedirectTimer]);

  // Load user progress
  useEffect(() => {
    async function loadStatus() {
      try {
        const stRes = await fetch("/api/mini-boss/status");
        if (stRes.ok) {
          const stJson = await stRes.json();
          const def = stJson.data?.defeatedBosses || stJson.defeatedBosses || [];
          setDefeatedBosses(def);
          const unlocked = Number(stJson.data?.unlockedStage || stJson.unlockedStage || 1);
          setUnlockedStage(unlocked);
        }
      } catch {
        // Ignored
      }
    }
    loadStatus();

    const handlePopState = () => {
      window.location.replace("/dashboard");
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const startBattle = async (bossId: "articuno" | "zapdos" | "moltres") => {
    try {
      setSelectedBossId(bossId);
      setIsInBattle(true);
      setLoading(true);
      setErrorMessage(null);
      setGameOver(null);
      setIsWinner(false);
      setCoinReward(0);
      setVictoryRewards(null);
      setTeamProgression([]);
      setSummaryProgression(null);
      setShowSummaryModal(false);
      setPendingEvolution(null);
      setShowEvolutionModal(false);
      setPendingMoveLearns([]);
      setNextActionAfterMoves(null);

      const res = await fetch("/api/mini-boss/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bossId }),
      });
      const json = await res.json();

      if (!res.ok || !json.data?.session) {
        setErrorMessage(json.error || json.data?.error || "Failed to start mini boss battle.");
        setIsInBattle(false);
        return;
      }

      const s = json.data.session;
      setTeam(s.team || []);
      setActiveIdx(s.activeIdx || 0);
      setBossHp(s.bossHp);
      setBossMaxHp(s.bossMaxHp);
      setTurn("player");
      setAnimState("none");
      setBattleMessage(`${s.bossName} appeared!`);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to start mini boss battle.");
    } finally {
      setLoading(false);
    }
  };

  const triggerShake = () => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 450);
  };

  const triggerFloatingNumber = (target: "boss" | "player", amount: number, color = "text-yellow-300") => {
    setFloatingDamage({ target, amount, color });
    setTimeout(() => setFloatingDamage(null), 900);
  };

  // Player attack action
  const handlePlayerAttack = async (moveIndex: number) => {
    if (turn !== "player" || gameOver || !activePokemon) return;

    const move = activePokemon.moves[moveIndex];
    if (!move) return;

    setTurn("boss");
    setAnimState("player-attack");
    setBattleMessage(`${activePokemon.name} used ${move.name}!`);

    try {
      const res = await fetch("/api/mini-boss/attack", {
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

      // Hit animation on mini boss
      setTimeout(() => {
        setAnimState("boss-hit");
        triggerShake();
        triggerFloatingNumber("boss", data.playerDmg, "text-yellow-300");
        setBossHp(data.bossHp);

        if (data.effectiveness === "super_effective") {
          setBattleMessage("IT'S SUPER EFFECTIVE!");
        }

        // Victory condition
        if (data.outcome === "VICTORY") {
          setTimeout(() => {
            setGameOver("VICTORY");
            setIsWinner(true);
            const coins = data.rewards?.coins || currentBoss.rewards.coins || 0;
            setCoinReward(coins);
            if (data.rewards) setVictoryRewards(data.rewards);
            const newStage = Math.max(
              unlockedStage,
              Number(data.unlockedStage || (currentBoss.stage < 3 ? currentBoss.stage + 1 : 4))
            );
            setUnlockedStage(newStage);
            if (data.progression) {
              setTeamProgression(data.progression);
              setSummaryProgression({ teamProgression: data.progression, earnedXP: data.rewards?.xp });
              const evoCandidate = data.progression.find(
                (p: any) => p.evolution?.isEligible && p.evolution?.candidates?.length > 0
              );
              if (evoCandidate) setPendingEvolution(evoCandidate);

              const moveLearns = extractMoveReplacements(data.progression, data.team || team);
              if (moveLearns.length > 0) {
                setPendingMoveLearns(moveLearns);
              }
            }
            setBattleMessage(
              currentBoss.stage === 3
                ? "MOLTRES DEFEATED! ALL MINI-BOSSES CONQUERED!"
                : `${currentBoss.name} DEFEATED!`
            );
            setDefeatedBosses((prev) => Array.from(new Set([...prev, currentBoss.id])));
            setShowSummaryModal(true);
            if (!data.progression?.some((p: any) => p.evolution?.isEligible)) {
              setAutoRedirectTimer(5);
            }
          }, 800);
          return;
        }

        // Mini Boss Counter Attack
        setTimeout(() => {
          if (data.bossHealed > 0) {
            setBattleMessage(`${currentBoss.name} recovered HP!`);
            setTimeout(() => {
              setTurn("player");
              setAnimState("none");
            }, 600);
          } else if (data.bossMove) {
            setAnimState("boss-attack");
            setBattleMessage(`${currentBoss.name} used ${data.bossMove}!`);

            setTimeout(() => {
              setAnimState("player-hit");
              triggerShake();
              triggerFloatingNumber("player", data.bossDmg, "text-red-400");

              if (data.team) setTeam(data.team);
              if (data.activeIdx !== undefined) setActiveIdx(data.activeIdx);

              if (data.outcome === "DEFEAT") {
                setTimeout(() => {
                  setGameOver("DEFEAT");
                  setIsWinner(false);
                  setCoinReward(0);
                  setTeamProgression([]);
                  setSummaryProgression(null);
                  setAnimState("none");
                  setBattleMessage("Your team fainted! Train your Pokémon and try again!");
                  setShowSummaryModal(true);
                  setAutoRedirectTimer(5);
                  setAutoRedirectTimer(5);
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

  // Switch Pokémon action
  const handleSelectSwitch = async (targetIndex: number) => {
    if (targetIndex === activeIdx) return;
    const targetPoke = team[targetIndex];
    if (!targetPoke || targetPoke.currentHp <= 0) return;

    setIsSwitchOpen(false);
    setTurn("boss");
    setAnimState("none");
    setBattleMessage(`Switching to ${targetPoke.name}...`);

    try {
      const res = await fetch("/api/mini-boss/switch", {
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
          setBattleMessage(`${currentBoss.name} attacked with ${data.bossMove}!`);

          setTimeout(() => {
            setAnimState("player-hit");
            triggerShake();
            triggerFloatingNumber("player", data.bossDmg, "text-red-400");

            if (data.outcome === "DEFEAT") {
              setTimeout(() => {
                setGameOver("DEFEAT");
                setIsWinner(false);
                setCoinReward(0);
                setTeamProgression([]);
                setSummaryProgression(null);
                setAnimState("none");
                setBattleMessage("Your team fainted! Train your Pokémon and try again!");
                setShowSummaryModal(true);
                setAutoRedirectTimer(5);
              }, 600);
            } else if (data.needsSwitch) {
              setTimeout(() => {
                setAnimState("none");
                setBattleMessage(`${data.faintedPokemonName || "Your Pokémon"} fainted! Choose your next Pokémon!`);
                setIsForcedSwitch(true);
                setIsSwitchOpen(true);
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

  const bossHpPct = Math.max(0, Math.min(100, (bossHp / (bossMaxHp || 1)) * 100));
  const playerHpPct = activePokemon
    ? Math.max(0, Math.min(100, (activePokemon.currentHp / (activePokemon.maxHp || 1)) * 100))
    : 0;

  const getHpColor = (pct: number) => {
    if (pct > 50) return "bg-[#22c55e]";
    if (pct > 20) return "bg-[#f59e0b]";
    return "bg-[#ef4444]";
  };

  const availableBosses = BOSS_LIST.filter((b) => !defeatedBosses.includes(b.id));

  if (!isInBattle) {
    return (
      <main
        className="relative min-h-screen w-full flex flex-col justify-between p-4 sm:p-6 select-none bg-cover bg-center bg-no-repeat font-mono overflow-y-auto"
        style={{ backgroundImage: "url('/mini_boss_battle_page.webp')" }}
      >
        <div className="absolute inset-0 bg-black/65 pointer-events-none" />

        {/* Header */}
        <header className="relative w-full flex items-center justify-between z-20">
          <button
            type="button"
            onClick={() => window.location.replace("/dashboard")}
            className="cursor-pointer bg-black/80 hover:bg-black/95 border-2 border-[#b45309] text-[#ffe272] px-4 py-2 rounded-xl text-xs font-black uppercase transition-all active:scale-95 shadow-md flex items-center gap-1.5"
          >
            ← BACK TO DASHBOARD
          </button>

          <div className="bg-black/85 border-2 border-[#f59e0b] px-4 py-1.5 rounded-xl shadow-[0_4px_0_#78350f]">
            <span className="text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase">
              MINI-BOSS ARENA
            </span>
          </div>
        </header>

        {errorMessage && (
          <div className="relative z-20 max-w-md mx-auto my-3 bg-red-950/90 border-2 border-red-500 rounded-xl p-3 text-center text-red-200 text-xs font-bold shadow-lg">
            {errorMessage}
          </div>
        )}

        {/* Selection Content */}
        <div className="relative z-10 max-w-5xl mx-auto w-full flex-1 flex flex-col items-center justify-center my-6">
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-4xl font-black text-[#ffe272] uppercase tracking-wider drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]">
              CHOOSE YOUR MINI-BOSS
            </h1>
            <p className="text-xs sm:text-sm font-bold text-gray-300 mt-2 max-w-lg mx-auto leading-relaxed">
              Select one of the Legendary Birds to battle! Once defeated, a mini-boss cannot be fought again.
            </p>
          </div>

          {availableBosses.length === 0 ? (
            <div className="bg-black/90 border-[4px] border-[#f59e0b] rounded-2xl p-6 sm:p-8 max-w-lg text-center shadow-[0_10px_30px_rgba(245,158,11,0.4)] flex flex-col items-center gap-4 animate-in zoom-in duration-300">
              
              <h2 className="text-2xl sm:text-3xl font-black text-[#ffe272] uppercase tracking-wider">
                ALL MINI-BOSSES CONQUERED!
              </h2>
              <p className="text-xs sm:text-sm text-gray-300 font-semibold leading-relaxed">
                You have defeated Articuno, Zapdos, and Moltres! The Legendary Birds acknowledge your strength. Ready for the ultimate challenge?
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
                <button
                  type="button"
                  onClick={() => window.location.replace("/boss_battle")}
                  className="flex-1 py-3 px-4 bg-[#f59e0b] hover:bg-[#d97706] text-black font-black text-xs uppercase border-2 border-black rounded-xl shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                >
                  CHALLENGE MEWTWO
                </button>
                <button
                  type="button"
                  onClick={() => window.location.replace("/dashboard")}
                  className="flex-1 py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-white font-black text-xs uppercase border-2 border-black rounded-xl shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                >
                  ← DASHBOARD
                </button>
              </div>
            </div>
          ) : (
            <div className={`grid grid-cols-1 ${availableBosses.length === 1 ? "max-w-sm mx-auto w-full" : availableBosses.length === 2 ? "md:grid-cols-2 max-w-2xl mx-auto w-full" : "md:grid-cols-3 w-full"} gap-6`}>
              {availableBosses.map((b) => (
                <div
                  key={b.id}
                  onClick={() => startBattle(b.id)}
                  className="group relative cursor-pointer bg-black/85 hover:bg-black/95 border-[3px] border-[#b45309] hover:border-[#f59e0b] rounded-2xl p-5 flex flex-col items-center justify-between text-center transition-all duration-200 shadow-[0_8px_24px_rgba(0,0,0,0.8)] hover:shadow-[0_12px_32px_rgba(245,158,11,0.3)] hover:-translate-y-1"
                >
                  {/* Element Badge */}
                  <div
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-black shadow-md ${b.id === "articuno"
                        ? "bg-cyan-500 text-black"
                        : b.id === "zapdos"
                          ? "bg-yellow-400 text-black"
                          : "bg-rose-500 text-white"
                      }`}
                  >
                    {b.id === "articuno"
                      ? "ICE LEGENDARY"
                      : b.id === "zapdos"
                        ? "ELECTRIC LEGENDARY"
                        : "FIRE LEGENDARY"}
                  </div>

                  {/* Boss Sprite */}
                  <div className="relative my-4 flex items-center justify-center h-32 w-32 sm:h-36 sm:w-36">
                    <PokemonSprite
                      pokemonId={b.pokedexId}
                      src={`/pokemon_sprites/${b.pokedexId}.webp`}
                      name={b.name}
                      size={120}
                      className="drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)] group-hover:scale-110 transition-transform duration-200"
                    />
                  </div>

                  {/* Boss Name */}
                  <h3 className="text-lg sm:text-xl font-black text-[#ffe272] uppercase tracking-wider">
                    {b.name}
                  </h3>

                  {/* Type Badges */}
                  <div className="flex items-center gap-1.5 my-2">
                    <span className={`px-2 py-0.5 uppercase text-[9px] font-black border border-black ${getTypeBadgeStyle(b.type)}`}>
                      {b.type}
                    </span>
                    <span className={`px-2 py-0.5 uppercase text-[9px] font-black border border-black ${getTypeBadgeStyle(b.type2)}`}>
                      {b.type2}
                    </span>
                  </div>

                  {/* Description - NO LEVEL! */}
                  <p className="text-[11px] text-gray-300 font-semibold my-2 px-2 leading-relaxed">
                    {b.id === "articuno" && "The Legendary Freeze Pokémon. Commands freezing blizzards and devastating ice attacks."}
                    {b.id === "zapdos" && "The Legendary Electric Pokémon. Summons massive lightning bolts and violent electrical storms."}
                    {b.id === "moltres" && "The Legendary Flame Pokémon. Engulfs the arena in fiery wings and blazing firestorms."}
                  </p>

                  {/* Challenge Button */}
                  <button
                    type="button"
                    className="mt-3 w-full py-2.5 bg-[#f59e0b] group-hover:bg-[#d97706] text-black font-black text-xs uppercase border-2 border-black rounded-xl shadow-[3px_3px_0_#000] transition-all group-hover:shadow-[4px_4px_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    FIGHT {b.name}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="relative z-10 text-center text-[10px] text-gray-400 font-bold pb-2">
          Tip: Boss levels and stats are hidden. Battle each Legendary Bird to discover their power!
        </div>
      </main>
    );
  }

  if (errorMessage && !activePokemon) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-black/90 p-4 font-mono select-none">
        <div className="bg-[#1e293b] border-2 border-red-500 rounded-2xl p-6 max-w-sm text-center text-white space-y-4">
          <span className="text-sm font-bold text-red-400 uppercase tracking-wider block">ERROR</span>
          <p className="text-sm font-bold text-red-200">{errorMessage}</p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => {
                setIsInBattle(false);
                setErrorMessage(null);
              }}
              className="cursor-pointer px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-black text-xs uppercase rounded-xl transition-all"
            >
              ← Choose Another Boss
            </button>
            <button
              onClick={() => window.location.replace("/dashboard")}
              className="cursor-pointer px-4 py-2 bg-neutral-700 hover:bg-neutral-600 text-white font-black text-xs uppercase rounded-xl transition-all"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`relative min-h-screen w-full flex flex-col justify-between p-2 sm:p-4 overflow-hidden select-none bg-cover bg-center bg-no-repeat ${
        screenShake ? "anim-screen-shake" : ""
      }`}
      style={{ backgroundImage: "url('/mini_boss_battle_page.webp')" }}
    >
      <div className="absolute inset-0 bg-black/20 pointer-events-none" />

      {/* Embedded Battle Animation CSS */}
      <style jsx global>{`
        @keyframes playerLunge {
          0% { transform: translate(0, 0); }
          50% { transform: translate(45px, -35px) scale(1.08); }
          100% { transform: translate(0, 0); }
        }
        @keyframes bossLunge {
          0% { transform: translate(0, 0); }
          50% { transform: translate(-45px, 35px) scale(1.08); }
          100% { transform: translate(0, 0); }
        }
        @keyframes hitShake {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-10px, 6px); }
          40% { transform: translate(10px, -6px); }
          60% { transform: translate(-8px, -4px); }
          80% { transform: translate(8px, 4px); }
        }
        @keyframes screenShake {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-6px, 6px); }
          50% { transform: translate(6px, -6px); }
          75% { transform: translate(-4px, -4px); }
        }
        @keyframes floatDamage {
          0% { opacity: 0; transform: translateY(0) scale(0.8); }
          30% { opacity: 1; transform: translateY(-20px) scale(1.3); }
          100% { opacity: 0; transform: translateY(-50px) scale(1); }
        }
        .anim-player-lunge { animation: playerLunge 0.5s ease-out; }
        .anim-boss-lunge { animation: bossLunge 0.5s ease-out; }
        .anim-hit-shake { animation: hitShake 0.4s ease-out; }
        .anim-screen-shake { animation: screenShake 0.45s ease-out; }
        .anim-float-dmg { animation: floatDamage 0.9s ease-out forwards; }
      `}</style>

      {/* TOP HEADER */}
      <header className="w-full flex items-center justify-between z-20">
        <button
          onClick={() => window.location.replace("/dashboard")}
          className="bg-black/80 hover:bg-black/95 border-2 border-[#b45309] text-[#ffe272] px-3.5 py-1.5 rounded-lg text-xs font-black uppercase transition-transform active:scale-95 shadow-md cursor-pointer flex items-center gap-1.5"
        >
          ← FLEE ARENA
        </button>

        {/* 3 Pokeballs Team Health Tracker */}
        <div className="flex items-center gap-1.5 bg-black/80 px-3 py-1.5 rounded-lg border border-[#b45309]">
          {team.map((poke, i) => (
            <span
              key={poke.id || i}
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

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-white animate-spin border-t-transparent" />
          <span className="text-sm font-black text-[#ffe272] uppercase tracking-wider">
            Preparing Battle...
          </span>
        </div>
      )}

      {/* BATTLE ARENA (Exact identical layout & positions as Boss Battle) */}
      <section className="relative flex-1 w-full max-w-5xl mx-auto flex flex-col justify-between my-2">
        {/* UPPER ROW: BOSS SECTION (Top Left: Stats, Top Right: Boss Sprite) */}
        <div className="relative w-full flex items-start justify-between min-h-[160px] sm:min-h-[190px]">
          {/* Boss Stats Card (Left) */}
          <div className="bg-[#18181b]/95 border-[3px] border-black rounded-lg p-2.5 sm:p-3 shadow-[4px_4px_0_#000] min-w-[210px] sm:min-w-[260px] ml-2 sm:ml-6 mt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase">
                {currentBoss.name}
              </span>
              <span className="text-[10px] font-black bg-[#b45309] text-[#fef3c7] px-2 py-0.5 border border-black">
                LV. ???
              </span>
            </div>

            {/* Boss HP Bar */}
            <div className="w-full bg-black/80 h-3 border-2 border-black mt-2 overflow-hidden p-0.5">
              <div
                className={`h-full transition-all duration-300 ${getHpColor(bossHpPct)}`}
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-bold text-neutral-300 mt-1">
              <span className="text-[#f59e0b] font-black uppercase">
                {currentBoss.type} / {currentBoss.type2}
              </span>
              <span className="font-mono">{bossHp} / {bossMaxHp} HP</span>
            </div>
          </div>

          {/* Boss Sprite & Ground Platform (Right) */}
          <div
            className={`relative flex flex-col items-center mr-8 sm:mr-24 mt-2 sm:mt-4 ${animState === "boss-attack" ? "anim-boss-lunge" : animState === "boss-hit" ? "anim-hit-shake" : ""
              }`}
          >
            {/* Floating Damage Popup on Boss */}
            {floatingDamage && floatingDamage.target === "boss" && (
              <span className={`absolute -top-10 text-2xl font-black ${floatingDamage.color} anim-float-dmg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                -{floatingDamage.amount}
              </span>
            )}

            <PokemonSprite
              pokemonId={currentBoss.pokedexId}
              name={currentBoss.name}
              size={160}
              scaleByHeight={true}
              className="h-36 w-36 sm:h-48 sm:w-48 drop-shadow-[0_12px_12px_rgba(0,0,0,0.85)]"
            />

            {/* Ground Shadow Platform */}
            <div className="-mt-4 h-6 w-36 sm:w-52 rounded-[50%] bg-[#15803d]/70 blur-[1px] border-2 border-[#22c55e] shadow-[0_5px_0_#14532d]" />
          </div>
        </div>

        {/* LOWER ROW: PLAYER SECTION & ACTION PANEL */}
        <div className="relative w-full flex items-end justify-between min-h-[200px] sm:min-h-[240px] gap-4">
          {/* Player Active Pokémon & Stats (Bottom Left) */}
          {activePokemon && (
            <div className="flex flex-col items-start gap-1 ml-2 sm:ml-6 mb-1">
              {/* Player Stats HUD */}
              <div className="bg-[#18181b]/95 border-[3px] border-black rounded-lg p-2.5 sm:p-3 shadow-[4px_4px_0_#000] min-w-[200px] sm:min-w-[250px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-black text-[#86efac] tracking-wider uppercase">
                    {activePokemon.name}
                  </span>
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
          )}

          {/* Right Action Panel: Message + 4 Moves + Switch Button (Exact identical to Boss Battle) */}
          {activePokemon && (
            <div className="w-full sm:w-[420px] max-w-full flex flex-col gap-2 mr-2 sm:mr-6 mb-1">
              {/* Battle Message Toast */}
              <div className="bg-black/90 border-[3px] border-black text-[#ffe272] text-xs font-black px-3 py-1.5 rounded text-center uppercase tracking-wide shadow-[3px_3px_0_#000] flex items-center justify-center gap-2">
                {turn !== "player" && !gameOver && (
                  <span className="inline-block w-3 h-3 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin shrink-0" />
                )}
                <span>{battleMessage}</span>
              </div>

              {/* 4 Attack Buttons Grid - Identical to PvP Battle Details */}
              <div className="bg-black/70 p-2 border-[3px] border-black shadow-[4px_4px_0_#000] grid grid-cols-2 gap-2">
                {activePokemon.moves.slice(0, 4).map((move, i) => {
                  const maxPp = Number(move.pp || 25);
                  const curPp = maxPp;
                  const isDisabled = turn !== "player" || Boolean(gameOver);

                  const estDamage = calculateDamage({
                    level: Number(activePokemon.level || 5),
                    power: Number(move.damage || 40),
                    category: (move.category || "physical") as any,
                    attackStat:
                      (move.category === "special" ? activePokemon.special_attack : activePokemon.attack) ||
                      activePokemon.attack ||
                      50,
                    defenseStat:
                      (move.category === "special" ? (currentBoss.special_defense || 90) : (currentBoss.defense || 90)) ||
                      90,
                    moveType: move.type || "normal",
                    attackerType1: activePokemon.type || "normal",
                    attackerType2: null,
                    defenderType1: currentBoss.type,
                    defenderType2: currentBoss.type2 || null,
                  });

                  return (
                    <button
                      key={move.name + i}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handlePlayerAttack(i)}
                      className={`
                        cursor-pointer p-2 sm:p-2.5 border-[3px] text-left flex flex-col justify-between transition-all select-none
                        ${isDisabled
                          ? "bg-gray-300 border-gray-500 text-gray-500 opacity-60 cursor-not-allowed shadow-none"
                          : "bg-[#f8fafc] hover:bg-[#fef08a] border-black text-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                        }
                      `}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs sm:text-sm font-black uppercase truncate text-black">
                          {move.name}
                        </span>
                        {move.priority && move.priority > 0 ? (
                          <span className="px-1 py-0.5 bg-amber-400 text-black text-[8px] font-black border border-black">
                            +{move.priority} PRIORITY
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between text-[9px] font-bold mt-1.5 w-full">
                        <span className={`px-1.5 py-0.5 uppercase text-[8px] font-black border border-black ${getTypeBadgeStyle(move.type)}`}>
                          {move.type || "NORMAL"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-gray-600 font-bold text-[8px]">
                            PWR {move.damage || 40}
                          </span>
                          {estDamage.effectiveness === 0 ? (
                            <span className="font-mono text-red-600 font-black text-[8px] sm:text-[9px] bg-red-100 px-1 py-0.5 rounded border border-red-300">
                              0 DMG (IMMUNE)
                            </span>
                          ) : estDamage.effectiveness >= 2 ? (
                            <span className="font-mono text-emerald-800 font-black text-[8px] sm:text-[9px] bg-emerald-100 px-1 py-0.5 rounded border border-emerald-400">
                              ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                            </span>
                          ) : estDamage.effectiveness < 1 ? (
                            <span className="font-mono text-amber-800 font-black text-[8px] sm:text-[9px] bg-amber-100 px-1 py-0.5 rounded border border-amber-400">
                              ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                            </span>
                          ) : (
                            <span className="font-mono text-gray-900 font-black text-[8px] sm:text-[9px] bg-gray-100 px-1 py-0.5 rounded border border-gray-300">
                              ~{estDamage.finalDamage} DMG
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[8px] font-bold text-gray-700 mt-1">
                        <span>ACC {move.accuracy ?? 100}%</span>
                        <span className="font-mono font-bold">
                          PP {curPp}/{maxPp}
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
          )}
        </div>
      </section>

      {/* SWITCH POKÉMON DRAWER MODAL (Exact identical to Boss Battle) */}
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
                    : `Switching uses your turn! ${currentBoss.name} will attack the incoming Pokémon.`}
                </p>
              </div>
              {!isForcedSwitch && (
                <button
                  type="button"
                  onClick={() => setIsSwitchOpen(false)}
                  className="cursor-pointer px-2 py-0.5 bg-gray-200 hover:bg-gray-300 text-black text-xs font-black border-2 border-black"
                >
                  X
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

      {/* End-Game Team EXP & Level-Up Summary Modal (Identical to PvP Battles) */}
      <BattleSummaryModal
        isOpen={Boolean(showSummaryModal && !showEvolutionModal && pendingMoveLearns.length === 0)}
        isWinner={isWinner}
        title={
          isWinner
            ? currentBoss.stage === 3
              ? "MOLTRES DEFEATED! ALL MINI-BOSSES CONQUERED!"
              : `${currentBoss.name} DEFEATED!`
            : "YOUR TEAM FAINTED!"
        }
        subtitle={
          isWinner
            ? autoRedirectTimer !== null
              ? `Mini Boss Conquered! Returning to dashboard in ${autoRedirectTimer}s...`
              : "Mini Boss Victory & Exp. Points"
            : autoRedirectTimer !== null
              ? `Your team fainted! Returning to dashboard in ${autoRedirectTimer}s...`
              : "Defeat — 0 XP Earned"
        }
        returnCountdown={autoRedirectTimer ?? 0}
        coinBet={coinReward}
        progression={summaryProgression}
        myTeam={team}
        hasPendingEvolution={Boolean(pendingEvolution)}
        onContinueToEvolution={() => {
          setShowSummaryModal(false);
          setAutoRedirectTimer(null);
          setShowEvolutionModal(true);
        }}
        onReturnToDashboard={() => {
          setShowSummaryModal(false);
          setAutoRedirectTimer(null);
          window.location.replace("/dashboard");
        }}
      />

      {/* Evolution Confirmation Modal (Identical to PvP Battles) */}
      {showEvolutionModal && pendingEvolution?.evolution?.candidates?.[0] && (
        <EvolutionModal
          userPokemonId={pendingEvolution.userPokemonId}
          candidate={pendingEvolution.evolution.candidates[0]}
          onEvolutionComplete={(evolvedName, newSprite, evoData) => {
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
            setBattleMessage(`${pendingEvolution.pokemonName} evolved into ${evolvedName}!`);

            // Queue any newly unlocked moves requiring replacement from evolution
            if (evoData?.pendingMoveReplacements && evoData.pendingMoveReplacements.length > 0) {
              const member = team.find((t) => t.id === pendingEvolution.userPokemonId) || activePokemon;
              const evoLearns: PendingMoveLearn[] = evoData.pendingMoveReplacements.map((mv: any) => ({
                userPokemonId: pendingEvolution.userPokemonId,
                pokemonName: evolvedName,
                move: mv,
                equippedMoves: (member?.moves || []).map((m: any, idx: number) => ({
                  slot: m.slot || idx + 1,
                  name: m.name,
                  damage: m.damage,
                  pp: m.pp,
                  type: m.type,
                })),
              }));
              setPendingMoveLearns((prev) => [...prev, ...evoLearns]);
            }

            setPendingEvolution(null);

            if (!evoData?.pendingMoveReplacements?.length && pendingMoveLearns.length === 0) {
              setTimeout(() => {
                window.location.replace("/dashboard");
              }, 1600);
            }
          }}
          onDecline={() => {
            setShowEvolutionModal(false);
            if (pendingMoveLearns.length === 0) {
              window.location.replace("/dashboard");
            }
          }}
        />
      )}

      {/* Move Learn / Replace Modal (Identical to PvP Battles) */}
      {pendingMoveLearns.length > 0 && !showSummaryModal && !showEvolutionModal && (
        <MoveLearnModal
          userPokemonId={pendingMoveLearns[0].userPokemonId}
          pokemonName={pendingMoveLearns[0].pokemonName}
          unlockedMove={pendingMoveLearns[0].move}
          equippedMoves={pendingMoveLearns[0].equippedMoves}
          onComplete={() => {
            const nextList = pendingMoveLearns.slice(1);
            setPendingMoveLearns(nextList);
            if (nextList.length === 0) {
              if (nextActionAfterMoves === "boss_select") {
                setIsInBattle(false);
              } else if (nextActionAfterMoves === "retry") {
                startBattle(currentBoss.id);
              } else {
                window.location.replace("/dashboard");
              }
            }
          }}
        />
      )}
    </main>
  );
}
