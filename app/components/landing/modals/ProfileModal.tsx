"use client";

import React from "react";
import { PlayerProfile } from "../types";
import { soundManager } from "@/app/lib/audio";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerProfile;
}

export default function ProfileModal({
  isOpen,
  onClose,
  player,
}: ProfileModalProps) {
  if (!isOpen) return null;

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="relative w-full max-w-md rounded-3xl border-4 border-[#2b1406] bg-[#5c3317] p-2.5 shadow-[0_10px_0_#1b0c03,0_16px_30px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#783e15] to-[#4e250b] p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#2b1406]/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🪪</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe272] pixel-text-dark">
                  TRAINER CARD
                </h2>
                <p className="text-[10px] text-[#fef3c7]/70 font-mono">Official League ID</p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md"
            >
              ✕
            </button>
          </div>

          {/* Profile Card Main Info */}
          <div className="mt-4 flex items-center gap-3 rounded-xl border-2 border-[#2b1406] bg-black/40 p-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#2b1406] text-3xl border border-amber-500/40 shrink-0">
              🧢
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-press-start text-xs font-black text-[#ffe272] pixel-text-dark">
                  {player.name}
                </h3>
                <span className="rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[8px] font-press-start font-black text-amber-300">
                  LV.{player.level}
                </span>
              </div>

              <p className="text-[10px] text-[#fef3c7]/80 mt-1 font-mono">
                {player.title}
              </p>

              {/* XP Bar */}
              <div className="mt-2 w-full">
                <div className="flex justify-between text-[9px] text-[#fef3c7]/70 font-mono mb-0.5">
                  <span>EXP Progress</span>
                  <span>{player.xp} / {player.maxXp}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-black/60 overflow-hidden border border-[#2b1406]">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                    style={{ width: `${(player.xp / player.maxXp) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs font-mono">
            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2.5">
              <span className="text-base">🪙</span>
              <p className="text-[10px] text-[#fef3c7]/70 font-press-start mt-0.5">POKÉCOINS</p>
              <p className="text-xs font-black text-amber-300 mt-0.5 font-mono">
                ${player.coins.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2.5">
              <span className="text-base">🎟️</span>
              <p className="text-[10px] text-[#fef3c7]/70 font-press-start mt-0.5">PASSES</p>
              <p className="text-xs font-black text-cyan-300 mt-0.5 font-mono">
                {player.tickets}
              </p>
            </div>

            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2.5">
              <span className="text-base">⚔️</span>
              <p className="text-[10px] text-[#fef3c7]/70 font-press-start mt-0.5">WIN RATE</p>
              <p className="text-xs font-black text-emerald-400 mt-0.5 font-mono">
                100% (0/0)
              </p>
            </div>

            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2.5">
              <span className="text-base">🏅</span>
              <p className="text-[10px] text-[#fef3c7]/70 font-press-start mt-0.5">BADGES</p>
              <p className="text-xs font-black text-amber-400 mt-0.5 font-mono">
                {player.badges.length} / 8
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

