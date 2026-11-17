"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import ItemSprite from "@/components/ui/item-sprite";

/* =========================================================================
   Web Audio Sound Effects Utility (Pure 8-Bit Retro Synths)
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
      // Retro chime: B5 -> E6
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
  id: number;
  name: string;
  orbLetter: string;
  orbGradient: string;
  types: string[];
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  price: number;
  spriteUrl?: string;
}

export interface ShopPotion {
  id: string;
  name: string;
  slug: string;
  orbLetter: string;
  orbGradient: string;
  category: "HEALING" | "REVIVE" | "BOOST";
  effect: string;
  healAmount?: number;
  description: string;
  price: number;
}

export interface ShopGemStone {
  id: string;
  name: string;
  slug: string;
  orbLetter: string;
  orbGradient: string;
  elementType: string;
  evolvesText: string;
  description: string;
  price: number;
}

export interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins?: number;
  onCoinsChange?: (newCoins: number) => void;
  ownedPokemonIds?: number[];
  onPokemonBought?: (pokemon: ShopPokemon) => void;
  onPotionBought?: (potion: ShopPotion) => void;
  onGemStoneBought?: (stone: ShopGemStone) => void;
}

/* =========================================================================
   Default Catalog Data (Matching Reference Screenshot & Expanded)
   ========================================================================= */

// Exact Pokémon roster shown in the reference image (Pidgey, Geodude, Squirtle, Eevee, Pikachu, Dratini)
const DEFAULT_POKEMON_CATALOG: ShopPokemon[] = [
  {
    id: 16,
    name: "PIDGEY",
    orbLetter: "P",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #e2e8f0 0%, #94a3b8 40%, #475569 80%, #1e293b 100%)",
    types: ["NORMAL", "FLYING"],
    hp: 40,
    attack: 49,
    defense: 40,
    speed: 98,
    price: 60,
  },
  {
    id: 74,
    name: "GEODUDE",
    orbLetter: "G",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #d6d3d1 0%, #a8a29e 40%, #57534e 80%, #292524 100%)",
    types: ["ROCK"],
    hp: 40,
    attack: 80,
    defense: 100,
    speed: 20,
    price: 80,
  },
  {
    id: 7,
    name: "SQUIRTLE",
    orbLetter: "S",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #60a5fa 0%, #2563eb 40%, #1e40af 80%, #172554 100%)",
    types: ["WATER"],
    hp: 44,
    attack: 48,
    defense: 65,
    speed: 43,
    price: 120,
  },
  {
    id: 133,
    name: "EEVEE",
    orbLetter: "E",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #e5e7eb 0%, #9ca3af 40%, #4b5563 80%, #111827 100%)",
    types: ["NORMAL"],
    hp: 55,
    attack: 55,
    defense: 50,
    speed: 55,
    price: 150,
  },
  {
    id: 25,
    name: "PIKACHU",
    orbLetter: "P",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fef08a 0%, #eab308 40%, #a16207 80%, #451a03 100%)",
    types: ["ELECTRIC"],
    hp: 35,
    attack: 55,
    defense: 40,
    speed: 90,
    price: 140,
  },
  {
    id: 147,
    name: "DRATINI",
    orbLetter: "D",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #a5b4fc 0%, #6366f1 40%, #3730a3 80%, #1e1b4b 100%)",
    types: ["DRAGON"],
    hp: 41,
    attack: 64,
    defense: 45,
    speed: 50,
    price: 200,
  },
  {
    id: 4,
    name: "CHARMANDER",
    orbLetter: "C",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fca5a5 0%, #ef4444 40%, #991b1b 80%, #450a0a 100%)",
    types: ["FIRE"],
    hp: 39,
    attack: 52,
    defense: 43,
    speed: 65,
    price: 120,
  },
  {
    id: 1,
    name: "BULBASAUR",
    orbLetter: "B",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #86efac 0%, #22c55e 40%, #15803d 80%, #052e16 100%)",
    types: ["GRASS", "POISON"],
    hp: 45,
    attack: 49,
    defense: 49,
    speed: 45,
    price: 120,
  },
  {
    id: 94,
    name: "GENGAR",
    orbLetter: "G",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #d8b4fe 0%, #9333ea 40%, #581c87 80%, #2e1065 100%)",
    types: ["GHOST", "POISON"],
    hp: 60,
    attack: 65,
    defense: 60,
    speed: 110,
    price: 220,
  },
];

// Potions roster for healing and revitalizing Pokémon
const DEFAULT_POTION_CATALOG: ShopPotion[] = [
  {
    id: "pot-1",
    name: "POTION",
    slug: "potion",
    orbLetter: "P",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #d8b4fe 0%, #a855f7 40%, #6b21a8 80%, #3b0764 100%)",
    category: "HEALING",
    effect: "+20 HP Recovery",
    healAmount: 20,
    description: "A spray-type medicine for wounds. Restores 20 HP to a Pokémon.",
    price: 50,
  },
  {
    id: "pot-2",
    name: "SUPER POTION",
    slug: "super-potion",
    orbLetter: "S",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fdba74 0%, #f97316 40%, #c2410c 80%, #431407 100%)",
    category: "HEALING",
    effect: "+50 HP Recovery",
    healAmount: 50,
    description: "A superior spray medicine. Restores 50 HP to a wounded partner.",
    price: 100,
  },
  {
    id: "pot-3",
    name: "HYPER POTION",
    slug: "hyper-potion",
    orbLetter: "H",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #f472b6 0%, #db2777 40%, #9d174d 80%, #500724 100%)",
    category: "HEALING",
    effect: "+200 HP Recovery",
    healAmount: 200,
    description: "High-grade liquid medicine that restores 200 HP.",
    price: 180,
  },
  {
    id: "pot-4",
    name: "MAX POTION",
    slug: "max-potion",
    orbLetter: "M",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #67e8f9 0%, #06b6d4 40%, #0e7490 80%, #164e63 100%)",
    category: "HEALING",
    effect: "Full 100% HP Restore",
    healAmount: 999,
    description: "Fully restores all HP of a single fainted or wounded Pokémon.",
    price: 250,
  },
  {
    id: "pot-5",
    name: "REVIVE",
    slug: "revive",
    orbLetter: "R",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fde047 0%, #eab308 40%, #a16207 80%, #451a03 100%)",
    category: "REVIVE",
    effect: "Revives with 50% HP",
    description: "Revives a fainted Pokémon and restores half of its max HP.",
    price: 150,
  },
  {
    id: "pot-6",
    name: "MAX REVIVE",
    slug: "max-revive",
    orbLetter: "M",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fef08a 0%, #f59e0b 40%, #b45309 80%, #78350f 100%)",
    category: "REVIVE",
    effect: "Revives with 100% HP",
    description: "Revives a fainted Pokémon and completely restores full max HP.",
    price: 300,
  },
];

// Gem Stones (Evolution Stones) used to evolve specific Pokémon
const DEFAULT_GEMSTONE_CATALOG: ShopGemStone[] = [
  {
    id: "gem-fire",
    name: "FIRE STONE",
    slug: "fire-stone",
    orbLetter: "F",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fca5a5 0%, #dc2626 40%, #7f1d1d 80%, #450a0a 100%)",
    elementType: "FIRE",
    evolvesText: "Evolves: Eevee, Vulpix, Growlithe",
    description: "A peculiar stone that radiates fire. It can make certain Pokémon evolve.",
    price: 200,
  },
  {
    id: "gem-water",
    name: "WATER STONE",
    slug: "water-stone",
    orbLetter: "W",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #93c5fd 0%, #2563eb 40%, #1e3a8a 80%, #0f172a 100%)",
    elementType: "WATER",
    evolvesText: "Evolves: Eevee, Poliwhirl, Shellder",
    description: "A crystal-blue stone with a water droplet pattern that stimulates evolution.",
    price: 200,
  },
  {
    id: "gem-thunder",
    name: "THUNDER STONE",
    slug: "thunder-stone",
    orbLetter: "T",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fef08a 0%, #eab308 40%, #854d0e 80%, #3a1a00 100%)",
    elementType: "ELECTRIC",
    evolvesText: "Evolves: Pikachu, Eevee, Magneton",
    description: "A stone bearing a lightning-bolt cluster. Triggers electrical evolutions.",
    price: 200,
  },
  {
    id: "gem-leaf",
    name: "LEAF STONE",
    slug: "leaf-stone",
    orbLetter: "L",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #86efac 0%, #16a34a 40%, #14532d 80%, #022c22 100%)",
    elementType: "GRASS",
    evolvesText: "Evolves: Gloom, Weepinbell, Exeggcute",
    description: "A rare stone with an imprinted leaf pattern that causes grass evolution.",
    price: 200,
  },
  {
    id: "gem-moon",
    name: "MOON STONE",
    slug: "moon-stone",
    orbLetter: "M",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #c4b5fd 0%, #7c3aed 40%, #4c1d95 80%, #2e1065 100%)",
    elementType: "COSMIC",
    evolvesText: "Evolves: Nidorina, Clefairy, Jigglypuff",
    description: "A peculiar stone that is as dark as the night sky. Induces lunar evolutions.",
    price: 250,
  },
  {
    id: "gem-sun",
    name: "SUN STONE",
    slug: "sun-stone",
    orbLetter: "S",
    orbGradient:
      "radial-gradient(circle at 35% 30%, #fed7aa 0%, #ea580c 40%, #9a3412 80%, #431407 100%)",
    elementType: "SOLAR",
    evolvesText: "Evolves: Gloom, Sunkern, Cottonee",
    description: "A warm stone shaped like the solar flare. Brings forth radiant evolutions.",
    price: 250,
  },
];

/* =========================================================================
   Type Pill Badges Styling Map
   ========================================================================= */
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
  REVIVE: "bg-[#ec4899] text-white",
  COSMIC: "bg-[#c084fc] text-black",
  SOLAR: "bg-[#fb923c] text-black",
  EVOLUTION: "bg-[#a855f7] text-white",
};

const EMPTY_OWNED_IDS: number[] = [];

export default function InventoryModal({
  isOpen,
  onClose,
  coins = 100,
  onCoinsChange,
  ownedPokemonIds = EMPTY_OWNED_IDS,
  onPokemonBought,
  onPotionBought,
  onGemStoneBought,
}: InventoryModalProps) {
  const [activeTab, setActiveTab] = useState<MarketTab>("pokemon");
  const [currentCoins, setCurrentCoins] = useState<number>(coins);
  const [ownedIds, setOwnedIds] = useState<Set<number>>(new Set(ownedPokemonIds));
  const [ownedPotions, setOwnedPotions] = useState<Record<string, number>>({});
  const [ownedGems, setOwnedGems] = useState<Record<string, number>>({});

  // Feedback message / toast shown in the bottom bar
  const [toastMessage, setToastMessage] = useState<string>(
    "Welcome to the Pokémon Market!"
  );
  const [isToastError, setIsToastError] = useState<boolean>(false);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync coins when external prop changes
  useEffect(() => {
    setCurrentCoins(coins);
  }, [coins]);

  // Sync owned IDs when external prop changes (using serialized list to prevent infinite loop)
  const ownedIdsKey = ownedPokemonIds.join(",");
  useEffect(() => {
    if (ownedPokemonIds) {
      setOwnedIds(new Set(ownedPokemonIds));
    }
  }, [ownedIdsKey]);

  const showToast = (message: string, isError = false) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(message);
    setIsToastError(isError);
    toastTimeoutRef.current = setTimeout(() => {
      // Return to default peaceful status or clear
    }, 4000);
  };

  const handleTabChange = (tab: MarketTab) => {
    sfx.playTabClick();
    setActiveTab(tab);
  };

  // Buy Pokémon Handler - calls backend API
  const handleBuyPokemon = async (pokemon: ShopPokemon) => {
    if (ownedIds.has(pokemon.id)) return;

    if (currentCoins < pokemon.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${pokemon.price - currentCoins} more.`,
        true
      );
      return;
    }

    try {
      const res = await fetch("/api/pokemon/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pokemon_id: pokemon.id,
          price: pokemon.price,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || json.error || "Failed to purchase");
      }

      const nextCoins = json.coins ?? currentCoins - pokemon.price;
      setCurrentCoins(nextCoins);
      onCoinsChange?.(nextCoins);

      const updated = new Set(ownedIds);
      updated.add(pokemon.id);
      setOwnedIds(updated);

      sfx.playBuySuccess();
      showToast(`${pokemon.name} joined your team!`);
      onPokemonBought?.(pokemon);
    } catch (err: any) {
      sfx.playError();
      showToast(err.message || "Failed to buy Pokémon", true);
    }
  };

  // Buy Potion Handler
  const handleBuyPotion = (potion: ShopPotion) => {
    if (currentCoins < potion.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${potion.price - currentCoins} more.`,
        true
      );
      return;
    }

    const nextCoins = currentCoins - potion.price;
    setCurrentCoins(nextCoins);
    onCoinsChange?.(nextCoins);

    const nextQty = (ownedPotions[potion.id] || 0) + 1;
    setOwnedPotions({ ...ownedPotions, [potion.id]: nextQty });

    sfx.playBuySuccess();
    showToast(`Purchased 1x ${potion.name}! (Owned: ${nextQty})`);
    onPotionBought?.(potion);
  };

  // Buy Gemstone Handler
  const handleBuyGemStone = (stone: ShopGemStone) => {
    if (currentCoins < stone.price) {
      sfx.playError();
      showToast(
        `Not enough coins! Need ${stone.price - currentCoins} more.`,
        true
      );
      return;
    }

    const nextCoins = currentCoins - stone.price;
    setCurrentCoins(nextCoins);
    onCoinsChange?.(nextCoins);

    const nextQty = (ownedGems[stone.id] || 0) + 1;
    setOwnedGems({ ...ownedGems, [stone.id]: nextQty });

    sfx.playBuySuccess();
    showToast(`Acquired 1x ${stone.name}! Ready for evolution.`);
    onGemStoneBought?.(stone);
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
        
        {/* Protruding Top Badge: "TRAINER SHOP" */}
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
          <p className="mt-1 text-xs sm:text-sm text-[#e8d5b5] font-semibold tracking-wide">
            Spend your coins on new partners and potions.
          </p>
        </div>

        {/* Navigation Tabs & Balance Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4 sm:mb-5">
          {/* 3 Tabs: Pokémon, Potions, Gem Stones (Replacing 'My Bag') */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Tab: Pokémon */}
            <button
              type="button"
              onClick={() => handleTabChange("pokemon")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "pokemon"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Pokémon
            </button>

            {/* Tab: Potions */}
            <button
              type="button"
              onClick={() => handleTabChange("potions")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "potions"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Potions
            </button>

            {/* Tab: Gem Stones (Evolution Stones) */}
            <button
              type="button"
              onClick={() => handleTabChange("gemstones")}
              className={`cursor-pointer px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all duration-100 ${
                activeTab === "gemstones"
                  ? "bg-[#ffe272] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                  : "bg-[#3e2010] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#261206] shadow-[0_3px_0_#180b03] hover:bg-[#4a2714]"
              }`}
            >
              Gem Stones
            </button>
          </div>

          {/* Coin Balance Pill (Top-Right) */}
          <div className="flex items-center gap-2 bg-[#3e2010] border-2 border-[#261206] rounded-xl px-3 sm:px-4 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <div className="h-4 w-4 rounded-full bg-[#facc15] border border-[#a16207] shadow-[0_1px_2px_rgba(0,0,0,0.5)] flex items-center justify-center">
              <div className="h-2 w-2 rounded-full border border-[#ca8a04]" />
            </div>
            <span className="font-press-start text-xs sm:text-sm text-[#ffe272] font-black tracking-wider">
              {currentCoins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Scrollable / Grid Content Area */}
        <div className="flex-1 overflow-y-auto pr-1 pb-2 custom-scrollbar max-h-[56vh]">
          
          {/* =============================================================
              TAB 1: POKÉMON GRID (3x2 Retro Cards Layout)
             ============================================================= */}
          {activeTab === "pokemon" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {DEFAULT_POKEMON_CATALOG.map((pokemon) => {
                const isOwned = ownedIds.has(pokemon.id);

                return (
                  <div
                    key={pokemon.id}
                    className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                  >
                    {/* Top: 3D Sphere Placeholder with Sprite Integration */}
                    <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                      {/* Authentic 3D Shaded Sphere Orb Placeholder (Matches reference image) */}
                      <div
                        className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)] transition-transform duration-200"
                        style={{
                          background: pokemon.orbGradient,
                        }}
                      >
                        {/* Letter Identifier in pixel font */}
                        <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                          {pokemon.orbLetter}
                        </span>
                      </div>

                      {/* Foreground Sprite: Fetched from GitHub / PokeAPI assets */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                        <PokemonSprite
                          pokemonId={pokemon.id}
                          name={pokemon.name}
                          size={76}
                          className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                        />
                      </div>
                    </div>

                    {/* Pokémon Name */}
                    <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1">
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

                    {/* Stats 2x2 Grid */}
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

                    {/* Action Button: BUY or OWNED */}
                    <div className="w-full mt-1">
                      {isOwned ? (
                        <div className="w-full py-2 rounded-xl bg-[#231208] border border-[#170b04] text-center font-press-start text-[10px] sm:text-xs text-[#8c7464] tracking-wider uppercase cursor-default">
                          OWNED
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuyPokemon(pokemon)}
                          className="cursor-pointer w-full py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] sm:text-xs text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1.5"
                        >
                          <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                          <span>{pokemon.price} BUY</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* =============================================================
              TAB 2: POTIONS GRID
             ============================================================= */}
          {activeTab === "potions" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {DEFAULT_POTION_CATALOG.map((potion) => {
                const count = ownedPotions[potion.id] || 0;

                return (
                  <div
                    key={potion.id}
                    className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                  >
                    {/* Top: 3D Potion Orb & Sprite */}
                    <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                      <div
                        className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)]"
                        style={{
                          background: potion.orbGradient,
                        }}
                      >
                        <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                          {potion.orbLetter}
                        </span>
                      </div>

                      {/* Item Sprite from PokeAPI */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                        <ItemSprite
                          itemName={potion.slug}
                          size={54}
                          className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
                        />
                      </div>
                    </div>

                    {/* Potion Name */}
                    <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                      {potion.name}
                    </h2>

                    {/* Category Badge & Effect */}
                    <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
                      <span
                        className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                          typePillColors[potion.category] || "bg-emerald-600 text-white"
                        }`}
                      >
                        {potion.category}
                      </span>
                      <span className="text-[10px] font-bold text-[#bbf7d0]">
                        {potion.effect}
                      </span>
                    </div>

                    {/* Description Box */}
                    <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] leading-relaxed text-center min-h-[44px] flex items-center justify-center">
                      <p>{potion.description}</p>
                    </div>

                    {/* Action Button: BUY + Quantity Owned */}
                    <div className="w-full mt-1 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => handleBuyPotion(potion)}
                        className="cursor-pointer w-full py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] sm:text-xs text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1.5"
                      >
                        <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                        <span>{potion.price} BUY</span>
                      </button>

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

          {/* =============================================================
              TAB 3: GEM STONES (Evolution Stones)
             ============================================================= */}
          {activeTab === "gemstones" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {DEFAULT_GEMSTONE_CATALOG.map((stone) => {
                const count = ownedGems[stone.id] || 0;

                return (
                  <div
                    key={stone.id}
                    className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
                  >
                    {/* Top: 3D Gemstone Orb & Sprite */}
                    <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1">
                      <div
                        className="h-16 w-16 sm:h-18 sm:w-18 rounded-full border-2 border-black/40 flex items-center justify-center shadow-[inset_-2px_-4px_8px_rgba(0,0,0,0.7),inset_2px_2px_4px_rgba(255,255,255,0.4),0_6px_10px_rgba(0,0,0,0.6)]"
                        style={{
                          background: stone.orbGradient,
                        }}
                      >
                        <span className="font-press-start text-sm sm:text-base font-black text-white drop-shadow-[1px_2px_0_rgba(0,0,0,0.8)] opacity-90">
                          {stone.orbLetter}
                        </span>
                      </div>

                      {/* Item Sprite from PokeAPI */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none hover:scale-110 transition-transform">
                        <ItemSprite
                          itemName={stone.slug}
                          size={54}
                          className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
                        />
                      </div>
                    </div>

                    {/* Stone Name */}
                    <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
                      {stone.name}
                    </h2>

                    {/* Evolution Badge */}
                    <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
                      <span
                        className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                          typePillColors[stone.elementType] || "bg-purple-600 text-white"
                        }`}
                      >
                        {stone.elementType}
                      </span>
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#7c3aed] text-white">
                        EVOLUTION
                      </span>
                    </div>

                    {/* Evolves Targets Box */}
                    <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] text-center min-h-[44px] flex flex-col justify-center">
                      <span className="font-bold text-[#fef3c7]">
                        {stone.evolvesText}
                      </span>
                      <span className="text-[9px] text-[#9ca3af] mt-0.5">
                        Triggers partner evolution
                      </span>
                    </div>

                    {/* Action Button: BUY + Quantity Owned */}
                    <div className="w-full mt-1 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => handleBuyGemStone(stone)}
                        className="cursor-pointer w-full py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] sm:text-xs text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1.5"
                      >
                        <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
                        <span>{stone.price} BUY</span>
                      </button>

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
        </div>

        {/* Modal Bottom Bar: Back Button & Notification Status Message */}
        <div className="pt-3 sm:pt-4 mt-2 border-t border-[#4a2612] flex items-center justify-between gap-3 flex-wrap">
          {/* Back Button (Orange / Yellow retro pixel button matching screenshot) */}
          <button
            type="button"
            onClick={handleBack}
            className="cursor-pointer px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#ff9e1f] hover:bg-[#ffa733] active:translate-y-1 border-2 border-[#3d1b00] text-xs sm:text-sm font-black text-[#fffde8] tracking-wider uppercase shadow-[0_4px_0_#2b1203] transition-transform"
          >
            ← BACK
          </button>

          {/* Toast / Notification Status Message (Center of bottom bar) */}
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

          {/* Right Spacer / Balance Tag */}
          <div className="hidden sm:block text-[11px] font-bold text-[#cbb393]/80">
            TEAM POKÉDEX READY
          </div>
        </div>
      </div>
    </div>
  );
}

