"use client";

import React from "react";
import ItemSprite from "@/components/ui/item-sprite";
import { ShopItem, ITEM_CATEGORY_CONFIG } from "./types";

interface ShopItemCardProps {
  item: ShopItem;
  ownedCount: number;
  isBuying: boolean;
  onBuy: (item: ShopItem) => void;
  onUse?: (item: ShopItem) => void;
}

export default function ShopItemCard({
  item,
  ownedCount,
  isBuying,
  onBuy,
  onUse,
}: ShopItemCardProps) {
  const catKey = item.category?.toLowerCase() || "potion";
  const catConf = ITEM_CATEGORY_CONFIG[catKey] || ITEM_CATEGORY_CONFIG.potion;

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
      className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors"
    >
      {/* Category Badge & Owned Count */}
      <div className="w-full flex items-center justify-between gap-1 mb-1">
        <span
          className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${catConf.badgeStyle}`}
        >
          {catConf.label}
        </span>
        {ownedCount > 0 && (
          <span className="text-[9px] font-mono font-bold text-[#cbb393]">
            In Bag: <span className="text-[#ffe272] font-black">{ownedCount}</span>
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

      {/* Item Name */}
      <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
        {item.name}
      </h2>

      {/* Description / Effect */}
      <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] text-[#d6c7af] text-center min-h-[44px] flex flex-col justify-center">
        {evolvesTargetText ? (
          <span className="font-bold text-[#fef3c7] leading-tight">
            {evolvesTargetText}
          </span>
        ) : (
          <p className="leading-relaxed">{item.description}</p>
        )}
      </div>

      {/* Action Buttons: Buy and Use */}
      <div className="w-full mt-1 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isBuying}
            onClick={() => onBuy(item)}
            className="cursor-pointer flex-1 py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <div className="h-2.5 w-2.5 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
            <span>{isBuying ? "..." : `${item.price} BUY`}</span>
          </button>

          {ownedCount > 0 && onUse && (
            <button
              type="button"
              onClick={() => onUse(item)}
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
