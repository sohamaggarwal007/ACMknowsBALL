"use client";

import React, { useState, useEffect } from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import PixelButton from "@/components/ui/pixel-button";
import type { UserPokemonRecord } from "@/lib/services/pokemon.service";
import { getRequiredXP } from "@/lib/progression/getRequiredXP";

interface BattleDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeckUpdated: (activeTeam: UserPokemonRecord[]) => void;
}

export default function BattleDeckModal({
  isOpen,
  onClose,
  onDeckUpdated,
}: BattleDeckModalProps) {
  const [deck, setDeck] = useState<UserPokemonRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load user deck on open
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadDeck() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await fetch("/api/pokemon/deck");
        if (!res.ok) throw new Error("Failed to load battle deck");
        const json = await res.json();
        const data = json.data || json;

        if (isMounted) {
          const userDeck: UserPokemonRecord[] = data.deck || [];
          setDeck(userDeck);

          // Pre-select currently active Pokemon
          const initialActive = userDeck
            .filter((p) => p.is_active)
            .map((p) => p.id);
          setSelectedIds(initialActive.slice(0, 3));
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(err.message || "Could not retrieve deck");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadDeck();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleSelect = (pokemonId: string) => {
    setErrorMessage(null);
    if (selectedIds.includes(pokemonId)) {
      // Remove
      setSelectedIds(selectedIds.filter((id) => id !== pokemonId));
    } else {
      // Add if under 3
      if (selectedIds.length >= 3) {
        setErrorMessage("You can only select up to 3 active Pokémon. Deselect one first.");
        return;
      }
      setSelectedIds([...selectedIds, pokemonId]);
    }
  };

  const handleReleasePokemon = async (e: React.MouseEvent, pokeId: string) => {
    e.stopPropagation();
    if (deck.length <= 3) {
      setErrorMessage("You cannot release this Pokémon! You must always keep at least 3 Pokémon to fight in battles.");
      return;
    }

    try {
      const res = await fetch(`/api/pokemon/deck?id=${pokeId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Failed to release Pokémon");
      }
      const updatedDeck = json.data?.deck || json.deck || [];
      const updatedTeam = json.data?.activeTeam || json.activeTeam || [];
      setDeck(updatedDeck);
      setSelectedIds((prev) => prev.filter((id) => id !== pokeId));
      onDeckUpdated(updatedTeam);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to release Pokémon");
    }
  };

  const handleSaveDeck = async () => {
    if (selectedIds.length !== 3) {
      setErrorMessage("Please choose exactly 3 active Pokémon for your battle deck.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/pokemon/deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeIds: selectedIds }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg =
          json.error?.message ||
          (typeof json.error === "string" ? json.error : "Failed to update battle deck");
        throw new Error(errorMsg);
      }

      const updatedActive = json.data?.activeTeam || json.activeTeam || [];

      onDeckUpdated(updatedActive);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save battle deck.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-2xl rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-3 shadow-[0_8px_0_#2b1203,0_20px_35px_rgba(0,0,0,0.8)]">
        {/* Ribbon Header Badge */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-fit">
          <div className="rounded-xl border-2 border-[#15803d] bg-[#22c55e] px-6 py-1 shadow-[0_3px_0_#14532d]">
            <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#14532d]">
              BATTLE DECK BUILDER
            </span>
          </div>
        </div>

        {/* Modal Inner Container */}
        <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#8f4e20] to-[#6a3411] p-5 sm:p-6 text-center pt-7 max-h-[85vh] overflow-y-auto">
          {/* Header Info */}
          <div className="mb-4">
            <h2 className="text-xl sm:text-2xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[2px_2px_0_#3e1d08]">
              CHOOSE 3 BATTLE POKÉMON
            </h2>
            <p className="text-xs sm:text-sm text-[#fef3c7]/80 mt-1">
              Select 3 active Pokémon from your collection to place on the battle platforms.
            </p>

            <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-black/40 px-3 py-1 border border-[#fef3c7]/20">
              <span className="text-xs font-bold text-[#fef3c7]">SELECTED:</span>
              <span
                className={`text-sm font-black ${
                  selectedIds.length === 3 ? "text-[#4ade80]" : "text-[#f87171]"
                }`}
              >
                {selectedIds.length} / 3
              </span>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-3 rounded-xl border-2 border-[#991b1b] bg-[#ef4444]/20 p-2 text-center text-xs font-bold text-[#fca5a5]">
              {errorMessage}
            </div>
          )}

          {/* Under 3 Pokemon Notice */}
          {!isLoading && deck.length > 0 && deck.length < 3 && (
            <div className="mb-4 rounded-xl border-2 border-[#b45309] bg-[#78350f]/80 p-2.5 text-center">
              <p className="text-xs font-bold text-[#fef3c7]">
                You have {deck.length} of 3 Pokémon needed to battle.
              </p>
              <p className="text-[11px] text-[#ffe272] mt-0.5 font-bold">
                Visit the Shop to recruit more Pokémon with your coins!
              </p>
            </div>
          )}

          {/* Loading State */}
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <div
                className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-spin"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                }}
              />
              <span className="text-xs font-bold text-[#ffe272] uppercase animate-pulse">
                Loading Pokémon Deck...
              </span>
            </div>
          ) : deck.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#fef3c7]">No Pokémon found in your deck!</p>
              <p className="text-xs text-[#fef3c7]/70">Complete onboarding to choose your starter Pokémon.</p>
            </div>
          ) : (
            /* Pokemon Collection Grid (Up to 6 slots) */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-5">
              {deck.map((poke) => {
                const isSelected = selectedIds.includes(poke.id);
                const slotIndex = selectedIds.indexOf(poke.id);
                const pokeName = poke.nickname || poke.pokemon?.name || "Pokémon";
                const spriteId = poke.pokemon?.sprite_url || poke.pokemon?.id || poke.pokemon_id;

                return (
                  <div
                    key={poke.id}
                    onClick={() => handleToggleSelect(poke.id)}
                    className={`
                      relative flex flex-col items-center p-3 rounded-2xl border-3 transition-all cursor-pointer select-none
                      ${
                        isSelected
                          ? "border-[#ffe272] bg-gradient-to-b from-[#a16207] to-[#713f12] shadow-[0_4px_0_#451a03] scale-102 ring-2 ring-[#ffe272]"
                          : "border-[#522b10] bg-black/25 hover:border-[#ffe272]/60 hover:bg-black/35 shadow-[0_3px_0_#2b1203]"
                      }
                    `}
                  >
                    {/* Selected Slot Badge */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 rounded-lg bg-[#22c55e] border border-[#14532d] px-2 py-0.5 text-[9px] font-black text-white shadow-[0_2px_0_#14532d] uppercase">
                        SLOT {slotIndex + 1}
                      </div>
                    )}

                    {/* Pokemon Sprite */}
                    <div className="relative h-20 w-20 flex items-center justify-center my-1">
                      <PokemonSprite
                        pokemonId={spriteId}
                        name={pokeName}
                        size={80}
                        className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                      />
                    </div>

                    {/* Info */}
                    <span className="text-sm font-black text-[#ffe272] uppercase truncate w-full text-center">
                      {pokeName}
                    </span>

                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#fef3c7]/80 mt-1">
                      <span>LV. {Math.min(100, Math.max(1, poke.level != null ? Number(poke.level) : 1))}</span>
                      <span>•</span>
                      <span>HP {poke.current_hp}</span>
                    </div>

                    {/* EXP Progress Bar */}
                    {(() => {
                      const pLvl = Math.min(100, Math.max(1, poke.level != null ? Number(poke.level) : 1));
                      const isMaxLvl = pLvl >= 100;
                      const reqXp = getRequiredXP(pLvl);
                      const xpWidth = isMaxLvl ? 100 : Math.min(100, Math.max(0, ((poke.xp || 0) / Math.max(1, reqXp)) * 100));

                      return (
                        <div className="w-full mt-1.5 px-1 space-y-0.5">
                          <div className="flex justify-between items-center text-[8px] font-black text-[#fef3c7]/75">
                            <span className="text-[#38bdf8]">EXP</span>
                            <span className="font-mono">
                              {isMaxLvl ? "MAX LEVEL" : `${poke.xp || 0} / ${reqXp} XP`}
                            </span>
                          </div>
                          <div className="w-full bg-black/60 rounded-full h-1.5 border border-black overflow-hidden p-[0.5px]">
                            <div
                              className="h-full bg-linear-to-r from-[#38bdf8] to-[#818cf8] rounded-full transition-all duration-300"
                              style={{ width: `${xpWidth}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    {/* Types */}
                    <div className="flex items-center gap-1 mt-1.5">
                      {poke.pokemon?.type1 && (
                        <span className="text-[9px] font-black uppercase bg-[#1e293b] text-[#38bdf8] px-1.5 py-0.5 rounded border border-[#334155]">
                          {poke.pokemon.type1}
                        </span>
                      )}
                      {poke.pokemon?.type2 && (
                        <span className="text-[9px] font-black uppercase bg-[#1e293b] text-[#f472b6] px-1.5 py-0.5 rounded border border-[#334155]">
                          {poke.pokemon.type2}
                        </span>
                      )}
                    </div>

                    {/* Release Button (Only available if user has > 3 Pokemon and this one is not currently selected) */}
                    {deck.length > 3 && !isSelected && (
                      <button
                        type="button"
                        onClick={(e) => handleReleasePokemon(e, poke.id)}
                        className="mt-2 text-[9px] font-bold text-[#fca5a5] hover:text-white bg-black/40 hover:bg-[#991b1b] px-2 py-0.5 rounded border border-[#ef4444]/40 uppercase transition-all"
                      >
                        Release
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t-2 border-[#522b10]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-[#fef3c7]/80 hover:text-white uppercase tracking-wider cursor-pointer"
            >
              [Cancel]
            </button>

            <PixelButton
              variant={selectedIds.length === 3 ? "green" : "locked"}
              size="lg"
              className="w-full sm:w-auto px-6"
              type="button"
              disabled={selectedIds.length !== 3 || isSaving}
              onClick={handleSaveDeck}
            >
              {isSaving
                ? "SAVING DECK..."
                : selectedIds.length === 3
                ? "CONFIRM BATTLE DECK (3/3)"
                : `SELECT 3 POKÉMON (${selectedIds.length}/3)`}
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
