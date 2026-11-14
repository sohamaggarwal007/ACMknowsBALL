"use client";

import React from "react";
import { soundManager } from "@/app/lib/audio";

interface ShopButtonProps {
  onOpenShop: () => void;
}

export default function ShopButton({ onOpenShop }: ShopButtonProps) {
  const handleShopClick = () => {
    soundManager.playCoin();
    onOpenShop();
  };

  return (
    <button
      onClick={handleShopClick}
      title="Open PokéMart Shop"
      style={{
        left: "4.2%",
        top: "89%",
        width: "14%",
        height: "8.5%",
        minHeight: "42px",
      }}
      className="
        group absolute z-20 flex items-center justify-center px-4
        rounded-xl border-[3px] border-[#0f172a] bg-[#f97316]
        shadow-[0_5px_0_#c2410c,0_8px_16px_rgba(0,0,0,0.6),inset_0_2px_0_#fed7aa]
        cursor-pointer select-none transition-all duration-150
        hover:scale-105 hover:brightness-110 active:translate-y-1 active:shadow-[0_1px_0_#c2410c]
        focus:outline-none overflow-hidden
      "
    >
      <span className="font-mono text-sm sm:text-base md:text-lg font-black uppercase tracking-widest text-white pixel-text-dark">
        SHOP
      </span>
    </button>
  );
}
