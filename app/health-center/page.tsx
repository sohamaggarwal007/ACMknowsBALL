"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import PixelButton from "../components/pixel-button";
import { soundManager } from "@/app/lib/audio";
import {
  loadGameState,
  TrainerProfile,
  healPokemon,
  healAllPokemon,
  calculateHealCost,
  getPokemonSpriteUrl,
  getTrainerAvatarUrl,
} from "@/lib/gameState";

export default function HealthCenter() {
  const [profile, setProfile] = useState<TrainerProfile | null>(null);
  const [healingId, setHealingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadGameState();
    setProfile(loaded);
  }, []);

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
      setProfile(result.newState);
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
      setProfile(result.newState);
      showToast(result.message);
    } else {
      soundManager.playLockRattle();
      showToast(result.message);
    }
  };

  // Calculate totals
  const totalMissingHp = profile?.party.reduce((acc, p) => acc + Math.max(0, p.maxHp - p.currentHp), 0) ?? 0;
  const totalHealCost = profile?.party.reduce((acc, p) => acc + calculateHealCost(p.currentHp, p.maxHp), 0) ?? 0;
  const canAffordAll = profile ? profile.balance >= totalHealCost : false;
  const anyInjured = totalMissingHp > 0;

  return (
    <main className="min-h-screen w-full bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated] flex flex-col items-center justify-center p-3 sm:p-6 select-none relative overflow-y-auto">
      {/* Background Dim */}
      <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px] pointer-events-none" />

      {/* Main Health Center Box */}
      <div className="relative z-10 w-full max-w-2xl rounded-3xl border-4 border-[#2b1406] bg-[#5c3317] p-2.5 shadow-[0_10px_0_#1b0c03,0_16px_32px_rgba(0,0,0,0.85)] my-auto">
        <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#783e15] to-[#4e250b] p-4 sm:p-6 text-white">
          
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b-2 border-[#3e1d08] pb-4">
            <div className="flex items-center gap-3">
              {/* Red Cross Symbol */}
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#166534] bg-[#22c55e] shadow-[0_4px_0_#15803d]">
                <span className="text-2xl font-black text-white">➕</span>
              </div>
              <div>
                <h1 className="font-press-start text-sm sm:text-base font-black tracking-wider text-[#ffe272] uppercase pixel-text-dark">
                  POKÉMON HEALTH CENTER
                </h1>
                <p className="font-mono text-xs text-[#fed7aa] mt-0.5">
                  Nurse Joy Medical Unit • Standard Service ($1 per 2 HP)
                </p>
              </div>
            </div>

            {/* Trainer Stats Pill */}
            {profile && (
              <div className="flex items-center gap-2 rounded-xl border-2 border-[#3e1d08] bg-[#311604]/90 px-3 py-1.5 shadow-inner">
                <div className="relative h-7 w-7 overflow-hidden rounded-full border border-amber-400 bg-white/20">
                  <Image
                    src={getTrainerAvatarUrl(profile.avatar)}
                    alt={profile.name}
                    width={28}
                    height={28}
                    className="object-cover object-top scale-125"
                    unoptimized
                  />
                </div>
                <div className="text-left font-press-start text-[9px]">
                  <div className="text-amber-200">{profile.name}</div>
                  <div className="text-emerald-400 font-bold">${profile.balance} COINS</div>
                </div>
              </div>
            )}
          </div>

          {/* Toast Alert */}
          {toastMessage && (
            <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-950/90 px-4 py-2 text-center font-press-start text-[10px] text-amber-200 shadow-md animate-bounce">
              {toastMessage}
            </div>
          )}

          {/* Healing Animation Aura */}
          {healingId && (
            <div className="my-2 text-center font-press-start text-[10px] text-emerald-300 animate-pulse bg-emerald-950/70 border border-emerald-500 rounded-lg py-1">
              ✨ HEALING FREQUENCIES RESTORING HP... ✨
            </div>
          )}

          {/* Pokemon Party List */}
          <div className="mt-4 space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {!profile || profile.party.length === 0 ? (
              <div className="py-8 text-center font-press-start text-xs text-[#fed7aa]">
                No Pokémon found in your party! Start your adventure on the main arena first.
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
                    className={`rounded-2xl border-2 border-[#3e1d08] bg-[#3a1b07]/90 p-3 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3 transition-all ${
                      isCurrentlyHealing ? "ring-2 ring-emerald-400 bg-emerald-950/50" : ""
                    }`}
                  >
                    {/* Left: Sprite & Info */}
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="relative h-14 w-14 shrink-0 rounded-xl border border-black/30 bg-[#241003]/80 flex items-center justify-center overflow-hidden">
                        <Image
                          src={getPokemonSpriteUrl(pk.speciesId)}
                          alt={pk.name}
                          width={56}
                          height={56}
                          className={`object-contain [image-rendering:pixelated] ${
                            isCurrentlyHealing ? "animate-bounce" : ""
                          }`}
                          unoptimized
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-press-start text-xs font-black text-amber-200 truncate">
                            {pk.name}
                          </span>
                          <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                            Lv.{pk.level}
                          </span>
                        </div>

                        {/* Types */}
                        <div className="mt-1 flex gap-1">
                          {pk.types.map((t) => (
                            <span
                              key={t}
                              className="rounded px-1.5 py-0.2 font-press-start text-[8px] bg-black/50 text-[#fffde8] uppercase"
                            >
                              {t}
                            </span>
                          ))}
                        </div>

                        {/* HP Bar */}
                        <div className="mt-2 w-48 sm:w-56">
                          <div className="flex justify-between font-mono text-[10px] text-[#fed7aa] mb-0.5">
                            <span>HP</span>
                            <span className="font-bold">
                              {pk.currentHp} / {pk.maxHp}
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full border border-black/50 bg-[#1e0e04] overflow-hidden">
                            <div
                              style={{ width: `${hpPercent}%` }}
                              className={`h-full transition-all duration-500 rounded-full ${
                                hpPercent > 50
                                  ? "bg-emerald-500"
                                  : hpPercent > 20
                                  ? "bg-amber-500"
                                  : "bg-red-500 animate-pulse"
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Individual Heal Button */}
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      {isFull ? (
                        <div className="rounded-xl border border-emerald-600 bg-emerald-950/80 px-3 py-1.5 text-center font-press-start text-[9px] text-emerald-300">
                          ✓ MAX HP
                        </div>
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

          {/* Action Footer: Heal All or Return to Arena */}
          <div className="mt-5 border-t-2 border-[#3e1d08] pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link href="/" className="w-full sm:w-auto">
              <PixelButton variant="yellow" size="md" className="w-full sm:w-auto">
                ← BACK TO ARENA
              </PixelButton>
            </Link>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <PixelButton
                variant={anyInjured && canAffordAll ? "green" : "locked"}
                size="md"
                disabled={!anyInjured || !canAffordAll}
                onClick={handleHealAll}
                soundEffect="heal"
                className="w-full sm:w-auto"
              >
                {!anyInjured
                  ? "ALL POKÉMON HEALTHY"
                  : !canAffordAll
                  ? `NEED $${totalHealCost} TO HEAL ALL`
                  : `HEAL ALL POKÉMON ($${totalHealCost})`}
              </PixelButton>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
