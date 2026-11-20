"use client";

import React from "react";

export interface LeaderEntry {
  rank: number;
  game_tag: string;
  score: number;
}

export interface UserRankData {
  rank: number;
  score: number;
  game_tag?: string;
  totalUsers?: number;
}

export interface LeaderboardProps {
  leaders?: LeaderEntry[];
  userRank?: UserRankData | null;
  currentGameTag?: string;
}

export default function Leaderboard({
  leaders = [],
  userRank = null,
  currentGameTag,
}: LeaderboardProps) {
  const displayRows =
    leaders.length > 0
      ? leaders.slice(0, 6)
      : Array.from({ length: 6 }, (_, i) => ({
        rank: i + 1,
        game_tag: "---",
        score: 0,
      }));

  const getRowStyle = (rank: number, isSelf: boolean) => {
    if (isSelf) return "bg-[#2563eb] text-white ring-2 ring-[#93c5fd] shadow-[0_2px_0_#1e40af]";
    if (rank === 1) return "bg-[#f9c646] text-[#6b4700]";
    if (rank === 2) return "bg-[#6eccee] text-[#084c61]";
    if (rank === 3) return "bg-[#ef7d88] text-[#5e121a]";
    return "bg-[#8fa7cc] text-[#1c2d42]";
  };

  return (
    <aside className="fixed right-3 top-3 z-40 w-56 select-none">
      <div className="relative mx-auto -mb-3 z-10 w-fit">
        <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-6 py-1 shadow-[0_3px_0_#991b1b]">
          <h2 className="text-center text-sm font-black tracking-widest text-white uppercase">
            LEADERBOARD
          </h2>
        </div>
      </div>

      <div className="rounded-3xl border-[3.5px] border-[#f59e0b] bg-[#273a60] p-2.5 pt-5 shadow-[0_8px_0_#b45309,0_12px_20px_rgba(0,0,0,0.4)]">
        <div className="space-y-1.5">
          {displayRows.map((item) => {
            const isSelf =
              Boolean(
                currentGameTag &&
                item.game_tag !== "---" &&
                item.game_tag.toLowerCase() === currentGameTag.toLowerCase()
              ) || Boolean(userRank && userRank.rank === item.rank && item.game_tag !== "---");

            return (
              <div
                key={item.rank}
                className={`flex items-center justify-between rounded-full px-3 py-1.5 font-black text-xs shadow-[0_2px_0_rgba(0,0,0,0.15)] ${getRowStyle(item.rank, isSelf)}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-4 text-center shrink-0">{item.rank}</span>

                  <span className="truncate max-w-[90px] tracking-wide">
                    {item.game_tag}
                  </span>
                </div>

                <span className="font-mono text-[11px] shrink-0">
                  {item.score}
                </span>
              </div>
            );
          })}
        </div>

        {/* Player's Own Rank (Always visible and accurate from backend) */}
        {userRank != null && (
          <div className="mt-2.5 pt-2 border-t-2 border-[#384c78]">
            <div className="flex items-center justify-between text-[10px] font-black uppercase text-[#93c5fd] px-1 mb-1">
              <span>YOUR RANK</span>
              {userRank.totalUsers != null && (
                <span className="font-mono text-[9px] text-[#cbd5e1]">
                  OF {userRank.totalUsers}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between rounded-full px-3 py-1.5 font-black text-xs bg-[#4338ca] text-[#e0e7ff] border-2 border-[#818cf8] shadow-[0_2px_0_#312e81]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#fef08a] font-mono font-bold text-xs shrink-0">
                  #{userRank.rank}
                </span>
                <span className="truncate max-w-[85px] tracking-wide text-white">
                  {currentGameTag || userRank.game_tag || "YOU"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#fde047] shrink-0">
                {userRank.score} PTS
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
