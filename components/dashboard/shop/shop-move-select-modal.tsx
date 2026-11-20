"use client";

import React, { useState } from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import PixelButton from "@/components/ui/pixel-button";
import { ShopPokemon, AvailableMove, typePillColors } from "./types";

interface ShopMoveSelectModalProps {
  pokemon: ShopPokemon;
  availableMoves: AvailableMove[];
  currentCoins: number;
  isBuying: boolean;
  onConfirm: (selectedAttackIds: string[]) => void;
  onCancel: () => void;
}

export default function ShopMoveSelectModal({
  pokemon,
  availableMoves,
  currentCoins,
  isBuying,
  onConfirm,
  onCancel,
}: ShopMoveSelectModalProps) {
  // Pre-select the 4 latest / highest unlock_level moves by default
  const defaultSelectedIds = React.useMemo(() => {
    if (availableMoves.length <= 4) {
      return availableMoves.map((m) => m.id);
    }
    // Take the last 4 moves (most advanced)
    return availableMoves.slice(-4).map((m) => m.id);
  }, [availableMoves]);

  const [selectedIds, setSelectedIds] = useState<string[]>(defaultSelectedIds);
  const [hintMessage, setHintMessage] = useState<string | null>(null);

  const toggleMove = (attackId: string) => {
    setHintMessage(null);
    if (selectedIds.includes(attackId)) {
      setSelectedIds(selectedIds.filter((id) => id !== attackId));
    } else {
      if (selectedIds.length >= 4) {
        setHintMessage("You can only equip 4 moves. Deselect a move first!");
        return;
      }
      setSelectedIds([...selectedIds, attackId]);
    }
  };

  const isExact4 = selectedIds.length === 4;

  const handleConfirm = () => {
    if (!isExact4 || isBuying) return;
    onConfirm(selectedIds);
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm select-none animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#3a1d0c] border-[4px] border-[#ffe272] rounded-3xl p-4 sm:p-6 shadow-[0_16px_36px_rgba(0,0,0,0.95)] flex flex-col max-h-[92vh] overflow-hidden">
        {/* Ribbon Header Badge */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-fit">
          <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-5 py-1 shadow-[0_3px_0_#7f1d1d]">
            <span className="text-[10px] sm:text-xs font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#7f1d1d]">
              MOVE SELECTION
            </span>
          </div>
        </div>

        {/* Pokemon Info Header */}
        <div className="flex items-center justify-between border-b-2 border-[#522b10] pb-3 pt-2 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 bg-[#261206] rounded-2xl border-2 border-[#522b10] flex items-center justify-center shrink-0">
              <PokemonSprite
                pokemonId={pokemon.pokedex_id}
                name={pokemon.name}
                size={54}
                className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-press-start text-xs sm:text-sm font-black text-[#ffe272] uppercase tracking-wide">
                  {pokemon.name}
                </h2>
                <span className="text-[10px] font-bold text-[#86efac] bg-[#14532d]/80 px-2 py-0.5 rounded-md border border-[#22c55e]">
                  LV. {pokemon.level ?? 1}
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-[#d6c7af] mt-1">
                Choose <span className="text-[#ffe272] font-black">4 attacks</span> for your battle deck
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[9px] font-bold text-[#b8a48b] block">PRICE</span>
            <span className="text-xs sm:text-sm font-black text-[#ffe272]">
              {pokemon.price.toLocaleString()} COINS
            </span>
          </div>
        </div>

        {/* Counter and Hints Banner */}
        <div className="flex items-center justify-between py-2.5 px-3 bg-[#241105] rounded-xl border border-[#3e1b07] my-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#fef3c7]">Attacks Selected:</span>
            <span
              className={`text-xs font-black px-2 py-0.5 rounded-md ${
                isExact4
                  ? "bg-[#14532d] text-[#86efac] border border-[#22c55e]"
                  : "bg-[#78350f] text-[#fef08a] border border-[#f59e0b] animate-pulse"
              }`}
            >
              {selectedIds.length} / 4
            </span>
          </div>
          <span className="text-[10px] font-bold text-[#b8a48b]">
            {availableMoves.length} available
          </span>
        </div>

        {hintMessage && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#450a0a] border border-[#ef4444] text-[#fca5a5] text-[10px] font-bold text-center animate-pulse shrink-0">
            {hintMessage}
          </div>
        )}

        {/* Scrollable Move List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-0">
          {availableMoves.map((move) => {
            const isSelected = selectedIds.includes(move.id);
            const moveTypeUpper = (move.type || "NORMAL").toUpperCase();
            const typeColor = typePillColors[moveTypeUpper] || "bg-stone-600 text-white";

            return (
              <button
                key={move.id}
                type="button"
                onClick={() => toggleMove(move.id)}
                className={`w-full p-2.5 sm:p-3 rounded-2xl border-2 text-left flex items-center justify-between transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#ffe272] bg-gradient-to-r from-[#78350f] to-[#592b0c] shadow-[0_3px_0_#3e1d08] scale-[1.01]"
                    : "border-[#4a240d] bg-[#220f04]/80 hover:border-[#ffe272]/50 hover:bg-[#2b1306]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Selection Checkbox */}
                  <div
                    className={`h-5 w-5 rounded-lg border-2 flex items-center justify-center shrink-0 font-black text-xs ${
                      isSelected
                        ? "bg-[#22c55e] border-white text-black"
                        : "border-[#6b3512] bg-[#1a0b03] text-transparent"
                    }`}
                  >
                    {isSelected && (
                      <svg
                        className="w-3 h-3 text-black"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-press-start text-[10px] sm:text-xs font-black text-[#ffe272] uppercase truncate">
                        {move.name}
                      </span>
                      <span
                        className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full ${typeColor}`}
                      >
                        {moveTypeUpper}
                      </span>
                      <span className="text-[8px] font-bold text-[#94a3b8] uppercase">
                        {move.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1 text-[10px] font-mono text-[#d6c7af]">
                      <span>
                        PWR:{" "}
                        <strong className="text-[#fef3c7]">
                          {move.damage > 0 ? move.damage : "---"}
                        </strong>
                      </span>
                      <span>
                        ACC:{" "}
                        <strong className="text-[#fef3c7]">
                          {move.accuracy > 0 ? `${move.accuracy}%` : "---"}
                        </strong>
                      </span>
                      <span>
                        PP: <strong className="text-[#fef3c7]">{move.pp}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right pl-2">
                  <span className="text-[9px] font-bold text-[#b8a48b] bg-black/40 px-2 py-0.5 rounded border border-[#3e1b07]">
                    Lv. {move.unlock_level}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t-2 border-[#522b10] mt-3 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBuying}
            className="flex-1 py-2 sm:py-2.5 rounded-xl border-2 border-[#522b10] bg-[#241105] hover:bg-[#331707] text-[#d6c7af] hover:text-white font-bold text-xs uppercase cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <div className="flex-1">
            <PixelButton
              variant={isExact4 ? "green" : "locked"}
              size="md"
              type="button"
              disabled={!isExact4 || isBuying}
              onClick={handleConfirm}
              className="w-full text-center"
            >
              {isBuying ? "BUYING..." : isExact4 ? `CONFIRM & BUY` : `CHOOSE 4 MOVES`}
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
