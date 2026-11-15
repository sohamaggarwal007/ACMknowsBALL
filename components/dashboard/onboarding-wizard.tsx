"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import PixelButton from "@/components/ui/pixel-button";
import type { StarterPokemonRecord } from "@/lib/services/pokemon.service";

interface OnboardingWizardProps {
  isOpen: boolean;
  onSuccess: (player: { game_tag: string; coins: number }) => void;
  onSignOut: () => void;
}

const typeColorMap: Record<string, string> = {
  fire: "bg-[#e84343] text-white",
  water: "bg-[#2995ea] text-white",
  grass: "bg-[#33b843] text-white",
  poison: "bg-[#9333ea] text-white",
  electric: "bg-[#eab308] text-black",
  normal: "bg-[#94a3b8] text-black",
  psychic: "bg-[#ec4899] text-white",
  bug: "bg-[#84cc16] text-black",
  ground: "bg-[#ca8a04] text-white",
  rock: "bg-[#78716c] text-white",
  ice: "bg-[#38bdf8] text-black",
  dragon: "bg-[#6366f1] text-white",
  ghost: "bg-[#4338ca] text-white",
};

export default function OnboardingWizard({
  isOpen,
  onSuccess,
  onSignOut,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [gameTag, setGameTag] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);

  const [starters, setStarters] = useState<StarterPokemonRecord[]>([]);
  const [loadingStarters, setLoadingStarters] = useState(false);
  const [startersError, setStartersError] = useState<string | null>(null);
  const [selectedPokemonId, setSelectedPokemonId] = useState<number | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch starters when advancing to step 2 or on mount
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;

    async function fetchStarters() {
      setLoadingStarters(true);
      setStartersError(null);
      try {
        const res = await fetch("/api/pokemon/starters");
        const json = await res.json();

        if (!isCancelled) {
          if (res.ok && json.success && Array.isArray(json.data?.starters)) {
            setStarters(json.data.starters);
          } else {
            setStartersError(json.error?.message || "Failed to load starter Pokémon");
          }
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setStartersError(err instanceof Error ? err.message : "Network error");
        }
      } finally {
        if (!isCancelled) {
          setLoadingStarters(false);
        }
      }
    }

    fetchStarters();

    return () => {
      isCancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Step 1: Validate and proceed to Step 2
  const handleProceedToStarters = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = gameTag.trim();

    if (!trimmed) {
      setTagError("Please enter a Gamer Tag.");
      return;
    }
    if (trimmed.length < 3) {
      setTagError("Gamer Tag must be at least 3 characters.");
      return;
    }
    if (trimmed.length > 20) {
      setTagError("Gamer Tag cannot exceed 20 characters.");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setTagError("Only letters, numbers, and underscores are allowed.");
      return;
    }

    setTagError(null);
    setSubmitError(null);
    setStep(2);
  };

  // Step 2: Final submit to /api/user/onboarding
  const handleCompleteOnboarding = async () => {
    if (!selectedPokemonId) {
      setSubmitError("Please choose 1 starter Pokémon.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/user/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game_tag: gameTag.trim(),
          starter_pokemon_id: selectedPokemonId,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        const errorMsg =
          json.error?.message || json.error || "Failed to complete onboarding";
        setSubmitError(errorMsg);
        setIsSubmitting(false);
        return;
      }

      // Successful onboarding!
      onSuccess({
        game_tag: json.data?.user?.game_tag || gameTag.trim(),
        coins: json.data?.user?.coins ?? 100,
      });
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Network error");
      setIsSubmitting(false);
    }
  };

  const selectedPokemon = starters.find((p) => p.id === selectedPokemonId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl my-auto rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2.5 sm:p-3 shadow-[0_8px_0_#2b1203,0_20px_35px_rgba(0,0,0,0.8)]">
        {/* Ribbon Header Badge */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-fit">
          <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-6 py-1 shadow-[0_3px_0_#991b1b]">
            <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#7f1d1d]">
              {step === 1 ? "STEP 1: TRAINER NAME" : "STEP 2: STARTER POKÉMON"}
            </span>
          </div>
        </div>

        {/* Modal Inner Container */}
        <div className="rounded-2xl border-2 border-[#8b4513] bg-linear-to-b from-[#8f4e20] to-[#6a3411] p-5 sm:p-8 text-center pt-7">
          {/* STEP 1: Gamer Tag Input */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[2px_2px_0_#3e1d08]">
                  WELCOME, TRAINER!
                </h1>
                <p className="mt-1 text-xs sm:text-sm font-bold text-[#fef3c7]/90">
                  Enter your unique Gamer Tag to register with the Pokémon League.
                </p>
              </div>

              <form onSubmit={handleProceedToStarters} className="space-y-4 max-w-sm mx-auto">
                <div>
                  <input
                    type="text"
                    maxLength={20}
                    value={gameTag}
                    onChange={(e) => {
                      setGameTag(e.target.value);
                      if (tagError) setTagError(null);
                    }}
                    placeholder="Enter Gamer Tag"
                    autoFocus
                    className="w-full rounded-2xl border-3 border-[#3e1d08] bg-[#fef3c7] px-4 py-3 text-center text-xl font-black tracking-wider text-[#3e1d08] placeholder:text-[#92400e]/50 focus:border-[#f59e0b] focus:outline-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.15)]"
                  />
                  {tagError && (
                    <p className="mt-2 text-xs font-black text-[#fca5a5] drop-shadow-[1px_1px_0_#000]">
                      {tagError}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-[#fef3c7]/60">
                    3-20 characters. Letters, numbers, and underscores only.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2.5">
                  <PixelButton
                    variant="green"
                    size="md"
                    className="w-full"
                    type="submit"
                  >
                    CHOOSE STARTER &rarr;
                  </PixelButton>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="cursor-pointer text-xs font-bold text-[#fef3c7]/70 hover:text-white underline"
                  >
                    Sign Out / Switch Account
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: Choose Starter Pokemon */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[2px_2px_0_#3e1d08]">
                  CHOOSE YOUR PARTNER
                </h1>
                <p className="mt-1 text-xs sm:text-sm font-bold text-[#fef3c7]/90">
                  Select 1 starter Pokémon to accompany you on your journey.
                </p>
              </div>

              {/* Submit Error Banner */}
              {submitError && (
                <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444]/95 p-3 text-xs sm:text-sm font-black text-white shadow-[0_3px_0_#7f1d1d] flex flex-col sm:flex-row items-center justify-between gap-2">
                  <span>{submitError}</span>
                  {submitError.toLowerCase().includes("tag") && (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-3 py-1 bg-white text-[#991b1b] rounded-lg text-xs font-black uppercase hover:bg-[#fef3c7]"
                    >
                      Change Tag
                    </button>
                  )}
                </div>
              )}

              {/* Starters Grid */}
              {loadingStarters ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <div
                    className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                    }}
                  />
                  <span className="text-sm font-black text-[#ffe272] animate-pulse uppercase">
                    Summoning starter Pokémon...
                  </span>
                </div>
              ) : startersError ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm font-bold text-[#fca5a5]">
                    {startersError}
                  </p>
                  <PixelButton
                    variant="yellow"
                    size="md"
                    type="button"
                    onClick={() => window.location.reload()}
                  >
                    RETRY
                  </PixelButton>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-h-[52vh] overflow-y-auto p-1.5">
                  {starters.map((poke) => {
                    const isSelected = selectedPokemonId === poke.id;
                    const type1Lower = (poke.type1 || "").toLowerCase();
                    const type2Lower = (poke.type2 || "").toLowerCase();

                    return (
                      <div
                        key={poke.id}
                        onClick={() => setSelectedPokemonId(poke.id)}
                        className={`
                          group relative flex flex-col items-center rounded-2xl p-3.5
                          cursor-pointer transition-all duration-150 select-none
                          ${isSelected
                            ? "border-[3.5px] border-[#ffe272] bg-linear-to-b from-[#8f4e20] to-[#592b0c] shadow-[0_0_16px_rgba(255,226,114,0.7),0_6px_0_#2b1203] scale-[1.02]"
                            : "border-2 border-[#8b4513] bg-[#4a230d]/90 hover:border-[#f59e0b] hover:bg-[#5e2e12] shadow-[0_4px_0_#2b1203]"
                          }
                        `}
                      >
                        {/* Selection Pill */}
                        {isSelected && (
                          <div className="absolute -top-2.5 right-2 rounded-full border border-black bg-[#22c55e] px-2 py-0.5 shadow-[0_2px_0_#14532d]">
                            <span className="text-[9px] font-black tracking-wider text-white uppercase">
                              SELECTED
                            </span>
                          </div>
                        )}

                        {/* Pokemon Sprite / Image */}
                        <div className="relative h-24 w-24 sm:h-28 sm:w-28 flex items-center justify-center">
                          {poke.sprite_url ? (
                            <Image
                              src={poke.sprite_url}
                              alt={poke.name}
                              width={112}
                              height={112}
                              unoptimized
                              className="h-full w-full object-contain [image-rendering:pixelated] drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)] group-hover:scale-110 transition-transform duration-150"
                            />
                          ) : (
                            <div
                              className="h-16 w-16 rounded-full border-2 border-[#18242b] shadow-[0_3px_0_#000]"
                              style={{
                                backgroundImage:
                                  "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                              }}
                            />
                          )}
                        </div>

                        {/* Pokemon Name */}
                        <h2 className="mt-2 text-base sm:text-lg font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08]">
                          {poke.name}
                        </h2>

                        {/* Type Badges */}
                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap justify-center">
                          {poke.type1 && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${typeColorMap[type1Lower] || "bg-stone-700 text-white"
                                }`}
                            >
                              {poke.type1}
                            </span>
                          )}
                          {poke.type2 && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${typeColorMap[type2Lower] || "bg-stone-700 text-white"
                                }`}
                            >
                              {poke.type2}
                            </span>
                          )}
                        </div>

                        {/* Compact Stats */}
                        <div className="mt-3 w-full grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-2 text-[10px] font-black text-[#fef3c7]">
                          <div className="flex justify-between px-1">
                            <span className="text-[#fef3c7]/60">HP</span>
                            <span>{poke.hp}</span>
                          </div>
                          <div className="flex justify-between px-1">
                            <span className="text-[#fef3c7]/60">ATK</span>
                            <span>{poke.attack}</span>
                          </div>
                          <div className="flex justify-between px-1">
                            <span className="text-[#fef3c7]/60">DEF</span>
                            <span>{poke.defense}</span>
                          </div>
                          <div className="flex justify-between px-1">
                            <span className="text-[#fef3c7]/60">SPD</span>
                            <span>{poke.speed}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-between gap-3">
                <PixelButton
                  variant="yellow"
                  size="md"
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setSubmitError(null);
                  }}
                  disabled={isSubmitting}
                >
                  &larr; BACK
                </PixelButton>

                <PixelButton
                  variant={selectedPokemonId ? "magenta" : "locked"}
                  size="lg"
                  type="button"
                  onClick={handleCompleteOnboarding}
                  disabled={!selectedPokemonId || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting
                    ? "COMMENCING..."
                    : selectedPokemon
                      ? `CHOOSE ${selectedPokemon.name}`
                      : "SELECT A POKÉMON"}
                </PixelButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
