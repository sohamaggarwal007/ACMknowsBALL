"use client";

import React from "react";
import ItemSprite from "@/components/ui/item-sprite";
import { UserOwnedItem, BAG_ITEM_CATEGORY_CONFIG } from "./types";

interface BagItemCardProps {
  invItem: UserOwnedItem;
  onUse: (invItem: UserOwnedItem) => void;
}

export default function BagItemCard({ invItem, onUse }: BagItemCardProps) {
  const itm = invItem.item;
  if (!itm) return null;

  const catKey = itm.category?.toLowerCase() || "potion";
  const catConf =
    BAG_ITEM_CATEGORY_CONFIG[catKey] || BAG_ITEM_CATEGORY_CONFIG.potion;

  return (
    <div className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors">
      {/* Category Badge & Quantity */}
      <div className="w-full flex items-center justify-between gap-1 mb-1">
        <span
          className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${catConf.badgeStyle}`}
        >
          {catConf.label}
        </span>
        <span className="font-press-start text-[10px] text-[#ffe272] bg-[#221005] px-2 py-0.5 rounded-md border border-[#3e1d09]">
          x{invItem.quantity}
        </span>
      </div>

      {/* Item Sprite */}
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

      {/* Action Button: Use */}
      <button
        type="button"
        onClick={() => onUse(invItem)}
        className="cursor-pointer w-full py-2 rounded-xl bg-[#15803d] hover:bg-[#16a34a] active:translate-y-0.5 border-2 border-[#052e16] text-center font-press-start text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#052e16] transition-all"
      >
        USE ON POKÉMON
      </button>
    </div>
  );
}
