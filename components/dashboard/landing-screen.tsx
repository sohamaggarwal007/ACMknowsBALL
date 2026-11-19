"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLogout } from "@/lib/hooks/use-logout";
import PixelButton from "@/components/ui/pixel-button";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";
import Leaderboard, { type LeaderEntry } from "./leaderboard";
import OnboardingWizard from "./onboarding-wizard";
import BetModal from "./bet-modal";
import BattleDeckModal from "./battle-deck-modal";
import type { UserPokemonRecord } from "@/lib/services/pokemon.service";
import { sfx } from "./shared/sound-effects";
import ShopModal from "./shop/shop-modal";
import BagModal from "./bag/bag-modal";
import PokedexModal from "./pokedex/pokedex-modal";
import { getRequiredXP } from "@/lib/progression/getRequiredXP";

interface PlayerProfile {
  id?: string;
  game_tag?: string;
  coins?: number;
  score?: number;
  onboarding?: boolean;
  team?: UserPokemonRecord[];
}

export interface ActiveBattleInfo {
  active: boolean;
  roomId?: string;
  betAmount?: number;
  opponentName?: string;
  round?: number;
  disconnectDeadline?: number | null;
  disconnectedPlayerId?: string | null;
}

function getMemberDisplayName(member?: UserPokemonRecord): string {
  if (!member) return "POKÉMON";
  const nick = member.nickname?.trim();
  if (nick && nick !== "null" && nick !== "undefined") {
    return nick;
  }
  return member.pokemon?.name || (member as any).name || "POKÉMON";
}

function getMemberSpriteId(member?: UserPokemonRecord): string | number {
  return member?.pokemon?.sprite_url || member?.pokemon?.id || member?.pokemon_id || 25;
}

function renderPokemonPlatformBadge(member?: UserPokemonRecord) {
  if (!member) return null;
  const level = Math.min(100, Math.max(1, member.level != null ? Number(member.level) : 1));
  const xp = member.xp != null ? Number(member.xp) : 0;
  const isMaxLevel = level >= 100;
  const reqXP = getRequiredXP(level);
  const xpPct = isMaxLevel ? 100 : (reqXP > 0 ? Math.min(100, Math.max(0, (xp / reqXP) * 100)) : 100);

  return (
    <div className="flex flex-col items-center bg-black/60 px-2.5 py-1 rounded-lg border border-[#3e1d08] shadow-md min-w-[115px] sm:min-w-[130px]">
      <span className="text-[10px] font-black tracking-wider text-[#ffe272] uppercase truncate max-w-[110px]">
        {getMemberDisplayName(member)}
      </span>
      <div className="flex items-center justify-between w-full text-[8px] font-black text-[#fef3c7] mt-0.5">
        <span>LV. {level}</span>
        <span className="text-[#38bdf8] font-mono">
          {isMaxLevel ? "MAX LEVEL" : `${xp}/${reqXP} XP`}
        </span>
      </div>
      <div className="w-full bg-black/70 rounded-full h-1.5 border border-black/80 mt-1 overflow-hidden p-[0.5px]">
        <div
          className="h-full bg-linear-to-r from-[#38bdf8] to-[#818cf8] rounded-full transition-all duration-300"
          style={{ width: `${xpPct}%` }}
        />
      </div>
    </div>
  );
}

export default function LandingScreen() {
  const router = useRouter();
  const { logout } = useLogout();

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null);
  const [activeBattle, setActiveBattle] = useState<ActiveBattleInfo | null>(null);
  const [leaders, setLeaders] = useState<LeaderEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isBetModalOpen, setIsBetModalOpen] = useState(false);
  const [isDeckModalOpen, setIsDeckModalOpen] = useState(false);
  const [deckWarning, setDeckWarning] = useState<string | null>(null);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isPokedexOpen, setIsPokedexOpen] = useState(false);

  const checkActiveBattle = useCallback(async () => {
    try {
      const res = await fetch("/api/battle/active");
      if (res.ok) {
        const json = await res.json();
        const data = json.data ?? json;
        if (data?.active && data?.roomId) {
          setActiveBattle(data);
        } else {
          setActiveBattle(null);
        }
      }
    } catch (err) {
      console.warn("Check active battle error:", err);
    }
  }, []);

  const handleOpenShop = () => {
    setIsShopOpen(true);
  };

  const handleOpenBag = () => {
    setIsBagOpen(true);
  };

  const handleOpenPokedex = () => {
    sfx.playTabClick();
    setIsPokedexOpen(true);
  };

  const handleDeckUpdated = (newTeam: UserPokemonRecord[]) => {
    setPlayerProfile((prev) => (prev ? { ...prev, team: newTeam } : null));
    setDeckWarning(null);
  };

  // Petting Pokémon for coins when balance is below 200
  const [isPetting, setIsPetting] = useState(false);

  const handlePetPokemon = async () => {
    const currentCoins = playerProfile?.coins ?? 0;
    // When balance is 200 or above, nothing happens at all (no message, no action)
    if (currentCoins >= 200) return;
    if (isPetting) return;

    setIsPetting(true);
    try {
      sfx.playBuySuccess();
      const res = await fetch("/api/pokemon/pet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const json = await res.json();
      if (res.ok && (json.success || json.data?.success)) {
        const data = json.data ?? json;
        const newCoins = Number(data.coins ?? currentCoins + 10);
        setPlayerProfile((prev) => (prev ? { ...prev, coins: newCoins } : null));
      }
    } catch (err) {
      console.warn("Pet error:", err);
    } finally {
      setIsPetting(false);
    }
  };

  // Fetch logged-in user's profile and coins
  const checkUserStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/user/me");

      if (res.status === 401) {
        router.push("/");
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        console.warn("User profile fetch not ok:", res.status, errJson);
        setNeedsOnboarding(true);
        return;
      }

      const json = await res.json();
      const p = json.data?.player ?? json.player;
      const userId = json.data?.userId ?? json.userId ?? (typeof p === "object" ? p?.id : undefined);

      const isComplete = p && typeof p === "object" && p.onboarding && Array.isArray(p.team) && p.team.length > 0;
      if (p && typeof p === "object") {
        setPlayerProfile({
          ...p,
          id: p.id || userId,
          coins: Number(p.coins ?? (isComplete ? 0 : 100)),
          score: Number(p.score ?? 0),
        });
      } else if (userId) {
        setPlayerProfile((prev) => ({
          ...prev,
          id: userId,
          coins: Number(prev?.coins ?? 100),
          score: Number(prev?.score ?? 0),
        }));
      }
      setNeedsOnboarding(!isComplete);
    } catch (err) {
      console.error("Failed to load user profile:", err);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setIsBetModalOpen(false);
    checkUserStatus();
    checkActiveBattle();

    const onFocus = () => {
      checkUserStatus();
      checkActiveBattle();
    };
    window.addEventListener("focus", onFocus);
    // Poll active battle gently (every 30s) to keep terminal quiet while maintaining sync
    const interval = setInterval(checkActiveBattle, 30000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [checkUserStatus, checkActiveBattle]);

  // Fetch leaderboard from backend API
  useEffect(() => {
    let isCancelled = false;

    async function fetchLeaderboard() {
      try {
        const res = await fetch("/api/leaderboard");
        if (!res.ok) {
          console.error("Leaderboard fetch failed with status:", res.status);
          return;
        }

        const json = await res.json();
        if (isCancelled) return;

        const leaderList: LeaderEntry[] = json.data?.leaders ?? json.leaders ?? [];
        setLeaders(leaderList);
      } catch (err) {
        console.error("Leaderboard fetch error:", err);
      }
    }

    fetchLeaderboard();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Called after successful onboarding
  const handleOnboardingSuccess = async (playerData?: { game_tag: string; coins?: number }) => {
    setIsLoading(true);
    if (playerData) {
      setPlayerProfile((prev) => ({
        ...prev,
        game_tag: playerData.game_tag,
        coins: Number(playerData.coins ?? 100),
      }));
    }
    await checkUserStatus();
    setNeedsOnboarding(false);
  };

  const displayName = playerProfile?.game_tag || "TRAINER";
  const displayCoins = playerProfile?.coins;

  // Boss Battle unlocking logic (Requires 3 Pokémon with combined cumulative XP >= 30,000)
  const MEWTWO_REQUIRED_XP = 30000;
  const teamList = playerProfile?.team || [];
  const combinedTeamXp = teamList.slice(0, 3).reduce((sum, p) => {
    const lvl = Number(p.level || 1);
    const cumulativeLevelXp = 50 * (lvl - 1) * lvl;
    const currentXp = Number(p.xp || 0);
    return sum + cumulativeLevelXp + currentXp;
  }, 0);
  const isDev = process.env.NODE_ENV !== "production";
  const isTeamReady = teamList.length === 3;
  const isBossUnlocked = isTeamReady && (combinedTeamXp >= MEWTWO_REQUIRED_XP || isDev);

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated]">
      {/* Loading Screen */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm gap-4">
          <div
            className="h-12 w-12 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
            style={{
              backgroundImage:
                "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
            }}
          />
          <span className="text-base sm:text-lg font-black tracking-wider text-[#ffe272] uppercase animate-pulse drop-shadow-[2px_2px_0_#3e1d08]">
            Entering Pokémon Arena...
          </span>
        </div>
      )}

      {/* Onboarding */}
      {!isLoading && needsOnboarding && (
        <OnboardingWizard
          isOpen={true}
          onSuccess={handleOnboardingSuccess}
          onSignOut={logout}
          initialGameTag={playerProfile?.game_tag}
        />
      )}

      {/* Main Dashboard */}
      <div
        className={`transition-all duration-300 ${needsOnboarding || isLoading ? "blur-sm pointer-events-none" : ""
          }`}
      >
        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none transition-all">
          {/* Trainer Info Box (Top Left) */}
          <div className="pointer-events-auto rounded-2xl border-2 border-[#3e1d08] bg-[#6d3b14]/90 px-4 py-2 text-left shadow-[0_4px_0_#2b1203]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#fef3c7] block">LV. 1</span>
              <button
                type="button"
                onClick={() => logout()}
                title="Sign out"
                className="cursor-pointer text-[10px] font-black text-[#fca5a5] hover:text-white uppercase"
              >
                [Exit]
              </button>
            </div>

            <span className="text-base font-black text-[#ffe272] block">{displayName}</span>

            <span className="text-xs font-bold text-[#fef3c7] block mt-1">
              COINS:{" "}
              <span className="text-[#ffe272]">
                {displayCoins === undefined ? "---" : displayCoins.toLocaleString()}
              </span>
            </span>
          </div>

          {/* Battle Deck Button & Active Battle Rejoin Alert (Top Middle) */}
          <div className="pointer-events-auto flex flex-col items-center gap-2 max-w-md sm:max-w-xl">
            <PixelButton
              variant="green"
              size="md"
              type="button"
              onClick={() => setIsDeckModalOpen(true)}
              className="shadow-[0_4px_0_#14532d]"
            >
              BATTLE DECK ({playerProfile?.team?.length ?? 0}/3)
            </PixelButton>
            {(playerProfile?.team?.length ?? 0) < 3 && (
              <span className="text-[10px] font-bold text-[#ffe272] bg-black/70 px-2 py-0.5 rounded-md animate-pulse border border-[#b45309]">
                Choose 3 to Battle!
              </span>
            )}

            {/* Active Battle Rejoin Alert */}
            {activeBattle?.active && activeBattle.roomId && (
              <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[#7f1d1d]/95 border-2 border-[#ffe272] rounded-2xl px-3.5 py-2 shadow-[0_4px_0_#450a0a,0_10px_20px_rgba(0,0,0,0.6)] animate-pulse">
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-xl animate-bounce shrink-0">⚔️</span>
                  <div className="text-left truncate">
                    <h3 className="text-[11px] sm:text-xs font-black text-[#ffe272] uppercase tracking-wider truncate">
                      BATTLE IN PROGRESS!
                    </h3>
                    <p className="text-[10px] sm:text-[11px] font-bold text-white/90 truncate">
                      Ongoing match vs <span className="text-[#ffe272]">{activeBattle.opponentName || "OPPONENT"}</span> (Bet: {activeBattle.betAmount || 200} coins)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/battle/${activeBattle.roomId}`)}
                  className="w-full sm:w-auto px-4 py-1.5 bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-xs uppercase border-2 border-black rounded-xl shadow-[2px_2px_0_#000] cursor-pointer active:translate-x-0.5 active:translate-y-0.5 transition-all shrink-0"
                >
                  REJOIN BATTLE &rarr;
                </button>
              </div>
            )}
          </div>

          {/* Spacer for Leaderboard alignment */}
          <div className="w-24 sm:w-44 invisible pointer-events-none" />
        </header>

        {/* Top Notification Stack (Battle Rejoin & Low Coins Notice) - Positioned safely below Battle Deck Header */}
        <div className="fixed top-28 sm:top-32 left-0 right-0 z-30 flex flex-col items-center gap-2.5 px-4 pointer-events-none">
          {/* Active Battle Rejoin Banner */}
          {activeBattle?.active && activeBattle.roomId && (
            <div className="w-full max-w-xl mx-auto pointer-events-auto">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#7f1d1d]/95 border-[3px] border-[#ffe272] rounded-2xl p-3 sm:p-4 shadow-[0_6px_0_#450a0a,0_10px_20px_rgba(0,0,0,0.6)] animate-pulse">
                <div className="flex items-center gap-3">
                  <span className="text-2xl animate-bounce">⚔️</span>
                  <div className="text-left">
                    <h3 className="text-xs sm:text-sm font-black text-[#ffe272] uppercase tracking-wider">
                      BATTLE IN PROGRESS!
                    </h3>
                    <p className="text-[11px] font-bold text-white/90">
                      Ongoing match vs <span className="text-[#ffe272]">{activeBattle.opponentName}</span> (Bet: {activeBattle.betAmount} coins)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/battle/${activeBattle.roomId}`)}
                  className="w-full sm:w-auto px-5 py-2 bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-xs uppercase border-2 border-black rounded-xl shadow-[2px_2px_0_#000] cursor-pointer active:translate-x-0.5 active:translate-y-0.5 transition-all"
                >
                  REJOIN BATTLE &rarr;
                </button>
              </div>
            </div>
          )}

          {/* Low Coins Petting Notice (< 200 coins) */}
          {!isLoading && (playerProfile?.coins ?? 0) < 200 && (
            <div className="w-full max-w-lg mx-auto pointer-events-auto">
              <div className="bg-[#451a03]/90 border-2 border-[#f59e0b] rounded-2xl px-4 py-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.6)] text-center">
                <p className="text-xs sm:text-sm font-black text-[#ffe272] tracking-wide">
                  You have reached below 200 coins! You can pet the Pokémon by clicking them to get +10 coins.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <Leaderboard leaders={leaders} />

        {/* Three Floating Platforms with Player's Real Team Pokémon */}
        {(() => {
          const canPet = (playerProfile?.coins ?? 0) < 200;
          return (
            <section className="absolute bottom-48 sm:bottom-52 left-0 right-0 flex items-end justify-center gap-6 sm:gap-12 md:gap-20 pointer-events-none">
              {/* Platform 1 (Left: team slot 2) */}
              <div className="flex flex-col items-center">
                <div className="animate-float flex flex-col items-center">
                  {playerProfile?.team?.[1]?.pokemon ? (
                    <div
                      onClick={canPet ? handlePetPokemon : undefined}
                      className={`min-h-[140px] sm:min-h-[168px] w-32 sm:w-40 flex flex-col items-center justify-end pb-1 select-none ${canPet ? "cursor-pointer pointer-events-auto" : "pointer-events-none"
                        }`}
                    >
                      <PokemonSprite
                        pokemonId={getMemberSpriteId(playerProfile.team[1])}
                        src={getPokemonSpriteUrl(getMemberSpriteId(playerProfile.team[1]))}
                        name={getMemberDisplayName(playerProfile.team[1])}
                        size={96}
                        scaleByHeight={true}
                        className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                      />
                      {renderPokemonPlatformBadge(playerProfile.team[1])}
                    </div>
                  ) : (
                    <div className="h-32 w-32 sm:h-36 sm:w-40 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
                  )}
                  <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#15803d] bg-[#22c55e] shadow-[0_6px_0_#14532d]" />
                </div>
                <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
              </div>

              {/* Platform 2 (Center: Active / Lead Pokémon slot 1) */}
              <div className="flex flex-col items-center -translate-y-4">
                <div className="animate-float-delayed flex flex-col items-center">
                  {playerProfile?.team?.[0]?.pokemon ? (
                    <div
                      onClick={canPet ? handlePetPokemon : undefined}
                      className={`min-h-[155px] sm:min-h-[185px] w-36 sm:w-48 flex flex-col items-center justify-end pb-1 select-none ${canPet ? "cursor-pointer pointer-events-auto" : "pointer-events-none"
                        }`}
                    >
                      <PokemonSprite
                        pokemonId={getMemberSpriteId(playerProfile.team[0])}
                        src={getPokemonSpriteUrl(getMemberSpriteId(playerProfile.team[0]))}
                        name={getMemberDisplayName(playerProfile.team[0])}
                        size={112}
                        scaleByHeight={true}
                        className="drop-shadow-[0_8px_8px_rgba(0,0,0,0.7)]"
                      />
                      {renderPokemonPlatformBadge(playerProfile.team[0])}
                    </div>
                  ) : (
                    <div className="h-36 w-36 sm:h-44 sm:w-48 rounded-2xl border-2 border-dashed border-[#fef3c7]/50 bg-black/15" />
                  )}
                  <div className="-mt-4 h-8 w-36 sm:w-48 rounded-[50%] border-2 border-[#be123c] bg-[#f43f5e] shadow-[0_7px_0_#881337]" />
                </div>
                <div className="animate-shadow-scale mt-3 h-3.5 w-32 sm:w-44 rounded-[50%] bg-black/45 blur-[1px]" />
              </div>

              {/* Platform 3 (Right: team slot 3) */}
              <div className="flex flex-col items-center">
                <div className="animate-float flex flex-col items-center">
                  {playerProfile?.team?.[2]?.pokemon ? (
                    <div
                      onClick={canPet ? handlePetPokemon : undefined}
                      className={`min-h-[140px] sm:min-h-[168px] w-32 sm:w-40 flex flex-col items-center justify-end pb-1 select-none ${canPet ? "cursor-pointer pointer-events-auto" : "pointer-events-none"
                        }`}
                    >
                      <PokemonSprite
                        pokemonId={getMemberSpriteId(playerProfile.team[2])}
                        src={getPokemonSpriteUrl(getMemberSpriteId(playerProfile.team[2]))}
                        name={getMemberDisplayName(playerProfile.team[2])}
                        size={96}
                        scaleByHeight={true}
                        className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                      />
                      {renderPokemonPlatformBadge(playerProfile.team[2])}
                    </div>
                  ) : (
                    <div className="h-32 w-32 sm:h-36 sm:w-40 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
                  )}
                  <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#0369a1] bg-[#0ea5e9] shadow-[0_6px_0_#075985]" />
                </div>
                <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
              </div>
            </section>
          );
        })()}

        <footer className="fixed bottom-4 left-0 right-0 z-30 flex items-end justify-between px-4 sm:px-10 md:px-16 pointer-events-none">
          {/* Left Controls: Pokédex stacked directly above Shop & Bag */}
          <div className="flex flex-col items-start gap-2.5 pointer-events-auto">
            {/* Pokédex Launch Button */}
            <button
              type="button"
              onClick={handleOpenPokedex}
              title="Open Pokédex"
              className="group cursor-pointer relative p-0 bg-transparent border-0 outline-none transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none mb-1 ml-1"
            >
              <div className="relative w-20 h-32 sm:w-24 sm:h-38 md:w-28 md:h-44 drop-shadow-[0_8px_16px_rgba(0,0,0,0.7)] group-hover:drop-shadow-[0_12px_24px_rgba(0,0,0,0.9)] transition-all">
                <Image
                  src="/Pokedex.png"
                  alt="Pokédex"
                  fill
                  priority
                  className="object-contain select-none pointer-events-none"
                />
              </div>
            </button>

            {/* Shop & Bag Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              <PixelButton
                variant="yellow"
                size="md"
                onClick={handleOpenShop}
                className="!min-w-[90px] sm:!min-w-[130px] md:!min-w-[150px] !px-3 sm:!px-5"
              >
                SHOP
              </PixelButton>

              <PixelButton
                variant="blue"
                size="md"
                onClick={handleOpenBag}
                className="!min-w-[90px] sm:!min-w-[130px] md:!min-w-[150px] !px-3 sm:!px-5"
              >
                BAG
              </PixelButton>
            </div>
          </div>

          {/* Center Control: PLAY / REJOIN Button */}
          <div className="flex flex-col items-center pointer-events-auto">
            {deckWarning && (
              <span className="mb-2 text-xs font-black text-[#ef4444] bg-black/80 px-3 py-1 rounded-xl border border-[#ef4444] shadow-[0_2px_4px_rgba(0,0,0,0.5)] animate-bounce">
                {deckWarning}
              </span>
            )}
            <PixelButton
              variant={activeBattle?.active || (playerProfile?.team?.length ?? 0) === 3 ? "magenta" : "locked"}
              size="xl"
              onClick={() => {
                if (activeBattle?.active && activeBattle.roomId) {
                  router.push(`/battle/${activeBattle.roomId}`);
                  return;
                }
                const teamCount = playerProfile?.team?.length ?? 0;
                if (teamCount !== 3) {
                  setDeckWarning(
                    teamCount < 3
                      ? `Select 3 active Pokémon to battle (${teamCount}/3)! Recruit more in the Shop if needed.`
                      : "Choose exactly 3 active Pokémon in your Battle Deck before playing!"
                  );
                  setIsDeckModalOpen(true);
                  return;
                }
                setDeckWarning(null);
                setIsBetModalOpen(true);
              }}
            >
              {activeBattle?.active ? "REJOIN" : "PLAY"}
            </PixelButton>
          </div>

          {/* Right Control: BOSS Battle Button */}
          <div className="flex flex-col items-center pointer-events-auto">
            <PixelButton
              variant="magenta"
              size="lg"
              onClick={() => {
                sfx.playTabClick();
                router.push("/boss_battle");
              }}
              className="shadow-[0_4px_0_#881337] cursor-pointer"
            >
              BOSS
            </PixelButton>
          </div>
        </footer>

        {/* Battle Deck Builder Modal */}
        <BattleDeckModal
          isOpen={isDeckModalOpen}
          onClose={() => setIsDeckModalOpen(false)}
          onDeckUpdated={handleDeckUpdated}
        />

        {/* Bet Selection & Matchmaking Modal */}
        <BetModal
          isOpen={isBetModalOpen}
          onClose={() => setIsBetModalOpen(false)}
          playerCoins={displayCoins ?? 0}
          userId={playerProfile?.id || ""}
          gameTag={displayName}
          activePokemon={playerProfile?.team?.[0]}
          team={playerProfile?.team}
          activeBattle={activeBattle}
        />

        {/* Dedicated Poké Market Modal */}
        <ShopModal
          isOpen={isShopOpen}
          onClose={() => setIsShopOpen(false)}
          coins={displayCoins}
          ownedPokemonIds={
            playerProfile?.team
              ?.map((p) => String(p.pokemon?.id || p.pokemon_id))
              .filter(Boolean) || []
          }
          onCoinsChange={(newCoins) =>
            setPlayerProfile((prev) => (prev ? { ...prev, coins: newCoins } : null))
          }
          onPokemonBought={checkUserStatus}
          onPokemonEvolved={checkUserStatus}
        />

        {/* Dedicated Trainer Bag / Inventory Modal */}
        <BagModal
          isOpen={isBagOpen}
          onClose={() => setIsBagOpen(false)}
          coins={displayCoins}
          onCoinsChange={(newCoins) =>
            setPlayerProfile((prev) => (prev ? { ...prev, coins: newCoins } : null))
          }
          onInventoryChanged={checkUserStatus}
        />

        {/* Dedicated National Pokédex Archive Modal */}
        <PokedexModal
          isOpen={isPokedexOpen}
          onClose={() => setIsPokedexOpen(false)}
        />
      </div>
    </main>
  );
}
