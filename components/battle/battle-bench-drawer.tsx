"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { PokeStats } from "./types";
import { resolvePokedexId, resolveCleanName, getHpBarColor, getTypeBadgeStyle } from "./battle-helpers";

interface BattleBenchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  team: PokeStats[];
  activePokemonIndex: number;
  isForcedSwitch: boolean;
  timeLeft: number;
  onSelectSwitch: (targetIndex: number) => void;
}

export function BattleBenchDrawer({
  isOpen,
  onClose,
  team,
  activePokemonIndex,
  isForcedSwitch,
  timeLeft,
  onSelectSwitch,
}: BattleBenchDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-lg bg-[#f8fafc] border-[4px] border-black p-4 sm:p-6 shadow-[8px_8px_0_#000] space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black pb-2">
          <div>
            <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-black">
              {isForcedSwitch ? "Choose Replacement Pokémon!" : "Switch Active Pokémon"}
            </h2>
            <p className="text-[10px] font-bold text-gray-600">
              {isForcedSwitch
                ? "Your Pokémon fainted! Select a conscious battler to continue."
                : "Switching consumes your action for this turn."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs font-black px-2 py-0.5 border border-black ${
                timeLeft <= 5 ? "bg-red-500 text-white animate-pulse" : "bg-[#ffe272] text-black"
              }`}
            >
              ⏳ {timeLeft}s
            </span>
            {!isForcedSwitch && (
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer px-2 py-0.5 bg-gray-200 hover:bg-gray-300 text-black text-xs font-black border-2 border-black"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Team Cards (3 Slots) */}
        <div className="space-y-2.5">
          {team.map((poke, idx) => {
            const isActive = idx === activePokemonIndex;
            const curHp = Number(poke.hp ?? poke.rem_hel ?? 0);
            const maxHp = Number(poke.max_hp ?? poke.hp ?? 100);
            const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
            const isFainted = curHp <= 0 || poke.is_fainted;
            const pokedexId = resolvePokedexId(poke, 25);
            const pokeName = resolveCleanName(poke, "POKÉMON").toUpperCase();
            const level = poke.level || 5;

            const canSelect = !isActive && !isFainted;

            return (
              <div
                key={poke.id || idx}
                className={`
                  p-3 border-[3px] border-black flex items-center justify-between transition-all
                  ${
                    isFainted
                      ? "bg-red-50/50 border-gray-400 opacity-60"
                      : isActive
                      ? "bg-amber-50 border-amber-500 shadow-[2px_2px_0_#000]"
                      : "bg-white hover:bg-amber-50 shadow-[3px_3px_0_#000]"
                  }
                `}
              >
                {/* Left: Sprite & Info */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 flex items-center justify-center bg-gray-100 border-2 border-black p-0.5">
                    <PokemonSprite
                      pokemonId={pokedexId}
                      name={pokeName}
                      view="front"
                      animated={false}
                      size={44}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase text-black">{pokeName}</span>
                      <span className="text-[10px] font-bold text-gray-600">Lv.{level}</span>
                      {poke.type1 && (
                        <span className={`text-[8px] font-black px-1 border border-black uppercase ${getTypeBadgeStyle(poke.type1)}`}>
                          {poke.type1}
                        </span>
                      )}
                    </div>

                    {/* HP Mini Bar */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[8px] font-black bg-[#f59e0b] text-black px-0.5">HP</span>
                      <div className="w-24 sm:w-32 bg-gray-300 h-2 border border-black overflow-hidden">
                        <div
                          className={`h-full ${getHpBarColor(hpPct)}`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-mono font-bold text-gray-700">
                        {curHp}/{maxHp}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Action Button or Status Badge */}
                <div>
                  {isFainted ? (
                    <span className="text-[10px] font-black px-2.5 py-1 bg-[#ef4444] text-white border-2 border-black uppercase shadow-[1px_1px_0_#000]">
                      FAINTED
                    </span>
                  ) : isActive ? (
                    <span className="text-[10px] font-black px-2.5 py-1 bg-amber-400 text-black border-2 border-black uppercase shadow-[1px_1px_0_#000]">
                      ON FIELD
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canSelect}
                      onClick={() => onSelectSwitch(idx)}
                      className="cursor-pointer px-4 py-1.5 bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-black uppercase border-[2px] border-black shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      SWITCH IN &rarr;
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="text-[9px] font-bold text-gray-500 text-center">
          {isForcedSwitch
            ? "⚠️ If the timer runs out, the next conscious Pokémon will be deployed automatically."
            : "Tip: Switching allows you to bring in a type advantage before your opponent strikes!"}
        </div>
      </div>
    </div>
  );
}
