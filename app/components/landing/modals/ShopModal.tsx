"use client";

import React, { useState } from "react";
import { ShopItem } from "../types";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerCoins: number;
  onBuyItem: (item: ShopItem) => void;
}

const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  {
    id: "pokeball",
    name: "Poké Ball",
    category: "balls",
    price: 100,
    description: "Standard capture device for wild Pokémon.",
    icon: "🔴",
  },
  {
    id: "greatball",
    name: "Great Ball",
    category: "balls",
    price: 250,
    description: "High-performance ball with higher catch rate.",
    icon: "🔵",
    popular: true,
  },
  {
    id: "ultraball",
    name: "Ultra Ball",
    category: "balls",
    price: 600,
    description: "Ultra-high performance ball with high success.",
    icon: "🟡",
  },
  {
    id: "potion",
    name: "Hyper Potion",
    category: "potions",
    price: 350,
    description: "Restores 120 HP to a single Pokémon.",
    icon: "🧪",
  },
  {
    id: "rarecandy",
    name: "Rare Candy",
    category: "boosts",
    price: 1200,
    description: "Instantly raises a Pokémon's level by 1.",
    icon: "🍬",
    popular: true,
  },
  {
    id: "maxrevive",
    name: "Max Revive",
    category: "potions",
    price: 800,
    description: "Revives a fainted Pokémon with full HP.",
    icon: "✨",
  },
];

export default function ShopModal({
  isOpen,
  onClose,
  playerCoins,
  onBuyItem,
}: ShopModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [purchasedId, setPurchasedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredItems =
    selectedCategory === "all"
      ? DEFAULT_SHOP_ITEMS
      : DEFAULT_SHOP_ITEMS.filter((i) => i.category === selectedCategory);

  const handleBuy = (item: ShopItem) => {
    if (playerCoins >= item.price) {
      soundManager.playCoin();
      setPurchasedId(item.id);
      onBuyItem(item);
      setTimeout(() => setPurchasedId(null), 1000);
    } else {
      soundManager.playLockRattle();
    }
  };

  const handleClose = () => {
    soundManager.playClick();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2.5 shadow-[0_10px_0_#2b1203,0_16px_30px_rgba(0,0,0,0.8)] text-white">
        <div className="rounded-2xl border-2 border-[#8b4513] bg-gradient-to-b from-[#8f4e20] to-[#5a2a0c] p-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#3e1d08]/50 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🛒</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe272] pixel-text-dark">
                  POKÉMART
                </h2>
                <p className="text-[10px] text-[#fef3c7]/70 font-mono">Items & Supplies</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-xl bg-black/50 border border-amber-500/40 px-2.5 py-1">
                <span className="text-sm">🪙</span>
                <span className="font-mono text-xs font-black text-amber-300">
                  ${playerCoins.toLocaleString()}
                </span>
              </div>

              <button
                onClick={handleClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 text-[10px] font-press-start">
            {["all", "balls", "potions", "boosts"].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedCategory(cat);
                }}
                className={`rounded-lg px-2.5 py-1 uppercase transition-all ${
                  selectedCategory === cat
                    ? "bg-[#ffe272] text-[#3e1d08] font-black shadow-md"
                    : "bg-black/30 text-[#fef3c7]/70 hover:bg-black/50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Items List */}
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto retro-scrollbar pr-1">
            {filteredItems.map((item) => {
              const canAfford = playerCoins >= item.price;
              const isJustPurchased = purchasedId === item.id;

              return (
                <div
                  key={item.id}
                  className="relative flex items-center justify-between rounded-xl border-2 border-[#3e1d08] bg-black/40 p-2.5 transition-all hover:bg-black/60"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/60 text-xl border border-amber-500/30 shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="font-press-start text-[9px] font-black text-[#ffe272] pixel-text-dark">
                        {item.name}
                      </h3>
                      <p className="text-[9px] text-[#fef3c7]/70 line-clamp-1 font-mono">
                        {item.description}
                      </p>
                      <div className="mt-0.5 font-mono text-[11px] font-black text-amber-300">
                        ${item.price}
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!canAfford}
                    onClick={() => handleBuy(item)}
                    className={`
                      ml-2 shrink-0 rounded-lg px-2.5 py-1 text-[9px] font-press-start font-black uppercase transition-all shadow-md
                      ${
                        isJustPurchased
                          ? "bg-emerald-500 text-white"
                          : canAfford
                          ? "bg-[#22c55e] hover:bg-[#16a34a] text-white active:scale-95"
                          : "bg-stone-700 text-stone-400 cursor-not-allowed"
                      }
                    `}
                  >
                    {isJustPurchased ? "✓" : "BUY"}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-3 flex items-center justify-between border-t border-[#3e1d08]/50 pt-2 text-[10px] text-[#fef3c7]/60 font-mono">
            <span>Items stored in Trainer Bag</span>
            <button
              onClick={handleClose}
              className="text-[#ffe272] hover:underline font-bold"
            >
              Exit Mart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

