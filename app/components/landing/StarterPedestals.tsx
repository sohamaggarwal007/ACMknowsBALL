"use client";

import React from "react";

export default function StarterPedestals() {
  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none">
      {/* 1. GREEN PEDESTAL (Left) */}
      <div
        style={{
          left: "28.5%",
          top: "56%",
          width: "11%",
          height: "22%",
        }}
        className="absolute pointer-events-auto flex flex-col items-center justify-end"
      >
        {/* Translucent Glass Cylinder Aura */}
        <div className="w-full h-full rounded-2xl bg-emerald-400/10 border-2 border-emerald-400/30 backdrop-blur-[0.5px]" />

        {/* Green Pedestal Disc */}
        <div
          className="
            relative w-full h-5 rounded-[50%] bg-[#22c55e] border-2 border-[#14532d]
            shadow-[0_4px_0_#15803d,0_8px_14px_rgba(20,83,45,0.7)] -mt-2.5 overflow-hidden
          "
        >
          <div className="absolute inset-x-2 top-0.5 h-2 rounded-[50%] bg-[#86efac]/50" />
        </div>

        {/* Contact Shadow on Grass */}
        <div className="w-[85%] h-2.5 -mt-1 rounded-[50%] bg-emerald-950/70 blur-[1px] pointer-events-none" />
      </div>

      {/* 2. RED PEDESTAL (Center) */}
      <div
        style={{
          left: "43.5%",
          top: "54%",
          width: "13%",
          height: "24%",
        }}
        className="absolute pointer-events-auto flex flex-col items-center justify-end"
      >
        {/* Translucent Glass Cylinder Aura */}
        <div className="w-full h-full rounded-2xl bg-rose-500/10 border-2 border-rose-500/30 backdrop-blur-[0.5px]" />

        {/* Red Pedestal Disc */}
        <div
          className="
            relative w-full h-5 rounded-[50%] bg-[#ef4444] border-2 border-[#7f1d1d]
            shadow-[0_4px_0_#b91c1c,0_8px_14px_rgba(127,29,29,0.7)] -mt-2.5 overflow-hidden
          "
        >
          <div className="absolute inset-x-2 top-0.5 h-2 rounded-[50%] bg-[#fca5a5]/50" />
        </div>

        {/* Contact Shadow on Dirt Path */}
        <div className="w-[85%] h-2.5 -mt-1 rounded-[50%] bg-stone-950/70 blur-[1px] pointer-events-none" />
      </div>

      {/* 3. BLUE PEDESTAL (Right) */}
      <div
        style={{
          left: "61%",
          top: "56%",
          width: "11%",
          height: "22%",
        }}
        className="absolute pointer-events-auto flex flex-col items-center justify-end"
      >
        {/* Translucent Glass Cylinder Aura */}
        <div className="w-full h-full rounded-2xl bg-sky-400/10 border-2 border-sky-400/30 backdrop-blur-[0.5px]" />

        {/* Blue Pedestal Disc */}
        <div
          className="
            relative w-full h-5 rounded-[50%] bg-[#3b82f6] border-2 border-[#1e3a8a]
            shadow-[0_4px_0_#1d4ed8,0_8px_14px_rgba(30,58,138,0.7)] -mt-2.5 overflow-hidden
          "
        >
          <div className="absolute inset-x-2 top-0.5 h-2 rounded-[50%] bg-[#93c5fd]/50" />
        </div>

        {/* Contact Shadow on Grass */}
        <div className="w-[85%] h-2.5 -mt-1 rounded-[50%] bg-blue-950/70 blur-[1px] pointer-events-none" />
      </div>
    </div>
  );
}
