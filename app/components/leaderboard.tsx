"use client";

import React, { useState } from "react";
import { soundManager } from "@/app/lib/audio";

export interface LeaderEntry {
  rank: number;
  username: string;
  level: number;
}

interface LeaderboardProps {
  leaders?: LeaderEntry[];
}

const DEFAULT_LEADERS: LeaderEntry[] = [
  { rank: 1, username: "RED", level: 50 },
  { rank: 2, username: "BLUE", level: 48 },
  { rank: 3, username: "CYNTHIA", level: 45 },
  { rank: 4, username: "STEVEN", level: 42 },
  { rank: 5, username: "LANCE", level: 40 },
  { rank: 6, username: "ASH", level: 38 },
];

export default function Leaderboard({ leaders = [] }: LeaderboardProps) {
  const [showRealData, setShowRealData] = useState(false);

  const displayRows =
    leaders.length > 0
      ? leaders
      : showRealData
      ? DEFAULT_LEADERS
      : Array.from({ length: 6 }, (_, i) => ({
          rank: i + 1,
          username: "---",
          level: 0,
        }));

  const getRowStyle = (rank: number) => {
    if (rank === 1) return "bg-[#f59e0b] text-[#1c1917] border-[#b45309]";
    if (rank === 2) return "bg-[#38bdf8] text-[#082f49] border-[#0284c7]";
    if (rank === 3) return "bg-[#fb7185] text-[#4c0519] border-[#e11d48]";
    if (rank === 4) return "bg-[#a5b4fc] text-[#1e1b4b] border-[#6366f1]";
    return "bg-[#94a3b8] text-[#0f172a] border-[#64748b]";
  };

  const handleToggle = () => {
    soundManager.playClick();
    setShowRealData(!showRealData);
  };

  return (
    <aside
      onClick={handleToggle}
      title="Click to toggle Leaderboard preview data"
      className="fixed right-3 top-3 z-40 w-52 sm:w-60 select-none cursor-pointer transition-transform duration-150 hover:scale-[1.02]"
    >
      {/* Red Ribbon Banner */}
      <div className="relative mx-auto -mb-2.5 z-10 w-fit">
        <div className="rounded-xl border-[2.5px] border-[#7f1d1d] bg-[#ef4444] px-5 py-1 shadow-[0_3px_0_#7f1d1d,0_5px_10px_rgba(0,0,0,0.5)]">
          <h2 className="text-center font-press-start text-[9px] sm:text-[10px] font-black tracking-wider text-white pixel-text-dark uppercase">
            LEADERBOARD
          </h2>
        </div>
      </div>

      {/* Board Frame */}
      <div className="rounded-3xl border-[3.5px] border-[#f59e0b] bg-[#1e2a47]/95 p-2 pt-4 shadow-[0_8px_0_#9a3412,0_12px_24px_rgba(0,0,0,0.6)]">
        <div className="space-y-1">
          {displayRows.map((item) => (
            <div
              key={item.rank}
              className={`flex items-center justify-between rounded-full border px-3 py-1 font-mono font-black text-xs shadow-[0_2px_0_rgba(0,0,0,0.2)] ${getRowStyle(item.rank)}`}
            >
              <div className="flex items-center gap-2">
                <span className="w-3 text-center">{item.rank}</span>
                <span className="truncate max-w-[85px] tracking-wide">{item.username}</span>
              </div>
              <span className="font-mono text-[10px] shrink-0 font-bold">
                {item.level > 0 ? `LV.${item.level}` : "..."}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
