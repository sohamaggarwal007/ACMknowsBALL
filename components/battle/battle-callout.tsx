"use client";

import React from "react";

interface BattleCalloutProps {
  activeMoveName: string | null;
}

export function BattleCallout({ activeMoveName }: BattleCalloutProps) {
  if (!activeMoveName) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center select-none">
      <div className="bg-black/85 px-8 py-3 border-[4px] border-[#ffe272] shadow-[0_8px_0_#000] text-2xl font-black text-[#ffe272] tracking-widest uppercase animate-bounce">
        {activeMoveName}!
      </div>
    </div>
  );
}
