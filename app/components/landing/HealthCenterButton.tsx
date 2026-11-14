"use client";

import React from "react";
import { soundManager } from "@/app/lib/audio";

interface HealthCenterButtonProps {
  onOpenHealthCenter: () => void;
}

export default function HealthCenterButton({
  onOpenHealthCenter,
}: HealthCenterButtonProps) {
  const handleClick = () => {
    soundManager.playHealChime();
    onOpenHealthCenter();
  };

  return (
    <button
      onClick={handleClick}
      title="Visit Health Center to Heal Pokémon Party"
      style={{
        left: "43.5%",
        top: "2.2%",
        width: "13%",
        minWidth: "125px",
        height: "6.8%",
        minHeight: "36px",
      }}
      className="
        group absolute z-20 flex items-center justify-center px-3
        rounded-xl border-[3px] border-[#091a10] bg-[#22c55e]
        shadow-[0_5px_0_#15803d,0_8px_16px_rgba(0,0,0,0.5),inset_0_2px_0_#86efac]
        cursor-pointer select-none transition-all duration-150
        hover:scale-105 hover:brightness-110 active:translate-y-1 active:shadow-[0_1px_0_#15803d]
        focus:outline-none overflow-hidden
      "
    >
      <span className="font-mono text-[11px] sm:text-xs md:text-sm font-black uppercase tracking-wider text-white pixel-text-dark whitespace-nowrap">
        HEALTH CENTER
      </span>
    </button>
  );
}

