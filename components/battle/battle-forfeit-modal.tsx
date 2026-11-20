"use client";

import React from "react";

interface BattleForfeitModalProps {
  isOpen: boolean;
  coinBet: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function BattleForfeitModal({
  isOpen,
  coinBet,
  onConfirm,
  onCancel,
}: BattleForfeitModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-sm rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-3 shadow-[0_8px_0_#2b1203,0_20px_35px_rgba(0,0,0,0.8)]">
        {/* Ribbon Header Badge */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-fit">
          <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-5 py-1 shadow-[0_3px_0_#991b1b]">
            <span className="text-xs font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#7f1d1d]">
              SURRENDER?
            </span>
          </div>
        </div>

        {/* Modal Inner Content */}
        <div className="rounded-2xl border-2 border-[#8b4513] bg-linear-to-b from-[#8f4e20] to-[#6a3411] p-5 text-center pt-6 space-y-4">
          <span className="text-sm font-black text-red-400 uppercase tracking-widest block">FORFEIT</span>
          <div>
            <h2 className="text-lg font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[2px_2px_0_#3e1d08]">
              FORFEIT BATTLE?
            </h2>
            <p className="mt-2 text-xs font-bold text-[#fef3c7]/85 leading-relaxed">
              If you forfeit now, your opponent will immediately claim victory and win the pot of{" "}
              <span className="text-[#ffe272] font-black">{coinBet * 2} Coins</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-1/2 px-4 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
            >
              KEEP FIGHTING
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="w-full sm:w-1/2 px-4 py-2.5 bg-[#ef4444] hover:bg-[#dc2626] text-white font-black text-xs uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
            >
              FORFEIT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
