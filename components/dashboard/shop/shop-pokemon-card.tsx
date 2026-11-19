"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import {
  ShopPokemon,
  RARITY_CONFIG,
  typePillColors,
} from "./types";

interface ShopPokemonCardProps {
  pokemon: ShopPokemon;
  isOwned: boolean;
  isBuying: boolean;
  onBuy: (pokemon: ShopPokemon) => void;
}

export default function ShopPokemonCard({
  pokemon,
  isOwned,
  isBuying,
  onBuy,
}: ShopPokemonCardProps) {
  const rarityKey = (pokemon.rarity || "common").toLowerCase();
  const conf = RARITY_CONFIG[rarityKey] || RARITY_CONFIG.common;

  return (
    <div
      className={`relative bg-[#381d0e] border-2 ${conf.borderStyle} rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] transition-all`}
    >
      {/* Rarity Badge & Owned Status */}
      <div className="w-full flex items-center justify-between gap-1 mb-1">
        <span
          className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${conf.badgeStyle}`}
        >
          {conf.icon} {conf.label}
        </span>
        {isOwned && (
          <span className="text-[8px] font-black uppercase bg-[#231208] text-[#8c7464] border border-[#170b04] px-1.5 py-0.5 rounded">
            OWNED
          </span>
        )}
      </div>

      {/* Pokemon Sprite */}
      <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center my-1 hover:scale-110 transition-transform">
        <PokemonSprite
          pokemonId={pokemon.pokedex_id}
          name={pokemon.name}
          size={76}
          className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
        />
      </div>

      {/* Name */}
      <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center">
        {pokemon.name}
      </h2>

      {/* Type Badges */}
      <div className="flex items-center gap-1.5 my-1.5 flex-wrap justify-center">
        {pokemon.types.map((type) => (
          <span
            key={type}
            className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
              typePillColors[type] || "bg-stone-600 text-white"
            }`}
          >
            {type}
          </span>
        ))}
      </div>

      {/* Base Stats */}
      <div className="w-full bg-[#2a1408]/80 rounded-xl px-3 py-2 border border-[#1f0e05] my-2 text-[10px] sm:text-[11px] font-mono text-[#d6c7af]">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-bold text-[#b8a48b]">HP</span>
          <span className="font-black text-[#fef3c7]">{pokemon.hp}</span>
          <span className="font-bold text-[#b8a48b] ml-4">ATK</span>
          <span className="font-black text-[#fef3c7]">{pokemon.attack}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#b8a48b]">DEF</span>
          <span className="font-black text-[#fef3c7]">{pokemon.defense}</span>
          <span className="font-bold text-[#b8a48b] ml-4">SPD</span>
          <span className="font-black text-[#fef3c7]">{pokemon.speed}</span>
        </div>
      </div>

      {/* Action Button */}
      <div className="w-full mt-1">
        {isOwned ? (
          <div className="w-full py-2 rounded-xl bg-[#231208] border border-[#170b04] text-center font-press-start text-[10px] sm:text-xs text-[#8c7464] tracking-wider uppercase cursor-default">
            OWNED
          </div>
        ) : (
          <button
            type="button"
            disabled={isBuying}
            onClick={() => onBuy(pokemon)}
            className="cursor-pointer w-full py-2 rounded-xl bg-[#534036] hover:bg-[#654e42] active:translate-y-0.5 border-2 border-[#2b170c] text-center font-press-start text-[10px] sm:text-xs text-[#ffe272] tracking-wider uppercase shadow-[0_3px_0_#1c0c05] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <div className="h-3 w-3 rounded-full bg-[#facc15] border border-[#a16207] shrink-0" />
            <span>{isBuying ? "BUYING..." : `${pokemon.price} BUY`}</span>
          </button>
        )}
      </div>
    </div>
  );
}
