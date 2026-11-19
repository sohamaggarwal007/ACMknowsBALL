"use client";

import React from "react";
import { BattleMove, PokeStats } from "./types";
import { getTypeBadgeStyle } from "./battle-helpers";
import { calculateDamage } from "@/lib/battle";

interface BattleActionsProps {
  showFinishedBanner: boolean;
  isWinner: boolean;
  isDraw?: boolean;
  finishReason?: string;
  coinBet: number;
  earnedXP?: number;
  leveledUp?: boolean;
  newLevel?: number;
  returnCountdown: number;
  onReturnToDashboard: () => void;
  moves: BattleMove[];
  selectedMoveName: string | null;
  selectedActionType?: "ATTACK" | "SWITCH" | "FORCED_SWITCH" | null;
  myReady: boolean;
  isLockedIn: boolean;
  isResolvingTurn: boolean;
  myUserSelectedMoveName?: string;
  myPoke: PokeStats;
  oppPoke: PokeStats;
  myLevel: number;
  hasAliveBench?: boolean;
  isForcedSwitchPhase?: boolean;
  onOpenSwitchDrawer?: () => void;
  onSelectMove: (move: BattleMove) => void;
}

export function BattleActions({
  showFinishedBanner,
  isWinner,
  isDraw,
  finishReason,
  coinBet,
  earnedXP,
  leveledUp,
  newLevel,
  returnCountdown,
  onReturnToDashboard,
  moves,
  selectedMoveName,
  selectedActionType,
  myReady,
  isLockedIn,
  isResolvingTurn,
  myUserSelectedMoveName,
  myPoke,
  oppPoke,
  myLevel,
  hasAliveBench = false,
  isForcedSwitchPhase = false,
  onOpenSwitchDrawer,
  onSelectMove,
}: BattleActionsProps) {
  return (
    <div className="w-full sm:w-[420px] max-w-full select-none">
      {showFinishedBanner ? (
        /* Victory / Defeat Pixel Banner */
        <div className="bg-[#1e293b] border-[4px] border-black p-4 sm:p-5 shadow-[6px_6px_0_#000] text-center space-y-3">
          <div
            className={`text-base sm:text-lg font-black uppercase tracking-wider ${
              isDraw
                ? "text-[#ffe272]"
                : isWinner
                ? "text-[#4ade80]"
                : "text-[#f87171]"
            }`}
          >
            {isDraw
              ? "BATTLE DRAW! BOTH SIDES FAINTED"
              : isWinner
              ? finishReason === "ABANDONED"
                ? "VICTORY! OPPONENT ABANDONED MATCH"
                : finishReason === "FORFEIT"
                ? "VICTORY! OPPONENT FORFEITED"
                : "VICTORY! ENEMY TEAM FAINTED"
              : finishReason === "ABANDONED"
              ? "DEFEAT! YOU FAILED TO RECONNECT"
              : finishReason === "FORFEIT"
              ? "DEFEAT! YOU FORFEITED"
              : "DEFEAT! YOUR TEAM FAINTED"}
          </div>
          <div className="text-xs font-bold text-[#fef3c7] space-y-1">
            <div>
              {isDraw
                ? "Your coins were safely retained."
                : isWinner
                ? `You won ${coinBet} coins!`
                : `You lost ${coinBet} coins.`}
            </div>
            {earnedXP ? (
              <div className="text-xs sm:text-sm font-black text-[#38bdf8] animate-pulse">
                +{earnedXP} EXP GAINED! {leveledUp ? `🎉 LEVEL UP! Reached LV. ${newLevel}!` : ""}
              </div>
            ) : null}
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={onReturnToDashboard}
              className="cursor-pointer px-6 py-2.5 bg-[#ffe272] hover:bg-[#facc15] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
            >
              Return to Dashboard ({returnCountdown}s)
            </button>
          </div>
        </div>
      ) : (
        /* 2x2 Pixel Attack Move Buttons + Switch Drawer Trigger */
        <div className="bg-black/60 p-2 border-[3px] border-black shadow-[4px_4px_0_#000] space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {moves.map((m, idx) => {
              const maxPp = Number(m.pp || 30);
              const curPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
              const noPP = curPp <= 0;
              const isSelected = selectedMoveName === m.name || myUserSelectedMoveName === m.name;

              // Calculate real-time estimated inflicted damage against opponent
              const estDamage = calculateDamage({
                level: Number(myLevel || 5),
                power: Number(m.damage || 40),
                category: m.category || "physical",
                attackStat:
                  (m.category === "special" ? myPoke.special_attack : myPoke.attack) ||
                  myPoke.attack ||
                  50,
                defenseStat:
                  (m.category === "special" ? oppPoke.special_defense : oppPoke.defense) ||
                  oppPoke.defense ||
                  50,
                moveType: m.type || "normal",
                attackerType1: myPoke.type1 || myPoke.pokemon?.type1,
                attackerType2: myPoke.type2 || myPoke.pokemon?.type2,
                defenderType1: oppPoke.type1 || oppPoke.pokemon?.type1,
                defenderType2: oppPoke.type2 || oppPoke.pokemon?.type2,
              });

              return (
                <button
                  key={m.name + idx}
                  type="button"
                  disabled={isLockedIn || myReady || noPP || isResolvingTurn || isForcedSwitchPhase}
                  onClick={() => onSelectMove(m)}
                  className={`
                    cursor-pointer p-2.5 border-[3px] text-left flex flex-col justify-between transition-all select-none
                    ${
                      noPP
                        ? "bg-[#64748b] border-black text-gray-400 opacity-60 cursor-not-allowed shadow-none"
                        : isSelected
                        ? "bg-[#fde047] border-black text-black shadow-[1px_1px_0_#000] translate-x-0.5 translate-y-0.5"
                        : myReady || isResolvingTurn || isForcedSwitchPhase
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
                      <span className="px-1 py-0.5 bg-amber-400 text-black text-[8px] font-black border border-black">
                        +{m.priority} PRIORITY
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between text-[9px] font-bold mt-1.5 w-full">
                    <span className={`px-1 py-0.5 uppercase text-[8px] font-black border border-black ${getTypeBadgeStyle(m.type)}`}>
                      {m.type || "NORMAL"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-gray-500 font-bold text-[8px]">
                        PWR {m.damage || 40}
                      </span>
                      {estDamage.effectiveness === 0 ? (
                        <span className="font-mono text-red-600 font-black text-[9px] bg-red-100 px-1 py-0.5 rounded border border-red-300">
                          0 DMG (IMMUNE)
                        </span>
                      ) : estDamage.effectiveness >= 2 ? (
                        <span className="font-mono text-emerald-800 font-black text-[9px] bg-emerald-100 px-1 py-0.5 rounded border border-emerald-400">
                          ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                        </span>
                      ) : estDamage.effectiveness < 1 ? (
                        <span className="font-mono text-amber-800 font-black text-[9px] bg-amber-100 px-1 py-0.5 rounded border border-amber-400">
                          ~{estDamage.finalDamage} DMG ({estDamage.effectiveness}x)
                        </span>
                      ) : (
                        <span className="font-mono text-gray-900 font-black text-[9px] bg-gray-100 px-1 py-0.5 rounded border border-gray-300">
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

          {/* Switch Active Pokemon Bar */}
          <div className="pt-1 flex items-center justify-between border-t border-black/40">
            <span className="text-[9px] font-bold text-[#ffe272] uppercase tracking-wider">
              {selectedActionType === "SWITCH"
                ? "✓ SWITCHING POKÉMON"
                : "STRATEGY:"}
            </span>

            <button
              type="button"
              disabled={isResolvingTurn || !hasAliveBench}
              onClick={onOpenSwitchDrawer}
              className={`
                cursor-pointer px-3 py-1 text-[10px] font-black uppercase border-2 border-black transition-all
                ${
                  !hasAliveBench || isResolvingTurn
                    ? "bg-gray-400 text-gray-700 opacity-60 cursor-not-allowed shadow-none"
                    : "bg-[#ffe272] hover:bg-[#facc15] text-black shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                }
              `}
            >
              🔄 POKÉMON / SWITCH
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
