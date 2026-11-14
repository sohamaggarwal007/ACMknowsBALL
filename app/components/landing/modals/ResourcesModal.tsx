"use client";

import React, { useState } from "react";
import Image from "next/image";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";
import {
  TrainerProfile,
  healPokemon,
  healAllPokemon,
  calculateHealCost,
  getPokemonSpriteUrl,
} from "@/lib/gameState";

interface ResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TrainerProfile | null;
  onUpdateProfile: (newProfile: TrainerProfile) => void;
}

export default function ResourcesModal({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
}: ResourcesModalProps) {
  const [healingId, setHealingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleHealSingle = (instanceId: string) => {
    if (!profile) return;
    const result = healPokemon(profile, instanceId);
    if (result.healed) {
      soundManager.playHealChime();
      setHealingId(instanceId);
      setTimeout(() => setHealingId(null), 1200);
      onUpdateProfile(result.newState);
      showToast(result.message);
    } else {
      soundManager.playLockRattle();
      showToast(result.message);
    }
  };

  const handleHealAll = () => {
    if (!profile) return;
    const result = healAllPokemon(profile);
    if (result.healed) {
      soundManager.playHealChime();
      setHealingId("all");
      setTimeout(() => setHealingId(null), 1500);
      onUpdateProfile(result.newState);
      showToast(result.message);
    } else {
      soundManager.playLockRattle();
      showToast(result.message);
    }
  };

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  const totalMissingHp = profile?.party.reduce((acc, p) => acc + Math.max(0, p.maxHp - p.currentHp), 0) ?? 0;
  const totalHealCost = profile?.party.reduce((acc, p) => acc + calculateHealCost(p.currentHp, p.maxHp), 0) ?? 0;
  const canAffordAll = profile ? profile.balance >= totalHealCost : false;
  const anyInjured = totalMissingHp > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn select-none">
      <div className="relative w-full max-w-xl rounded-3xl border-4 border-[#092911] bg-[#14532d] p-2.5 shadow-[0_10px_0_#051c0b,0_16px_30px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#16a34a] bg-gradient-to-b from-[#15803d] to-[#0d3b1b] p-4 sm:p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-emerald-950/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🏥</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#dcfce7] pixel-text-dark">
                  POKÉMON HEALTH CENTER
                </h2>
                <p className="text-[10px] text-emerald-200/70 font-mono">
                  Nurse Joy Medical Service • Balance: ${profile?.balance ?? 0}
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Toast Alert */}
          {toastMessage && (
            <div className="mt-2.5 rounded-xl border border-emerald-300 bg-emerald-950 px-3 py-1 text-center font-press-start text-[9px] text-emerald-200 shadow animate-bounce">
              {toastMessage}
            </div>
          )}

          {/* Pokemon Party List */}
          <div className="mt-3.5 space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {!profile || profile.party.length === 0 ? (
              <div className="py-6 text-center font-press-start text-xs text-emerald-200">
                No Pokémon found in your party!
              </div>
            ) : (
              profile.party.map((pk) => {
                const cost = calculateHealCost(pk.currentHp, pk.maxHp);
                const isFull = pk.currentHp >= pk.maxHp;
                const hpPercent = Math.max(0, Math.min(100, Math.round((pk.currentHp / pk.maxHp) * 100)));
                const isCurrentlyHealing = healingId === pk.instanceId || healingId === "all";

                return (
                  <div
                    key={pk.instanceId}
                    className={`rounded-xl border border-emerald-900 bg-emerald-950/60 p-2.5 flex items-center justify-between gap-2.5 transition-all ${
                      isCurrentlyHealing ? "ring-2 ring-emerald-300 bg-emerald-900/80" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="relative h-12 w-12 shrink-0 rounded-lg bg-black/40 flex items-center justify-center overflow-hidden border border-emerald-800">
                        <Image
                          src={getPokemonSpriteUrl(pk.speciesId)}
                          alt={pk.name}
                          width={48}
                          height={48}
                          className="object-contain [image-rendering:pixelated]"
                          unoptimized
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-press-start text-[11px] font-black text-amber-200">
                            {pk.name}
                          </span>
                          <span className="font-mono text-[10px] text-zinc-300">
                            Lv.{pk.level}
                          </span>
                        </div>

                        {/* HP Bar */}
                        <div className="mt-1.5 w-36 sm:w-44">
                          <div className="flex justify-between font-mono text-[9px] text-emerald-200 mb-0.5">
                            <span>HP</span>
                            <span>{pk.currentHp} / {pk.maxHp}</span>
                          </div>
                          <div className="h-2 w-full rounded-full border border-black/50 bg-black/60 overflow-hidden">
                            <div
                              style={{ width: `${hpPercent}%` }}
                              className={`h-full transition-all duration-300 rounded-full ${
                                hpPercent > 50
                                  ? "bg-emerald-400"
                                  : hpPercent > 20
                                  ? "bg-amber-400"
                                  : "bg-red-500 animate-pulse"
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      {isFull ? (
                        <span className="font-press-start text-[8px] text-emerald-300 bg-emerald-900/60 px-2.5 py-1 rounded-md border border-emerald-700">
                          MAX HP
                        </span>
                      ) : (
                        <PixelButton
                          variant="green"
                          size="sm"
                          soundEffect="heal"
                          disabled={profile.balance < cost}
                          onClick={() => handleHealSingle(pk.instanceId)}
                        >
                          HEAL (${cost})
                        </PixelButton>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Controls */}
          <div className="mt-4 border-t border-emerald-900/80 pt-3 flex items-center justify-between gap-3">
            <PixelButton variant="yellow" size="sm" onClick={handleClose}>
              CLOSE
            </PixelButton>

            <PixelButton
              variant={anyInjured && canAffordAll ? "green" : "locked"}
              size="sm"
              disabled={!anyInjured || !canAffordAll}
              onClick={handleHealAll}
              soundEffect="heal"
            >
              {!anyInjured
                ? "ALL HEALTHY"
                : !canAffordAll
                ? `NEED $${totalHealCost}`
                : `HEAL ALL ($${totalHealCost})`}
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
