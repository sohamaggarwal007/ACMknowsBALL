"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLogout } from "@/lib/hooks/use-logout";
import PixelButton from "@/components/ui/pixel-button";
import Leaderboard from "./leaderboard";
import OnboardingWizard from "./onboarding-wizard";
import InventoryModal from "./inventory-modal";

interface PlayerProfile {
  id?: string;
  game_tag?: string;
  coins?: number;
  score?: number;
  onboarding?: boolean;
}

export default function LandingScreen() {
  const router = useRouter();
  const { logout } = useLogout();

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);

  // Check /api/user/me on mount
  useEffect(() => {
    let isCancelled = false;

    async function checkUserStatus() {
      try {
        const res = await fetch("/api/user/me");

        if (res.status === 401) {
          router.push("/");
          return;
        }

        const json = await res.json();
        if (isCancelled) return;

        // json format from apiHandler: { success: true, data: { player: ... } }
        const p = json.data?.player ?? json.player;

        if (!p || p === "onboarding" || !p.onboarding) {
          // Player requires onboarding (choose game_tag & starter pokemon)
          setNeedsOnboarding(true);
        } else {
          // Player already onboarded -> directly display dashboard
          setPlayerProfile(p);
          setNeedsOnboarding(false);
        }
      } catch (err) {
        console.error("Failed to load user profile:", err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    checkUserStatus();

    return () => {
      isCancelled = true;
    };
  }, [router]);

  const handleOnboardingSuccess = (newPlayer: {
    game_tag: string;
    coins?: number;
  }) => {
    setPlayerProfile({
      game_tag: newPlayer.game_tag,
      coins: newPlayer.coins ?? 100,
      onboarding: true,
    });
    setNeedsOnboarding(false);
  };

  const displayName = playerProfile?.game_tag || "TRAINER";
  const displayCoins = playerProfile?.coins ?? 100;

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated]">
      {/* Loading state while checking /api/user/me */}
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

      {/* Onboarding Wizard (shown if /me returned 'onboarding') */}
      {!isLoading && needsOnboarding && (
        <OnboardingWizard
          isOpen={true}
          onSuccess={handleOnboardingSuccess}
          onSignOut={logout}
        />
      )}

      {/* Main Game Dashboard Screen (Directly visible if onboarded) */}
      <div
        className={`transition-all duration-300 ${needsOnboarding || isLoading ? "blur-sm pointer-events-none" : ""
          }`}
      >
        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none">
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
            <span className="text-base font-black text-[#ffe272] block">
              {displayName}
            </span>
            <span className="text-xs font-bold text-[#fef3c7] block mt-1">
              COINS:{" "}
              <span className="text-[#ffe272]">
                ${displayCoins.toLocaleString()}
              </span>
            </span>
          </div>
        </header>

        <Leaderboard />

        <section className="absolute bottom-48 sm:bottom-52 left-0 right-0 flex items-end justify-center gap-6 sm:gap-12 md:gap-20 pointer-events-none">
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#15803d] bg-[#22c55e] shadow-[0_6px_0_#14532d]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>

          <div className="flex flex-col items-center -translate-y-4">
            <div className="animate-float-delayed flex flex-col items-center">
              <div className="h-28 w-32 sm:h-36 sm:w-44 rounded-2xl border-2 border-dashed border-[#fef3c7]/50 bg-black/15" />
              <div className="-mt-4 h-8 w-36 sm:w-48 rounded-[50%] border-2 border-[#be123c] bg-[#f43f5e] shadow-[0_7px_0_#881337]" />
            </div>
            <div className="animate-shadow-scale mt-3 h-3.5 w-32 sm:w-44 rounded-[50%] bg-black/45 blur-[1px]" />
          </div>

          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#0369a1] bg-[#0ea5e9] shadow-[0_6px_0_#075985]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>
        </section>

        <footer className="fixed bottom-4 left-0 right-0 z-30 flex items-center justify-between px-6 sm:px-12 md:px-16">
          <PixelButton
            variant="yellow"
            size="lg"
            onClick={() => setIsShopOpen(true)}
          >
            SHOP
          </PixelButton>
          <PixelButton variant="magenta" size="xl">
            PLAY
          </PixelButton>
          <PixelButton variant="locked" size="lg" disabled>
            BOSS
          </PixelButton>
        </footer>

        {/* Pokémon Market / Inventory Modal */}
        <InventoryModal
          isOpen={isShopOpen}
          onClose={() => setIsShopOpen(false)}
          coins={displayCoins}
          onCoinsChange={(newCoins) =>
            setPlayerProfile((prev) =>
              prev ? { ...prev, coins: newCoins } : null
            )
          }
        />
      </div>
    </main>
  );
}
