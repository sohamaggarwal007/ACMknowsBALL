"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import PixelButton from "./pixel-button";
import Leaderboard from "./leaderboard";
import ShopModal from "./landing/modals/ShopModal";
import PlayModal from "./landing/modals/PlayModal";
import ProfileModal from "./landing/modals/ProfileModal";
import ResourcesModal from "./landing/modals/ResourcesModal";
import { soundManager } from "@/app/lib/audio";
import {
  TrainerProfile,
  loadGameState,
  saveGameState,
  initNewTrainer,
  getLeaderboard,
  TRAINER_AVATARS,
  STARTER_CHOICES,
  getPokemonSpriteUrl,
  getTrainerAvatarUrl,
} from "@/lib/gameState";

export default function LandingScreen() {
  const [profile, setProfile] = useState<TrainerProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isStarted, setIsStarted] = useState(false);

  // Onboarding setup state
  const [inputName, setInputName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("red");
  const [selectedStarterId, setSelectedStarterId] = useState(4); // Default Charmander

  // Modals state
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isPlayOpen, setIsPlayOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHealthOpen, setIsHealthOpen] = useState(false);
  const [isBossLockedShaking, setIsBossLockedShaking] = useState(false);
  const [showBossTooltip, setShowBossTooltip] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  // Load existing profile from storage
  useEffect(() => {
    const existing = loadGameState();
    if (existing) {
      setProfile(existing);
      setInputName(existing.name);
      setSelectedAvatar(existing.avatar);
      setIsStarted(true);
    }
  }, []);

  // Sync Supabase balance if logged in and profile exists
  useEffect(() => {
    if (!session || !profile) return;
    supabase
      .from("players")
      .select("balance")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => {
        if (data?.balance !== undefined && data.balance !== null && data.balance !== profile.balance) {
          const updated = { ...profile, balance: data.balance };
          setProfile(updated);
          saveGameState(updated);
        }
      });
  }, [session, profile]);

  const handleLogin = async () => {
    soundManager.playClick();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  };

  const handleStartAdventure = (e?: React.FormEvent) => {
    e?.preventDefault();
    soundManager.playBattleStart();
    const finalName = inputName.trim() || session?.user?.user_metadata?.full_name || "S0ham";
    const newProfile = initNewTrainer(finalName, selectedAvatar, selectedStarterId);
    setProfile(newProfile);
    setIsStarted(true);
  };

  const handleBossClick = () => {
    soundManager.playLockRattle();
    setIsBossLockedShaking(true);
    setShowBossTooltip(true);
    setTimeout(() => setIsBossLockedShaking(false), 400);
    setTimeout(() => setShowBossTooltip(false), 2500);
  };

  const handleUpdateProfile = (newProfile: TrainerProfile) => {
    setProfile(newProfile);
    saveGameState(newProfile);
  };

  // Derive display values
  const displayName = profile?.name || inputName || session?.user?.user_metadata?.full_name || "S0ham";
  const displayCoins = profile?.balance ?? 500;
  const trainerLevel = profile ? 1 + Math.floor(profile.wins / 3) : 1;
  const leaderboardRecords = getLeaderboard(profile);

  // Pokemon assigned to pedestals
  // If player has 1 pokemon, place on center (pedestal 2)
  // If player has 2 pokemon, place on pedestal 1 and 2
  // If player has 3 pokemon, place on pedestal 1, 2, 3
  const party = profile?.party || [];
  const pkLeft = party.length >= 2 ? party[0] : null;
  const pkCenter = party.length === 1 ? party[0] : party.length >= 2 ? party[1] : null;
  const pkRight = party.length >= 3 ? party[2] : null;

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated]">

      {/* LOGIN & ONBOARDING DIALOG */}
      {!isStarted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl border-4 border-[#2b1406] bg-[#5c3317] p-2.5 shadow-[0_10px_0_#1b0c03,0_16px_32px_rgba(0,0,0,0.85)] my-auto">
            <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#783e15] to-[#4e250b] p-4 sm:p-6 text-center text-white">
              
              <h1 className="font-press-start text-xs sm:text-sm font-black tracking-wider text-[#ffe272] uppercase pixel-text-dark">
                TRAINER REGISTRATION
              </h1>
              <p className="font-mono text-xs text-[#fed7aa] mt-1">
                Choose your Avatar & Starter Pokémon to begin!
              </p>

              <form onSubmit={handleStartAdventure} className="mt-4 space-y-4">
                
                {/* 1. Trainer Name Input */}
                <div className="text-left">
                  <label className="font-press-start text-[9px] text-[#ffe272] block mb-1">
                    1. TRAINER NAME
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder="Enter Trainer Name (e.g. S0ham)"
                    className="w-full rounded-xl border-3 border-[#2b1406] bg-[#fef3c7] px-3.5 py-2 font-press-start text-xs font-black tracking-wider text-[#3e1d08] placeholder:text-[#92400e]/50 focus:border-[#f59e0b] focus:outline-none shadow-inner"
                  />
                </div>

                {/* 2. Choose Trainer Avatar */}
                <div className="text-left">
                  <label className="font-press-start text-[9px] text-[#ffe272] block mb-1">
                    2. CHOOSE TRAINER AVATAR
                  </label>
                  <div className="grid grid-cols-5 gap-2 max-h-28 overflow-y-auto p-1 rounded-xl bg-black/35 border border-[#3e1d08]">
                    {TRAINER_AVATARS.map((t) => {
                      const isSelected = selectedAvatar === t.id;
                      return (
                        <div
                          key={t.id}
                          onClick={() => {
                            soundManager.playClick();
                            setSelectedAvatar(t.id);
                          }}
                          className={`flex flex-col items-center justify-center p-1 rounded-lg cursor-pointer transition-all ${
                            isSelected
                              ? "bg-amber-500/40 ring-2 ring-amber-400 scale-105"
                              : "bg-black/20 hover:bg-black/40 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <div className="relative h-10 w-10 overflow-hidden rounded-full border border-amber-300/40">
                            <Image
                              src={getTrainerAvatarUrl(t.id)}
                              alt={t.name}
                              width={40}
                              height={40}
                              className="object-cover object-top scale-125"
                              unoptimized
                            />
                          </div>
                          <span className="font-press-start text-[7px] text-[#fed7aa] mt-1 truncate">
                            {t.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Choose Starter Pokemon */}
                <div className="text-left">
                  <label className="font-press-start text-[9px] text-[#ffe272] block mb-1">
                    3. CHOOSE STARTER POKÉMON
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {STARTER_CHOICES.map((starter) => {
                      const isSelected = selectedStarterId === starter.speciesId;
                      return (
                        <div
                          key={starter.speciesId}
                          onClick={() => {
                            soundManager.playPokemonCry(
                              starter.type.toLowerCase() as "grass" | "fire" | "water"
                            );
                            setSelectedStarterId(starter.speciesId);
                          }}
                          className={`flex flex-col items-center p-2 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected
                              ? "border-[#ffe272] bg-amber-950/80 ring-2 ring-[#ffe272] shadow-lg scale-105"
                              : "border-[#3e1d08] bg-black/35 hover:bg-black/55 opacity-75 hover:opacity-100"
                          }`}
                        >
                          <div className="relative h-14 w-14">
                            <Image
                              src={getPokemonSpriteUrl(starter.speciesId)}
                              alt={starter.name}
                              width={56}
                              height={56}
                              className="object-contain [image-rendering:pixelated]"
                              unoptimized
                            />
                          </div>
                          <span className="font-press-start text-[9px] font-black text-amber-200 mt-1">
                            {starter.name}
                          </span>
                          <span
                            style={{ backgroundColor: starter.color }}
                            className="rounded px-1.5 py-0.2 font-press-start text-[7px] text-white mt-1 shadow-xs uppercase"
                          >
                            {starter.type}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex flex-col gap-2.5 pt-2">
                  <PixelButton
                    variant="blue"
                    size="sm"
                    className="w-full"
                    type="button"
                    onClick={handleLogin}
                  >
                    {session ? "✓ GOOGLE CONNECTED" : "SIGN IN WITH GOOGLE (OPTIONAL)"}
                  </PixelButton>

                  <PixelButton
                    variant="green"
                    size="md"
                    className="w-full"
                    type="submit"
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

      {/* MAIN GAME INTERFACE */}
      <div className={`transition-all duration-300 ${!isStarted ? "blur-xs pointer-events-none" : ""}`}>

        {/* TOP HEADER */}
        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none">

          {/* 1. Authentic Widened Wooden Trainer Badge */}
          <div
            onClick={() => {
              soundManager.playClick();
              setIsProfileOpen(true);
            }}
            title="Click to view Trainer Passport"
            className="
              pointer-events-auto min-w-[185px] sm:min-w-[215px] rounded-2xl border-[3.5px] border-[#221004] bg-[#4e270f]/95
              px-5 py-3 text-left shadow-[0_5px_0_#170a02,0_8px_18px_rgba(0,0,0,0.65)]
              cursor-pointer transition-transform hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_#170a02]
              flex flex-col justify-between gap-1.5
            "
          >
            <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark block">
              LV. {trainerLevel}
            </span>
            <span className="font-press-start text-sm sm:text-base font-black text-[#ffe272] pixel-text-dark block tracking-wide truncate max-w-[170px]">
              {displayName}
            </span>
            <span className="font-press-start text-[10px] sm:text-[11px] font-bold text-[#fef3c7] pixel-text-dark block">
              BAL: <span className="text-[#ffe272]">${displayCoins.toLocaleString()}</span>
            </span>
          </div>

          {/* 2. Top-Center Pixel Green HEALTH CENTER Button */}
          <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2">
            <PixelButton
              variant="green"
              size="md"
              soundEffect="heal"
              onClick={() => setIsHealthOpen(true)}
            >
              HEALTH CENTER
            </PixelButton>
          </div>
        </header>

        {/* 3. Top-Right Retro Pixel LEADERBOARD Widget (Strictly sorted by Wins) */}
        <Leaderboard entries={leaderboardRecords} currentPlayerWins={profile?.wins ?? 0} />

        {/* 4. MIDDLE ARENA: TRAINER IN THE CENTER & POKÉMON ON PEDESTALS */}
        <section className="absolute bottom-40 sm:bottom-44 md:bottom-48 left-0 right-0 flex items-end justify-center gap-6 sm:gap-14 md:gap-20 pointer-events-none select-none">

          {/* LEFT PEDESTAL (Green Platform) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center relative">
              
              {/* Left Pokemon Sprite & Status Tag */}
              {pkLeft ? (
                <div className="absolute -top-16 z-20 flex flex-col items-center">
                  <div className="relative h-20 w-20">
                    <Image
                      src={getPokemonSpriteUrl(pkLeft.speciesId)}
                      alt={pkLeft.name}
                      width={80}
                      height={80}
                      className="object-contain [image-rendering:pixelated]"
                      unoptimized
                    />
                  </div>
                  {/* Info Badge */}
                  <div className="rounded-md border border-[#14532d] bg-[#052e16]/90 px-2 py-0.5 text-center font-press-start text-[7px] text-[#86efac] shadow-sm -mt-1">
                    {pkLeft.name} Lv.{pkLeft.level}
                  </div>
                </div>
              ) : (
                <div className="absolute -top-10 z-20 font-press-start text-[7px] text-emerald-200/60 text-center">
                  TEAM SLOT 2
                </div>
              )}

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

          {/* CENTER ARENA: TRAINER AVATAR & CENTER PEDESTAL */}
          <div className="flex flex-col items-center -translate-y-2 sm:-translate-y-4 relative">
            
            {/* Center Trainer Avatar (Standing on the path/arena) */}
            <div className="absolute -top-28 sm:-top-32 z-30 flex flex-col items-center pointer-events-auto cursor-pointer"
                 onClick={() => setIsProfileOpen(true)}>
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 drop-shadow-[0_8px_6px_rgba(0,0,0,0.6)]">
                <Image
                  src={getTrainerAvatarUrl(profile?.avatar || selectedAvatar)}
                  alt="Trainer Avatar"
                  width={112}
                  height={112}
                  className="object-contain [image-rendering:pixelated] hover:scale-105 transition-transform"
                  unoptimized
                />
              </div>
              {/* Shadow under Trainer */}
              <div className="h-3 w-16 rounded-[50%] bg-black/60 blur-[1px] -mt-2" />
              {/* Trainer Plate */}
              <div className="mt-1 rounded-lg border-2 border-[#ffe272] bg-[#4e270f]/90 px-2.5 py-0.5 font-press-start text-[8px] sm:text-[9px] font-black text-[#ffe272] shadow-md">
                {displayName}
              </div>
            </div>

            {/* Red Platform Base */}
            <div className="animate-float-delayed flex flex-col items-center">
              
              {/* Center Pokemon (shown if assigned or starter showcase) */}
              {pkCenter && (
                <div className="absolute -top-14 z-20 flex flex-col items-center">
                  <div className="relative h-20 w-20">
                    <Image
                      src={getPokemonSpriteUrl(pkCenter.speciesId)}
                      alt={pkCenter.name}
                      width={80}
                      height={80}
                      className="object-contain [image-rendering:pixelated]"
                      unoptimized
                    />
                  </div>
                  <div className="rounded-md border border-[#7f1d1d] bg-[#450a0a]/90 px-2 py-0.5 text-center font-press-start text-[7px] text-[#fca5a5] shadow-sm -mt-1">
                    {pkCenter.name} Lv.{pkCenter.level}
                  </div>
                </div>
              )}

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

          {/* RIGHT PEDESTAL (Blue Platform) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center relative">
              
              {/* Right Pokemon Sprite & Status Tag */}
              {pkRight ? (
                <div className="absolute -top-16 z-20 flex flex-col items-center">
                  <div className="relative h-20 w-20">
                    <Image
                      src={getPokemonSpriteUrl(pkRight.speciesId)}
                      alt={pkRight.name}
                      width={80}
                      height={80}
                      className="object-contain [image-rendering:pixelated]"
                      unoptimized
                    />
                  </div>
                  <div className="rounded-md border border-[#1e3a8a] bg-[#0c2a5a]/90 px-2 py-0.5 text-center font-press-start text-[7px] text-[#93c5fd] shadow-sm -mt-1">
                    {pkRight.name} Lv.{pkRight.level}
                  </div>
                </div>
              ) : (
                <div className="absolute -top-10 z-20 font-press-start text-[7px] text-sky-200/60 text-center">
                  TEAM SLOT 3
                </div>
              )}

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

          {/* Left: SHOP Button (Clean without 'N' icon) */}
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

      {/* INTERACTIVE MODALS */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
      />

      <PlayModal
        isOpen={isPlayOpen}
        onClose={() => setIsPlayOpen(false)}
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profile}
      />

      <ResourcesModal
        isOpen={isHealthOpen}
        onClose={() => setIsHealthOpen(false)}
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
      />
    </main>
  );
}
