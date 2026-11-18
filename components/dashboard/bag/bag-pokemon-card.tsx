"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { UserOwnedPokemon } from "./types";

interface BagPokemonCardProps {
  poke: UserOwnedPokemon;
}

export default function BagPokemonCard({ poke }: BagPokemonCardProps) {
  const pokeName = poke.nickname || poke.pokemon?.name || "Pokémon";
  const spriteId = poke.pokemon?.sprite_url || poke.pokemon?.id || poke.pokemon_id;
  const maxHp = poke.pokemon?.hp ?? 50;
  const currentHp = poke.current_hp ?? maxHp;
  const hpPct = Math.round((currentHp / maxHp) * 100);

  return (
    <div className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-colors">
      {/* Deck Status Badge (No Rarity) */}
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
}
