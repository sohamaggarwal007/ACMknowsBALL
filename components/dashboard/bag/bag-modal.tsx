"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { sfx } from "../shared/sound-effects";
import BagPokemonCard from "./bag-pokemon-card";
import EvolutionModal from "../evolution-modal";
import {
  UserOwnedPokemon,
  BagModalProps,
} from "./types";

export default function BagModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  onInventoryChanged,
}: BagModalProps) {
  const [currentCoins, setCurrentCoins] = useState<number>(coins);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // User inventory state
  const [inventoryPokemon, setInventoryPokemon] = useState<UserOwnedPokemon[]>([]);
  const [userDeck, setUserDeck] = useState<UserOwnedPokemon[]>([]);

  // Direct evolution modal from bag
  const [evolvingPokemon, setEvolvingPokemon] = useState<UserOwnedPokemon | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string>("Trainer Bag Ready");
  const [isToastError, setIsToastError] = useState<boolean>(false);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setCurrentCoins(coins);
  }, [coins]);

  const showToast = useCallback((message: string, isError = false) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(message);
    setIsToastError(isError);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage("Trainer Bag Ready");
      setIsToastError(false);
    }, 4500);
  }, []);

  // Fetch user inventory
  const loadInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      const invRes = await fetch("/api/inventory");
      if (invRes.ok) {
        const invJson = await invRes.json();
        const invData = invJson.data || invJson;
        if (invData) {
          const deck = invData.pokemon || [];
          setUserDeck(deck);
          setInventoryPokemon(deck);
        }
      } else {
        throw new Error("Failed to load inventory");
      }
    } catch (err: any) {
      console.error("Failed to load inventory:", err);
      showToast(err.message || "Failed to load inventory", true);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isOpen) {
      loadInventory();
    }
  }, [isOpen, loadInventory]);

  const handleBack = () => {
    sfx.playBack();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 bg-black/80 backdrop-blur-[3px] select-none">
      {/* Outer Wooden Frame Container */}
      <div className="relative w-full h-[96vh] max-w-[98vw] bg-[#67381b] border-[4px] border-[#381a07] rounded-[24px] sm:rounded-[32px] shadow-[0_16px_36px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.18)] p-3 sm:p-5 md:p-6 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="text-center mt-1 sm:mt-2 mb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            {/* Bag Badge */}
            <div className="flex items-center gap-1.5 bg-[#311709] px-3 py-1.5 rounded-xl border-2 border-[#200e04] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <span className="font-press-start text-xs sm:text-sm text-[#86efac] tracking-wider uppercase">
                🎒 TRAINER BAG
              </span>
            </div>

            {/* Title in Center */}
            <h1 className="font-press-start text-lg sm:text-2xl text-[#ffe272] tracking-wider uppercase drop-shadow-[2px_2px_0_#381a07]">
              MY POKÉMON
            </h1>

            {/* Coin Balance Pill */}
            <div className="flex items-center gap-2 bg-[#3e2010] border-2 border-[#261206] rounded-xl px-3 sm:px-4 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <div className="h-4 w-4 rounded-full bg-[#facc15] border border-[#a16207] shadow-[0_1px_2px_rgba(0,0,0,0.5)] flex items-center justify-center">
                <div className="h-2 w-2 rounded-full border border-[#ca8a04]" />
              </div>
              <span className="font-press-start text-xs sm:text-sm text-[#ffe272] font-black tracking-wider">
                {currentCoins.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Subheader info badges */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 mt-1 flex-wrap">
            <span className="text-[10px] sm:text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border bg-black/40 text-[#fef08a] border-[#eab308]/40">
              COLLECTION: {userDeck.length} POKÉMON (UP TO 3 FOR BATTLE)
            </span>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 custom-scrollbar">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <div
                className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #22c55e 0 46%, #18242b 46% 54%, white 54% 100%)",
                }}
              />
              <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                Opening Bag...
              </span>
            </div>
          ) : (
            <div>
              {inventoryPokemon.length === 0 ? (
                <div className="py-16 text-center text-[#cbb393]">
                  <p className="font-press-start text-xs mb-2">
                    No Pokémon in your collection
                  </p>
                  <p className="text-xs">
                    Visit the Poké Market to recruit Pokémon with coins!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                  {inventoryPokemon.map((poke) => (
                    <BagPokemonCard
                      key={poke.id}
                      poke={poke}
                      onEvolve={(p) => setEvolvingPokemon(p)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="pt-3 sm:pt-4 mt-2 border-t border-[#4a2612] flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleBack}
            className="cursor-pointer px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#ff9e1f] hover:bg-[#ffa733] active:translate-y-1 border-2 border-[#3d1b00] text-xs sm:text-sm font-black text-[#fffde8] tracking-wider uppercase shadow-[0_4px_0_#2b1203] transition-transform"
          >
            ← BACK
          </button>

          {/* Toast / Notification Status */}
          <div className="flex-1 text-center min-w-[200px]">
            {toastMessage && (
              <span
                className={`font-press-start text-[10px] sm:text-xs transition-opacity duration-300 ${
                  isToastError
                    ? "text-[#f87171] drop-shadow-[1px_1px_0_#450a0a]"
                    : "text-[#ffe272] drop-shadow-[1px_1px_0_#2b1203]"
                }`}
              >
                {toastMessage}
              </span>
            )}
          </div>

          <div className="hidden sm:block text-[11px] font-bold text-[#cbb393]/80">
            TRAINER BAG READY
          </div>
        </div>
      </div>

      {/* Direct In-Bag Evolution Confirmation Modal */}
      {evolvingPokemon && evolvingPokemon.evolutionCandidate && (
        <EvolutionModal
          userPokemonId={evolvingPokemon.id}
          candidate={evolvingPokemon.evolutionCandidate}
          onEvolutionComplete={(name) => {
            setEvolvingPokemon(null);
            showToast(`🎉 Congratulations! Your Pokémon evolved into ${name}!`);
            loadInventory();
            if (onInventoryChanged) onInventoryChanged();
          }}
          onDecline={() => setEvolvingPokemon(null)}
        />
      )}
    </div>
  );
}
