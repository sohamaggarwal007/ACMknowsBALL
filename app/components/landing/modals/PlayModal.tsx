"use client";

import React, { useState } from "react";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";

interface PlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMatch: (mode: string) => void;
}

export default function PlayModal({
  isOpen,
  onClose,
  onStartMatch,
}: PlayModalProps) {
  const [selectedMode, setSelectedMode] = useState<string>("ranked");
  const [isSearching, setIsSearching] = useState(false);

  if (!isOpen) return null;

  const handleStart = () => {
    soundManager.playBattleStart();
    setIsSearching(true);
    setTimeout(() => {
      setIsSearching(false);
      onStartMatch(selectedMode);
    }, 1800);
  };

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  const modes = [
    {
      id: "ranked",
      title: "RANKED ARENA",
      desc: "Competitive 1v1 battle ladder with seasonal tier rewards.",
      badge: "SEASON 1",
      badgeColor: "bg-[#f59e0b]",
      icon: "🏆",
    },
    {
      id: "casual",
      title: "CASUAL DUEL",
      desc: "Friendly instant matchmaking. Test your battle party.",
      badge: "QUICK PLAY",
      badgeColor: "bg-[#0ea5e9]",
      icon: "⚡",
    },
    {
      id: "tower",
      title: "BATTLE TOWER",
      desc: "50 floors of AI champions. Earn rare evolution candy.",
      badge: "SOLO",
      badgeColor: "bg-[#a855f7]",
      icon: "🗼",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl border-4 border-[#2b0313] bg-[#700f37] p-2.5 shadow-[0_10px_0_#1c020c,0_16px_30px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#be123c] bg-gradient-to-b from-[#881337] to-[#4c0519] p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-rose-950/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">⚔️</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe4e6] pixel-text-dark">
                  BATTLE ARENA
                </h2>
                <p className="text-[10px] text-rose-200/70 font-mono">Select Battle Mode</p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md"
            >
              ✕
            </button>
          </div>

          {/* Mode Selection */}
          <div className="mt-4 space-y-2.5">
            {modes.map((mode) => {
              const isSelected = selectedMode === mode.id;

              return (
                <div
                  key={mode.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedMode(mode.id);
                  }}
                  className={`
                    relative flex cursor-pointer items-center justify-between rounded-xl border-2 p-3 transition-all
                    ${
                      isSelected
                        ? "border-[#f43f5e] bg-rose-950/80 shadow-[0_0_12px_rgba(244,63,94,0.4)]"
                        : "border-[#4c0519] bg-black/40 hover:bg-black/60"
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black/60 text-xl border border-rose-800/40 shrink-0">
                      {mode.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-press-start text-[10px] font-black text-[#ffe4e6] pixel-text-dark">
                          {mode.title}
                        </h3>
                        <span className={`rounded px-1.5 py-0.2 text-[8px] font-press-start font-black text-black ${mode.badgeColor}`}>
                          {mode.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-rose-200/70 line-clamp-1 mt-0.5 font-mono">
                        {mode.desc}
                      </p>
                    </div>
                  </div>

                  <div className="ml-2 flex items-center justify-center">
                    <div
                      className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected
                          ? "border-[#f43f5e] bg-[#f43f5e]"
                          : "border-rose-800 bg-transparent"
                      }`}
                    >
                      {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Button */}
          <div className="mt-5 flex flex-col items-center">
            <PixelButton
              variant="magenta"
              size="lg"
              className="w-full"
              onClick={handleStart}
              disabled={isSearching}
            >
              {isSearching ? "CONNECTING..." : "ENTER BATTLE ▶"}
            </PixelButton>

            <p className="mt-2 text-[9px] text-rose-300/60 font-mono">
              Matchmaking powered by ACM Knows Ball
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

