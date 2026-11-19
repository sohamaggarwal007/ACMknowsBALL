"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import ItemSprite from "@/components/ui/item-sprite";
import { EeveeEvolution, typePillColors } from "./types";

interface ShopEeveeEvolutionCardProps {
  evolution: EeveeEvolution;
  currentCoins: number;
  hasEevee: boolean;
  selectedEeveeNickname?: string | null;
  isEvolving: boolean;
  onEvolve: (evolution: EeveeEvolution) => void;
}

export default function ShopEeveeEvolutionCard({
  evolution,
  currentCoins,
  hasEevee,
  selectedEeveeNickname,
  isEvolving,
  onEvolve,
}: ShopEeveeEvolutionCardProps) {
  const { targetPokemon, stone, price } = evolution;
  const canAfford = currentCoins >= price;
  const canEvolve = hasEevee && canAfford && !isEvolving;

  return (
    <div className="relative bg-[#381d0e] border-2 border-[#522b15] hover:border-[#ffe272]/70 rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] transition-all">
      {/* Target Pokémon Name & Element Badges */}
      <div className="w-full flex items-center justify-between gap-1 mb-1">
        <span className="font-press-start text-[10px] sm:text-xs font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005]">
          {targetPokemon.name}
        </span>
        <div className="flex items-center gap-1">
          {targetPokemon.types.map((type) => (
            <span
              key={type}
              className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                typePillColors[type] || "bg-stone-600 text-white"
              }`}
            >
              {type}
            </span>
          ))}
        </div>
      </div>

      {/* Target Pokémon Sprite */}
      <div className="relative h-24 w-24 sm:h-28 sm:w-28 flex items-center justify-center my-1 hover:scale-110 transition-transform">
        <PokemonSprite
          pokemonId={targetPokemon.pokedex_id}
          name={targetPokemon.name}
          size={84}
          className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.8)]"
        />
      </div>

      {/* Gemstone Catalyst Badge */}
      <div className="w-full bg-[#241106]/90 border border-[#451f0b] rounded-xl px-2.5 py-1.5 my-1.5 flex items-center justify-between gap-2 shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-black/40 border border-[#522b15] flex items-center justify-center shrink-0">
            <ItemSprite itemName={stone.sprite_url || stone.name} size={22} />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[8px] font-mono text-[#a89078] uppercase font-bold leading-none">
              GEM STONE CATALYST
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold text-[#fef08a] leading-tight">
              {stone.name}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-[#3a1a08] px-2 py-0.5 rounded-md border border-[#54280f]">
          <div className="h-2.5 w-2.5 rounded-full bg-[#facc15] border border-[#a16207]" />
          <span className="font-press-start text-[9px] text-[#ffe272] font-black">
            {price.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Base Stats Bar */}
      <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-1.5 border border-[#1f0e05] my-1 text-[9px] sm:text-[10px] font-mono text-[#d6c7af]">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-bold text-[#b8a48b]">HP</span>
          <span className="font-black text-[#fef3c7]">{targetPokemon.hp}</span>
          <span className="font-bold text-[#b8a48b] ml-3">ATK</span>
          <span className="font-black text-[#fef3c7]">{targetPokemon.attack}</span>
          <span className="font-bold text-[#b8a48b] ml-3">DEF</span>
          <span className="font-black text-[#fef3c7]">{targetPokemon.defense}</span>
          <span className="font-bold text-[#b8a48b] ml-3">SPD</span>
          <span className="font-black text-[#fef3c7]">{targetPokemon.speed}</span>
        </div>
      </div>

      {/* Action / Evolution Button */}
      <div className="w-full mt-2">
        {!hasEevee ? (
          <div className="w-full py-2 px-2 rounded-xl bg-[#231208] border border-[#170b04] text-center font-press-start text-[9px] text-[#8c7464] tracking-wider uppercase cursor-not-allowed">
            🔒 REQUIRES EEVEE
          </div>
        ) : !canAfford ? (
          <div className="w-full py-2 px-2 rounded-xl bg-[#3f1915]/80 border border-[#7f1d1d] text-center font-press-start text-[8px] sm:text-[9px] text-[#fca5a5] tracking-wider uppercase">
            NEED {(price - currentCoins).toLocaleString()} MORE COINS
          </div>
        ) : (
          <button
            type="button"
            disabled={isEvolving}
            onClick={() => onEvolve(evolution)}
            className="cursor-pointer w-full py-2 px-2 rounded-xl bg-[#15803d] hover:bg-[#16a34a] active:translate-y-0.5 border-2 border-[#166534] text-center font-press-start text-[9px] sm:text-[10px] text-white tracking-wider uppercase shadow-[0_3px_0_#052e16] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <span>✨</span>
            <span>{isEvolving ? "EVOLVING..." : `EVOLVE (${price.toLocaleString()} 🪙)`}</span>
          </button>
        )}
      </div>
    </div>
  );
}

