"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLogout } from "@/lib/hooks/use-logout";
import PixelButton from "@/components/ui/pixel-button";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";
import Leaderboard, { type LeaderEntry } from "./leaderboard";
import OnboardingWizard from "./onboarding-wizard";
import BetModal from "./bet-modal";
import BattleDeckModal from "./battle-deck-modal";
import type { UserPokemonRecord } from "@/lib/services/pokemon.service";
import Image from "next/image";
import { sfx } from "./shared/sound-effects";
import ShopModal from "./shop/shop-modal";
import BagModal from "./bag/bag-modal";
import PokedexModal from "./pokedex/pokedex-modal";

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

  const checkActiveBattle = React.useCallback(async () => {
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

  // Fetch logged-in user's profile and coins
  const checkUserStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/user/me");

      if (res.status === 401) {
        router.push("/");
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        console.warn("User profile fetch not ok:", res.status, errJson);
        // Fallback to onboarding so user can pick starter instead of getting stuck
        setNeedsOnboarding(true);
        return;
      }

      const json = await res.json();
      const p = json.data?.player ?? json.player;
      const userId = json.data?.userId ?? json.userId ?? (typeof p === "object" ? p?.id : undefined);

      if (!p || p === "onboarding" || !p.onboarding || !p.team || p.team.length === 0) {
        if (p && typeof p === "object") {
          setPlayerProfile({
            ...p,
            id: p.id || userId,
            coins: Number(p.coins ?? 100),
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
        setNeedsOnboarding(true);
      } else {
        setPlayerProfile({
          ...p,
          id: p.id || userId,
          coins: Number(p.coins ?? 0),
          score: Number(p.score ?? 0),
        });
        setNeedsOnboarding(false);
      }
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
    const interval = setInterval(checkActiveBattle, 5000);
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

  // Boss Battle unlocking logic (Requires 3 Pokémon with combined cumulative XP >= 30,000 (~1.5-2 hrs of PvP))
  const MEWTWO_REQUIRED_XP = 30000;
  const teamList = playerProfile?.team || [];
  const combinedTeamXp = teamList.slice(0, 3).reduce((sum, p) => {
    const lvl = Number(p.level || 1);
    const cumulativeLevelXp = 50 * (lvl - 1) * lvl;
    const currentXp = Number(p.xp || 0);
    return sum + cumulativeLevelXp + currentXp;
  }, 0);
  const isTeamReady = teamList.length === 3;
  const isBossUnlocked = isTeamReady && combinedTeamXp >= MEWTWO_REQUIRED_XP;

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
        className={`transition-all duration-300 ${needsOnboarding || isLoading
            ? "blur-sm pointer-events-none"
            : ""
          }`}
      >
        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none transition-all">

          {/* Trainer Info Box (Top Left) */}
          <div className="pointer-events-auto rounded-2xl border-2 border-[#3e1d08] bg-[#6d3b14]/90 px-4 py-2 text-left shadow-[0_4px_0_#2b1203]">

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#fef3c7] block">
                LV. 1
              </span>

              <button
                type="button"
                onClick={() => logout()}
                title="Sign out"
                className="cursor-pointer text-[10px] font-black text-[#fca5a5] hover:text-white uppercase"
              >
                [Exit]
              </button>
            </div>

            <span className="text-base font-black text-[#ffe272] block">
              {displayName}
            </span>

            <span className="text-xs font-bold text-[#fef3c7] block mt-1">
              COINS:{" "}
              <span className="text-[#ffe272]">
                {displayCoins === undefined
                  ? "---"
                  : displayCoins.toLocaleString()}
              </span>
            </span>
          </div>

          {/* Battle Deck Button (Top Middle) */}
          <div className="pointer-events-auto flex flex-col items-center">
            <PixelButton
              variant="green"
              size="md"
              type="button"
              onClick={() => setIsDeckModalOpen(true)}
              className="shadow-[0_4px_0_#14532d]"
            >
              BATTLE DECK ({(playerProfile?.team?.length ?? 0)}/3)
            </PixelButton>
            {(playerProfile?.team?.length ?? 0) < 3 && (
              <span className="text-[10px] font-bold text-[#ffe272] bg-black/70 px-2 py-0.5 rounded-md mt-1 animate-pulse border border-[#b45309]">
                Choose 3 to Battle!
              </span>
            )}
          </div>

          {/* Spacer for Leaderboard alignment */}
          <div className="w-24 sm:w-44 invisible pointer-events-none" />
        </header>

        {/* Active Battle Rejoin Banner */}
        {activeBattle?.active && activeBattle.roomId && (
          <div className="z-30 w-full max-w-xl mx-auto px-4 mt-1 pointer-events-auto">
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

        {/* Leaderboard */}
        <Leaderboard leaders={leaders} />

        {/* Three Floating Platforms with Player's Real Team Pokémon */}
        <section className="absolute bottom-48 sm:bottom-52 left-0 right-0 flex items-end justify-center gap-6 sm:gap-12 md:gap-20 pointer-events-none">
          {/* Platform 1 (Left: team slot 2) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              {playerProfile?.team?.[1]?.pokemon ? (
                <div className="h-24 w-28 sm:h-32 sm:w-36 flex flex-col items-center justify-end pb-1">
                  <PokemonSprite
                    pokemonId={playerProfile.team[1].pokemon.sprite_url || playerProfile.team[1].pokemon.id}
                    src={getPokemonSpriteUrl(playerProfile.team[1].pokemon.sprite_url || playerProfile.team[1].pokemon.id)}
                    name={playerProfile.team[1].pokemon.name}
                    size={96}
                    className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                  />
                  <span className="text-[10px] font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08] bg-black/40 px-2 py-0.5 rounded-md">
                    {playerProfile.team[1].nickname && playerProfile.team[1].nickname !== "null" && playerProfile.team[1].nickname !== "undefined"
                      ? playerProfile.team[1].nickname
                      : playerProfile.team[1].pokemon?.name || playerProfile.team[1].name || "POKÉMON"} LV.{playerProfile.team[1].level || 1}
                  </span>
                </div>
              ) : (
                <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              )}
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#15803d] bg-[#22c55e] shadow-[0_6px_0_#14532d]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>

          {/* Platform 2 (Center: Active / Lead Pokémon slot 1) */}
          <div className="flex flex-col items-center -translate-y-4">
            <div className="animate-float-delayed flex flex-col items-center">
              {playerProfile?.team?.[0]?.pokemon ? (
                <div className="h-28 w-32 sm:h-36 sm:w-44 flex flex-col items-center justify-end pb-1">
                  <PokemonSprite
                    pokemonId={playerProfile.team[0].pokemon.sprite_url || playerProfile.team[0].pokemon.id}
                    src={getPokemonSpriteUrl(playerProfile.team[0].pokemon.sprite_url || playerProfile.team[0].pokemon.id)}
                    name={playerProfile.team[0].pokemon.name}
                    size={112}
                    className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-[0_8px_8px_rgba(0,0,0,0.7)]"
                  />
                  <span className="text-xs font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08] bg-black/50 px-2.5 py-0.5 rounded-md">
                    {playerProfile.team[0].nickname && playerProfile.team[0].nickname !== "null" && playerProfile.team[0].nickname !== "undefined"
                      ? playerProfile.team[0].nickname
                      : playerProfile.team[0].pokemon?.name || playerProfile.team[0].name || "POKÉMON"} LV.{playerProfile.team[0].level || 1}
                  </span>
                </div>
              ) : (
                <div className="h-28 w-32 sm:h-36 sm:w-44 rounded-2xl border-2 border-dashed border-[#fef3c7]/50 bg-black/15" />
              )}
              <div className="-mt-4 h-8 w-36 sm:w-48 rounded-[50%] border-2 border-[#be123c] bg-[#f43f5e] shadow-[0_7px_0_#881337]" />
            </div>
            <div className="animate-shadow-scale mt-3 h-3.5 w-32 sm:w-44 rounded-[50%] bg-black/45 blur-[1px]" />
          </div>

          {/* Platform 3 (Right: team slot 3) */}
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              {playerProfile?.team?.[2]?.pokemon ? (
                <div className="h-24 w-28 sm:h-32 sm:w-36 flex flex-col items-center justify-end pb-1">
                  <PokemonSprite
                    pokemonId={playerProfile.team[2].pokemon.sprite_url || playerProfile.team[2].pokemon.id}
                    src={getPokemonSpriteUrl(playerProfile.team[2].pokemon.sprite_url || playerProfile.team[2].pokemon.id)}
                    name={playerProfile.team[2].pokemon.name}
                    size={96}
                    className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                  />
                  <span className="text-[10px] font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08] bg-black/40 px-2 py-0.5 rounded-md">
                    {playerProfile.team[2].nickname && playerProfile.team[2].nickname !== "null" && playerProfile.team[2].nickname !== "undefined"
                      ? playerProfile.team[2].nickname
                      : playerProfile.team[2].pokemon?.name || playerProfile.team[2].name || "POKÉMON"} LV.{playerProfile.team[2].level || 1}
                  </span>
                </div>
              ) : (
                <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              )}
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#0369a1] bg-[#0ea5e9] shadow-[0_6px_0_#075985]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>
        </section>

        <footer className="fixed bottom-4 left-0 right-0 z-30 flex items-end justify-between px-4 sm:px-10 md:px-16 pointer-events-none">
          {/* Left Controls: Pokédex stacked directly above Shop & Bag */}
          <div className="flex flex-col items-start gap-2.5 pointer-events-auto">
            {/* Pokédex Launch Button: Pure standalone big image */}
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

          <div className="flex flex-col items-center pointer-events-auto">
            {deckWarning && (
              <span className="mb-2 text-xs font-black text-[#ef4444] bg-black/80 px-3 py-1 rounded-xl border border-[#ef4444] shadow-[0_2px_4px_rgba(0,0,0,0.5)] animate-bounce">
                {deckWarning}
              </span>
            )}
            <PixelButton
              variant={(playerProfile?.team?.length ?? 0) === 3 ? "magenta" : "locked"}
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

          <div className="flex flex-col items-center">
            <PixelButton
              variant={isBossUnlocked ? "magenta" : "locked"}
              size="lg"
              disabled={!isBossUnlocked}
              onClick={() => {
                if (isBossUnlocked) {
                  router.push("/boss_battle");
                }
              }}
              className={isBossUnlocked ? "animate-pulse shadow-[0_4px_0_#881337]" : ""}
            >
              BOSS {isBossUnlocked ? "⚔️" : "🔒"}
            </PixelButton>
            {!isBossUnlocked && (
              <span className="text-[9px] sm:text-[10px] font-bold text-[#fef3c7] bg-black/70 px-2 py-0.5 rounded-md mt-1 border border-[#6b21a8] whitespace-nowrap">
                {!isTeamReady
                  ? "Deck (3/3) Needed"
                  : `${Math.floor(combinedTeamXp).toLocaleString()} / ${MEWTWO_REQUIRED_XP.toLocaleString()} XP`}
              </span>
            )}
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
            setPlayerProfile((prev) =>
              prev ? { ...prev, coins: newCoins } : null
            )
          }
          onPokemonBought={() => {
            checkUserStatus();
          }}
        />

        {/* Dedicated Trainer Bag / Inventory Modal */}
        <BagModal
          isOpen={isBagOpen}
          onClose={() => setIsBagOpen(false)}
          coins={displayCoins}
          onCoinsChange={(newCoins) =>
            setPlayerProfile((prev) =>
              prev ? { ...prev, coins: newCoins } : null
            )
          }
          onInventoryChanged={() => {
            checkUserStatus();
          }}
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

