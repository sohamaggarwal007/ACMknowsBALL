"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { sfx } from "../shared/sound-effects";
import ShopPokemonCard from "./shop-pokemon-card";
import ShopItemCard from "./shop-item-card";
import {
  ShopTab,
  ShopPokemon,
  ShopItem,
  ShopModalProps,
  RARITY_ORDER,
  RARITY_CONFIG,
  ITEM_CATEGORIES,
} from "./types";

export default function ShopModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  ownedPokemonIds = [],
  onPokemonBought,
  onPotionBought,
  onGemStoneBought,
}: ShopModalProps) {
  // 2 Primary Tabs: "pokemon" | "items" (NO total counts on buttons)
  const [activeTab, setActiveTab] = useState<ShopTab>("pokemon");

  // Filters
  const [rarityFilter, setRarityFilter] = useState<string>("all");
  const [itemCategoryFilter, setItemCategoryFilter] = useState<string>("all");

  const [currentCoins, setCurrentCoins] = useState<number>(coins);

  // Lazy loaded catalog states
  const [shopPokemon, setShopPokemon] = useState<ShopPokemon[] | null>(null);
  const [shopItems, setShopItems] = useState<ShopItem[] | null>(null);
  const [isPokemonLoading, setIsPokemonLoading] = useState<boolean>(false);
  const [isItemsLoading, setIsItemsLoading] = useState<boolean>(false);

  // Owned tracking
  const [ownedIds, setOwnedIds] = useState<Set<string | number>>(
    new Set(ownedPokemonIds)
  );
  const [ownedItemCounts, setOwnedItemCounts] = useState<Record<string, number>>({});
  const [userDeckCount, setUserDeckCount] = useState<number>(0);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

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

  // Fetch user inventory summary (to know what's owned and deck count)
  const loadUserInventorySummary = useCallback(async () => {
    try {
      const invRes = await fetch("/api/inventory");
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

  // Lazy fetch Items shop data on demand
  const loadItemsData = useCallback(async () => {
    setIsItemsLoading(true);
    try {
      const res = await fetch("/api/shop/items");
      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        setShopItems(data.items || []);
      } else {
        throw new Error("Failed to load shop items");
      }
    } catch (err: any) {
      console.error("Items shop fetch error:", err);
      showToast("Failed to load shop items", true);
    } finally {
      setIsItemsLoading(false);
    }
  }, [showToast]);

  // When modal opens, load inventory summary and lazy-fetch ONLY the currently active tab
  useEffect(() => {
    if (!isOpen) return;
    loadUserInventorySummary();

    if (activeTab === "pokemon" && !shopPokemon) {
      loadPokemonData();
    } else if (activeTab === "items" && !shopItems) {
      loadItemsData();
    }
  }, [isOpen, activeTab, shopPokemon, shopItems, loadUserInventorySummary, loadPokemonData, loadItemsData]);

  // Tab switch handlers: lazy fetch ONLY when clicked
  const handleSelectPokemonTab = () => {
    sfx.playTabClick();
    setActiveTab("pokemon");
    if (!shopPokemon) {
      loadPokemonData();
    }
  };

  const handleSelectItemsTab = () => {
    sfx.playTabClick();
    setActiveTab("items");
    if (!shopItems) {
      loadItemsData();
    }
  };

  // Buy Pokémon
  const handleBuyPokemon = async (pokemon: ShopPokemon) => {
    if (ownedIds.has(pokemon.id) || ownedIds.has(pokemon.pokedex_id)) {
      showToast("You already own this Pokémon!", true);
      return;
    }

    if (userDeckCount >= 6) {
      sfx.playError();
      showToast(
        "Deck is full (6/6)! You can only hold 6 Pokémon at a time.",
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
      const res = await fetch("/api/shop/pokemon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pokemonId: pokemon.id,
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
      setUserDeckCount((prev) => prev + 1);

      sfx.playBuySuccess();
      showToast(`${pokemon.name} joined your team!`);
      onPokemonBought?.(pokemon);
      loadUserInventorySummary();
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to buy Pokémon", true);
    } finally {
      setPurchasingId(null);
    }
  };

  // Buy Item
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
      const res = await fetch("/api/shop/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
      if (item.category.includes("stone")) onGemStoneBought?.(item);
      loadUserInventorySummary();
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to purchase item", true);
    } finally {
      setPurchasingId(null);
    }
  };

  const handleBack = () => {
    sfx.playBack();
    onClose();
  };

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

  // Filtering Items
  const filteredShopItems = useMemo(() => {
    if (!shopItems) return [];
    if (itemCategoryFilter === "all") return shopItems;
    if (itemCategoryFilter === "healing") {
      return shopItems.filter((i) =>
        ["potion", "revive", "ether"].includes(i.category.toLowerCase())
      );
    }
    if (itemCategoryFilter === "evolution") {
      return shopItems.filter((i) =>
        ["evolution_stone", "stone"].includes(i.category.toLowerCase())
      );
    }
    if (itemCategoryFilter === "tm") {
      return shopItems.filter((i) => i.category.toLowerCase() === "tm");
    }
    return shopItems;
  }, [shopItems, itemCategoryFilter]);

  // Grouped Items by Category for Separators
  const groupedShopItems = useMemo(() => {
    if (!shopItems) return [];
    const healing = shopItems.filter((i) =>
      ["potion", "revive", "ether"].includes(i.category.toLowerCase())
    );
    const stones = shopItems.filter((i) =>
      ["evolution_stone", "stone"].includes(i.category.toLowerCase())
    );
    const tms = shopItems.filter((i) => i.category.toLowerCase() === "tm");
    const other = shopItems.filter(
      (i) =>
        !["potion", "revive", "ether", "evolution_stone", "stone", "tm"].includes(
          i.category.toLowerCase()
        )
    );

    const result = [];
    if (healing.length > 0)
      result.push({
        title: "💊 MEDICINE & HEALING POTIONS",
        items: healing,
      });
    if (stones.length > 0)
      result.push({
        title: "💎 EVOLUTION STONES & CATALYSTS",
        items: stones,
      });
    if (tms.length > 0)
      result.push({
        title: "💿 TECHNICAL MACHINES (TMS)",
        items: tms,
      });
    if (other.length > 0)
      result.push({
        title: "🎒 SPECIAL ITEMS",
        items: other,
      });
    return result;
  }, [shopItems]);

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
                🛒 POKÉ MARKET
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
            <span
              className={`text-[10px] sm:text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                userDeckCount >= 6
                  ? "bg-[#7f1d1d]/70 text-[#fca5a5] border-[#ef4444]/60"
                  : "bg-black/40 text-[#fef08a] border-[#eab308]/40"
              }`}
            >
              DECK: {userDeckCount}/6 POKÉMON (3 FOR BATTLE)
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold bg-black/40 text-[#a5f3fc] px-2.5 py-0.5 rounded-full border border-[#0891b2]/40">
              ROTATING CATALOG • LIVE ON DEMAND
            </span>
          </div>
        </div>

        {/* 2 Primary Navigation Buttons On Top (NO Numbers shown on buttons) */}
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
              onClick={handleSelectItemsTab}
              className={`cursor-pointer px-5 sm:px-7 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 uppercase ${
                activeTab === "items"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              ITEMS
            </button>
          </div>

          {/* Sub-Filters: Rarity Filter for Pokémon OR Category Filter for Items */}
          {activeTab === "pokemon" ? (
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
          ) : (
            <div className="flex items-center gap-1 flex-wrap overflow-x-auto py-1">
              <span className="text-[10px] font-mono text-[#cbb393] font-bold mr-1 hidden sm:inline">
                CATEGORY:
              </span>
              {ITEM_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setItemCategoryFilter(c.key)}
                  className={`cursor-pointer px-2 sm:px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] font-black uppercase transition-all ${
                    itemCategoryFilter === c.key
                      ? "bg-[#ffe272] text-[#381a07] border border-[#d4a82a]"
                      : "bg-[#2b1407] text-[#cbb393] hover:text-white border border-[#1b0c04]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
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

          {/* TAB 2: SHOP ITEMS */}
          {activeTab === "items" && (
            <div>
              {isItemsLoading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <div
                    className="h-10 w-10 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #9333ea 0 46%, #18242b 46% 54%, white 54% 100%)",
                    }}
                  />
                  <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                    Fetching Item Mart Details...
                  </span>
                </div>
              ) : !shopItems || shopItems.length === 0 ? (
                <div className="py-16 text-center text-[#cbb393]">
                  <p className="font-press-start text-xs mb-2">No items found</p>
                  <button
                    type="button"
                    onClick={loadItemsData}
                    className="px-4 py-1.5 rounded-lg bg-[#534036] text-[#ffe272] text-xs font-bold"
                  >
                    Reload
                  </button>
                </div>
              ) : itemCategoryFilter !== "all" ? (
                /* Filtered Items Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                  {filteredShopItems.map((item) => (
                    <ShopItemCard
                      key={item.id}
                      item={item}
                      ownedCount={ownedItemCounts[item.id] || 0}
                      isBuying={purchasingId === item.id}
                      onBuy={handleBuyItem}
                    />
                  ))}
                </div>
              ) : (
                /* "ALL" Items Grouped with Category Separators */
                <div className="space-y-6">
                  {groupedShopItems.map((group) => (
                    <div key={group.title} className="space-y-3">
                      {/* Category Separator Header */}
                      <div className="flex items-center gap-2 sm:gap-3 bg-[#2a1306] px-3.5 py-1.5 rounded-xl border border-[#451f0b] shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                        <span className="text-[11px] sm:text-xs font-press-start text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#2b1203]">
                          {group.title}
                        </span>
                        <div className="flex-1 h-[2px] bg-gradient-to-r from-[#ffe272]/30 to-transparent" />
                      </div>

                      {/* Items Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                        {group.items.map((item) => (
                          <ShopItemCard
                            key={item.id}
                            item={item}
                            ownedCount={ownedItemCounts[item.id] || 0}
                            isBuying={purchasingId === item.id}
                            onBuy={handleBuyItem}
                          />
                        ))}
                      </div>
                    </div>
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
            POKÉ MARKET
          </div>
        </div>
      </div>
    </div>
  );
}
