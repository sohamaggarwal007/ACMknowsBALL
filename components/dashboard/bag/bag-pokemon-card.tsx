"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { UserOwnedPokemon } from "./types";
import { getRequiredXP } from "@/lib/progression/getRequiredXP";
import { calculatePokemonStats } from "@/lib/progression/calculatePokemonStats";
import { getTypeBadgeStyle } from "@/components/battle/battle-helpers";

interface BagPokemonCardProps {
  poke: UserOwnedPokemon;
  onEvolve?: (poke: UserOwnedPokemon) => void;
}

export default function BagPokemonCard({ poke, onEvolve }: BagPokemonCardProps) {
  const pokeName = (poke.nickname || poke.pokemon?.name || "Pokémon").toUpperCase();
  const spriteId = poke.pokemon?.sprite_url || poke.pokemon?.id || poke.pokemon_id;
  
  const level = Math.min(100, Math.max(1, Number(poke.level != null ? poke.level : 1)));
  const isMaxLvl = level >= 100;
  const currentXp = Math.max(0, Number(poke.xp || 0));
  const reqXp = getRequiredXP(level);
  const xpPct = isMaxLvl ? 100 : reqXp > 0 ? Math.min(100, Math.max(0, (currentXp / reqXp) * 100)) : 100;

  // Calculate updated stats for this level if not already computed
  const stats =
    poke.stats ||
    calculatePokemonStats(
      {
        hp: poke.pokemon?.hp || 50,
        attack: poke.pokemon?.attack || 50,
        defense: poke.pokemon?.defense || 50,
        special_attack: poke.pokemon?.special_attack || 50,
        special_defense: poke.pokemon?.special_defense || 50,
        speed: poke.pokemon?.speed || 50,
      },
      level,
      {
        bonus_attack: poke.bonus_attack,
        bonus_defense: poke.bonus_defense,
        bonus_speed: poke.bonus_speed,
      }
    );

  const maxHp = stats.maxHp;
  const currentHp = Math.min(maxHp, Math.max(0, poke.current_hp != null ? poke.current_hp : maxHp));
  const hpPct = Math.round((currentHp / Math.max(1, maxHp)) * 100);

  // Moves (fill up to 4 slots)
  const moves = poke.moves || [];
  const type1 = poke.pokemon?.type1;
  const type2 = poke.pokemon?.type2;

  return (
    <div className="relative bg-[#381d0e] border-2 border-[#261206] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_3px_0_#1d0d04] hover:border-[#522b15] transition-all gap-2.5 select-none">
      
      {/* Top Bar: Deck Status & Level */}
      <div className="w-full flex items-center justify-between">
        <span className="text-[11px] font-black text-[#fef3c7] font-mono bg-black/40 px-2 py-0.5 rounded border border-black/60">
          LV. {level}
        </span>

        {poke.is_active ? (
          <span className="text-[8px] font-black uppercase bg-[#15803d] text-[#86efac] border border-[#22c55e] px-2 py-0.5 rounded-md shadow-[1px_1px_0_#052e16]">
            ACTIVE DECK
          </span>
        ) : (
          <span className="text-[8px] font-bold uppercase bg-black/40 text-[#9ca3af] px-1.5 py-0.5 rounded-md border border-[#374151]">
            BENCH
          </span>
        )}
      </div>

      {/* Sprite & Name */}
      <div className="flex flex-col items-center justify-center my-0.5">
        <div className="relative h-20 w-20 sm:h-22 sm:w-22 flex items-center justify-center hover:scale-110 transition-transform">
          <PokemonSprite
            pokemonId={spriteId}
            name={pokeName}
            size={76}
            className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
          />
        </div>

        <h2 className="font-press-start text-xs font-black text-[#ffe272] tracking-wider uppercase drop-shadow-[1px_1px_0_#241005] mt-1 text-center truncate max-w-full">
          {pokeName}
        </h2>

        {/* Types */}
        {(type1 || type2) && (
          <div className="flex items-center gap-1 mt-1">
            {type1 && (
              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-black ${getTypeBadgeStyle(type1)}`}>
                {type1}
              </span>
            )}
            {type2 && (
              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-black ${getTypeBadgeStyle(type2)}`}>
                {type2}
              </span>
            )}
          </div>
        )}

        {/* Evolution Ready Action Button */}
        {poke.canEvolve && onEvolve && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEvolve(poke);
            }}
            className="mt-2.5 w-full cursor-pointer py-1.5 px-3 bg-linear-to-r from-[#ec4899] to-[#d946ef] hover:from-[#db2777] hover:to-[#c026d3] text-white font-press-start text-[9px] uppercase font-black rounded-xl border-2 border-black shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5 animate-pulse flex items-center justify-center gap-1.5 transition-all"
          >
            <span>🧬</span>
            <span>EVOLVE READY!</span>
          </button>
        )}
      </div>

      {/* EXP Progress Bar */}
      <div className="w-full bg-[#200e04] rounded-lg p-2 border border-[#170b03]">
        <div className="flex items-center justify-between text-[9px] font-mono mb-1">
          <span className="text-[#38bdf8] font-black">EXP</span>
          <span className="font-mono text-[#fef3c7]">
            {isMaxLvl ? "MAX LEVEL" : `${currentXp} / ${reqXp} XP`}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-black/70 overflow-hidden border border-black/60 p-[0.5px]">
          <div
            className="h-full bg-linear-to-r from-[#38bdf8] to-[#818cf8] rounded-full transition-all duration-300"
            style={{ width: `${xpPct}%` }}
          />
        </div>
      </div>

      {/* HP Bar */}
      <div className="w-full bg-[#200e04] rounded-lg p-2 border border-[#170b03]">
        <div className="flex items-center justify-between text-[9px] font-mono text-[#d6c7af] mb-1">
          <span className="font-black text-[#f59e0b]">HP</span>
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

      {/* Scaled Combat Stats for this Level */}
      <div className="w-full bg-[#2a1408] rounded-xl p-2 border border-[#1f0e05] space-y-1">
        <div className="text-[8px] font-black uppercase text-[#ffe272] tracking-wider border-b border-[#3d1d0c] pb-0.5">
          LV.{level} STATS
        </div>
        <div className="grid grid-cols-3 gap-1 text-[9px] font-mono">
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">ATK</span>
            <span className="font-bold text-[#fef3c7]">{stats.attack}</span>
          </div>
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">DEF</span>
            <span className="font-bold text-[#fef3c7]">{stats.defense}</span>
          </div>
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">SPD</span>
            <span className="font-bold text-[#fef3c7]">{stats.speed}</span>
          </div>
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">SP.A</span>
            <span className="font-bold text-[#fef3c7]">{stats.special_attack}</span>
          </div>
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">SP.D</span>
            <span className="font-bold text-[#fef3c7]">{stats.special_defense}</span>
          </div>
          <div className="flex justify-between bg-black/40 px-1.5 py-0.5 rounded border border-black/50">
            <span className="text-[#a8967f]">MAX</span>
            <span className="font-bold text-[#fef3c7]">{stats.maxHp}</span>
          </div>
        </div>
      </div>

      {/* Moveset (Up to 4 Slots) */}
      <div className="w-full bg-[#200e04] rounded-xl p-2 border border-[#170b03] space-y-1">
        <div className="flex items-center justify-between text-[8px] font-black uppercase text-[#ffe272] tracking-wider border-b border-[#3d1d0c] pb-0.5">
          <span>MOVESET</span>
          <span className="text-gray-400 font-mono">{moves.length}/4</span>
        </div>

        {moves.length === 0 ? (
          <div className="text-[9px] text-[#a8967f] italic text-center py-1">
            No moves equipped
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1">
            {moves.map((m, idx) => (
              <div
                key={m.attack_id || idx}
                className="flex items-center justify-between bg-black/50 px-2 py-1 rounded border border-black/60 text-[9px]"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className={`px-1 py-0.2 text-[7px] font-black uppercase rounded border border-black ${getTypeBadgeStyle(m.type)}`}>
                    {m.type || "NORMAL"}
                  </span>
                  <span className="font-black text-[#fef3c7] uppercase truncate max-w-[90px] sm:max-w-[110px]">
                    {m.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono shrink-0 text-[8px]">
                  <span className="text-gray-400">PWR {m.damage || 40}</span>
                  <span className="text-[#38bdf8] font-bold">
                    PP {m.current_pp}/{m.pp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
