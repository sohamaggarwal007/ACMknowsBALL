"use client";

import React from "react";
import { soundManager } from "@/app/lib/audio";

interface PlayerBadgeProps {
  level?: number;
  name?: string;
  balance?: number;
  onOpenProfile?: () => void;
}

export default function PlayerBadge({
  level = 1,
  name = "S0ham",
  balance = 0,
  onOpenProfile,
}: PlayerBadgeProps) {
  const handleClick = () => {
    soundManager.playClick();
    if (onOpenProfile) onOpenProfile();
  };

  return (
    <button
      onClick={handleClick}
      title="Trainer Profile"
      style={{
        left: "1.2%",
        top: "2.2%",
      }}
      className="
        group absolute z-20 flex flex-col justify-between gap-1.5 items-start
        min-w-[175px] sm:min-w-[200px] px-5 py-3 rounded-2xl
        border-[3.5px] border-[#221004] bg-[#4e270f]/95
        shadow-[0_5px_0_#170a02,0_8px_18px_rgba(0,0,0,0.65)]
        cursor-pointer select-none transition-all duration-150
        hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_#170a02]
        focus:outline-none text-left
      "
    >
      <div className="leading-none">
        <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark">
          LV. {level}
        </span>
      </div>

      <div className="leading-tight">
        <span className="font-press-start text-sm sm:text-base font-black text-[#ffe272] pixel-text-dark tracking-wide">
          {name}
        </span>
      </div>

      <div className="leading-none">
        <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark">
          BAL: <span className="text-[#ffe272]">${balance}</span>
        </span>
      </div>
    </button>
  );
}
