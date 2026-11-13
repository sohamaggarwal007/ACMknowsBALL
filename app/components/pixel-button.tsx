"use client";

import React, { ReactNode } from "react";

export type PixelButtonVariant = "magenta" | "yellow" | "green" | "blue" | "locked";

interface PixelButtonProps {
  children: ReactNode;
  variant?: PixelButtonVariant;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  size?: "md" | "lg" | "xl";
  type?: "button" | "submit" | "reset";
}

const variantStyles: Record<
  PixelButtonVariant,
  {
    bg: string;
    highlight: string;
    bevel: string;
    border: string;
    textColor: string;
  }
> = {
  magenta: {
    bg: "bg-[#e82e75]",
    highlight: "bg-[#ff8ec1]",
    bevel: "bg-[#8a123f]",
    border: "border-[#2a0011]",
    textColor: "text-[#ffeef5]",
  },
  yellow: {
    bg: "bg-[#ff9e1f]",
    highlight: "bg-[#ffe272]",
    bevel: "bg-[#b8540d]",
    border: "border-[#3d1b00]",
    textColor: "text-[#fffde8]",
  },
  green: {
    bg: "bg-[#28be22]",
    highlight: "bg-[#78f075]",
    bevel: "bg-[#167513]",
    border: "border-[#0d300b]",
    textColor: "text-[#f0fff0]",
  },
  blue: {
    bg: "bg-[#00b8e6]",
    highlight: "bg-[#6be6ff]",
    bevel: "bg-[#006794]",
    border: "border-[#00293d]",
    textColor: "text-[#e8fbff]",
  },
  locked: {
    bg: "bg-[#64748b]",
    highlight: "bg-[#94a3b8]",
    bevel: "bg-[#334155]",
    border: "border-[#1e293b]",
    textColor: "text-[#cbd5e1]",
  },
};

const sizeStyles = {
  md: "px-6 py-3 text-lg min-w-[160px]",
  lg: "px-8 py-4 text-xl min-w-[200px]",
  xl: "px-10 py-5 text-2xl min-w-[240px]",
};

export default function PixelButton({
  children,
  variant = "magenta",
  onClick,
  disabled = false,
  className = "",
  size = "lg",
  type = "button",
}: PixelButtonProps) {
  const activeVariant = disabled ? "locked" : variant;
  const styles = variantStyles[activeVariant];

  return (
    <button
      type={type}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`
        relative inline-flex select-none items-center justify-center
        rounded-2xl border-[3.5px] ${styles.border} ${styles.bg}
        font-black tracking-wider uppercase
        shadow-[0_6px_0_#0d1114,0_9px_0_rgba(0,0,0,0.35)]
        transition-all duration-100
        ${
          disabled
            ? "cursor-not-allowed opacity-65"
            : "cursor-pointer hover:brightness-110 active:translate-y-1.5 active:shadow-[0_1px_0_#0d1114]"
        }
        ${sizeStyles[size]}
        ${className}
      `}
    >
      {/* Top highlight */}
      <div
        className={`
          pointer-events-none absolute left-2 right-2 top-1 h-2
          rounded-t-xl ${styles.highlight} opacity-80
        `}
      />

      {/* Button Text (NO emojis) */}
      <span className={`relative z-10 ${styles.textColor} drop-shadow-[1px_1px_0_rgba(0,0,0,0.8)]`}>
        {children}
      </span>

      {/* Bottom 3D bevel */}
      <div
        className={`
          pointer-events-none absolute bottom-0 left-0 right-0 h-3
          rounded-b-xl ${styles.bevel}
        `}
      />
    </button>
  );
}
