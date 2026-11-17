"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  getPokemonSpriteUrl,
  getPokemonFallbackSpriteUrl,
  getPokemonBackSpriteUrl,
  getPokemonFallbackBackSpriteUrl,
} from "@/lib/pokemon/sprites";

export interface PokemonSpriteProps {
  pokemonId?: number | string;
  src?: string;
  name: string;
  view?: "front" | "back";
  size?: number;
  className?: string;
  priority?: boolean;
}

export default function PokemonSprite({
  pokemonId,
  src,
  name,
  view = "front",
  size = 112,
  className = "",
  priority = false,
}: PokemonSpriteProps) {
  const isBack = view === "back";
  const primaryUrl = src
    ? src
    : isBack
    ? getPokemonBackSpriteUrl(pokemonId || 1)
    : getPokemonSpriteUrl(pokemonId || 1);
  const fallbackUrl = isBack
    ? getPokemonFallbackBackSpriteUrl(pokemonId || 1)
    : getPokemonFallbackSpriteUrl(pokemonId || 1);

  const [currentSrc, setCurrentSrc] = useState(primaryUrl);
  const [prevPrimaryUrl, setPrevPrimaryUrl] = useState(primaryUrl);
  const [hasError, setHasError] = useState(false);

  // Sync state if props change (React 18/19 safe adjustment pattern)
  if (primaryUrl !== prevPrimaryUrl) {
    setPrevPrimaryUrl(primaryUrl);
    setCurrentSrc(primaryUrl);
    setHasError(false);
  }

  const handleError = () => {
    if (currentSrc !== fallbackUrl) {
      // Try standard PokeAPI fallback before showing placeholder
      setCurrentSrc(fallbackUrl);
    } else {
      setHasError(true);
    }
  };

  if (hasError) {
    return (
      <div
        className="flex items-center justify-center rounded-full border-2 border-[#18242b] shadow-[0_3px_0_#000]"
        style={{
          width: size,
          height: size,
          backgroundImage:
            "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
        }}
        title={`${name} (sprite unavailable)`}
      />
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={name}
      width={size}
      height={size}
      priority={priority}
      onError={handleError}
      className={`object-contain [image-rendering:pixelated] select-none ${className}`}
    />
  );
}
