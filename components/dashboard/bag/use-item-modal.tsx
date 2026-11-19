"use client";

import React, { useState } from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { UserOwnedItem, UserOwnedPokemon } from "./types";

interface UseItemModalProps {
  item: UserOwnedItem | null;
  userDeck: UserOwnedPokemon[];
  onSelectTarget: (targetUserPokemonId: string, slot?: number) => Promise<void> | void;
  onCancel: () => void;
}

export default function UseItemModal({
  item,
  userDeck,
  onSelectTarget,
  onCancel,
}: UseItemModalProps) {
  const [selectedPokemon, setSelectedPokemon] = useState<UserOwnedPokemon | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittingTargetId, setSubmittingTargetId] = useState<string | null>(null);

  if (!item) return null;

  const itemName = item.item?.name || item.name || "Item";
  const category = (item.item?.category || "").toLowerCase();
  const effect = item.item?.effect || {};
  const isSingleEther = category === "ether" && effect.type === "restore_pp";
  const isTm = category === "tm";
  const isRevive = category === "revive" || effect.type === "revive";
  const isPotion = category === "potion" || effect.type === "heal";
  const isEvolutionStone = category === "evolution_stone" || category === "stone" || effect.type === "evolution";

  // Step 2: Move Selection View (for Ether or TM replacement)
  if (selectedPokemon) {
    const pokeName = (selectedPokemon.pokemon?.name || selectedPokemon.nickname || "POKÉMON").toUpperCase();
    const moves = selectedPokemon.moves || [];
    const isReplacingForTm = isTm;

    const handleMoveClick = async (slotNum: number) => {
      if (isSubmitting) return;
      setErrorMessage(null);
      setIsSubmitting(true);
      try {
        await onSelectTarget(selectedPokemon.id, slotNum);
      } catch (err: any) {
        setErrorMessage(err.message || "Failed to use item.");
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
        <div className="relative w-full max-w-md bg-[#542d13] border-[3px] border-[#291204] rounded-3xl p-5 shadow-[0_12px_28px_rgba(0,0,0,0.9)] text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <PokemonSprite
              pokemonId={selectedPokemon.pokemon?.sprite_url || selectedPokemon.pokemon?.id}
              name={pokeName}
              size={36}
            />
            <h3 className="font-press-start text-xs sm:text-sm text-[#ffe272] uppercase truncate">
              {pokeName}
            </h3>
          </div>

          <h4 className="font-press-start text-[10px] text-[#86efac] uppercase mb-1">
            {isReplacingForTm ? "CHOOSE MOVE TO FORGET" : "CHOOSE MOVE TO RESTORE PP"}
          </h4>
          <p className="text-xs text-[#e8d5b5] mb-3">
            {isReplacingForTm
              ? `Select which move ${pokeName} should forget to learn ${itemName}:`
              : `Select which move should recover PP from ${itemName}:`}
          </p>

          {/* Prominent Error Banner in Step 2 */}
          {errorMessage && (
            <div className="mb-3 p-3 rounded-2xl bg-[#450a0a] border-2 border-[#ef4444] text-[#fca5a5] text-left flex items-start gap-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.8)] animate-pulse">
              <span className="text-base select-none mt-0.5">⚠️</span>
              <div className="flex-1">
                <span className="font-press-start text-[10px] text-[#f87171] uppercase block mb-1">
                  Cannot Apply Item
                </span>
                <p className="text-xs text-[#fecaca] leading-relaxed font-sans font-medium">
                  {errorMessage}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 max-h-[45vh] overflow-y-auto pr-1">
            {moves.length === 0 ? (
              <p className="text-xs text-[#cbb393] py-4">No moves found for this Pokémon</p>
            ) : (
              moves.map((m, idx) => {
                const slotNum = Number(m.slot || idx + 1);
                const moveName = (m.attacks?.name || `Move ${slotNum}`).toUpperCase();
                const maxPp = Number(m.attacks?.pp || 20);
                const curPp = Number(m.current_pp ?? maxPp);
                const isFullPp = curPp >= maxPp && !isReplacingForTm;

                return (
                  <button
                    key={slotNum}
                    type="button"
                    disabled={isFullPp || isSubmitting}
                    onClick={() => handleMoveClick(slotNum)}
                    className={`cursor-pointer flex items-center justify-between p-3 rounded-2xl border-2 text-left transition-all ${
                      isFullPp
                        ? "bg-[#291408] border-[#1d0d04] opacity-50 cursor-not-allowed"
                        : "bg-[#3a1d0b] hover:bg-[#4a260f] border-[#200e03] active:scale-[0.98]"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-press-start text-[10px] text-[#ffe272]">
                        {slotNum}. {moveName}
                      </span>
                      <span className="text-[10px] text-[#cbb393] font-mono mt-0.5">
                        {isReplacingForTm
                          ? `Power: ${m.attacks?.damage ?? "-"} • PP: ${curPp}/${maxPp}`
                          : `PP: ${curPp} / ${maxPp}`}
                      </span>
                    </div>

                    <span
                      className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg border ${
                        isFullPp
                          ? "bg-black/20 text-neutral-400 border-neutral-600"
                          : isReplacingForTm
                          ? "bg-[#991b1b] text-white border-[#f87171]"
                          : "bg-[#064e3b] text-[#86efac] border-[#86efac]/40"
                      }`}
                    >
                      {isSubmitting
                        ? "APPLYING..."
                        : isFullPp
                        ? "FULL PP"
                        : isReplacingForTm
                        ? "REPLACE"
                        : "RESTORE"}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-center gap-3 mt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setErrorMessage(null);
                setSelectedPokemon(null);
              }}
              className="cursor-pointer px-4 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] border-2 border-[#261206] text-xs font-black text-[#e8d5b5] uppercase"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="cursor-pointer px-4 py-2 rounded-xl bg-black/40 hover:bg-black/60 border-2 border-black/80 text-xs font-black text-neutral-400 uppercase"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Pokémon Selection View
  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-md bg-[#542d13] border-[3px] border-[#291204] rounded-3xl p-5 shadow-[0_12px_28px_rgba(0,0,0,0.9)] text-center">
        <h3 className="font-press-start text-sm text-[#ffe272] uppercase mb-1">
          USE {itemName}
        </h3>
        <p className="text-xs text-[#e8d5b5] mb-3">
          {isEvolutionStone
            ? `Select a partner Pokémon to trigger evolution with ${itemName}:`
            : "Select a partner Pokémon to apply this effect:"}
        </p>

        {/* Prominent Error Alert Banner */}
        {errorMessage && (
          <div className="mb-3.5 p-3 rounded-2xl bg-[#450a0a] border-2 border-[#ef4444] text-[#fca5a5] text-left flex items-start gap-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.8)] animate-pulse">
            <span className="text-base select-none mt-0.5">⚠️</span>
            <div className="flex-1">
              <span className="font-press-start text-[10px] text-[#f87171] uppercase block mb-1">
                Cannot Apply Item
              </span>
              <p className="text-xs text-[#fecaca] leading-relaxed font-sans font-medium">
                {errorMessage}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 max-h-[45vh] overflow-y-auto pr-1">
          {userDeck.length === 0 ? (
            <p className="text-xs text-[#cbb393] py-4">No Pokémon in deck</p>
          ) : (
            userDeck.map((p) => {
              const pokeName = (p.pokemon?.name || p.nickname || "Pokémon").toUpperCase();
              const hp = Number(p.current_hp ?? p.pokemon?.hp ?? 50);
              const maxHp = Number(p.pokemon?.hp ?? 50);
              const isFainted = hp <= 0;
              const isFullHp = hp >= maxHp;
              const moves = p.moves || [];
              const movesCount = moves.length;
              const isThisSubmitting = isSubmitting && submittingTargetId === p.id;

              // Precondition checks
              let isDisabled = false;
              let statusLabel = "APPLY";
              let badgeColor = "bg-black/40 border-[#86efac]/30 text-[#86efac]";

              if (isRevive) {
                if (!isFainted) {
                  isDisabled = true;
                  statusLabel = "NOT FAINTED";
                  badgeColor = "bg-black/20 border-neutral-600 text-neutral-400";
                } else {
                  statusLabel = "REVIVE";
                  badgeColor = "bg-[#78350f] border-[#fde047] text-[#fde047]";
                }
              } else if (isPotion) {
                if (isFainted) {
                  isDisabled = true;
                  statusLabel = "FAINTED";
                  badgeColor = "bg-[#450a0a] border-[#ef4444] text-[#fca5a5]";
                } else if (isFullHp) {
                  isDisabled = true;
                  statusLabel = "FULL HP";
                  badgeColor = "bg-black/20 border-neutral-600 text-neutral-400";
                } else {
                  statusLabel = "HEAL";
                  badgeColor = "bg-[#064e3b] border-[#10b981] text-[#6ee7b7]";
                }
              } else if (isSingleEther) {
                statusLabel = "PICK MOVE";
                badgeColor = "bg-[#0c4a6e] border-[#38bdf8] text-[#7dd3fc]";
              } else if (isEvolutionStone) {
                statusLabel = "EVOLVE";
                badgeColor = "bg-[#581c87] border-[#d8b4fe] text-[#f5d0fe]";
              } else if (isTm && movesCount >= 4) {
                statusLabel = "FORGET MOVE";
                badgeColor = "bg-[#312e81] border-[#a5b4fc] text-[#c7d2fe]";
              }

              const handleClick = async () => {
                if (isDisabled || isSubmitting) return;
                setErrorMessage(null);

                if (isSingleEther) {
                  setSelectedPokemon(p);
                } else if (isTm && movesCount >= 4) {
                  setSelectedPokemon(p);
                } else {
                  setIsSubmitting(true);
                  setSubmittingTargetId(p.id);
                  try {
                    await onSelectTarget(p.id);
                  } catch (err: any) {
                    setErrorMessage(err.message || "Failed to use item.");
                  } finally {
                    setIsSubmitting(false);
                    setSubmittingTargetId(null);
                  }
                }
              };

              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isDisabled || isSubmitting}
                  onClick={handleClick}
                  className={`cursor-pointer flex items-center justify-between p-3 rounded-2xl border-2 text-left transition-all ${
                    isDisabled || isSubmitting
                      ? "bg-[#291408] border-[#1d0d04] opacity-50 cursor-not-allowed"
                      : "bg-[#3a1d0b] hover:bg-[#4a260f] border-[#200e03] active:scale-[0.98]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <PokemonSprite
                      pokemonId={p.pokemon?.sprite_url || p.pokemon?.id}
                      name={pokeName}
                      size={44}
                    />
                    <div>
                      <span className="font-press-start text-[11px] text-[#ffe272] block">
                        {p.nickname || pokeName}
                      </span>
                      <span className="text-[10px] text-[#cbb393] font-mono">
                        LV. {p.level || 1} • HP: {hp}/{maxHp}
                      </span>
                    </div>
                  </div>

                  <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${badgeColor}`}>
                    {isThisSubmitting ? "CHECKING..." : statusLabel}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            setErrorMessage(null);
            onCancel();
          }}
          className="cursor-pointer mt-4 px-4 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] border-2 border-[#261206] text-xs font-black text-[#e8d5b5] uppercase"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
