"use client";

import React from "react";
import { soundManager } from "@/app/lib/audio";

interface PlayButtonProps {
  onPlay: () => void;
}

export default function PlayButton({ onPlay }: PlayButtonProps) {
  const handleClick = () => {
    soundManager.playBattleStart();
    onPlay();
  };

  return (
    <button
      onClick={handleClick}
      title="Start Battle Matchmaking"
      aria-label="Play"
      style={{
        left: "42%",
        top: "88%",
        width: "16%",
        minWidth: "140px",
        height: "9.5%",
        minHeight: "44px",
      }}
      className="
        group absolute z-20 flex items-center justify-center px-6
        rounded-2xl border-[3.5px] border-[#0f172a] bg-[#db2777]
        shadow-[0_6px_0_#9d174d,0_10px_22px_rgba(0,0,0,0.7),inset_0_2px_0_#fbcfe8]
        cursor-pointer select-none transition-all duration-150
        hover:scale-105 hover:brightness-110 active:translate-y-1.5 active:shadow-[0_1px_0_#9d174d]
        focus:outline-none overflow-hidden
      "
    >
      <span className="font-mono text-base sm:text-lg md:text-xl font-black uppercase tracking-widest text-white pixel-text-dark">
        PLAY
      </span>
    </button>
  );
}

