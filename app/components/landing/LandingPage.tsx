"use client";

import React, { useState } from "react";
import Image from "next/image";
import PlayerBadge from "./PlayerBadge";
import HealthCenterButton from "./HealthCenterButton";
import LeaderboardWidget from "./LeaderboardWidget";
import StarterPedestals from "./StarterPedestals";
import ShopButton from "./ShopButton";
import PlayButton from "./PlayButton";
import BossButton from "./BossButton";
import ShopModal from "./modals/ShopModal";
import ResourcesModal from "./modals/ResourcesModal";
import PlayModal from "./modals/PlayModal";
import ProfileModal from "./modals/ProfileModal";
import { PlayerProfile, ShopItem } from "./types";
import { soundManager } from "@/app/lib/audio";

interface LandingPageProps {
  onReplayLoading?: () => void;
}

export default function LandingPage({ onReplayLoading }: LandingPageProps) {
  // Player state
  const [player, setPlayer] = useState<PlayerProfile>({
    name: "S0ham",
    title: "PALLET TOWN ROOKIE",
    level: 1,
    xp: 120,
    maxXp: 500,
    coins: 0,
    tickets: 3,
    battlesWon: 0,
    battlesTotal: 0,
    badges: ["🌱"],
  });

  // Modals state
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isHealthOpen, setIsHealthOpen] = useState(false);
  const [isPlayOpen, setIsPlayOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundManager.isMuted());

  const handleToggleMute = () => {
    const next = soundManager.toggleMute();
    setIsMuted(next);
  };

  const handleBuyItem = (item: ShopItem) => {
    if (player.coins >= item.price) {
      setPlayer((prev: PlayerProfile) => ({
        ...prev,
        coins: prev.coins - item.price,
      }));
    }
  };

  const handleHealTeam = () => {
    // Heal callback
  };

  const handleStartMatch = (mode: string) => {
    setIsPlayOpen(false);
    alert(`Battle Starting: Mode [${mode.toUpperCase()}]! Ready your starter!`);
  };

  return (
    <div className="relative flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#061009] select-none font-sans">
      {/* Ambient background glow for widescreen displays */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#14532d] via-[#052e16] to-[#022c22] pointer-events-none opacity-50" />

      {/* Main Game Screen Canvas (exact 1024x550 proportion matching reference image) */}
      <div className="relative w-full max-w-[calc(100vh*(1024/550))] aspect-[1024/550] overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.95)] bg-emerald-950">
        {/* 1. Countryside Meadow Background (matching Snorlax sleeping meadow animation) */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/meadow-landing.jpg"
            alt="Pokémon Meadow Landing Page"
            fill
            priority
            unoptimized
            className="object-cover pointer-events-none select-none [image-rendering:pixelated]"
          />
        </div>

        {/* 2. Top-Left Player Info Badge */}
        <PlayerBadge
          level={player.level}
          name={player.name}
          balance={player.coins}
          onOpenProfile={() => setIsProfileOpen(true)}
        />

        {/* 3. Top-Center HEALTH CENTER Button */}
        <HealthCenterButton
          onOpenHealthCenter={() => setIsHealthOpen(true)}
        />

        {/* 4. Top-Right LEADERBOARD Widget */}
        <LeaderboardWidget />

        {/* 5. Center Starter Pokémon Pedestals (Green Grass, Red Fire, Blue Water) */}
        <StarterPedestals />

        {/* 6. Bottom-Left SHOP Button */}
        <ShopButton
          onOpenShop={() => setIsShopOpen(true)}
        />

        {/* 7. Bottom-Center Primary PLAY Button */}
        <PlayButton onPlay={() => setIsPlayOpen(true)} />

        {/* 8. Bottom-Right BOSS Locked Button */}
        <BossButton />
      </div>

      {/* Floating Retro Dev & Loading Screen Pill in bottom corner */}
      {onReplayLoading && (
        <div className="fixed bottom-2 right-2 z-40 flex items-center gap-2 rounded-lg border border-white/20 bg-black/80 px-2.5 py-1 text-xs">
          <button
            onClick={() => {
              soundManager.playClick();
              onReplayLoading();
            }}
            className="flex items-center gap-1 text-amber-300 hover:text-amber-200 font-bold transition-colors cursor-pointer"
            title="Replay Snorlax loading screen"
          >
            <span>🔄</span>
            <span className="hidden sm:inline">Loading Screen</span>
          </button>
        </div>
      )}

      {/* Interactive Modals */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        playerCoins={player.coins}
        onBuyItem={handleBuyItem}
      />

      <ResourcesModal
        isOpen={isHealthOpen}
        onClose={() => setIsHealthOpen(false)}
        onHealTeam={handleHealTeam}
      />

      <PlayModal
        isOpen={isPlayOpen}
        onClose={() => setIsPlayOpen(false)}
        onStartMatch={handleStartMatch}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        player={player}
      />
    </div>
  );
}

