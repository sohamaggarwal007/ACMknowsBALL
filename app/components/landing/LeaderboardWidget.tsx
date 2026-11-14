"use client";

import React, { useState } from "react";
import { soundManager } from "@/app/lib/audio";

interface LeaderboardItem {
  rank: number;
  name: string;
  score: string | number;
}

const DEFAULT_MOCK_RANKS: LeaderboardItem[] = [
  { rank: 1, name: "RED", score: "9950" },
  { rank: 2, name: "BLUE", score: "8820" },
  { rank: 3, name: "CYNTHIA", score: "8430" },
  { rank: 4, name: "STEVEN", score: "7650" },
  { rank: 5, name: "LANCE", score: "7120" },
  { rank: 6, name: "ASH", score: "6890" },
];

export default function LeaderboardWidget() {
  const [showLiveData, setShowLiveData] = useState(false);

  const handleToggle = () => {
    soundManager.playClick();
    setShowLiveData(!showLiveData);
  };

  const rowColors = [
    "bg-[#f59e0b] text-[#1c1917] border-[#b45309]", // 1 - Gold/Orange
    "bg-[#38bdf8] text-[#082f49] border-[#0284c7]", // 2 - Cyan
    "bg-[#fb7185] text-[#4c0519] border-[#e11d48]", // 3 - Pink
    "bg-[#a5b4fc] text-[#1e1b4b] border-[#6366f1]", // 4 - Lavender
    "bg-[#94a3b8] text-[#0f172a] border-[#64748b]", // 5 - Slate
    "bg-[#94a3b8] text-[#0f172a] border-[#64748b]", // 6 - Slate
  ];

  return (
    <div
      onClick={handleToggle}
      title="Click to toggle Leaderboard preview data"
      style={{
        left: "85%",
        top: "2%",
        width: "14%",
        minWidth: "140px",
      }}
      className="
        group absolute z-20 flex flex-col items-end
        cursor-pointer select-none transition-transform duration-150 hover:scale-[1.02]
      "
    >
      {/* Top Red Tab "LEADERBOARD" */}
      <div className="flex items-center justify-center px-3 py-0.5 rounded-t-xl border-[2.5px] border-b-0 border-[#1c1917] bg-[#ef4444] shadow-md mr-1">
        <span className="font-mono text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-white pixel-text-dark whitespace-nowrap">
          LEADERBOARD
        </span>
      </div>

      {/* Main Navy Box with Amber Border */}
      <div className="w-full rounded-2xl rounded-tr-none border-[3px] border-[#f59e0b] bg-[#121c2f]/95 p-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.7)] flex flex-col gap-1">
        {[1, 2, 3, 4, 5, 6].map((num, idx) => {
          const item = DEFAULT_MOCK_RANKS[idx];
          const colorClass = rowColors[idx];

          return (
            <div
              key={num}
              className={`
                h-4 sm:h-5 rounded-md border px-1.5 flex items-center justify-between
                font-mono font-black text-[9px] sm:text-[10px] transition-all
                ${colorClass}
              `}
            >
              <div className="flex items-center gap-1.5 truncate">
                <span>{num}</span>
                <span className="truncate">{showLiveData ? item.name : "---"}</span>
              </div>
              <span className="shrink-0">{showLiveData ? item.score : "..."}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

