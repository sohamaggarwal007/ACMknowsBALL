"use client";

import React from "react";

export interface LeaderEntry {
  rank: number;
  username: string;
  level: number;
}

export interface LeaderboardProps {
  leaders?: LeaderEntry[];
}

export default function Leaderboard({ leaders = [] }: LeaderboardProps) {
  const displayRows =
    leaders.length > 0
      ? leaders
      : Array.from({ length: 6 }, (_, i) => ({
          rank: i + 1,
          username: "---",
          level: 0,
        }));

  const getRowStyle = (rank: number) => {
    if (rank === 1) return "bg-[#f9c646] text-[#6b4700]";
    if (rank === 2) return "bg-[#6eccee] text-[#084c61]";
    if (rank === 3) return "bg-[#ef7d88] text-[#5e121a]";
    return "bg-[#8fa7cc] text-[#1c2d42]";
  };

  return (
    <aside className="fixed right-3 top-3 z-40 w-56 select-none">
      {/* Red Ribbon Banner */}
      <div className="relative mx-auto -mb-3 z-10 w-fit">
        <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-6 py-1 shadow-[0_3px_0_#991b1b]">
          <h2 className="text-center text-sm font-black tracking-widest text-white uppercase">
            LEADERBOARD
          </h2>
        </div>
      </div>

      {/* Board */}
      <div className="rounded-3xl border-[3.5px] border-[#f59e0b] bg-[#273a60] p-2.5 pt-5 shadow-[0_8px_0_#b45309,0_12px_20px_rgba(0,0,0,0.4)]">
        <div className="space-y-1.5">
          {displayRows.map((item) => (
            <div
              key={item.rank}
              className={`flex items-center justify-between rounded-full px-3 py-1.5 font-black text-xs shadow-[0_2px_0_rgba(0,0,0,0.15)] ${getRowStyle(
                item.rank
              )}`}
            >
              <div className="flex items-center gap-2">
                <span className="w-4 text-center">{item.rank}</span>
                <span className="truncate max-w-22.5 tracking-wide">
                  {item.username}
                </span>
              </div>
              <span className="font-mono text-[11px]">
                {item.level > 0 ? `LV.${item.level}` : "---"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
