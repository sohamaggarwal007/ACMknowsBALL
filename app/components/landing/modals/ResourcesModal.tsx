"use client";

import React, { useState } from "react";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";

interface ResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHealTeam: () => void;
}

export default function ResourcesModal({
  isOpen,
  onClose,
  onHealTeam,
}: ResourcesModalProps) {
  const [healing, setHealing] = useState(false);
  const [healed, setHealed] = useState(false);

  if (!isOpen) return null;

  const handleHeal = () => {
    soundManager.playHealChime();
    setHealing(true);
    setTimeout(() => {
      setHealing(false);
      setHealed(true);
      onHealTeam();
    }, 1500);
  };

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl border-4 border-[#092911] bg-[#14532d] p-2.5 shadow-[0_10px_0_#051c0b,0_16px_30px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#16a34a] bg-gradient-to-b from-[#15803d] to-[#0d3b1b] p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-emerald-950/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🏥</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#dcfce7] pixel-text-dark">
                  HEALTH CENTER
                </h2>
                <p className="text-[10px] text-emerald-200/70 font-mono">Rest & Recovery Terminal</p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md"
            >
              ✕
            </button>
          </div>

          {/* Healing Action */}
          <div className="mt-4 rounded-xl border-2 border-[#092911] bg-black/40 p-4 text-center">
            <div className="text-3xl mb-2">
              {healing ? "✨💖✨" : healed ? "💚" : "🏥"}
            </div>
            <h3 className="font-press-start text-xs font-black text-[#dcfce7] pixel-text-dark">
              {healing
                ? "HEALING POKÉMON..."
                : healed
                ? "PARTY FULLY RESTORED!"
                : "NURSE JOY'S TERMINAL"}
            </h3>
            <p className="mt-1 text-[10px] text-emerald-200/70 font-mono">
              Restore full HP & PP to all Pokémon in your party.
            </p>

            <div className="mt-4 flex justify-center">
              <PixelButton
                variant="green"
                size="md"
                disabled={healing}
                onClick={handleHeal}
                soundEffect="heal"
              >
                {healing ? "TREATING..." : "REST & HEAL"}
              </PixelButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

