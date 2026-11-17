"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import ItemSprite from "@/components/ui/item-sprite";

/* =========================================================================
   Web Audio Retro Sound Effects Utility
   ========================================================================= */
class SoundEffects {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTabClick() {
    try {
      const ctx = this.initCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  playBuySuccess() {
    try {
      const ctx = this.initCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(987.77, now);
      osc1.frequency.setValueAtTime(1318.51, now + 0.08);
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.28);
    } catch {}
  }

  playError() {
    try {
      const ctx = this.initCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.setValueAtTime(130, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {}
  }

  playBack() {
    try {
      const ctx = this.initCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(220, now + 0.05);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }
}

const sfx = new SoundEffects();

/* =========================================================================
   Types & Interfaces
   ========================================================================= */
export type MarketTab = "pokemon" | "potions" | "gemstones";

export interface ShopPokemon {
  id: string;
  pokedex_id: number;
  name: string;
  types: string[];
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  price: number;
  sprite_url: string;
  orbLetter: string;
  orbGradient: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: "potion" | "stone" | "gem";
  price: number;
  description: string;
  sprite_url: string;
  effect_type: "heal" | "evolve" | "boost_atk" | "boost_def" | "boost_spd";
  effect_value: number;
  effects?: {
    pokemon_name: string;
    target_pokemon_name: string;
    description?: string;
  }[];
}

export interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins?: number;
  onCoinsChange?: (newCoins: number) => void;
  ownedPokemonIds?: (string | number)[];
  onPokemonBought?: (pokemon: any) => void;
  onPotionBought?: (potion: any) => void;
  onGemStoneBought?: (stone: any) => void;
}

const typePillColors: Record<string, string> = {
  NORMAL: "bg-[#9ca3af] text-black",
  FLYING: "bg-[#60a5fa] text-white",
  ROCK: "bg-[#a89050] text-white",
  WATER: "bg-[#38bdf8] text-black",
  ELECTRIC: "bg-[#facc15] text-black",
  DRAGON: "bg-[#818cf8] text-white",
  FIRE: "bg-[#ef4444] text-white",
  GRASS: "bg-[#22c55e] text-white",
  POISON: "bg-[#a855f7] text-white",
  GHOST: "bg-[#6366f1] text-white",
  HEALING: "bg-[#34d399] text-black",
  EVOLUTION: "bg-[#a855f7] text-white",
};

export default function InventoryModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  ownedPokemonIds = [],
  onPokemonBought,
  onPotionBought,
  onGemStoneBought,
}: InventoryModalProps) {
  const [activeTab, setActiveTab] = useState<MarketTab>("pokemon");
  const [currentCoins, setCurrentCoins] = useState<number>(coins);
  const [catalog, setCatalog] = useState<{
    pokemon: ShopPokemon[];
    potions: ShopItem[];
    stones: ShopItem[];
    gems: ShopItem[];
    minutesUntilRotation?: number;
  }>({
    pokemon: [],
    potions: [],
    stones: [],
    gems: [],
    minutesUntilRotation: 30,
  });

  const [ownedIds, setOwnedIds] = useState<Set<string | number>>(
    new Set(ownedPokemonIds)
  );
  const [ownedItemCounts, setOwnedItemCounts] = useState<Record<string, number>>(
    {}
  );
  const [userDeck, setUserDeck] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  // Target selection modal when using an item
  const [usingItem, setUsingItem] = useState<ShopItem | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string>(
    "Welcome to the Poké Market!"
  );
  const [isToastError, setIsToastError] = useState<boolean>(false);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync external coins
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
      setToastMessage("Team PokéDex Ready");
      setIsToastError(false);
    }, 4500);
  }, []);

  // Fetch live shop catalog and inventory data from backend
  const loadMarketData = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);

    try {
      const [shopRes, invRes] = await Promise.all([
        fetch("/api/shop"),
        fetch("/api/inventory"),
      ]);

      if (shopRes.ok) {
        const shopJson = await shopRes.json();
        const data = shopJson.data || shopJson;
        if (data) {
          setCatalog({
            pokemon: data.pokemon || [],
            potions: data.potions || [],
            stones: data.stones || [],
            gems: data.gems || [],
            minutesUntilRotation: data.minutesUntilRotation || 30,
          });
        }
      }

      if (invRes.ok) {
        const invJson = await invRes.json();
        const invData = invJson.data || invJson;
        if (invData) {
          const counts: Record<string, number> = {};
          for (const item of invData.items || []) {
            counts[item.item_id] = (counts[item.item_id] || 0) + item.quantity;
          }
          setOwnedItemCounts(counts);

          const deck = invData.pokemon || [];
          setUserDeck(deck);

          const owned = new Set<string | number>();
          for (const p of deck) {
            if (p.pokemon_id) owned.add(p.pokemon_id);
            if (p.pokemon?.id) owned.add(p.pokemon.id);
            if (p.pokemon?.pokedex_id) owned.add(p.pokemon.pokedex_id);
          }
          for (const id of ownedPokemonIds) {
            owned.add(id);
          }
          setOwnedIds(owned);
        }
      }
    } catch (err: any) {
      console.error("Market fetch error:", err);
      showToast("Failed to load live shop catalog", true);
    } finally {
      setIsLoading(false);
    }
  }, [isOpen, ownedPokemonIds, showToast]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  const handleTabChange = (tab: MarketTab) => {
    sfx.playTabClick();
    setActiveTab(tab);
  };

  // Buy Pokémon from live backend
  const handleBuyPokemon = async (pokemon: ShopPokemon) => {
    if (ownedIds.has(pokemon.id) || ownedIds.has(pokemon.pokedex_id)) {
      showToast("You already own this Pokémon!", true);
      return;
    }

    if (userDeck.length >= 6) {
      sfx.playError();
      showToast(
        "Deck is full (6/6)! You can only hold 6 Pokémon at a time (and fight with 3).",
        true
      );
      return;
    }

    if (currentCoins < pokemon.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${pokemon.price - currentCoins} more.`,
        true
      );
      return;
    }

    setPurchasingId(pokemon.id);

    try {
      const res = await fetch("/api/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "pokemon",
          itemId: pokemon.id,
          price: pokemon.price,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Purchase failed");
      }

      const nextCoins = json.data?.coins ?? (currentCoins - pokemon.price);
      setCurrentCoins(nextCoins);
      onCoinsChange?.(nextCoins);

      const updated = new Set(ownedIds);
      updated.add(pokemon.id);
      updated.add(pokemon.pokedex_id);
      setOwnedIds(updated);

      sfx.playBuySuccess();
      showToast(`${pokemon.name} joined your team!`);
      onPokemonBought?.(pokemon);
      loadMarketData();
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to buy Pokémon", true);
    } finally {
      setPurchasingId(null);
    }
  };

  // Buy Item (Potion / Stone / Gem) from live backend
  const handleBuyItem = async (item: ShopItem) => {
    if (currentCoins < item.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${item.price - currentCoins} more.`,
        true
      );
      return;
    }

    setPurchasingId(item.id);

    try {
      const res = await fetch("/api/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "item",
          itemId: item.id,
          price: item.price,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Purchase failed");
      }

      const nextCoins = json.data?.coins ?? (currentCoins - item.price);
      setCurrentCoins(nextCoins);
      onCoinsChange?.(nextCoins);

      const nextQty = (ownedItemCounts[item.id] || 0) + 1;
      setOwnedItemCounts({ ...ownedItemCounts, [item.id]: nextQty });

      sfx.playBuySuccess();
      showToast(`Purchased 1x ${item.name}! (Bag: ${nextQty})`);

      if (item.category === "potion") onPotionBought?.(item);
      if (item.category === "stone") onGemStoneBought?.(item);
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to purchase item", true);
    } finally {
      setPurchasingId(null);
    }
  };

  // Use Item on a selected Pokémon
  const handleUseItemOnPokemon = async (targetUserPokemonId: string) => {
    if (!usingItem) return;

    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: usingItem.id,
          userPokemonId: targetUserPokemonId,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Failed to use item");
      }

      sfx.playBuySuccess();
      showToast(json.data?.message || `Used ${usingItem.name}!`);

      // Decrement local inventory
      const currentQty = ownedItemCounts[usingItem.id] || 1;
      setOwnedItemCounts({
        ...ownedItemCounts,
        [usingItem.id]: Math.max(0, currentQty - 1),
      });

      setUsingItem(null);
      loadMarketData();
      onPokemonBought?.(null);
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to use item", true);
    }
  };

  const handleBack = () => {
    sfx.playBack();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/75 backdrop-blur-[3px] select-none">
      {/* Outer Wooden Frame Container */}
      <div className="relative w-full max-w-4xl bg-[#67381b] border-[4px] border-[#381a07] rounded-[28px] sm:rounded-[36px] shadow-[0_16px_36px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.18)] p-4 sm:p-6 md:p-8 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Protruding Top Badge */}
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#e84343] border-2 border-[#801428] rounded-full px-5 py-1 shadow-[0_4px_0_#4a0b16] z-10 flex items-center justify-center">
          <span className="text-[10px] sm:text-[11px] font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#4a0b16]">
            TRAINER SHOP
          </span>
        </div>

        {/* Modal Header */}
        <div className="text-center mt-1 sm:mt-2 mb-3 sm:mb-4">
          <h1 className="font-press-start text-xl sm:text-2xl md:text-3xl text-[#ffe272] tracking-wider uppercase drop-shadow-[2px_2px_0_#381a07]">
            THE POKÉ MARKET
          </h1>
          <div className="flex items-center justify-center gap-2 sm:gap-3 mt-1.5 flex-wrap">
            <span className="text-[10px] sm:text-xs font-mono font-bold bg-black/40 text-[#a5f3fc] px-2.5 py-0.5 rounded-full border border-[#0891b2]/40">
              ROTATING EVERY 30 MINS • NEXT IN {catalog.minutesUntilRotation || 30}m
            </span>
            <span
              className={`text-[10px] sm:text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                userDeck.length >= 6
                  ? "bg-[#7f1d1d]/70 text-[#fca5a5] border-[#ef4444]/60"
                  : "bg-black/40 text-[#fef08a] border-[#eab308]/40"
              }`}
            >
              DECK: {userDeck.length}/6 POKÉMON (3 FOR BATTLE)
            </span>
          </div>
        </div>

        {/* Navigation Tabs & Balance Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4 sm:mb-5">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleTabChange("pokemon")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "pokemon"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Pokémon ({catalog.pokemon.length})
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("potions")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "potions"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Potions ({catalog.potions.length})
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("gemstones")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "gemstones"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Gem Stones ({catalog.stones.length + catalog.gems.length})
            </button>
          </div>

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

        {/* Scrollable Catalog Area */}
        <div className="flex-1 overflow-y-auto pr-1 pb-2 custom-scrollbar max-h-[56vh]">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <div
                className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                }}
              />
              <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                Fetching Live Catalog...
              </span>
            </div>
          ) : (
            <>
              {/* TAB 1: POKÉMON GRID (Dynamic 6 Rotated Pokémon) */}
              {activeTab === "pokemon" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {catalog.pokemon.map((pokemon) => {
                    const isOwned =
                      ownedIds.has(pokemon.id) ||
                      ownedIds.has(pokemon.pokedex_id);
                    const isBuying = purchasingId === pokemon.id;

                    return (
                      <div
                        key={pokemon.id}
                        className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                      >
                        {/* 3D Sphere Orb & Foreground Sprite */}
                        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                          <div
                            className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)]"
                            style={{ background: pokemon.orbGradient }}
                          >
                            <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                              {pokemon.orbLetter}
                            </span>
                          </div>

                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                            <PokemonSprite
                              pokemonId={pokemon.pokedex_id}
                              src={pokemon.sprite_url}
                              name={pokemon.name}
                              size={76}
                              className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                            />
                          </div>
                        </div>

                        {/* Name */}
                        <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                          {pokemon.name}
                        </h2>

                        {/* Type Badges */}
                        <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
                          {pokemon.types.map((type) => (
                            <span
                              key={type}
                              className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                                typePillColors[type] || "bg-stone-600 text-white"
                              }`}
                            >
                              {type}
                            </span>
                          ))}
                        </div>

                        {/* Real Base Stats */}
                        <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] sm:text-[11px] font-mono text-[#d6c7af]">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-bold text-[#b8a48b]">HP</span>
                            <span className="font-black text-[#fef3c7]">
                              {pokemon.hp}
                            </span>
                            <span className="font-bold text-[#b8a48b] ml-4">
                              ATK
                            </span>
                            <span className="font-black text-[#fef3c7]">
                              {pokemon.attack}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#b8a48b]">DEF</span>
                            <span className="font-black text-[#fef3c7]">
                              {pokemon.defense}
                            </span>
                            <span className="font-bold text-[#b8a48b] ml-4">
                              SPD
                            </span>
                            <span className="font-black text-[#fef3c7]">
                              {pokemon.speed}
                            </span>
                          </div>
                        </div>

                        {/* Action Button */}
                        <div className="w-full mt-1">
                          {isOwned ? (
                            <div className="w-full py-2 rounded-xl bg-[#231208] border border-[#170b04] text-center font-press-start text-[10px] sm:text-xs text-[#8c7464] tracking-wider uppercase cursor-default">
                              OWNED
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBuying}
                              onClick={() => handleBuyPokemon(pokemon)}
                              className="cursor-pointer w-full py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] sm:text-xs text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                            >
                              <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                              <span>{isBuying ? "BUYING..." : `${pokemon.price} BUY`}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: POTIONS GRID */}
              {activeTab === "potions" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {catalog.potions.map((potion) => {
                    const count = ownedItemCounts[potion.id] || 0;
                    const isBuying = purchasingId === potion.id;

                    return (
                      <div
                        key={potion.id}
                        className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                      >
                        {/* Sprite */}
                        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                          <div className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center bg-gradient-to-br from-[#9333ea] to-[#4c1d95] shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)]">
                            <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                              {potion.name.charAt(0)}
                            </span>
                          </div>

                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                            {potion.sprite_url ? (
                              <Image
                                src={potion.sprite_url}
                                alt={potion.name}
                                width={54}
                                height={54}
                                className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
                                unoptimized
                              />
                            ) : (
                              <ItemSprite itemName={potion.name} size={54} />
                            )}
                          </div>
                        </div>

                        {/* Name */}
                        <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                          {potion.name}
                        </h2>

                        {/* Category & Effect Value */}
                        <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
                          <span className="text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#10b981] text-black shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                            HEALING
                          </span>
                          <span className="text-[10px] font-bold text-[#bbf7d0]">
                            {potion.effect_value >= 900
                              ? "Full HP Restore"
                              : `+${potion.effect_value} HP Recovery`}
                          </span>
                        </div>

                        {/* Description */}
                        <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] leading-relaxed text-center min-h-[44px] flex items-center justify-center">
                          <p>{potion.description}</p>
                        </div>

                        {/* Buttons: Buy and Use */}
                        <div className="w-full mt-1 flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBuying}
                              onClick={() => handleBuyItem(potion)}
                              className="cursor-pointer flex-1 py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              <div className="h-2.5 w-2.5 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                              <span>{isBuying ? "..." : `${potion.price} BUY`}</span>
                            </button>

                            {count > 0 && (
                              <button
                                type="button"
                                onClick={() => setUsingItem(potion)}
                                className="cursor-pointer px-3 py-2 rounded-xl bg-[#15803d] hover:bg-[#16a34a] active:translate-y-0.5 border-2 border-[#052e16] text-center font-press-start text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#052e16]"
                              >
                                USE
                              </button>
                            )}
                          </div>

                          {count > 0 && (
                            <span className="text-center text-[10px] font-bold text-[#cbb393]">
                              In Bag: <span className="text-[#ffe272]">{count}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: GEM STONES & EVOLUTION ITEMS */}
              {activeTab === "gemstones" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {[...catalog.stones, ...catalog.gems].map((stone) => {
                    const count = ownedItemCounts[stone.id] || 0;
                    const isBuying = purchasingId === stone.id;

                    // Display evolution target text
                    const evolvesTargetText =
                      stone.effects && stone.effects.length > 0
                        ? `Evolves: ${stone.effects
                            .map((e) => e.pokemon_name.toUpperCase())
                            .join(", ")}`
                        : stone.category === "gem"
                        ? "Stat Booster Gem"
                        : "Evolution Catalyst";

                    return (
                      <div
                        key={stone.id}
                        className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                      >
                        {/* Sprite */}
                        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                          <div className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center bg-gradient-to-br from-[#ea580c] to-[#7c2d12] shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)]">
                            <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                              {stone.name.charAt(0)}
                            </span>
                          </div>

                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                            {stone.sprite_url ? (
                              <Image
                                src={stone.sprite_url}
                                alt={stone.name}
                                width={54}
                                height={54}
                                className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
                                unoptimized
                              />
                            ) : (
                              <ItemSprite itemName={stone.name} size={54} />
                            )}
                          </div>
                        </div>

                        {/* Name */}
                        <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                          {stone.name}
                        </h2>

                        {/* Badges */}
                        <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#7c3aed] text-white">
                            {stone.category === "stone" ? "EVOLUTION" : "STAT GEM"}
                          </span>
                        </div>

                        {/* Targets Box */}
                        <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] text-center min-h-[44px] flex flex-col justify-center">
                          <span className="font-bold text-[#fef3c7]">
                            {evolvesTargetText}
                          </span>
                          <span className="text-[9px] text-[#9ca3af] mt-0.5">
                            {stone.description}
                          </span>
                        </div>

                        {/* Buttons: Buy and Use */}
                        <div className="w-full mt-1 flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBuying}
                              onClick={() => handleBuyItem(stone)}
                              className="cursor-pointer flex-1 py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              <div className="h-2.5 w-2.5 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                              <span>{isBuying ? "..." : `${stone.price} BUY`}</span>
                            </button>

                            {count > 0 && (
                              <button
                                type="button"
                                onClick={() => setUsingItem(stone)}
                                className="cursor-pointer px-3 py-2 rounded-xl bg-[#7c3aed] hover:bg-[#8b5cf6] active:translate-y-0.5 border-2 border-[#3b0764] text-center font-press-start text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#3b0764]"
                              >
                                USE
                              </button>
                            )}
                          </div>

                          {count > 0 && (
                            <span className="text-center text-[10px] font-bold text-[#cbb393]">
                              Owned: <span className="text-[#ffe272]">{count}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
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
            TEAM POKÉDEX READY
          </div>
        </div>
      </div>

      {/* Target Pokémon Selection Sub-Modal for Using Item */}
      {usingItem && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#542d13] border-[3px] border-[#291204] rounded-3xl p-5 shadow-[0_12px_28px_rgba(0,0,0,0.9)] text-center">
            <h3 className="font-press-start text-sm text-[#ffe272] uppercase mb-1">
              USE {usingItem.name}
            </h3>
            <p className="text-xs text-[#e8d5b5] mb-4">
              Select a partner Pokémon to apply this effect:
            </p>

            <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-1">
              {userDeck.length === 0 ? (
                <p className="text-xs text-[#cbb393] py-4">No Pokémon in deck</p>
              ) : (
                userDeck.map((p) => {
                  const pokeName = (p.pokemon?.name || "Pokémon").toUpperCase();
                  const hp = p.current_hp ?? p.pokemon?.hp ?? 50;
                  const maxHp = p.pokemon?.hp ?? 50;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleUseItemOnPokemon(p.id)}
                      className="cursor-pointer flex items-center justify-between p-3 rounded-2xl bg-[#3a1d0b] hover:bg-[#4a260f] border-2 border-[#200e03] text-left transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <PokemonSprite
                          pokemonId={p.pokemon?.sprite_url || p.pokemon?.id}
                          src={p.pokemon?.sprite_url}
                          name={pokeName}
                          size={44}
                        />
                        <div>
                          <span className="font-press-start text-[11px] text-[#ffe272] block">
                            {p.nickname || pokeName}
                          </span>
                          <span className="text-[10px] text-[#cbb393] font-mono">
                            LV. {p.level || 5} • HP: {hp}/{maxHp}
                          </span>
                        </div>
                      </div>

                      <span className="text-[10px] font-black uppercase text-[#86efac] px-2.5 py-1 rounded-lg bg-black/40 border border-[#86efac]/30">
                        APPLY
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={() => setUsingItem(null)}
              className="cursor-pointer mt-4 px-4 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] border-2 border-[#261206] text-xs font-black text-[#e8d5b5] uppercase"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
