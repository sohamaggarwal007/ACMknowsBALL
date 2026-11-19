"use client";

import React from "react";
import { getHpBarColor } from "./battle-helpers";
import { PokeStats } from "./types";

interface BattleHudProps {
  pokeName: string;
  level: number;
  hp: number;
  maxHp: number;
  hpPct: number;
  gameTag: string;
  xp?: number;
  xpToNextLevel?: number;
  isReady?: boolean;
  readyLabel?: string;
  isFainted?: boolean;
  statusCondition?: string | null;
  team?: PokeStats[];
  activePokemonIndex?: number;
  className?: string;
}

function getStatusBadge(status?: string | null) {
  if (!status) return null;
  const s = String(status).toLowerCase();
  if (s.includes("paraly") || s === "par") return { label: "PAR", bg: "bg-[#eab308] text-black" };
  if (s.includes("burn") || s === "brn") return { label: "BRN", bg: "bg-[#ef4444] text-white" };
  if (s.includes("poison") || s.includes("tox") || s === "psn") return { label: "PSN", bg: "bg-[#a855f7] text-white" };
  if (s.includes("sleep") || s === "slp") return { label: "SLP", bg: "bg-[#6b7280] text-white" };
  if (s.includes("freeze") || s === "frz") return { label: "FRZ", bg: "bg-[#06b6d4] text-white" };
  return { label: s.slice(0, 3).toUpperCase(), bg: "bg-gray-700 text-white" };
}

export function BattleHud({
  pokeName,
  level,
  hp,
  maxHp,
  hpPct,
  gameTag,
  xp,
  xpToNextLevel,
  isReady,
  readyLabel,
  isFainted = false,
  statusCondition,
  team,
  activePokemonIndex,
  className = "",
}: BattleHudProps) {
  const activeStatus = statusCondition || (activePokemonIndex !== undefined && team ? team[activePokemonIndex]?.statusCondition : null);
  const badge = !isFainted ? getStatusBadge(activeStatus) : null;

  return (
    <div className={`w-56 sm:w-72 bg-[#f8fafc] border-[3px] border-black p-2.5 shadow-[4px_4px_0_#000] select-none ${className}`}>
      <div className="flex items-center justify-between border-b-2 border-black pb-1 mb-1.5">
        <div className="flex items-center gap-1.5 truncate">
          <span className="text-xs sm:text-sm font-black text-black uppercase truncate">
            {pokeName}
          </span>
          {badge && (
            <span
              className={`text-[9px] font-black px-1.5 py-0.2 border border-black uppercase shadow-[1px_1px_0_#000] tracking-wider ${badge.bg}`}
              title={activeStatus || undefined}
            >
              {badge.label}
            </span>
          )}
          {isFainted && (
            <span className="text-[9px] font-black px-1.5 py-0.5 bg-[#ef4444] text-white border border-black uppercase animate-pulse shadow-[1px_1px_0_#000]">
              FAINTED
            </span>
          )}
        </div>
        <span className="text-xs font-black text-gray-700">Lv.{Math.min(100, Math.max(1, level))}</span>
      </div>

      {/* HP Bar */}
      <div className="flex items-center gap-1.5 bg-black p-1 border border-black">
        <span className="text-[9px] font-black bg-[#f59e0b] text-black px-1">
          HP
        </span>
        <div className="flex-1 bg-[#1e293b] h-3 p-0.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-[400ms] ease-out ${getHpBarColor(hpPct)}`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>

      {/* EXP Bar (If XP data available) */}
      {level >= 100 ? (
        <div className="flex items-center gap-1.5 bg-black px-1 py-0.5 border border-black mt-1">
          <span className="text-[8px] font-black bg-[#38bdf8] text-black px-1">
            EXP
          </span>
          <div className="flex-1 bg-[#1e293b] h-1.5 p-[0.5px] overflow-hidden">
            <div className="h-full bg-linear-to-r from-[#38bdf8] to-[#818cf8] w-full" />
          </div>
          <span className="text-[8px] font-mono font-bold text-[#38bdf8]">
            MAX
          </span>
        </div>
      ) : xpToNextLevel && xpToNextLevel > 0 ? (
        <div className="flex items-center gap-1.5 bg-black px-1 py-0.5 border border-black mt-1">
          <span className="text-[8px] font-black bg-[#38bdf8] text-black px-1">
            EXP
          </span>
          <div className="flex-1 bg-[#1e293b] h-1.5 p-[0.5px] overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-[#38bdf8] to-[#818cf8] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, ((xp || 0) / xpToNextLevel) * 100))}%` }}
            />
          </div>
          <span className="text-[8px] font-mono font-bold text-gray-300">
            {xp || 0}/{xpToNextLevel}
          </span>
        </div>
      ) : null}

      <div className="flex justify-between items-center text-[10px] font-bold text-gray-700 mt-1">
        <span className="truncate max-w-[120px]">{gameTag}</span>
        <span className="font-mono font-black">{hp} / {maxHp}</span>
      </div>

      {/* 3v3 Team Health Indicator Balls */}
      {team && team.length > 0 && (
        <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-gray-200">
          <span className="text-[8px] font-black text-gray-500 uppercase tracking-wider">TEAM:</span>
          <div className="flex items-center gap-1.5">
            {team.slice(0, 3).map((member, i) => {
              const curMemberHp = Number(member.hp ?? member.rem_hel ?? 0);
              const isFainted = curMemberHp <= 0 || member.is_fainted;
              const isActive = i === activePokemonIndex;

              return (
                <div
                  key={member.id || i}
                  title={`${member.name || "Pokémon"} (${curMemberHp} HP)`}
                  className={`
                    h-3 w-3 rounded-full border border-black flex items-center justify-center transition-all
                    ${
                      isFainted
                        ? "bg-[#64748b] opacity-40 shadow-none"
                        : isActive
                        ? "bg-[#f59e0b] ring-1 ring-amber-400 scale-110 shadow-[1px_1px_0_#000]"
                        : "bg-[#22c55e] shadow-[1px_1px_0_#000]"
                    }
                  `}
                >
                  <span className={`h-1 w-1 rounded-full ${isFainted ? "bg-black" : "bg-white"}`} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isReady && readyLabel && (
        <div className="mt-1 flex items-center gap-1 text-[9px] font-black text-[#15803d]">
          <span className="h-2 w-2 rounded-full bg-[#22c55e] animate-ping" />
          {readyLabel}
        </div>
      )}
    </div>
  );
}
