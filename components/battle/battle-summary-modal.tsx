"use client";

import React, { useEffect, useState } from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import type { PlayerProgressionResult, CalculatedStats } from "@/lib/progression/types";
import { getRequiredXP } from "@/lib/progression/getRequiredXP";

export interface BattleSummaryModalProps {
  isOpen: boolean;
  isWinner: boolean;
  isDraw?: boolean;
  finishReason?: string;
  coinBet: number;
  progression?: PlayerProgressionResult | null;
  myTeam?: any[];
  returnCountdown?: number;
  onReturnToDashboard: () => void;
  onContinueToEvolution?: () => void;
  hasPendingEvolution?: boolean;
  title?: string;
  subtitle?: string;
  onNextBoss?: () => void;
  nextBossName?: string;
  onFightAgain?: () => void;
}

export function BattleSummaryModal({
  isOpen,
  isWinner,
  isDraw,
  finishReason,
  coinBet,
  progression,
  myTeam = [],
  returnCountdown = 0,
  onReturnToDashboard,
  onContinueToEvolution,
  hasPendingEvolution = false,
  title,
  subtitle,
  onNextBoss,
  nextBossName,
  onFightAgain,
}: BattleSummaryModalProps) {
  const [isAnimated, setIsAnimated] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setIsAnimated(true), 350);
      return () => clearTimeout(timer);
    } else {
      setIsAnimated(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Build the list of up to 3 Pokemon to display in the post-game summary
  const teamItems: Array<{
    userPokemonId: string;
    pokemonName: string;
    spriteUrl: string | number;
    isBench: boolean;
    earnedXP: number;
    previousLevel: number;
    newLevel: number;
    leveledUp: boolean;
    remainingXP: number;
    xpToNextLevel: number;
    previousXP: number;
    newMoveName?: string;
    isEligibleToEvolve: boolean;
    statsBefore?: CalculatedStats;
    statsAfter?: CalculatedStats;
  }> = [];

  if (progression?.teamProgression && progression.teamProgression.length > 0) {
    progression.teamProgression.forEach((item, idx) => {
      teamItems.push({
        userPokemonId: item.userPokemonId,
        pokemonName: item.pokemonName || "POKÉMON",
        spriteUrl: item.spriteUrl || item.pokemonId || 25,
        isBench: Boolean(item.isBench),
        earnedXP: item.earnedXP != null ? item.earnedXP : (isWinner ? 125 : 0),
        previousLevel: item.levelUp?.previousLevel || 1,
        newLevel: item.levelUp?.newLevel || 1,
        leveledUp: Boolean(item.levelUp?.leveledUp),
        remainingXP: item.levelUp?.remainingXP ?? 0,
        xpToNextLevel: item.levelUp?.xpToNextLevel ?? getRequiredXP(item.levelUp?.newLevel || 1),
        previousXP: item.levelUp?.previousXP ?? 0,
        newMoveName: item.newMovesUnlocked?.[0]?.name,
        isEligibleToEvolve: Boolean(item.evolution?.isEligible),
        statsBefore: item.statsBefore,
        statsAfter: item.statsAfter,
      });
    });
  } else if (progression) {
    // Fallback: active Pokemon only
    teamItems.push({
      userPokemonId: progression.userPokemonId,
      pokemonName: progression.pokemonName || "POKÉMON",
      spriteUrl: progression.spriteUrl || progression.pokemonId || 25,
      isBench: false,
      earnedXP: progression.earnedXP != null ? progression.earnedXP : (isWinner ? 125 : 0),
      previousLevel: progression.levelUp?.previousLevel || 1,
      newLevel: progression.levelUp?.newLevel || 1,
      leveledUp: Boolean(progression.levelUp?.leveledUp),
      remainingXP: progression.levelUp?.remainingXP ?? 0,
      xpToNextLevel: progression.levelUp?.xpToNextLevel ?? getRequiredXP(progression.levelUp?.newLevel || 1),
      previousXP: progression.levelUp?.previousXP ?? 0,
      newMoveName: progression.newMovesUnlocked?.[0]?.name,
      isEligibleToEvolve: Boolean(progression.evolution?.isEligible),
      statsBefore: progression.statsBefore,
      statsAfter: progression.statsAfter,
    });
  } else if (myTeam && myTeam.length > 0) {
    // Basic fallback if no progression returned yet
    myTeam.slice(0, 3).forEach((poke, idx) => {
      const lvl = Math.min(100, Math.max(1, Number(poke.level || 1)));
      teamItems.push({
        userPokemonId: poke.id || poke.user_pokemon_id || String(idx),
        pokemonName: (poke.nickname || poke.name || poke.pokemon?.name || "POKÉMON").toUpperCase(),
        spriteUrl: poke.sprite_url || poke.pokemon?.sprite_url || poke.pokemon_id || 25,
        isBench: idx > 0,
        earnedXP: isWinner ? (idx === 0 ? 125 : 93) : 0,
        previousLevel: lvl,
        newLevel: lvl,
        leveledUp: false,
        remainingXP: Number(poke.xp || 0),
        xpToNextLevel: getRequiredXP(lvl),
        previousXP: Number(poke.xp || 0),
        isEligibleToEvolve: false,
      });
    });
  }

  const outcomeTitle = title || (isDraw
    ? "BATTLE DRAW!"
    : isWinner
    ? finishReason === "ABANDONED"
      ? "VICTORY! (OPPONENT ABANDONED)"
      : finishReason === "FORFEIT"
      ? "VICTORY! (OPPONENT FORFEITED)"
      : "VICTORY! ENEMY TEAM DEFEATED"
    : finishReason === "ABANDONED"
    ? "DEFEAT! (YOU ABANDONED)"
    : finishReason === "FORFEIT"
    ? "DEFEAT! (YOU FORFEITED)"
    : "DEFEAT! YOUR TEAM FAINTED");

  const outcomeColor = isDraw
    ? "text-[#ffe272]"
    : isWinner
    ? "text-[#4ade80]"
    : "text-[#f87171]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm select-none animate-in fade-in duration-300">
      <div className="relative w-full max-w-xl bg-[#0f172a] border-[4px] border-black shadow-[8px_8px_0_#000] p-4 sm:p-6 text-white overflow-hidden flex flex-col gap-4">
        
        {/* Header: Title & Coins */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-b-[3px] border-black pb-3 gap-2">
          <div className="flex flex-col items-center sm:items-start">
            <span className={`text-base sm:text-lg font-black uppercase tracking-wider drop-shadow-[2px_2px_0_#000] ${outcomeColor}`}>
              {outcomeTitle}
            </span>
            <span className="text-[11px] font-bold text-gray-400">
              {subtitle || "Battle Summary & Exp. Points"}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-black/60 px-3 py-1.5 border-2 border-black rounded-lg shadow-[2px_2px_0_#000]">
            
            <span className="text-xs sm:text-sm font-black font-mono tracking-wider text-[#ffe272]">
              {isDraw
                ? "NO COIN CHANGE"
                : isWinner
                ? `+${coinBet} COINS`
                : coinBet > 0
                ? `-${coinBet} COINS`
                : "0 COINS"}
            </span>
          </div>
        </div>

        {/* Flashy Boss Defeated Banner */}
        {isWinner && title?.includes("DEFEATED") && (
          <div className="bg-gradient-to-r from-amber-500/20 via-yellow-400/30 to-amber-500/20 border-2 border-[#b45309] rounded-xl p-2.5 sm:p-3 text-center shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse">
            <span className="text-sm sm:text-base font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] block">
              BOSS CONQUERED!
            </span>
            <span className="text-[11px] text-[#fef3c7] font-bold block mt-0.5">
              Victory recorded permanently in trainer profile. All battle rewards applied!
            </span>
          </div>
        )}

        {/* Auto-redirect countdown bar */}
        {returnCountdown > 0 && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-black/60 border-2 border-[#b45309] rounded-lg text-xs font-bold text-[#ffe272]">
            <span>Auto-redirecting to dashboard in {returnCountdown}s...</span>
            <div className="w-24 bg-neutral-800 h-2 rounded-full overflow-hidden border border-black">
              <div
                className="bg-[#ffe272] h-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (returnCountdown / 5) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Loading Indicator for Background Settlement */}
        {!progression && (
          <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold animate-pulse">
            <span className="inline-block w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span>Finalizing battle rewards & experience...</span>
          </div>
        )}

        {/* 3-Pokemon Team EXP Cards */}
        <div className="flex flex-col gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
          {teamItems.map((poke, idx) => {
            const isMaxLvl = poke.newLevel >= 100;
            const prevLvlReq = getRequiredXP(poke.previousLevel);
            const currentReq = poke.xpToNextLevel > 0 ? poke.xpToNextLevel : 100;

            // Compute visual progress percentage
            const initialPct = prevLvlReq > 0 ? Math.min(100, Math.max(0, (poke.previousXP / prevLvlReq) * 100)) : 100;
            const finalPct = isMaxLvl
              ? 100
              : currentReq > 0
              ? Math.min(100, Math.max(0, (poke.remainingXP / currentReq) * 100))
              : 100;

            const displayPct = isAnimated ? finalPct : initialPct;

            return (
              <div
                key={poke.userPokemonId || idx}
                className="bg-[#1e293b] border-[3px] border-black p-2.5 sm:p-3 shadow-[4px_4px_0_#000] flex items-center gap-3 sm:gap-4 transition-all"
              >
                {/* Sprite Thumbnail */}
                <div className="relative flex flex-col items-center justify-center shrink-0">
                  <div className="h-16 w-16 sm:h-18 sm:w-18 bg-black/50 border-2 border-black rounded-lg flex items-center justify-center overflow-hidden p-1 shadow-inner">
                    <PokemonSprite
                      pokemonId={poke.spriteUrl}
                      name={poke.pokemonName}
                      size={58}
                      className="drop-shadow-[0_4px_4px_rgba(0,0,0,0.6)] animate-in zoom-in duration-300"
                    />
                  </div>
                  <span
                    className={`mt-1 text-[8px] font-black px-1.5 py-0.5 rounded border border-black uppercase ${
                      idx === 0
                        ? "bg-[#eab308] text-black"
                        : !poke.isBench
                        ? "bg-[#10b981] text-white"
                        : "bg-[#38bdf8] text-black"
                    }`}
                  >
                    {idx === 0
                      ? "ACTIVE"
                      : !poke.isBench
                      ? "PARTICIPATED"
                      : "EXP SHARE"}
                  </span>
                </div>

                {/* Info & Animated EXP Bar */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  {/* Name and Level header */}
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-[#ffe272] uppercase truncate max-w-[150px] sm:max-w-[200px]">
                      {poke.pokemonName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {poke.leveledUp ? (
                        <div className="flex items-center gap-1 text-[11px] font-black">
                          <span className="text-gray-400">Lv.{poke.previousLevel}</span>
                          <span className="text-white">→</span>
                          <span className="text-[#4ade80]">Lv.{poke.newLevel}</span>
                          <span className="px-1.5 py-0.5 bg-[#eab308] text-black text-[9px] font-black border border-black rounded animate-bounce shadow-[1px_1px_0_#000]">
                            LEVEL UP!
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-black text-gray-300">
                          Lv.{poke.newLevel}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* EXP gained indicator */}
                  <div className="flex items-center justify-between text-[10px] font-bold mt-1">
                    <span className="text-[#38bdf8] font-mono font-black">
                      +{poke.earnedXP} EXP GAINED
                    </span>
                    <span className="font-mono text-gray-300 text-[9px]">
                      {isMaxLvl ? "MAX LEVEL" : `${poke.remainingXP} / ${currentReq} XP`}
                    </span>
                  </div>

                  {/* Progress Bar Container */}
                  <div className="w-full bg-black/80 rounded-full h-2.5 border-2 border-black mt-1 overflow-hidden p-[1px]">
                    <div
                      className="h-full bg-linear-to-r from-[#38bdf8] via-[#60a5fa] to-[#818cf8] rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(56,189,248,0.5)]"
                      style={{ width: `${displayPct}%` }}
                    />
                  </div>

                  {/* Stat Growth Panel on Level-Up */}
                  {poke.leveledUp && poke.statsAfter && poke.statsBefore && (
                    <div className="mt-2 bg-black/60 border border-[#334155] rounded-lg p-2 animate-in fade-in slide-in-from-top-1 duration-300">
                      <div className="flex items-center justify-between text-[8px] font-black uppercase text-[#ffe272] mb-1">
                        <span>STAT GROWTH:</span>
                        <span className="text-emerald-400 font-mono">
                          +{Math.max(0, (poke.statsAfter.maxHp || 0) - (poke.statsBefore.maxHp || 0)) +
                            Math.max(0, (poke.statsAfter.attack || 0) - (poke.statsBefore.attack || 0)) +
                            Math.max(0, (poke.statsAfter.defense || 0) - (poke.statsBefore.defense || 0)) +
                            Math.max(0, (poke.statsAfter.special_attack || 0) - (poke.statsBefore.special_attack || 0)) +
                            Math.max(0, (poke.statsAfter.special_defense || 0) - (poke.statsBefore.special_defense || 0)) +
                            Math.max(0, (poke.statsAfter.speed || 0) - (poke.statsBefore.speed || 0))}{" "}
                          TOTAL
                        </span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-[9px] font-mono">
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">HP</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.maxHp || 0) - (poke.statsBefore.maxHp || 0))}
                          </span>
                        </div>
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">ATK</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.attack || 0) - (poke.statsBefore.attack || 0))}
                          </span>
                        </div>
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">DEF</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.defense || 0) - (poke.statsBefore.defense || 0))}
                          </span>
                        </div>
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">SP.A</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.special_attack || 0) - (poke.statsBefore.special_attack || 0))}
                          </span>
                        </div>
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">SP.D</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.special_defense || 0) - (poke.statsBefore.special_defense || 0))}
                          </span>
                        </div>
                        <div className="bg-[#0f172a] px-1.5 py-0.5 rounded border border-black flex justify-between items-center">
                          <span className="text-gray-400 text-[8px]">SPD</span>
                          <span className="font-black text-emerald-400">
                            +{Math.max(0, (poke.statsAfter.speed || 0) - (poke.statsBefore.speed || 0))}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Unlocked Moves or Evolution Eligibility */}
                  {(poke.newMoveName || poke.isEligibleToEvolve) && (
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {poke.newMoveName && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 bg-[#8b5cf6] text-white border border-black rounded shadow-[1px_1px_0_#000]">
                          Learned {poke.newMoveName.toUpperCase()}
                        </span>
                      )}
                      {poke.isEligibleToEvolve && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 bg-[#ec4899] text-white border border-black rounded animate-pulse shadow-[1px_1px_0_#000]">
                          Ready to Evolve!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="pt-2 border-t-[3px] border-black flex flex-col sm:flex-row items-center justify-end gap-2.5 flex-wrap">
          {onNextBoss && (
            <button
              type="button"
              onClick={onNextBoss}
              className="w-full sm:w-auto cursor-pointer px-5 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1.5"
            >
              
              <span>Challenge Next: {nextBossName || "Next Boss"} →</span>
            </button>
          )}

          {onFightAgain && (
            <button
              type="button"
              onClick={onFightAgain}
              className="w-full sm:w-auto cursor-pointer px-4 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5"
            >
              Fight Again
            </button>
          )}

          {(hasPendingEvolution || teamItems.some((t) => t.isEligibleToEvolve)) && onContinueToEvolution && (
            <button
              type="button"
              onClick={onContinueToEvolution}
              className="w-full sm:w-auto cursor-pointer px-5 py-2.5 bg-[#ec4899] hover:bg-[#db2777] text-white font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000] flex items-center justify-center gap-2"
            >
              
              <span>Proceed to Evolution</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToDashboard}
            className="w-full sm:w-auto cursor-pointer px-6 py-2.5 bg-[#ffe272] hover:bg-[#facc15] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
          >
            Return to Dashboard {returnCountdown > 0 ? `(${returnCountdown}s)` : ""}
          </button>
        </div>

      </div>
    </div>
  );
}
