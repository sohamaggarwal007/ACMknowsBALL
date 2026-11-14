"use client";

import React, { ReactNode } from "react";
import { soundManager } from "@/app/lib/audio";

export type PixelButtonVariant = "magenta" | "yellow" | "green" | "blue" | "locked" | "red";

interface PixelButtonProps {
  children: ReactNode;
  variant?: PixelButtonVariant;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  type?: "button" | "submit" | "reset";
  soundEffect?: "click" | "coin" | "battle" | "heal" | "lock";
}

const variantStyles: Record<
  PixelButtonVariant,
  {
    bg: string;
    highlight: string;
    bevel: string;
    border: string;
    shadow: string;
    textColor: string;
  }
> = {
  magenta: {
    bg: "bg-[#d92671]",
    highlight: "bg-[#ff7eb6]",
    bevel: "bg-[#881337]",
    border: "border-[#2a0011]",
    shadow: "#1c040d",
    textColor: "text-[#fff5f9]",
  },
  yellow: {
    bg: "bg-[#f59e0b]",
    highlight: "bg-[#fde68a]",
    bevel: "bg-[#9a3412]",
    border: "border-[#301202]",
    shadow: "#200b01",
    textColor: "text-[#fffef0]",
  },
  green: {
    bg: "bg-[#16a34a]",
    highlight: "bg-[#86efac]",
    bevel: "bg-[#14532d]",
    border: "border-[#052e16]",
    shadow: "#021c0d",
    textColor: "text-[#f0fdf4]",
  },
  blue: {
    bg: "bg-[#0284c7]",
    highlight: "bg-[#7dd3fc]",
    bevel: "bg-[#0c4a6e]",
    border: "border-[#082f49]",
    shadow: "#041826",
    textColor: "text-[#f0f9ff]",
  },
  red: {
    bg: "bg-[#dc2626]",
    highlight: "bg-[#fca5a5]",
    bevel: "bg-[#991b1b]",
    border: "border-[#450a0a]",
    shadow: "#2a0505",
    textColor: "text-[#fff5f5]",
  },
  locked: {
    bg: "bg-[#475569]",
    highlight: "bg-[#94a3b8]",
    bevel: "bg-[#1e293b]",
    border: "border-[#0f172a]",
    shadow: "#050811",
    textColor: "text-[#cbd5e1]",
  },
};

const sizeStyles = {
  sm: "px-3 py-1.5 text-[10px] min-w-[90px]",
  md: "px-5 py-2.5 text-xs sm:text-sm min-w-[140px]",
  lg: "px-7 py-3 text-sm sm:text-base min-w-[170px]",
  xl: "px-9 py-4 text-base sm:text-lg min-w-[210px]",
};

export default function PixelButton({
  children,
  variant = "magenta",
  onClick,
  disabled = false,
  className = "",
  size = "lg",
  type = "button",
  soundEffect = "click",
}: PixelButtonProps) {
  const activeVariant = disabled ? "locked" : variant;
  const styles = variantStyles[activeVariant];

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (soundEffect === "coin") soundManager.playCoin();
    else if (soundEffect === "battle") soundManager.playBattleStart();
    else if (soundEffect === "heal") soundManager.playHealChime();
    else if (soundEffect === "lock") soundManager.playLockRattle();
    else soundManager.playClick();

    if (onClick) onClick();
  };

  return (
    <button
      type={type}
      onClick={disabled ? undefined : handleClick}
      disabled={disabled}
      style={{
        boxShadow: disabled
          ? `0 4px 0 ${styles.shadow}, 0 6px 10px rgba(0,0,0,0.4)`
          : `0 6px 0 ${styles.shadow}, 0 9px 15px rgba(0,0,0,0.5)`,
      }}
      className={`
        group relative inline-flex select-none items-center justify-center
        rounded-2xl border-[3.5px] ${styles.border} ${styles.bg}
        font-press-start font-black tracking-wider uppercase
        transition-all duration-100 overflow-hidden
        ${
          disabled
            ? "cursor-not-allowed opacity-80"
            : "cursor-pointer hover:brightness-110 active:translate-y-1.5 active:shadow-[0_1px_0_#000]"
        }
        ${sizeStyles[size]}
        ${className}
      `}
    >
      {/* Top pixel highlight line */}
      <div
        className={`
          pointer-events-none absolute left-2 right-2 top-0.5 h-1.5
          rounded-t-xl ${styles.highlight} opacity-70
        `}
      />

      {/* Button Text with heavy pixel drop shadow */}
      <span
        className={`
          relative z-10 ${styles.textColor}
          pixel-text-heavy
        `}
      >
        {children}
      </span>

      {/* Bottom 3D bevel */}
      <div
        className={`
          pointer-events-none absolute bottom-0 left-0 right-0 h-2.5
          rounded-b-xl ${styles.bevel}
        `}
      />
    </button>
  );
}
