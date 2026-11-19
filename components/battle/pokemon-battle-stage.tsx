"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { DamageIndicator } from "./types";

interface PokemonBattleStageProps {
  pokedexId: number | string;
  pokeName: string;
  view: "front" | "back";
  size: number;
  isAttacking: boolean;
  isHit: boolean;
  isFainted?: boolean;
  damageText: DamageIndicator | null;
  variant: "player" | "opponent";
  className?: string;
}

export function PokemonBattleStage({
  pokedexId,
  pokeName,
  view,
  size,
  isAttacking,
  isHit,
  isFainted = false,
  damageText,
  variant,
  className = "",
}: PokemonBattleStageProps) {
  const isOpp = variant === "opponent";
  const animClass = isFainted
    ? "anim-faint-sink"
    : isAttacking
    ? isOpp
      ? "anim-opp-lunge"
      : "anim-player-lunge"
    : isHit
    ? "anim-hit-shake"
    : "";

  return (
    <div className={`relative flex flex-col items-center transition-all select-none ${animClass} ${className}`}>
      {/* Floating Damage / Miss Indicator */}
      {damageText && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-xs sm:text-sm font-black px-2 py-0.5 bg-black/90 border-2 border-black rounded shadow-[2px_2px_0_#000] animate-bounce whitespace-nowrap">
          <span className={damageText.color}>{damageText.text}</span>
        </div>
      )}

      <PokemonSprite
        pokemonId={pokedexId}
        name={pokeName}
        view={view}
        animated={!isFainted}
        size={size}
        className={isOpp ? "drop-shadow-[0_8px_6px_rgba(0,0,0,0.6)]" : "drop-shadow-[0_12px_10px_rgba(0,0,0,0.7)]"}
      />

      {/* Ground shadow ellipse */}
      <div
        className={
          isOpp
            ? `w-24 sm:w-28 h-4 bg-black/45 rounded-full blur-[2px] -mt-2.5 pointer-events-none transition-opacity duration-700 ${isFainted ? "opacity-0" : ""}`
            : `w-28 sm:w-32 h-5 bg-black/50 rounded-full blur-[2px] -mt-3 pointer-events-none transition-opacity duration-700 ${isFainted ? "opacity-0" : ""}`
        }
      />
    </div>
  );
}
