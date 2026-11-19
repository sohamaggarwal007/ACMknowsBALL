"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  getItemSpriteUrl,
  getItemFallbackSpriteUrl,
} from "@/lib/pokemon/sprites";

export interface ItemSpriteProps {
  itemName: string;
  size?: number;
  className?: string;
  priority?: boolean;
}

export default function ItemSprite({
  itemName,
  size = 48,
  className = "",
  priority = false,
}: ItemSpriteProps) {
  const primaryUrl = getItemSpriteUrl(itemName);
  const fallbackUrl = getItemFallbackSpriteUrl(itemName);

  const [currentSrc, setCurrentSrc] = useState(primaryUrl);
  const [hasError, setHasError] = useState(false);

  const handleError = () => {
    if (currentSrc !== fallbackUrl) {
      // If Dream World art is missing for this item, fall back to standard pixel sprite
      setCurrentSrc(fallbackUrl);
    } else {
      setHasError(true);
    }
  };

  if (hasError) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-black/25 border border-dashed border-[#fef3c7]/30 text-[10px] font-bold text-[#fef3c7]/60 select-none"
        style={{ width: size, height: size }}
        title={`${itemName} (sprite unavailable)`}
      >
        ITEM
      </div>
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={itemName}
      width={size}
      height={size}
      priority={priority}
      onError={handleError}
      className={`object-contain [image-rendering:pixelated] select-none ${className}`}
    />
  );
}
