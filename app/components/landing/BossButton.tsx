"use client";

import React, { useState } from "react";
import { soundManager } from "@/app/lib/audio";

interface BossButtonProps {
  onLockedClick?: () => void;
}

export default function BossButton({ onLockedClick }: BossButtonProps) {
  const [isShaking, setIsShaking] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const handleClick = () => {
    soundManager.playLockRattle();
    setIsShaking(true);
    setShowTooltip(true);

    setTimeout(() => {
      setIsShaking(false);
    }, 400);

    setTimeout(() => {
      setShowTooltip(false);
    }, 2800);

    if (onLockedClick) {
      onLockedClick();
    }
  };

  return (
    <div
      style={{
        left: "83%",
        top: "89%",
        width: "13%",
        minWidth: "120px",
        height: "8.5%",
        minHeight: "42px",
      }}
      className="absolute z-20 flex items-center justify-center select-none"
    >
      <button
        onClick={handleClick}
        title="Boss Raid Battle (Locked)"
        aria-label="Boss Fight Locked"
        className={`
          group relative h-full w-full rounded-xl
          border-[3px] border-[#1e293b] bg-[#475569]/85
          backdrop-blur-xs
          shadow-[0_5px_0_#334155,0_8px_16px_rgba(0,0,0,0.6),inset_0_1.5px_0_#94a3b8]
          cursor-pointer transition-transform duration-150 focus:outline-none
          hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_#334155]
          flex items-center justify-center overflow-hidden
          ${isShaking ? "animate-shake" : ""}
        `}
      >
        <span className="font-mono text-sm sm:text-base md:text-lg font-black uppercase tracking-widest text-[#cbd5e1] pixel-text-dark">
          BOSS
        </span>
      </button>

      {/* Locked Alert Tooltip */}
      {showTooltip && (
        <div
          className="
            absolute -top-10 z-40 flex items-center gap-1.5
            rounded-lg border-2 border-red-500/80 bg-zinc-950/95
            px-3 py-1 shadow-[0_4px_16px_rgba(0,0,0,0.8)]
            animate-bounce text-[11px] font-bold text-red-200
            whitespace-nowrap pointer-events-none select-none
          "
        >
          <span>🔒 LOCKED! Reach Lv. 10 & 4 Badges</span>
        </div>
      )}
    </div>
  );
}

