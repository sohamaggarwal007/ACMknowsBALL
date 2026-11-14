"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import PixelButton from "./pixel-button";
import Leaderboard from "./leaderboard";
import ShopModal from "./landing/modals/ShopModal";
import PlayModal from "./landing/modals/PlayModal";
import ProfileModal from "./landing/modals/ProfileModal";
import { soundManager } from "@/app/lib/audio";
import { PlayerProfile, ShopItem } from "./landing/types";

export default function LandingScreen() {
  const [inputName, setInputName] = useState("");
  const [trainerName, setTrainerName] = useState("");
  const [isStarted, setIsStarted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  // Modals state
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isPlayOpen, setIsPlayOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isBossLockedShaking, setIsBossLockedShaking] = useState(false);
  const [showBossTooltip, setShowBossTooltip] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setBalance(null); return; }
    supabase
      .from("players")
      .select("balance")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => setBalance(data?.balance ?? 0));
  }, [session]);

  useEffect(() => {
    if (session && localStorage.getItem("trainer_name")) {
      setTrainerName(localStorage.getItem("trainer_name")!);
      setIsStarted(true);
    }
  }, [session]);

  const handleLogin = async () => {
    soundManager.playClick();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  };

  const handleStart = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!session) return;
    soundManager.playBattleStart();
    const name = inputName.trim() || session.user.user_metadata?.full_name || "TRAINER";
    setTrainerName(name);
    localStorage.setItem("trainer_name", name);
    setIsStarted(true);
  };

  const handleBossClick = () => {
    soundManager.playLockRattle();
    setIsBossLockedShaking(true);
    setShowBossTooltip(true);
    setTimeout(() => setIsBossLockedShaking(false), 400);
    setTimeout(() => setShowBossTooltip(false), 2500);
  };

  const displayName = trainerName || session?.user?.user_metadata?.full_name || "S0ham";

  const playerProfileData: PlayerProfile = {
    name: displayName,
    title: "ROOKIE TRAINER",
    level: 1,
    xp: 150,
    maxXp: 500,
    coins: balance ?? 0,
    tickets: 3,
    battlesWon: 0,
    battlesTotal: 0,
    badges: ["🌱"],
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated]">

      {/* Enter Trainer Name / Login Dialog */}
      {!isStarted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm rounded-3xl border-4 border-[#2b1406] bg-[#5c3317] p-2.5 shadow-[0_10px_0_#1b0c03,0_16px_28px_rgba(0,0,0,0.8)]">
            <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#783e15] to-[#4e250b] p-6 text-center">
              <h1 className="font-press-start text-sm sm:text-base font-black tracking-wider text-[#ffe272] uppercase pixel-text-dark">
                ENTER TRAINER NAME
              </h1>
              <form onSubmit={handleStart} className="mt-5 space-y-4">
                <input
                  type="text"
                  maxLength={15}
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  placeholder="Trainer Name"
                  autoFocus
                  className="w-full rounded-xl border-3 border-[#2b1406] bg-[#fef3c7] px-4 py-2.5 text-center font-press-start text-xs sm:text-sm font-black tracking-wider text-[#3e1d08] placeholder:text-[#92400e]/50 focus:border-[#f59e0b] focus:outline-none shadow-inner"
                />
                <div className="flex flex-col gap-3 pt-1">
                  <PixelButton
                    variant="blue"
                    size="md"
                    className="w-full"
                    type="button"
                    onClick={handleLogin}
                  >
                    {session ? "LOGGED IN" : "LOGIN WITH GOOGLE"}
                  </PixelButton>

                  <PixelButton
                    variant={session ? "green" : "locked"}
                    size="md"
                    className="w-full"
                    type="submit"
                    disabled={!session}
                    soundEffect="battle"
                  >
                    START ADVENTURE
                  </PixelButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Game Interface */}
      <div className={`transition-all duration-300 ${!isStarted ? "blur-xs pointer-events-none" : ""}`}>

        {/* TOP HEADER: Player Badge (Left) & Health Center (Center) */}
        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none">

          {/* 1. Authentic Wooden / Leather Trainer ID Badge */}
          <div
            onClick={() => {
              soundManager.playClick();
              setIsProfileOpen(true);
            }}
            title="Click to view Trainer Card"
            className="
              pointer-events-auto min-w-[175px] sm:min-w-[200px] rounded-2xl border-[3.5px] border-[#221004] bg-[#4e270f]/95
              px-5 py-3 text-left shadow-[0_5px_0_#170a02,0_8px_18px_rgba(0,0,0,0.65)]
              cursor-pointer transition-transform hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_#170a02]
              flex flex-col justify-between gap-1.5
            "
          >
            <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark block">
              LV. 1
            </span>
            <span className="font-press-start text-sm sm:text-base font-black text-[#ffe272] pixel-text-dark block tracking-wide">
              {displayName}
            </span>
            <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark block">
              BAL: <span className="text-[#ffe272]">
                {balance === null ? "$0" : `$${balance.toLocaleString()}`}
              </span>
            </span>
          </div>

          {/* 2. Top-Center Pixel Green HEALTH CENTER Button */}
          <Link
            href="/health-center"
            className="pointer-events-auto absolute left-1/2 -translate-x-1/2"
          >
            <PixelButton variant="green" size="md" soundEffect="heal">
              HEALTH CENTER
            </PixelButton>
          </Link>
        </header>

        {/* 3. Top-Right Retro Pixel LEADERBOARD Widget */}
        <Leaderboard />

        {/* 4. CENTER: THREE 2D STARTER PEDESTALS (Empty platforms ready for Pokémon sprites) */}
        <section className="absolute bottom-44 sm:bottom-48 md:bottom-52 left-0 right-0 flex items-end justify-center gap-6 sm:gap-14 md:gap-24 pointer-events-none select-none">

          {/* GREEN PEDESTAL (Left) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              {/* Glass Cylinder Aura */}
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-emerald-400/40 bg-emerald-400/10 backdrop-blur-[0.5px]" />
              {/* Green Platform Disc */}
              <div className="-mt-3.5 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#14532d] bg-[#22c55e] shadow-[0_6px_0_#15803d,0_8px_14px_rgba(20,83,45,0.6)] relative overflow-hidden">
                <div className="absolute inset-x-3 top-0.5 h-2 rounded-[50%] bg-[#86efac]/50" />
              </div>
            </div>
            {/* Contact Shadow */}
            <div className="animate-shadow-scale mt-1.5 h-3 w-28 sm:w-36 rounded-[50%] bg-emerald-950/70 blur-[1px]" />
          </div>

          {/* RED PEDESTAL (Center) */}
          <div className="flex flex-col items-center -translate-y-4">
            <div className="animate-float-delayed flex flex-col items-center">
              {/* Glass Cylinder Aura */}
              <div className="h-28 w-32 sm:h-36 sm:w-44 rounded-2xl border-2 border-rose-400/40 bg-rose-500/10 backdrop-blur-[0.5px]" />
              {/* Red Platform Disc */}
              <div className="-mt-4 h-8 w-36 sm:w-48 rounded-[50%] border-2 border-[#7f1d1d] bg-[#ef4444] shadow-[0_7px_0_#b91c1c,0_10px_16px_rgba(127,29,29,0.7)] relative overflow-hidden">
                <div className="absolute inset-x-3 top-0.5 h-2.5 rounded-[50%] bg-[#fca5a5]/50" />
              </div>
            </div>
            {/* Contact Shadow */}
            <div className="animate-shadow-scale mt-2 h-3.5 w-32 sm:w-44 rounded-[50%] bg-stone-950/70 blur-[1px]" />
          </div>

          {/* BLUE PEDESTAL (Right) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              {/* Glass Cylinder Aura */}
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-sky-400/40 bg-sky-400/10 backdrop-blur-[0.5px]" />
              {/* Blue Platform Disc */}
              <div className="-mt-3.5 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#1e3a8a] bg-[#3b82f6] shadow-[0_6px_0_#1d4ed8,0_8px_14px_rgba(30,58,138,0.6)] relative overflow-hidden">
                <div className="absolute inset-x-3 top-0.5 h-2 rounded-[50%] bg-[#93c5fd]/50" />
              </div>
            </div>
            {/* Contact Shadow */}
            <div className="animate-shadow-scale mt-1.5 h-3 w-28 sm:w-36 rounded-[50%] bg-blue-950/70 blur-[1px]" />
          </div>

        </section>

        {/* 5. FOOTER: SHOP (Orange), PLAY (Magenta), BOSS (Slate Locked) */}
        <footer className="fixed bottom-4 left-0 right-0 z-30 flex items-center justify-between px-6 sm:px-12 md:px-16">

          {/* Left: SHOP Button (Clean without the circular 'N' icon) */}
          <PixelButton
            variant="yellow"
            size="lg"
            soundEffect="coin"
            onClick={() => setIsShopOpen(true)}
          >
            SHOP
          </PixelButton>

          {/* Center: PLAY Button */}
          <PixelButton
            variant="magenta"
            size="xl"
            soundEffect="battle"
            onClick={() => setIsPlayOpen(true)}
          >
            PLAY
          </PixelButton>

          {/* Right: BOSS Button (Locked state with rumble & tooltip) */}
          <div className="relative">
            <div className={isBossLockedShaking ? "animate-shake" : ""}>
              <PixelButton
                variant="locked"
                size="lg"
                soundEffect="lock"
                onClick={handleBossClick}
              >
                BOSS
              </PixelButton>
            </div>

            {showBossTooltip && (
              <div className="absolute -top-12 right-0 z-50 flex items-center gap-1 rounded-lg border-2 border-red-500 bg-black/95 px-3 py-1 text-[10px] font-press-start font-black text-red-200 shadow-xl animate-bounce whitespace-nowrap">
                <span>🔒 REACH LV. 10 TO UNLOCK!</span>
              </div>
            )}
          </div>

        </footer>

      </div>

      {/* Interactive Modals */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        playerCoins={balance ?? 0}
        onBuyItem={(item: ShopItem) => {
          setBalance((prev) => (prev !== null && prev >= item.price ? prev - item.price : prev));
        }}
      />

      <PlayModal
        isOpen={isPlayOpen}
        onClose={() => setIsPlayOpen(false)}
        onStartMatch={(mode: string) => {
          setIsPlayOpen(false);
          alert(`Battle Starting: Mode [${mode.toUpperCase()}]!`);
        }}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        player={playerProfileData}
      />
    </main>
  );
}
