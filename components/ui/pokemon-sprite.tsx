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
  animated?: boolean;
}

export default function PokemonSprite({
  pokemonId,
  src,
  name,
  view = "front",
  size = 112,
  className = "",
  priority = false,
  animated = false,
}: PokemonSpriteProps) {
  const targetSource = src || pokemonId || 1;
  let resolvedId: string | number = targetSource;
  const isHttpUrl =
    typeof targetSource === "string" &&
    (targetSource.startsWith("http://") || targetSource.startsWith("https://"));

  if (typeof targetSource === "string") {
    const match = targetSource.match(/(\d+)(?:\.png|\.webp|\.gif)?$/);
    if (match) {
      resolvedId = match[1];
    }
  }

  const isBack = view === "back";
  const animatedUrl = isBack
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/${resolvedId}.gif`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${resolvedId}.gif`;

  const standardUrl = isBack
    ? getPokemonBackSpriteUrl(resolvedId)
    : isHttpUrl
    ? (targetSource as string)
    : getPokemonSpriteUrl(resolvedId);

  const fallbackUrl = isBack
    ? getPokemonFallbackBackSpriteUrl(resolvedId)
    : getPokemonFallbackSpriteUrl(resolvedId);

  const initialUrl = animated ? animatedUrl : standardUrl;
  const [currentSrc, setCurrentSrc] = useState(initialUrl);
  const [prevUrl, setPrevUrl] = useState(initialUrl);
  const [hasError, setHasError] = useState(false);

  // Sync state if props change
  if (initialUrl !== prevUrl) {
    setPrevUrl(initialUrl);
    setCurrentSrc(initialUrl);
    setHasError(false);
  }

  const handleError = () => {
    if (currentSrc === animatedUrl) {
      setCurrentSrc(standardUrl);
    } else if (currentSrc !== fallbackUrl) {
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
      unoptimized={animated}
      onError={handleError}
      className={`object-contain [image-rendering:pixelated] select-none ${className}`}
    />
  );
}
