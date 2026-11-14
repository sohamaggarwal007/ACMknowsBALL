"use client";

import React, { useState } from "react";
import Image from "next/image";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";
import {
  TrainerProfile,
  MARKET_CATALOG,
  SpeciesData,
  buyPokemon,
  sellPokemon,
  getPokemonSpriteUrl,
  CANONICAL_SPECIES,
} from "@/lib/gameState";

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TrainerProfile | null;
  onUpdateProfile: (newProfile: TrainerProfile) => void;
}

interface ItemListing {
  id: string;
  name: string;
  price: number;
  description: string;
  icon: string;
  category: "balls" | "potions" | "boosts";
}

const SHOP_ITEMS: ItemListing[] = [
  {
    id: "pokeball",
    name: "Poké Ball",
    price: 100,
    description: "Standard capture capsule used to catch wild Pokémon.",
    icon: "🔴",
    category: "balls",
  },
  {
    id: "greatball",
    name: "Great Ball",
    price: 250,
    description: "High-spec capsule providing a 1.5x higher catch rate.",
    icon: "🔵",
    category: "balls",
  },
  {
    id: "ultraball",
    name: "Ultra Ball",
    price: 600,
    description: "Ultra-grade capsule with 2x catch rate for rare encounters.",
    icon: "🟡",
    category: "balls",
  },
  {
    id: "potion",
    name: "Hyper Potion",
    price: 350,
    description: "Restores up to 120 HP to a single injured Pokémon.",
    icon: "🧪",
    category: "potions",
  },
  {
    id: "rarecandy",
    name: "Rare Candy",
    price: 1000,
    description: "Instantly levels up any companion Pokémon by 1 level.",
    icon: "🍬",
    category: "boosts",
  },
  {
    id: "maxrevive",
    name: "Max Revive",
    price: 800,
    description: "Revives a fainted Pokémon and restores 100% of its HP.",
    icon: "✨",
    category: "potions",
  },
];

export default function ShopModal({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<"buy_pokemon" | "sell_pokemon" | "items">("buy_pokemon");
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesData>(MARKET_CATALOG[0]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleBuyPokemon = (speciesId: number) => {
    if (!profile) return;
    const result = buyPokemon(profile, speciesId);
    if (result.success) {
      soundManager.playCoin();
      onUpdateProfile(result.newState);
      showToast(result.message);
    } else {
      soundManager.playLockRattle();
      showToast(result.message);
    }
  };

  const handleSellPokemon = (instanceId: string) => {
    if (!profile) return;
    const result = sellPokemon(profile, instanceId);
    if (result.success) {
      soundManager.playCoin();
      onUpdateProfile(result.newState);
      showToast(result.message);
    } else {
      soundManager.playLockRattle();
      showToast(result.message);
    }
  };

  const handleBuyItem = (item: ItemListing) => {
    if (!profile) return;
    if (profile.balance < item.price) {
      soundManager.playLockRattle();
      showToast(`Not enough coins! You need $${item.price}.`);
      return;
    }
    soundManager.playCoin();
    const updatedState: TrainerProfile = {
      ...profile,
      balance: profile.balance - item.price,
    };
    onUpdateProfile(updatedState);
    showToast(`Purchased 1x ${item.name}!`);
  };

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  const allOwnedPokemon = profile ? [...profile.party, ...profile.storage] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn select-none">
      <div className="relative w-full max-w-2xl rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2.5 shadow-[0_10px_0_#230f03,0_16px_32px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#a1551c] bg-gradient-to-b from-[#834215] to-[#512507] p-4 sm:p-5">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#3e1d08] pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#b45309] bg-[#f59e0b] shadow-[0_3px_0_#92400e]">
                <span className="text-xl">🏪</span>
              </div>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe272] pixel-text-dark uppercase">
                  POKÉMON MART
                </h2>
                <p className="text-[10px] text-amber-200/80 font-mono">
                  Official Canonical League Vendor
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {profile && (
                <div className="rounded-xl border-2 border-[#3e1d08] bg-[#3a1905] px-3 py-1 font-press-start text-[10px] text-[#ffe272] shadow-inner">
                  💰 ${profile.balance}
                </div>
              )}

              <button
                onClick={handleClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-3 flex items-center gap-2 border-b border-[#3e1d08] pb-2 overflow-x-auto">
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab("buy_pokemon");
              }}
              className={`rounded-xl px-3 py-1.5 font-press-start text-[9px] sm:text-[10px] transition-all cursor-pointer ${
                activeTab === "buy_pokemon"
                  ? "bg-[#f59e0b] text-black border-2 border-[#92400e] font-black shadow-[0_2px_0_#92400e]"
                  : "bg-black/40 text-amber-200 hover:bg-black/60"
              }`}
            >
              🐾 BUY POKÉMON
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab("sell_pokemon");
              }}
              className={`rounded-xl px-3 py-1.5 font-press-start text-[9px] sm:text-[10px] transition-all cursor-pointer ${
                activeTab === "sell_pokemon"
                  ? "bg-[#f59e0b] text-black border-2 border-[#92400e] font-black shadow-[0_2px_0_#92400e]"
                  : "bg-black/40 text-amber-200 hover:bg-black/60"
              }`}
            >
              🪙 SELL POKÉMON ({allOwnedPokemon.length})
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab("items");
              }}
              className={`rounded-xl px-3 py-1.5 font-press-start text-[9px] sm:text-[10px] transition-all cursor-pointer ${
                activeTab === "items"
                  ? "bg-[#f59e0b] text-black border-2 border-[#92400e] font-black shadow-[0_2px_0_#92400e]"
                  : "bg-black/40 text-amber-200 hover:bg-black/60"
              }`}
            >
              🎒 ITEMS & BALLS
            </button>
          </div>

          {/* Toast Notification */}
          {toastMessage && (
            <div className="mt-2.5 rounded-xl border border-amber-300 bg-amber-950 px-3 py-1.5 text-center font-press-start text-[9px] text-amber-200 shadow animate-bounce">
              {toastMessage}
            </div>
          )}

          {/* TAB 1: BUY POKÉMON */}
          {activeTab === "buy_pokemon" && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3 max-h-[360px] overflow-hidden">
              
              {/* Pokémon Grid (Left 7 cols) */}
              <div className="md:col-span-7 grid grid-cols-2 gap-2 overflow-y-auto max-h-[350px] pr-1">
                {MARKET_CATALOG.map((species) => {
                  const isSelected = selectedSpecies.id === species.id;
                  const canAfford = profile ? profile.balance >= (species.price || 0) : false;

                  return (
                    <div
                      key={species.id}
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedSpecies(species);
                      }}
                      className={`rounded-2xl border-2 p-2.5 flex flex-col items-center text-center cursor-pointer transition-all ${
                        isSelected
                          ? "border-[#ffe272] bg-[#5a2a0a] ring-2 ring-[#ffe272]/70 shadow-lg scale-[1.02]"
                          : "border-[#3e1d08] bg-[#3a1905]/80 hover:bg-[#4d2207]"
                      }`}
                    >
                      <div className="relative h-16 w-16 flex items-center justify-center">
                        <Image
                          src={getPokemonSpriteUrl(species.id)}
                          alt={species.name}
                          width={64}
                          height={64}
                          className="object-contain [image-rendering:pixelated]"
                          unoptimized
                        />
                      </div>

                      <div className="mt-1 font-press-start text-[10px] font-black text-amber-200 truncate w-full">
                        {species.name}
                      </div>

                      <div className="mt-0.5 flex gap-1 justify-center">
                        {species.types.map((t) => (
                          <span
                            key={t}
                            className="rounded px-1.5 py-0.2 font-press-start text-[7px] bg-black/50 text-[#fed7aa] uppercase"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className={`mt-2 font-press-start text-[10px] font-black ${
                        canAfford ? "text-[#ffe272]" : "text-red-400"
                      }`}>
                        ${species.price}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detail & Buy Card (Right 5 cols) */}
              <div className="md:col-span-5 rounded-2xl border-2 border-[#3e1d08] bg-[#311403]/90 p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-center bg-black/40 rounded-xl p-3 border border-[#4d2207]">
                    <div className="relative h-24 w-24">
                      <Image
                        src={getPokemonSpriteUrl(selectedSpecies.id)}
                        alt={selectedSpecies.name}
                        width={96}
                        height={96}
                        className="object-contain [image-rendering:pixelated] animate-float"
                        unoptimized
                      />
                    </div>
                  </div>

                  <div className="mt-2 text-center">
                    <h3 className="font-press-start text-xs font-black text-[#ffe272] uppercase">
                      {selectedSpecies.name}
                    </h3>
                    <div className="mt-1 flex justify-center gap-1">
                      {selectedSpecies.types.map((t) => (
                        <span
                          key={t}
                          className="rounded px-2 py-0.5 font-press-start text-[8px] bg-black/60 text-amber-100 uppercase"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="mt-2 text-[10px] text-amber-100/80 font-mono leading-relaxed text-center">
                    {selectedSpecies.description}
                  </p>

                  {/* Stats snippet */}
                  <div className="mt-2.5 rounded-lg bg-black/40 p-2 font-mono text-[9px] text-amber-200/90 space-y-1">
                    <div className="flex justify-between">
                      <span>BASE HP:</span>
                      <span className="font-bold text-white">{selectedSpecies.baseHp}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ATTACK:</span>
                      <span className="font-bold text-white">{selectedSpecies.attack}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SPEED:</span>
                      <span className="font-bold text-white">{selectedSpecies.speed}</span>
                    </div>
                    {selectedSpecies.evolvesAtLevel && (
                      <div className="flex justify-between text-amber-400">
                        <span>EVOLVES AT:</span>
                        <span className="font-bold">LV. {selectedSpecies.evolvesAtLevel}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <PixelButton
                    variant={profile && profile.balance >= (selectedSpecies.price || 0) ? "yellow" : "locked"}
                    size="md"
                    className="w-full"
                    soundEffect="coin"
                    disabled={!profile || profile.balance < (selectedSpecies.price || 0)}
                    onClick={() => handleBuyPokemon(selectedSpecies.id)}
                  >
                    {!profile || profile.balance < (selectedSpecies.price || 0)
                      ? "INSUFFICIENT COINS"
                      : `ADOPT FOR $${selectedSpecies.price}`}
                  </PixelButton>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SELL POKÉMON */}
          {activeTab === "sell_pokemon" && (
            <div className="mt-3 max-h-[350px] overflow-y-auto space-y-2.5 pr-1">
              {allOwnedPokemon.length <= 1 ? (
                <div className="rounded-2xl border-2 border-[#3e1d08] bg-black/40 p-6 text-center font-press-start text-xs text-amber-200">
                  ⚠️ You must keep at least one companion Pokémon in your party!
                </div>
              ) : (
                allOwnedPokemon.map((pk) => {
                  const species = CANONICAL_SPECIES[pk.speciesId];
                  const basePrice = species?.price || 300;
                  const refund = Math.floor(basePrice * 0.7) + (pk.level - 5) * 20;

                  return (
                    <div
                      key={pk.instanceId}
                      className="rounded-2xl border-2 border-[#3e1d08] bg-[#3a1905]/85 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 rounded-xl bg-black/40 flex items-center justify-center overflow-hidden border border-[#4d2207]">
                          <Image
                            src={getPokemonSpriteUrl(pk.speciesId)}
                            alt={pk.name}
                            width={56}
                            height={56}
                            className="object-contain [image-rendering:pixelated]"
                            unoptimized
                          />
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-press-start text-xs font-black text-amber-200">
                              {pk.name}
                            </span>
                            <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                              Lv.{pk.level}
                            </span>
                          </div>

                          <div className="mt-1 font-mono text-[10px] text-amber-100/70">
                            HP: {pk.currentHp}/{pk.maxHp} • Attack: {pk.attack}
                          </div>

                          <div className="mt-1 text-emerald-400 font-press-start text-[9px]">
                            MARKET VALUE: +${refund} COINS
                          </div>
                        </div>
                      </div>

                      <PixelButton
                        variant="red"
                        size="sm"
                        soundEffect="coin"
                        onClick={() => handleSellPokemon(pk.instanceId)}
                      >
                        SELL (+${refund})
                      </PixelButton>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: ITEMS & BALLS */}
          {activeTab === "items" && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[350px] overflow-y-auto pr-1">
              {SHOP_ITEMS.map((item) => {
                const canAfford = profile ? profile.balance >= item.price : false;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border-2 border-[#3e1d08] bg-[#3a1905]/80 p-3 flex flex-col justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl shrink-0">{item.icon}</span>
                      <div className="min-w-0">
                        <h4 className="font-press-start text-[11px] font-black text-amber-200 truncate">
                          {item.name}
                        </h4>
                        <p className="mt-1 text-[10px] text-amber-100/80 font-mono leading-tight">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#4d2207]">
                      <span className="font-press-start text-[10px] font-black text-[#ffe272]">
                        ${item.price}
                      </span>
                      <PixelButton
                        variant={canAfford ? "yellow" : "locked"}
                        size="sm"
                        disabled={!canAfford}
                        onClick={() => handleBuyItem(item)}
                      >
                        BUY
                      </PixelButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
