"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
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
export type MarketTab = "pokemon" | "items";
export type ViewMode = "shop" | "inventory";
export type RarityKey = "premium" | "rare" | "starter" | "uncommon" | "common";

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
  rarity: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sprite_url: string;
  effect_type: string;
  effect_value: number | string;
  effects?: {
    pokemon_name: string;
    target_pokemon_name: string;
    description?: string;
  }[];
}

export interface UserOwnedPokemon {
  id: string;
  user_id?: string;
  pokemon_id: string;
  nickname: string | null;
  level: number;
  xp?: number;
  is_active: boolean;
  current_hp: number;
  pokemon?: {
    id: string;
    name: string;
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    sprite_url: number | string;
  };
}

export interface UserOwnedItem {
  id: string;
  user_id?: string;
  item_id: string;
  name?: string;
  quantity: number;
  item?: {
    id: string;
    name: string;
    description: string;
    category: string;
    effect?: any;
    sprite_url?: string;
  };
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

/* =========================================================================
   Rarity and Category Configurations (Matching DB Tables)
   ========================================================================= */
export const RARITY_ORDER: RarityKey[] = [
  "premium",
  "rare",
  "starter",
  "uncommon",
  "common",
];

export const RARITY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    badgeStyle: string;
    borderStyle: string;
    separatorTitle: string;
  }
> = {
  premium: {
    label: "PREMIUM",
    icon: "★",
    badgeStyle:
      "bg-[#78350f] text-[#fef08a] border-[#f59e0b] shadow-[0_0_8px_rgba(251,191,36,0.55)]",
    borderStyle: "border-[#d97706]/70 hover:border-[#fbbf24]",
    separatorTitle: "★ PREMIUM TIER (Top Evolution & Elite Champions)",
  },
  rare: {
    label: "RARE",
    icon: "✦",
    badgeStyle:
      "bg-[#581c87] text-[#f3e8ff] border-[#c084fc] shadow-[0_0_6px_rgba(192,132,252,0.4)]",
    borderStyle: "border-[#9333ea]/70 hover:border-[#a855f7]",
    separatorTitle: "✦ RARE TIER (Pre-Dragon & Pseudo-Legendary)",
  },
  starter: {
    label: "STARTER",
    icon: "◆",
    badgeStyle: "bg-[#0c4a6e] text-[#bae6fd] border-[#38bdf8]",
    borderStyle: "border-[#0284c7]/70 hover:border-[#38bdf8]",
    separatorTitle: "◆ STARTER POKÉMON (Regional Legends)",
  },
  uncommon: {
    label: "UNCOMMON",
    icon: "●",
    badgeStyle: "bg-[#064e3b] text-[#a7f3d0] border-[#34d399]",
    borderStyle: "border-[#059669]/70 hover:border-[#10b981]",
    separatorTitle: "● UNCOMMON TIER (Battle Heavyweights)",
  },
  common: {
    label: "COMMON",
    icon: "○",
    badgeStyle: "bg-[#1e293b] text-[#cbd5e1] border-[#94a3b8]",
    borderStyle: "border-[#475569]/70 hover:border-[#64748b]",
    separatorTitle: "○ COMMON TIER (Loyal Companions)",
  },
};

export const ITEM_CATEGORIES = [
  { key: "all", label: "ALL" },
  { key: "healing", label: "MEDICINE & HEALING" },
  { key: "evolution", label: "EVOLUTION STONES" },
  { key: "tm", label: "TMS & MOVES" },
];

export const ITEM_CATEGORY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    badgeStyle: string;
    separatorTitle: string;
  }
> = {
  potion: {
    label: "HEALING",
    icon: "💊",
    badgeStyle: "bg-[#064e3b] text-[#6ee7b7] border-[#10b981]",
    separatorTitle: "💊 POTIONS & MEDICINE (HP Recovery)",
  },
  revive: {
    label: "REVIVE",
    icon: "✨",
    badgeStyle: "bg-[#78350f] text-[#fde047] border-[#eab308]",
    separatorTitle: "✨ REVIVE ITEMS (Faint Recovery)",
  },
  ether: {
    label: "ETHER",
    icon: "🧪",
    badgeStyle: "bg-[#0c4a6e] text-[#7dd3fc] border-[#0284c7]",
    separatorTitle: "🧪 ETHER & PP RESTORE",
  },
  evolution_stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
    separatorTitle: "💎 EVOLUTION STONES & CATALYSTS",
  },
  stone: {
    label: "EVOLUTION",
    icon: "💎",
    badgeStyle: "bg-[#581c87] text-[#e9d5ff] border-[#a855f7]",
    separatorTitle: "💎 EVOLUTION STONES & CATALYSTS",
  },
  tm: {
    label: "TM MOVES",
    icon: "💿",
    badgeStyle: "bg-[#312e81] text-[#c7d2fe] border-[#6366f1]",
    separatorTitle: "💿 TECHNICAL MACHINES (TMs)",
  },
};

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
  // Mode: Shop vs My Bag / Inventory
  const [viewMode, setViewMode] = useState<ViewMode>("shop");

  // 2 Primary Tabs: "pokemon" | "items" (NO total counts on buttons)
  const [activeTab, setActiveTab] = useState<MarketTab>("pokemon");

  // Filter Pills
  const [rarityFilter, setRarityFilter] = useState<string>("all");
  const [itemCategoryFilter, setItemCategoryFilter] = useState<string>("all");

  const [currentCoins, setCurrentCoins] = useState<number>(coins);

  // Lazy loaded catalog states
  const [shopPokemon, setShopPokemon] = useState<ShopPokemon[] | null>(null);
  const [shopItems, setShopItems] = useState<ShopItem[] | null>(null);
  const [isPokemonLoading, setIsPokemonLoading] = useState<boolean>(false);
  const [isItemsLoading, setIsItemsLoading] = useState<boolean>(false);

  // User inventory state
  const [inventoryPokemon, setInventoryPokemon] = useState<UserOwnedPokemon[]>([]);
  const [inventoryItems, setInventoryItems] = useState<UserOwnedItem[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string | number>>(
    new Set(ownedPokemonIds)
  );
  const [ownedItemCounts, setOwnedItemCounts] = useState<Record<string, number>>(
    {}
  );
  const [userDeck, setUserDeck] = useState<any[]>([]);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  // Target selection modal when using an item
  const [usingItem, setUsingItem] = useState<ShopItem | UserOwnedItem | null>(null);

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

  // 1. Fetch user inventory (deck + items)
  const loadInventory = useCallback(async () => {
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
          setInventoryItems(invData.items || []);

          const deck = invData.pokemon || [];
          setUserDeck(deck);
          setInventoryPokemon(deck);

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
      console.error("Failed to load inventory:", err);
    }
  }, [ownedPokemonIds]);

  // 2. Lazy fetch Pokémon shop data on demand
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

  // 3. Lazy fetch Items shop data on demand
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

  // Initial load on modal open: inventory + active tab (pokemon) ONLY
  useEffect(() => {
    if (!isOpen) return;
    loadInventory();

    if (activeTab === "pokemon" && !shopPokemon) {
      loadPokemonData();
    } else if (activeTab === "items" && !shopItems) {
      loadItemsData();
    }
  }, [isOpen, activeTab, shopPokemon, shopItems, loadInventory, loadPokemonData, loadItemsData]);

  // Tab change handlers: fetch ONLY on demand when clicked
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

      sfx.playBuySuccess();
      showToast(`${pokemon.name} joined your team!`);
      onPokemonBought?.(pokemon);
      loadInventory();
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to buy Pokémon", true);
    } finally {
      setPurchasingId(null);
    }
  };

  // Buy Item (Potion / Stone / TM) from live backend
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
      loadInventory();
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
    const targetItemId = "item_id" in usingItem ? usingItem.item_id : usingItem.id;
    const itemName = ("item" in usingItem && usingItem.item?.name) || ("name" in usingItem ? (usingItem.name as string) : "Item");

    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: targetItemId,
          userPokemonId: targetUserPokemonId,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Failed to use item");
      }

      sfx.playBuySuccess();
      showToast(json.data?.message || `Used ${itemName}!`);

      // Decrement local inventory
      const currentQty = ownedItemCounts[targetItemId] || 1;
      setOwnedItemCounts({
        ...ownedItemCounts,
        [targetItemId]: Math.max(0, currentQty - 1),
      });

      setUsingItem(null);
      loadInventory();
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

  /* =========================================================================
     Groupings & Filtering
     ========================================================================= */
  // Filtered Pokémon for Shop
  const filteredShopPokemon = useMemo(() => {
    if (!shopPokemon) return [];
    if (rarityFilter === "all") return shopPokemon;
    return shopPokemon.filter(
      (p) => (p.rarity || "common").toLowerCase() === rarityFilter
    );
  }, [shopPokemon, rarityFilter]);

  // Grouped Pokémon by Rarity Tiers for Separators
  const groupedShopPokemon = useMemo(() => {
    const groups: { rarity: RarityKey; items: ShopPokemon[] }[] = [];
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

  // Filtered Items for Shop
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


  // Inventory Items Filtered
  const filteredInventoryItems = useMemo(() => {
    return inventoryItems.filter((i) => {
      const cat = (i.item?.category || "").toLowerCase();
      if (itemCategoryFilter === "all") return true;
      if (itemCategoryFilter === "healing") return ["potion", "revive", "ether"].includes(cat);
      if (itemCategoryFilter === "evolution") return ["evolution_stone", "stone"].includes(cat);
      if (itemCategoryFilter === "tm") return cat === "tm";
      return true;
    });
  }, [inventoryItems, itemCategoryFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/75 backdrop-blur-[3px] select-none">
      {/* Outer Wooden Frame Container */}
      <div className="relative w-full max-w-4xl bg-[#67381b] border-[4px] border-[#381a07] rounded-[28px] sm:rounded-[36px] shadow-[0_16px_36px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.18)] p-4 sm:p-6 md:p-8 flex flex-col max-h-[92vh] overflow-hidden">
        
        

        {/* Modal Header */}
        <div className="text-center mt-1 sm:mt-2 mb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            {/* View Mode Toggle: SHOP vs INVENTORY */}
            <div className="flex items-center gap-1.5 bg-[#311709] p-1 rounded-xl border-2 border-[#200e04] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <button
                type="button"
                onClick={() => {
                  sfx.playTabClick();
                  setViewMode("shop");
                }}
                className={`cursor-pointer px-3 sm:px-4 py-1 rounded-lg text-[10px] sm:text-xs font-black tracking-wider transition-all duration-100 uppercase ${
                  viewMode === "shop"
                    ? "bg-[#ffe272] text-[#381a07] border border-[#d4a82a] shadow-[0_2px_0_#996f08]"
                    : "text-[#cbb393] hover:text-[#ffe272]"
                }`}
              >
                🛒 SHOP
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.playTabClick();
                  setViewMode("inventory");
                }}
                className={`cursor-pointer px-3 sm:px-4 py-1 rounded-lg text-[10px] sm:text-xs font-black tracking-wider transition-all duration-100 uppercase ${
                  viewMode === "inventory"
                    ? "bg-[#22c55e] text-[#052e16] border border-[#166534] shadow-[0_2px_0_#14532d]"
                    : "text-[#cbb393] hover:text-[#ffe272]"
                }`}
              >
                🎒 MY BAG
              </button>
            </div>

            {/* Title in Center */}
            <h1 className="font-press-start text-lg sm:text-2xl text-[#ffe272] tracking-wider uppercase drop-shadow-[2px_2px_0_#381a07]">
              {viewMode === "shop" ? "THE POKÉ MARKET" : "MY INVENTORY"}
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
                userDeck.length >= 6
                  ? "bg-[#7f1d1d]/70 text-[#fca5a5] border-[#ef4444]/60"
                  : "bg-black/40 text-[#fef08a] border-[#eab308]/40"
              }`}
            >
              DECK: {userDeck.length}/6 POKÉMON (3 FOR BATTLE)
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold bg-black/40 text-[#a5f3fc] px-2.5 py-0.5 rounded-full border border-[#0891b2]/40">
              {viewMode === "shop"
                ? "ROTATING CATALOG • LIVE ON DEMAND"
                : `OWNED ITEMS: ${inventoryItems.reduce((acc, i) => acc + (i.quantity || 1), 0)}`}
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
              {viewMode === "shop" ? "POKÉMON" : "MY POKÉMON"}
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
              {viewMode === "shop" ? "ITEMS" : "MY ITEMS"}
            </button>
          </div>

          {/* Sub-Filters: Rarity Filter for Shop Pokémon OR Category Filter for Items */}
          {activeTab === "pokemon" ? (
            viewMode === "shop" ? (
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
            ) : null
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
        <div className="flex-1 overflow-y-auto pr-1 pb-2 custom-scrollbar max-h-[56vh]">
          {/* =========================================================================
              VIEW MODE 1: SHOP CATALOG (POKÉMON / ITEMS)
             ========================================================================= */}
          {viewMode === "shop" && (
            <>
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
                    /* Single Rarity Filter Display */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      {filteredShopPokemon.map((pokemon) => renderShopPokemonCard(pokemon))}
                    </div>
                  ) : (
                    /* "ALL" Selected: Grouped with Rarity Separators */
                    <div className="space-y-6">
                      {groupedShopPokemon.map(({ rarity, items }) => {
                        const conf = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
                        return (
                          <div key={rarity} className="space-y-3">
                            {/* Rarity Tier Separator Header */}
                            <div className="flex items-center gap-2 sm:gap-3 bg-[#2a1306] px-3.5 py-1.5 rounded-xl border border-[#451f0b] shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${conf.badgeStyle}`}>
                                {conf.icon} {conf.label}
                              </span>
                              <span className="text-[11px] sm:text-xs font-press-start text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#2b1203]">
                                {conf.separatorTitle}
                              </span>
                              <div className="flex-1 h-[2px] bg-gradient-to-r from-[#ffe272]/30 to-transparent" />
                            </div>

                            {/* Cards Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                              {items.map((pokemon) => renderShopPokemonCard(pokemon))}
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      {filteredShopItems.map((item) => renderShopItemCard(item))}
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
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                            {group.items.map((item) => renderShopItemCard(item))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* =========================================================================
              VIEW MODE 2: MY INVENTORY (OWNED POKÉMON / OWNED ITEMS)
             ========================================================================= */}
          {viewMode === "inventory" && (
            <>
              {/* TAB 1: MY OWNED POKÉMON */}
              {activeTab === "pokemon" && (
                <div>
                  {inventoryPokemon.length === 0 ? (
                    <div className="py-16 text-center text-[#cbb393]">
                      <p className="font-press-start text-xs mb-2">No Pokémon in your collection</p>
                      <p className="text-xs">Visit the Shop tab to recruit Pokémon with coins!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      {inventoryPokemon.map((poke) => {
                        const pokeName = poke.nickname || poke.pokemon?.name || "Pokémon";
                        const spriteId = poke.pokemon?.sprite_url || poke.pokemon?.id || poke.pokemon_id;
                        const maxHp = poke.pokemon?.hp ?? 50;
                        const currentHp = poke.current_hp ?? maxHp;
                        const hpPct = Math.round((currentHp / maxHp) * 100);

                        return (
                          <div
                            key={poke.id}
                            className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                          >
                            {/* Deck Status Badge */}
                            <div className="w-full flex items-center justify-end mb-1">
                              {poke.is_active ? (
                                <span className="text-[8px] font-black uppercase bg-[#15803d] text-[#86efac] border border-[#22c55e] px-2 py-0.5 rounded-md">
                                  ACTIVE DECK
                                </span>
                              ) : (
                                <span className="text-[8px] font-bold uppercase bg-black/40 text-[#9ca3af] px-1.5 py-0.5 rounded-md border border-[#374151]">
                                  BENCH
                                </span>
                              )}
                            </div>

                            {/* Sprite */}
                            <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1 hover:scale-110 transition-transform">
                              <PokemonSprite
                                pokemonId={spriteId}
                                name={pokeName}
                                size={76}
                                className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                              />
                            </div>

                            {/* Name & Level */}
                            <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                              {pokeName}
                            </h2>
                            <span className="text-[10px] font-bold text-[#cbb393] font-mono">
                              LV. {poke.level || 5}
                            </span>

                            {/* HP Bar */}
                            <div className="w-full mt-2 bg-[#200e04] rounded-lg p-2 border border-[#170b03]">
                              <div className="flex items-center justify-between text-[9px] font-mono text-[#d6c7af] mb-1">
                                <span>HP</span>
                                <span className="font-bold text-[#fef3c7]">
                                  {currentHp} / {maxHp}
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-black/60 overflow-hidden border border-black/40">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    hpPct > 50
                                      ? "bg-[#22c55e]"
                                      : hpPct > 20
                                      ? "bg-[#eab308]"
                                      : "bg-[#ef4444]"
                                  }`}
                                  style={{ width: `${Math.max(0, Math.min(100, hpPct))}%` }}
                                />
                              </div>
                            </div>

                            {/* Base Stats */}
                            <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-1.5 border border-[#1f0e05] mt-2 text-[10px] font-mono text-[#d6c7af]">
                              <div className="flex items-center justify-between">
                                <span className="text-[#b8a48b]">ATK {poke.pokemon?.attack || 50}</span>
                                <span className="text-[#b8a48b]">DEF {poke.pokemon?.defense || 50}</span>
                                <span className="text-[#b8a48b]">SPD {poke.pokemon?.speed || 50}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MY OWNED ITEMS (Organized by DB Category) */}
              {activeTab === "items" && (
                <div>
                  {filteredInventoryItems.length === 0 ? (
                    <div className="py-16 text-center text-[#cbb393]">
                      <p className="font-press-start text-xs mb-2">No items in your bag</p>
                      <p className="text-xs">Visit the Shop tab to stock up on potions and stones!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      {filteredInventoryItems.map((invItem) => {
                        const itm = invItem.item;
                        if (!itm) return null;
                        const catKey = itm.category?.toLowerCase() || "potion";
                        const catConf = ITEM_CATEGORY_CONFIG[catKey] || ITEM_CATEGORY_CONFIG.potion;

                        return (
                          <div
                            key={invItem.id}
                            className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                          >
                            {/* Quantity Badge */}
                            <div className="w-full flex items-center justify-between gap-1 mb-1">
                              <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-md border ${catConf.badgeStyle}`}>
                                {catConf.label}
                              </span>
                              <span className="font-press-start text-[10px] text-[#ffe272] bg-[#221005] px-2 py-0.5 rounded-md border border-[#3e1d09]">
                                x{invItem.quantity}
                              </span>
                            </div>

                            {/* Sprite */}
                            <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1 hover:scale-110 transition-transform">
                              <ItemSprite
                                itemName={itm.sprite_url || itm.name}
                                size={54}
                                className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
                              />
                            </div>

                            {/* Name */}
                            <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                              {itm.name}
                            </h2>

                            {/* Description */}
                            <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] text-center min-h-[44px] flex items-center justify-center">
                              <p>{itm.description || "Trainer utility item"}</p>
                            </div>

                            {/* Action: Use Button */}
                            <button
                              type="button"
                              onClick={() => setUsingItem(invItem)}
                              className="cursor-pointer w-full py-2 rounded-xl bg-[#15803d] hover:bg-[#16a34a] active:translate-y-0.5 border-2 border-[#052e16] text-center font-press-start text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#052e16] transition-all"
                            >
                              USE ON POKÉMON
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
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
              USE {("item" in usingItem && usingItem.item?.name) || ("name" in usingItem ? (usingItem.name as string) : "ITEM")}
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

  /* =========================================================================
     Sub-Render Functions
     ========================================================================= */
  function renderShopPokemonCard(pokemon: ShopPokemon) {
    const isOwned = ownedIds.has(pokemon.id) || ownedIds.has(pokemon.pokedex_id);
    const isBuying = purchasingId === pokemon.id;
    const rarityKey = (pokemon.rarity || "common").toLowerCase();
    const conf = RARITY_CONFIG[rarityKey] || RARITY_CONFIG.common;

    return (
      <div
        key={pokemon.id}
        className={`relative bg-[#381d0e] border-2 ${conf.borderStyle} rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] transition-all`}
      >
        {/* Rarity Badge (Top Left) */}
        <div className="w-full flex items-center justify-between gap-1 mb-1">
          <span className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${conf.badgeStyle}`}>
            {conf.icon} {conf.label}
          </span>
          {isOwned && (
            <span className="text-[8px] font-black uppercase bg-[#231208] text-[#8c7464] border border-[#170b04] px-1.5 py-0.5 rounded">
              OWNED
            </span>
          )}
        </div>

        {/* Pokemon Sprite */}
        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1 hover:scale-110 transition-transform">
          <PokemonSprite
            pokemonId={pokemon.pokedex_id}
            name={pokemon.name}
            size={76}
            className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
          />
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
              className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                typePillColors[type] || "bg-stone-600 text-white"
              }`}
            >
              {type}
            </span>
          ))}
        </div>

        {/* Base Stats */}
        <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] sm:text-[11px] font-mono text-[#d6c7af]">
          <div className="flex items-center justify-between mb-0.5">
            <span className="font-bold text-[#b8a48b]">HP</span>
            <span className="font-black text-[#fef3c7]">{pokemon.hp}</span>
            <span className="font-bold text-[#b8a48b] ml-4">ATK</span>
            <span className="font-black text-[#fef3c7]">{pokemon.attack}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#b8a48b]">DEF</span>
            <span className="font-black text-[#fef3c7]">{pokemon.defense}</span>
            <span className="font-bold text-[#b8a48b] ml-4">SPD</span>
            <span className="font-black text-[#fef3c7]">{pokemon.speed}</span>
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
  }

  function renderShopItemCard(item: ShopItem) {
    const count = ownedItemCounts[item.id] || 0;
    const isBuying = purchasingId === item.id;
    const catKey = item.category?.toLowerCase() || "potion";
    const catConf = ITEM_CATEGORY_CONFIG[catKey] || ITEM_CATEGORY_CONFIG.potion;

    // Display evolution target text if any
    const evolvesTargetText =
      item.effects && item.effects.length > 0
        ? `Evolves: ${item.effects
            .map((e) => e.pokemon_name.toUpperCase())
            .join(", ")}`
        : item.category === "tm"
        ? "Teaches Signature Move"
        : null;

    return (
      <div
        key={item.id}
        className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
      >
        {/* Category Badge */}
        <div className="w-full flex items-center justify-between gap-1 mb-1">
          <span className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${catConf.badgeStyle}`}>
            {catConf.label}
          </span>
          {count > 0 && (
            <span className="text-[9px] font-mono font-bold text-[#cbb393]">
              In Bag: <span className="text-[#ffe272] font-black">{count}</span>
            </span>
          )}
        </div>

        {/* Item Sprite */}
        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1 hover:scale-110 transition-transform">
          <ItemSprite
            itemName={item.sprite_url || item.name}
            size={54}
            className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
          />
        </div>

        {/* Name */}
        <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
          {item.name}
        </h2>

        {/* Effect Description */}
        <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] text-center min-h-[44px] flex flex-col justify-center">
          {evolvesTargetText ? (
            <span className="font-bold text-[#fef3c7] leading-tight">
              {evolvesTargetText}
            </span>
          ) : (
            <p className="leading-relaxed">{item.description}</p>
          )}
        </div>

        {/* Buttons: Buy and Use */}
        <div className="w-full mt-1 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isBuying}
              onClick={() => handleBuyItem(item)}
              className="cursor-pointer flex-1 py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <div className="h-2.5 w-2.5 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
              <span>{isBuying ? "..." : `${item.price} BUY`}</span>
            </button>

            {count > 0 && (
              <button
                type="button"
                onClick={() => setUsingItem(item)}
                className="cursor-pointer px-3 py-2 rounded-xl bg-[#15803d] hover:bg-[#16a34a] active:translate-y-0.5 border-2 border-[#052e16] text-center font-press-start text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#052e16]"
              >
                USE
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
