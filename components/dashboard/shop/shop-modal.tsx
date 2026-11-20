"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { sfx } from "../shared/sound-effects";
import ShopPokemonCard from "./shop-pokemon-card";
import ShopEeveeEvolutionCard from "./shop-eevee-evolution-card";
import ShopMoveSelectModal from "./shop-move-select-modal";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import ItemSprite from "@/components/ui/item-sprite";
import {
  ShopTab,
  ShopPokemon,
  EeveeEvolution,
  ShopModalProps,
  RARITY_ORDER,
  RARITY_CONFIG,
} from "./types";

export default function ShopModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  ownedPokemonIds = [],
  onPokemonBought,
  onPokemonEvolved,
}: ShopModalProps) {
  // Tabs: "pokemon" | "evolve"
  const [activeTab, setActiveTab] = useState<ShopTab>("pokemon");

  // Pokémon Filter
  const [rarityFilter, setRarityFilter] = useState<string>("all");

  const [currentCoins, setCurrentCoins] = useState<number>(coins);

  // Pokémon Shop catalog
  const [shopPokemon, setShopPokemon] = useState<ShopPokemon[] | null>(null);
  const [isPokemonLoading, setIsPokemonLoading] = useState<boolean>(false);

  // Eevee Evolutions catalog from DB
  const [eeveeEvolutions, setEeveeEvolutions] = useState<EeveeEvolution[] | null>(null);
  const [isEvolutionsLoading, setIsEvolutionsLoading] = useState<boolean>(false);

  // User Owned & Deck tracking
  const [ownedIds, setOwnedIds] = useState<Set<string | number>>(
    new Set(ownedPokemonIds)
  );
  const [userDeckCount, setUserDeckCount] = useState<number>(0);
  const [userEevees, setUserEevees] = useState<any[]>([]);
  const [selectedEeveeId, setSelectedEeveeId] = useState<string | null>(null);

  // Action states
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [confirmingEvolution, setConfirmingEvolution] = useState<EeveeEvolution | null>(null);
  const [moveSelectPokemon, setMoveSelectPokemon] = useState<ShopPokemon | null>(null);
  const [isEvolving, setIsEvolving] = useState<boolean>(false);
  const [evolutionSuccess, setEvolutionSuccess] = useState<any | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string>("Welcome to the Poké Market!");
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
      setToastMessage("Poké Market Ready");
      setIsToastError(false);
    }, 4500);
  }, []);

  // Fetch user inventory summary (track owned Pokémon, deck count, and Eevees owned)
  const loadUserInventorySummary = useCallback(async () => {
    try {
      const invRes = await fetch("/api/inventory");
      if (invRes.ok) {
        const invJson = await invRes.json();
        const invData = invJson.data || invJson;
        if (invData) {
          const deck = invData.pokemon || [];
          setUserDeckCount(deck.length);

          const owned = new Set<string | number>();
          for (const p of deck) {
            if (p.pokemon_id) owned.add(p.pokemon_id);
            if (p.pokemon?.id) owned.add(p.pokemon.id);
            if (p.pokemon?.sprite_url) owned.add(p.pokemon.sprite_url);
          }
          for (const id of ownedPokemonIds) {
            owned.add(id);
          }
          setOwnedIds(owned);

          // Detect owned Eevee(s)
          const eevees = deck.filter((p: any) => {
            const speciesName = (p.pokemon?.name || p.name || "").toLowerCase();
            return speciesName === "eevee";
          });
          setUserEevees(eevees);
          if (eevees.length > 0) {
            setSelectedEeveeId((prev) =>
              prev && eevees.some((e: any) => e.id === prev) ? prev : eevees[0].id
            );
          } else {
            setSelectedEeveeId(null);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load inventory summary for shop:", err);
    }
  }, [ownedPokemonIds]);

  // Lazy fetch Pokémon shop data on demand
  const loadPokemonData = useCallback(async () => {
    setIsPokemonLoading(true);
    try {
      const res = await fetch("/api/shop/pokemon");
      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        setShopPokemon(data.pokemon || []);
      } else {
        throw new Error("Failed to load shop Pokémon");
      }
    } catch (err: any) {
      console.error("Pokemon shop fetch error:", err);
      showToast("Failed to load shop Pokémon", true);
    } finally {
      setIsPokemonLoading(false);
    }
  }, [showToast]);

  // Lazy fetch Eevee Evolutions from DB on demand
  const loadEeveeEvolutions = useCallback(async () => {
    setIsEvolutionsLoading(true);
    try {
      const res = await fetch("/api/shop/evolve");
      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        setEeveeEvolutions(data.evolutions || []);
      } else {
        throw new Error("Failed to load Eevee evolutions");
      }
    } catch (err: any) {
      console.error("Eevee evolutions fetch error:", err);
      showToast("Failed to load evolutions from database", true);
    } finally {
      setIsEvolutionsLoading(false);
    }
  }, [showToast]);

  // When modal opens, load inventory summary and fetch active tab
  useEffect(() => {
    if (!isOpen) return;
    loadUserInventorySummary();

    if (activeTab === "pokemon" && !shopPokemon) {
      loadPokemonData();
    } else if (activeTab === "evolve" && !eeveeEvolutions) {
      loadEeveeEvolutions();
    }
  }, [
    isOpen,
    activeTab,
    shopPokemon,
    eeveeEvolutions,
    loadUserInventorySummary,
    loadPokemonData,
    loadEeveeEvolutions,
  ]);

  // Tab switch handlers
  const handleSelectPokemonTab = () => {
    sfx.playTabClick();
    setActiveTab("pokemon");
    if (!shopPokemon) {
      loadPokemonData();
    }
  };

  const handleSelectEvolveTab = () => {
    sfx.playTabClick();
    setActiveTab("evolve");
    if (!eeveeEvolutions) {
      loadEeveeEvolutions();
    }
  };

  // Buy Pokémon (with move selection check)
  const handleBuyPokemon = async (pokemon: ShopPokemon) => {
    if (ownedIds.has(pokemon.id) || ownedIds.has(pokemon.pokedex_id)) {
      showToast("You already own this Pokémon!", true);
      return;
    }

    if (currentCoins < pokemon.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${(pokemon.price - currentCoins).toLocaleString()} more.`,
        true
      );
      return;
    }

    // If pokemon has more than 4 available moves, allow user to choose their 4 attacks!
    if (pokemon.available_moves && pokemon.available_moves.length > 4) {
      setMoveSelectPokemon(pokemon);
      return;
    }

    // Direct buy if 4 or fewer moves
    await executeBuyPokemon(pokemon);
  };

  const executeBuyPokemon = async (pokemon: ShopPokemon, selectedAttackIds?: string[]) => {
    setPurchasingId(pokemon.id);

    try {
      const res = await fetch("/api/shop/pokemon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pokemonId: pokemon.id,
          price: pokemon.price,
          selectedAttackIds,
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
      setUserDeckCount((prev) => prev + 1);

      sfx.playBuySuccess();
      showToast(`${pokemon.name} joined your team!`);
      onPokemonBought?.(pokemon);
      loadUserInventorySummary();
      setMoveSelectPokemon(null);
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to buy Pokémon", true);
    } finally {
      setPurchasingId(null);
    }
  };

  // Execute Eevee Evolution with Gemstone
  const handleExecuteEvolution = async () => {
    if (!confirmingEvolution || !selectedEeveeId) return;

    if (currentCoins < confirmingEvolution.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${(confirmingEvolution.price - currentCoins).toLocaleString()} more.`,
        true
      );
      return;
    }

    setIsEvolving(true);
    try {
      const res = await fetch("/api/shop/evolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPokemonId: selectedEeveeId,
          targetPokemonId: confirmingEvolution.targetPokemon.id,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Evolution failed");
      }

      const nextCoins = json.data?.coins ?? (currentCoins - confirmingEvolution.price);
      setCurrentCoins(nextCoins);
      onCoinsChange?.(nextCoins);

      sfx.playBuySuccess();
      setEvolutionSuccess(json.data);

      showToast(
        `Congratulations! Your Eevee evolved into ${confirmingEvolution.targetPokemon.name}!`
      );

      onPokemonEvolved?.(json.data);
      onPokemonBought?.(json.data);

      await loadUserInventorySummary();

      setTimeout(() => {
        setConfirmingEvolution(null);
        setEvolutionSuccess(null);
      }, 2500);
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to evolve Eevee", true);
    } finally {
      setIsEvolving(false);
    }
  };

  const handleBack = () => {
    sfx.playBack();
    onClose();
  };

  // Selected Eevee details
  const selectedEevee = useMemo(() => {
    return userEevees.find((e) => e.id === selectedEeveeId) || userEevees[0] || null;
  }, [userEevees, selectedEeveeId]);

  const hasEevee = userEevees.length > 0;

  // Filtering Pokémon
  const filteredShopPokemon = useMemo(() => {
    if (!shopPokemon) return [];
    if (rarityFilter === "all") return shopPokemon;
    return shopPokemon.filter(
      (p) => (p.rarity || "common").toLowerCase() === rarityFilter
    );
  }, [shopPokemon, rarityFilter]);

  // Grouped Pokémon by Rarity Tiers for Separators
  const groupedShopPokemon = useMemo(() => {
    const groups: { rarity: string; items: ShopPokemon[] }[] = [];
    for (const r of RARITY_ORDER) {
      const items = (shopPokemon || []).filter(
        (p) => (p.rarity || "common").toLowerCase() === r
      );
      if (items.length > 0) {
        groups.push({ rarity: r, items });
      }
    }
    return groups;
  }, [shopPokemon]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 bg-black/80 backdrop-blur-[3px] select-none">
      {/* Outer Wooden Frame Container */}
      <div className="relative w-full h-[96vh] max-w-[98vw] bg-[#67381b] border-[4px] border-[#381a07] rounded-[24px] sm:rounded-[32px] shadow-[0_16px_36px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.18)] p-3 sm:p-5 md:p-6 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="text-center mt-1 sm:mt-2 mb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            {/* Market Badge */}
            <div className="flex items-center gap-1.5 bg-[#311709] px-3 py-1.5 rounded-xl border-2 border-[#200e04] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <span className="font-press-start text-xs sm:text-sm text-[#ffe272] tracking-wider uppercase">
                POKÉ MARKET
              </span>
            </div>

            {/* Title in Center */}
            <h1 className="font-press-start text-lg sm:text-2xl text-[#ffe272] tracking-wider uppercase drop-shadow-[2px_2px_0_#381a07]">
              THE POKÉ MARKET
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
              COLLECTION: {userDeckCount} POKÉMON (3 FOR BATTLE)
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold bg-black/40 text-[#a5f3fc] px-2.5 py-0.5 rounded-full border border-[#0891b2]/40">
              ROTATING CATALOG • LIVE ON DEMAND
            </span>
          </div>
        </div>

        {/* Primary Navigation Buttons On Top */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-3 border-b-2 border-[#451f0b] pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectPokemonTab}
              className={`cursor-pointer px-5 sm:px-7 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 uppercase ${
                activeTab === "pokemon"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              POKÉMON
            </button>

            <button
              type="button"
              onClick={handleSelectEvolveTab}
              className={`cursor-pointer px-5 sm:px-7 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 uppercase flex items-center gap-1.5 ${
                activeTab === "evolve"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : hasEevee
                  ? "bg-[#3e2010] text-[#ffe272] hover:bg-[#4a2714] border-2 border-[#261206] shadow-[0_3px_0_#180b03]"
                  : "bg-[#281307] text-[#8c7464] hover:text-[#cbb393] border-2 border-[#190a03]"
              }`}
            >
              <span>{hasEevee ? "EVO" : "LOCKED"}</span>
              <span>EVOLVE EEVEE</span>
              {hasEevee && (
                <span className="h-2 w-2 rounded-full bg-[#22c55e] animate-pulse" />
              )}
            </button>
          </div>

          {/* Sub-Filters: Rarity Filter for Pokémon tab */}
          {activeTab === "pokemon" && (
            <div className="flex items-center gap-1 flex-wrap overflow-x-auto py-1">
              <span className="text-[10px] font-mono text-[#cbb393] font-bold mr-1 hidden sm:inline">
                RARITY:
              </span>
              <button
                type="button"
                onClick={() => setRarityFilter("all")}
                className={`cursor-pointer px-2 sm:px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] font-black uppercase transition-all ${
                  rarityFilter === "all"
                    ? "bg-[#ffe272] text-[#381a07] border border-[#d4a82a]"
                    : "bg-[#2b1407] text-[#cbb393] hover:text-white border border-[#1b0c04]"
                }`}
              >
                ALL
              </button>
              {RARITY_ORDER.map((r) => {
                const conf = RARITY_CONFIG[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRarityFilter(r)}
                    className={`cursor-pointer px-2 sm:px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] font-black uppercase transition-all ${
                      rarityFilter === r
                        ? `${conf.badgeStyle} ring-2 ring-white/60`
                        : "bg-[#2b1407] text-[#cbb393] hover:text-white border border-[#1b0c04]"
                    }`}
                  >
                    {conf.icon} {conf.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 custom-scrollbar">
          {/* TAB 1: SHOP POKÉMON */}
          {activeTab === "pokemon" && (
            <div>
              {isPokemonLoading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <div
                    className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                    }}
                  />
                  <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                    Fetching Pokémon Details...
                  </span>
                </div>
              ) : !shopPokemon || shopPokemon.length === 0 ? (
                <div className="py-16 text-center text-[#cbb393]">
                  <p className="font-press-start text-xs mb-2">No Pokémon found</p>
                  <button
                    type="button"
                    onClick={loadPokemonData}
                    className="px-4 py-1.5 rounded-lg bg-[#534036] text-[#ffe272] text-xs font-bold"
                  >
                    Reload
                  </button>
                </div>
              ) : rarityFilter !== "all" ? (
                /* Single Rarity Filter Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                  {filteredShopPokemon.map((pokemon) => (
                    <ShopPokemonCard
                      key={pokemon.id}
                      pokemon={pokemon}
                      isOwned={
                        ownedIds.has(pokemon.id) ||
                        ownedIds.has(pokemon.pokedex_id)
                      }
                      isBuying={purchasingId === pokemon.id}
                      onBuy={handleBuyPokemon}
                    />
                  ))}
                </div>
              ) : (
                /* "ALL" Selected: Grouped with Rarity Tier Separators */
                <div className="space-y-6">
                  {groupedShopPokemon.map(({ rarity, items }) => {
                    const conf = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
                    return (
                      <div key={rarity} className="space-y-3">
                        {/* Rarity Tier Separator Header */}
                        <div className="flex items-center gap-2 sm:gap-3 bg-[#2a1306] px-3.5 py-1.5 rounded-xl border border-[#451f0b] shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${conf.badgeStyle}`}
                          >
                            {conf.icon} {conf.label}
                          </span>
                          <span className="text-[11px] sm:text-xs font-press-start text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#2b1203]">
                            {conf.separatorTitle}
                          </span>
                          <div className="flex-1 h-[2px] bg-gradient-to-r from-[#ffe272]/30 to-transparent" />
                        </div>

                        {/* Cards Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                          {items.map((pokemon) => (
                            <ShopPokemonCard
                              key={pokemon.id}
                              pokemon={pokemon}
                              isOwned={
                                ownedIds.has(pokemon.id) ||
                                ownedIds.has(pokemon.pokedex_id)
                              }
                              isBuying={purchasingId === pokemon.id}
                              onBuy={handleBuyPokemon}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EEVEE EVOLUTION CHAMBER */}
          {activeTab === "evolve" && (
            <div>
              {/* Scenario A: User DOES NOT own an Eevee */}
              {!hasEevee ? (
                <div className="py-12 sm:py-16 px-4 flex flex-col items-center justify-center text-center max-w-xl mx-auto bg-[#2b1408]/85 border-2 border-[#54280f] rounded-3xl p-6 sm:p-8 shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)] animate-fade-in my-4">
                  <div className="relative mb-4">
                    <div className="h-28 w-28 rounded-full bg-black/50 border-2 border-[#ffe272]/40 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(255,226,114,0.25)]">
                      <PokemonSprite
                        pokemonId={133}
                        name="Eevee"
                        size={84}
                        className="opacity-75 grayscale contrast-125"
                      />
                    </div>
                    <span className="absolute -top-1 -right-1 text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                      🔒
                    </span>
                  </div>

                  <h2 className="font-press-start text-sm sm:text-base text-[#ffe272] tracking-wider uppercase mb-2">
                    EEVEE REQUIRED TO EVOLVE
                  </h2>
                  <p className="text-xs sm:text-sm text-[#e8d5b5] leading-relaxed mb-6 font-mono">
                    Only trainers possessing an{" "}
                    <span className="text-[#ffe272] font-black">Eevee</span> in
                    their party can access the Evolution Chamber! Recruit an
                    Eevee in the Pokémon Market to channel elemental gemstones
                    and unlock all 8 evolutionary forms.
                  </p>

                  <button
                    type="button"
                    onClick={handleSelectPokemonTab}
                    className="cursor-pointer px-6 py-2.5 rounded-xl bg-[#ffe272] hover:bg-[#fff08a] text-[#381a07] font-press-start text-xs uppercase font-black border-2 border-[#d4a82a] shadow-[0_4px_0_#996f08] active:translate-y-0.5 transition-transform"
                  >
                    RECRUIT EEVEE IN MARKET (1,200 COINS)
                  </button>
                </div>
              ) : (
                /* Scenario B: User OWNS Eevee */
                <div className="space-y-4">
                  {/* Selected Eevee Header & Chamber Status */}
                  <div className="bg-[#2a1306] border-2 border-[#451f0b] rounded-2xl p-3 sm:p-4 shadow-[0_3px_6px_rgba(0,0,0,0.6)] flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="h-16 w-16 rounded-xl bg-black/40 border border-[#522b15] flex items-center justify-center shrink-0">
                        <PokemonSprite
                          pokemonId={133}
                          name="Eevee"
                          size={54}
                          className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
                        />
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-press-start text-xs sm:text-sm text-[#ffe272] font-black uppercase">
                            {selectedEevee?.nickname || "EEVEE"}
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-[#381d0e] text-[#fde047] border border-[#522b15] px-2 py-0.5 rounded-md">
                            Lv. {selectedEevee?.level || 1}
                          </span>
                        </div>
                        <span className="text-[10px] sm:text-xs font-mono text-[#cbb393] mt-0.5">
                          HP: {selectedEevee?.current_hp ?? 55} /{" "}
                          {selectedEevee?.stats?.maxHp ?? 55} • Normal Type
                        </span>
                      </div>
                    </div>

                    {/* Multi-Eevee Selector */}
                    {userEevees.length > 1 && (
                      <div className="flex items-center gap-1.5 bg-[#1b0c04] px-2.5 py-1.5 rounded-xl border border-[#3b1706]">
                        <span className="text-[9px] font-mono font-bold text-[#cbb393] uppercase">
                          Select Eevee:
                        </span>
                        <select
                          value={selectedEeveeId || ""}
                          onChange={(e) => setSelectedEeveeId(e.target.value)}
                          className="bg-[#2b1407] text-[#ffe272] text-xs font-press-start rounded-lg px-2 py-1 border border-[#54280f] focus:outline-none"
                        >
                          {userEevees.map((e, idx) => (
                            <option key={e.id} value={e.id}>
                              #{idx + 1}: {e.nickname || "Eevee"} (Lv. {e.level})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-[9px] sm:text-[10px] font-mono font-bold bg-[#14532d]/60 text-[#86efac] border border-[#22c55e]/40 px-2.5 py-1 rounded-full uppercase">
                        GEMSTONE CHAMBER ACTIVE
                      </span>
                    </div>
                  </div>

                  {/* Section Title */}
                  <div className="flex items-center gap-2 sm:gap-3 bg-[#241106] px-3.5 py-1.5 rounded-xl border border-[#451f0b]">
                    <span className="text-[10px] sm:text-xs font-press-start text-[#ffe272] tracking-wider uppercase">
                      AVAILABLE EVOLUTION FORMS & GEMSTONE CATALYSTS
                    </span>
                    <div className="flex-1 h-[2px] bg-gradient-to-r from-[#ffe272]/30 to-transparent" />
                  </div>

                  {/* Evolutions Grid */}
                  {isEvolutionsLoading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                      <div
                        className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #a855f7 0 46%, #18242b 46% 54%, white 54% 100%)",
                        }}
                      />
                      <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                        Channeling Gemstone Evolutions from DB...
                      </span>
                    </div>
                  ) : !eeveeEvolutions || eeveeEvolutions.length === 0 ? (
                    <div className="py-16 text-center text-[#cbb393]">
                      <p className="font-press-start text-xs mb-2">
                        No evolution routes recorded
                      </p>
                      <button
                        type="button"
                        onClick={loadEeveeEvolutions}
                        className="px-4 py-1.5 rounded-lg bg-[#534036] text-[#ffe272] text-xs font-bold"
                      >
                        Reload
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                      {eeveeEvolutions.map((evo) => (
                        <ShopEeveeEvolutionCard
                          key={evo.evolutionId}
                          evolution={evo}
                          currentCoins={currentCoins}
                          hasEevee={hasEevee}
                          selectedEeveeNickname={selectedEevee?.nickname}
                          isEvolving={
                            isEvolving &&
                            confirmingEvolution?.evolutionId === evo.evolutionId
                          }
                          onEvolve={(targetEvo) => setConfirmingEvolution(targetEvo)}
                        />
                      ))}
                    </div>
                  )}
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
            POKÉ MARKET
          </div>
        </div>

        {/* In-Market Eevee Evolution Confirmation & Animation Modal */}
        {confirmingEvolution && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
            <div className="relative w-full max-w-md bg-[#2b1407] border-[4px] border-[#ffe272] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,0,0,0.95)] text-center text-[#fef3c7]">
              {/* Badge */}
              <div className="inline-block px-4 py-1 rounded-full bg-[#ffe272] text-[#2b1407] font-press-start text-[10px] uppercase font-black mb-3 shadow-[0_3px_0_#92400e]">
                {evolutionSuccess
                  ? "EVOLUTION COMPLETE!"
                  : "WHAT? EEVEE IS EVOLVING!"}
              </div>

              <h2 className="font-press-start text-sm sm:text-base text-[#ffe272] uppercase mb-4 tracking-wider">
                {evolutionSuccess
                  ? "CONGRATULATIONS!"
                  : `EVOLVE INTO ${confirmingEvolution.targetPokemon.name}?`}
              </h2>

              {/* Visual Transformation Stage */}
              <div className="flex items-center justify-center gap-4 sm:gap-6 my-4 p-4 rounded-2xl bg-black/40 border-2 border-[#542d13]">
                {/* Eevee */}
                <div className="flex flex-col items-center">
                  <div
                    className={`transition-all duration-700 ${
                      isEvolving && !evolutionSuccess
                        ? "animate-pulse scale-90 opacity-60"
                        : ""
                    }`}
                  >
                    <PokemonSprite
                      pokemonId={133}
                      name={selectedEevee?.nickname || "Eevee"}
                      size={80}
                    />
                  </div>
                  <span className="font-press-start text-[9px] text-[#cbb393] mt-2 block">
                    {selectedEevee?.nickname || "EEVEE"}
                  </span>
                </div>

                {/* Arrow */}
                <div className="text-[#ffe272] font-black text-xl animate-pulse">
                  ->
                </div>

                {/* Evolved Form */}
                <div className="flex flex-col items-center">
                  <div
                    className={`transition-all duration-700 ${
                      evolutionSuccess
                        ? "scale-110 drop-shadow-[0_0_18px_rgba(255,226,114,0.95)]"
                        : "brightness-75"
                    }`}
                  >
                    <PokemonSprite
                      pokemonId={confirmingEvolution.targetPokemon.pokedex_id}
                      name={confirmingEvolution.targetPokemon.name}
                      size={92}
                    />
                  </div>
                  <span className="font-press-start text-[10px] text-[#ffe272] mt-2 block font-black">
                    {confirmingEvolution.targetPokemon.name}
                  </span>
                </div>
              </div>

              {/* Catalyst Info */}
              <div className="bg-[#1f0e05] border border-[#421d0a] rounded-xl p-3 mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ItemSprite
                    itemName={
                      confirmingEvolution.stone.sprite_url ||
                      confirmingEvolution.stone.name
                    }
                    size={24}
                  />
                  <div className="flex flex-col text-left">
                    <span className="text-[9px] font-mono text-[#a89078] uppercase">
                      CATALYST
                    </span>
                    <span className="text-xs font-bold text-[#fef08a]">
                      {confirmingEvolution.stone.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-[#3a1a08] px-3 py-1 rounded-lg border border-[#54280f]">
                  <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207]" />
                  <span className="font-press-start text-xs text-[#ffe272] font-black">
                    {confirmingEvolution.price.toLocaleString()} COINS
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              {!evolutionSuccess && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isEvolving || currentCoins < confirmingEvolution.price}
                    onClick={handleExecuteEvolution}
                    className="cursor-pointer px-6 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] border-2 border-black text-black font-press-start text-xs uppercase shadow-[0_4px_0_#14532d] active:translate-y-0.5 disabled:opacity-50"
                  >
                    {isEvolving ? "EVOLVING..." : "CONFIRM EVOLUTION"}
                  </button>

                  <button
                    type="button"
                    disabled={isEvolving}
                    onClick={() => setConfirmingEvolution(null)}
                    className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#4a2714] hover:bg-[#5a311b] border-2 border-black text-[#e8d5b5] font-press-start text-[10px] uppercase shadow-[0_4px_0_#200e03] active:translate-y-0.5 disabled:opacity-50"
                  >
                    CANCEL
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Move Selection Modal when buying a Pokémon with > 4 available moves */}
        {moveSelectPokemon && moveSelectPokemon.available_moves && (
          <ShopMoveSelectModal
            pokemon={moveSelectPokemon}
            availableMoves={moveSelectPokemon.available_moves}
            currentCoins={currentCoins}
            isBuying={purchasingId === moveSelectPokemon.id}
            onConfirm={(selectedAttackIds) =>
              executeBuyPokemon(moveSelectPokemon, selectedAttackIds)
            }
            onCancel={() => setMoveSelectPokemon(null)}
          />
        )}
      </div>
    </div>
  );
}
