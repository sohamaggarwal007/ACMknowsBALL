"use client";

import React from "react";
import Image from "next/image";
import { soundManager } from "@/app/lib/audio";
import {
  TrainerProfile,
  getTrainerAvatarUrl,
  getPokemonSpriteUrl,
} from "@/lib/gameState";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TrainerProfile | null;
}

export default function ProfileModal({
  isOpen,
  onClose,
  profile,
}: ProfileModalProps) {
  if (!isOpen || !profile) return null;

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  const trainerLevel = 1 + Math.floor(profile.wins / 3);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn select-none">
      <div className="relative w-full max-w-md rounded-3xl border-4 border-[#2b1406] bg-[#5c3317] p-2.5 shadow-[0_10px_0_#1b0c03,0_16px_30px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#783e15] to-[#4e250b] p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#2b1406]/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🪪</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe272] pixel-text-dark uppercase">
                  TRAINER PASSPORT
                </h2>
                <p className="text-[10px] text-[#fef3c7]/70 font-mono">Official Pokémon League License</p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Profile Card Main Info */}
          <div className="mt-4 flex items-center gap-3.5 rounded-2xl border-2 border-[#2b1406] bg-black/40 p-3.5">
            <div className="relative h-16 w-16 overflow-hidden rounded-xl border-2 border-amber-400 bg-white/20 shrink-0">
              <Image
                src={getTrainerAvatarUrl(profile.avatar)}
                alt={profile.name}
                width={64}
                height={64}
                className="object-cover object-top scale-125"
                unoptimized
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] pixel-text-dark truncate">
                  {profile.name}
                </h3>
                <span className="rounded bg-amber-500/20 border border-amber-400/50 px-2 py-0.5 text-[8px] font-press-start font-black text-amber-300">
                  LV.{trainerLevel}
                </span>
              </div>

              <p className="text-[10px] text-amber-200/80 mt-1 font-mono uppercase">
                {profile.wins > 25 ? "POKÉMON MASTER" : profile.wins > 10 ? "ACE TRAINER" : "ROOKIE TRAINER"}
              </p>

              <div className="mt-2 text-[10px] font-mono text-emerald-300">
                Wallet Balance: <span className="font-bold text-[#ffe272]">${profile.balance} COINS</span>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2">
              <div className="text-base">🏆</div>
              <p className="text-[8px] text-[#fef3c7]/70 font-press-start mt-0.5">WINS</p>
              <p className="text-sm font-black text-amber-300 font-mono">{profile.wins}</p>
            </div>

            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2">
              <div className="text-base">🐾</div>
              <p className="text-[8px] text-[#fef3c7]/70 font-press-start mt-0.5">TEAM</p>
              <p className="text-sm font-black text-cyan-300 font-mono">{profile.party.length} / 3</p>
            </div>

            <div className="rounded-xl border border-[#2b1406] bg-black/35 p-2">
              <div className="text-base">📦</div>
              <p className="text-[8px] text-[#fef3c7]/70 font-press-start mt-0.5">BOX</p>
              <p className="text-sm font-black text-purple-300 font-mono">{profile.storage.length}</p>
            </div>
          </div>

          {/* Party Pokemon Preview */}
          <div className="mt-3 rounded-2xl border-2 border-[#2b1406] bg-black/40 p-3">
            <div className="font-press-start text-[9px] text-[#fef3c7]/80 mb-2">
              ACTIVE PARTY:
            </div>
            <div className="grid grid-cols-3 gap-2">
              {profile.party.map((pk) => (
                <div
                  key={pk.instanceId}
                  className="rounded-xl border border-[#8b4513] bg-[#2b1406]/60 p-2 flex flex-col items-center text-center"
                >
                  <div className="relative h-12 w-12">
                    <Image
                      src={getPokemonSpriteUrl(pk.speciesId)}
                      alt={pk.name}
                      width={48}
                      height={48}
                      className="object-contain [image-rendering:pixelated]"
                      unoptimized
                    />
                  </div>
                  <div className="font-press-start text-[8px] text-amber-200 mt-1 truncate w-full">
                    {pk.name}
                  </div>
                  <div className="font-mono text-[8px] text-zinc-300">
                    Lv.{pk.level}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
