"use client";

import React, { useState } from "react";
import Image from "next/image";
import { soundManager } from "@/app/lib/audio";
import { LeaderboardEntry, getTrainerAvatarUrl } from "@/lib/gameState";

interface LeaderboardProps {
  entries?: LeaderboardEntry[];
  currentPlayerWins?: number;
}

export default function Leaderboard({ entries = [] }: LeaderboardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Take top 6 for compact widget, or top 10 if expanded
  const displayRows = entries.slice(0, isExpanded ? 10 : 6);

  const getRowStyle = (rank: number, isCurrentPlayer?: boolean) => {
    if (isCurrentPlayer) {
      return "bg-[#fef08a] text-[#713f12] border-[#eab308] ring-2 ring-[#facc15] font-black";
    }
    if (rank === 1) return "bg-[#f59e0b] text-[#1c1917] border-[#b45309]";
    if (rank === 2) return "bg-[#38bdf8] text-[#082f49] border-[#0284c7]";
    if (rank === 3) return "bg-[#fb7185] text-[#4c0519] border-[#e11d48]";
    if (rank === 4) return "bg-[#a5b4fc] text-[#1e1b4b] border-[#6366f1]";
    return "bg-[#94a3b8] text-[#0f172a] border-[#64748b]";
  };

  const handleToggle = () => {
    soundManager.playClick();
    setIsExpanded(!isExpanded);
  };

  return (
    <aside
      onClick={handleToggle}
      title="Leaderboard ranked by Battle Wins (Click to expand)"
      className="fixed right-3 top-3 z-40 w-56 sm:w-64 select-none cursor-pointer transition-transform duration-150 hover:scale-[1.02]"
    >
      {/* Red Ribbon Banner */}
      <div className="relative mx-auto -mb-2.5 z-10 w-fit">
        <div className="rounded-xl border-[2.5px] border-[#7f1d1d] bg-[#ef4444] px-5 py-1 shadow-[0_3px_0_#7f1d1d,0_5px_10px_rgba(0,0,0,0.5)] flex items-center gap-1.5">
          <span className="text-[10px]">🏆</span>
          <h2 className="text-center font-press-start text-[9px] sm:text-[10px] font-black tracking-wider text-white pixel-text-dark uppercase">
            LEADERBOARD
          </h2>
        </div>
      </div>

      {/* Board Frame */}
      <div className="rounded-3xl border-[3.5px] border-[#f59e0b] bg-[#1e2a47]/95 p-2 pt-4 shadow-[0_8px_0_#9a3412,0_12px_24px_rgba(0,0,0,0.6)] backdrop-blur-xs">
        <div className="space-y-1">
          {displayRows.length === 0 ? (
            Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-full border px-3 py-1 font-mono text-xs bg-[#94a3b8] text-[#0f172a] border-[#64748b]"
              >
                <span>{i + 1}</span>
                <span>---</span>
                <span>0 WINS</span>
              </div>
            ))
          ) : (
            displayRows.map((item) => (
              <div
                key={`${item.rank}-${item.name}`}
                className={`flex items-center justify-between rounded-full border px-2.5 py-1 font-mono font-black text-xs shadow-[0_2px_0_rgba(0,0,0,0.2)] transition-all ${getRowStyle(
                  item.rank,
                  item.isCurrentPlayer
                )}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-3.5 text-center text-[10px] font-bold">
                    {item.rank === 1 ? "🥇" : item.rank === 2 ? "🥈" : item.rank === 3 ? "🥉" : item.rank}
                  </span>
                  
                  {/* Trainer Avatar thumbnail */}
                  <div className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full bg-white/20 border border-black/20">
                    <Image
                      src={getTrainerAvatarUrl(item.avatar)}
                      alt={item.name}
                      width={20}
                      height={20}
                      className="object-cover object-top scale-125"
                      unoptimized
                    />
                  </div>

                  <span className="truncate max-w-[85px] sm:max-w-[100px] tracking-tight text-[11px]">
                    {item.name}
                    {item.isCurrentPlayer && " (YOU)"}
                  </span>
                </div>

                <span className="font-mono text-[9px] sm:text-[10px] shrink-0 font-extrabold ml-1">
                  {item.wins} <span className="opacity-80">W</span>
                </span>
              </div>
            ))
          )}
        </div>

        {/* Subtitle indicator */}
        <div className="mt-1 text-center font-press-start text-[7px] text-amber-200/80">
          RANKED BY WINS • {isExpanded ? "CLICK TO COLLAPSE" : "CLICK TO EXPAND"}
        </div>
      </div>
    </aside>
  );
}
