"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { DamageIndicator } from "./types";
import { getPokemonScaleFactor } from "@/lib/pokemon/heights";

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
  const scale = getPokemonScaleFactor(pokedexId || pokeName);
  const shadowBaseW = isOpp ? 104 : 124;
  const shadowBaseH = isOpp ? 16 : 20;
  const shadowW = Math.round(shadowBaseW * scale);
  const shadowH = Math.round(shadowBaseH * Math.sqrt(scale));
  const shadowMarginTop = Math.round((isOpp ? -10 : -14) * (scale >= 1.2 ? 1.2 : 1.0));
  const damageTopOffset = Math.max(38, Math.round(42 * Math.sqrt(scale)));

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
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Floating Damage / Miss Indicator */}
      {damageText && (
        <div
          className="absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none text-xs sm:text-sm font-black px-2 py-0.5 bg-black/90 border-2 border-black rounded shadow-[2px_2px_0_#000] anim-float-dmg whitespace-nowrap"
          style={{ top: `-${damageTopOffset}px` }}
        >
          <span className={damageText.color}>{damageText.text}</span>
        </div>
      )}

      {/* The Animated Sprite Wrapper (lunges on attack, shakes on hit, sinks on faint) */}
      <div className={`relative flex items-center justify-center ${animClass}`}>
        <PokemonSprite
          pokemonId={pokedexId}
          name={pokeName}
          view={view}
          animated={!isFainted}
          size={size}
          scaleByHeight={true}
          className={isOpp ? "drop-shadow-[0_8px_6px_rgba(0,0,0,0.6)]" : "drop-shadow-[0_12px_10px_rgba(0,0,0,0.7)]"}
        />
      </div>

      {/* Ground shadow ellipse with scale-adapted width and height */}
      <div
        className={`rounded-full blur-[2px] pointer-events-none transition-all duration-700 ${
          isOpp ? "bg-black/45" : "bg-black/50"
        } ${isFainted ? "opacity-0" : ""}`}
        style={{
          width: `${shadowW}px`,
          height: `${shadowH}px`,
          marginTop: `${shadowMarginTop}px`,
        }}
      />
    </div>
  );
}
