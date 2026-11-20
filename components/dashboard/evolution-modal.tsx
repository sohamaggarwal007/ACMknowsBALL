"use client";

import React, { useState } from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { EvolutionCandidate } from "@/lib/progression/types";

interface EvolutionModalProps {
  userPokemonId: string;
  candidate: EvolutionCandidate;
  onEvolutionComplete: (
    evolvedSpeciesName: string,
    newSpriteUrl: string | number,
    evolutionData?: any
  ) => void;
  onDecline: () => void;
}

export default function EvolutionModal({
  userPokemonId,
  candidate,
  onEvolutionComplete,
  onDecline,
}: EvolutionModalProps) {
  const [isEvolving, setIsEvolving] = useState(false);
  const [evolved, setEvolved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmEvolution = async () => {
    setIsEvolving(true);
    setError(null);
    try {
      const res = await fetch("/api/pokemon/evolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPokemonId,
          targetPokemonId: candidate.toPokemonId,
          itemId: candidate.requiredItemId,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) {
        const errorMsg =
          json.error?.message ||
          (typeof json.error === "string" ? json.error : null) ||
          json.message ||
          "Evolution failed";
        throw new Error(errorMsg);
      }

      setEvolved(true);
      setTimeout(() => {
        onEvolutionComplete(
          json.data?.newSpeciesName || candidate.toPokemonName,
          json.data?.newSpriteUrl || candidate.toSpriteUrl,
          json.data
        );
      }, 1600);
    } catch (err: any) {
      const displayMsg =
        typeof err === "string"
          ? err
          : err?.message && err.message !== "[object Object]"
          ? err.message
          : "Failed to evolve Pokémon.";
      setError(displayMsg);
      setIsEvolving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#2b1407] border-[4px] border-[#ffe272] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,0,0,0.95)] text-center text-[#fef3c7]">
        {/* Header */}
        <div className="inline-block px-4 py-1 rounded-full bg-[#ffe272] text-[#2b1407] font-press-start text-[10px] uppercase font-black mb-3 shadow-[0_3px_0_#92400e]">
          {evolved ? "EVOLUTION COMPLETE!" : "WHAT? POKÉMON IS EVOLVING!"}
        </div>

        <h2 className="font-press-start text-sm sm:text-base text-[#ffe272] uppercase mb-4 tracking-wider">
          {evolved
            ? `CONGRATULATIONS!`
            : `${candidate.fromPokemonName || "YOUR POKÉMON"} CAN EVOLVE!`}
        </h2>

        {/* Visual Sprite Progression */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 my-4 p-4 rounded-2xl bg-black/40 border-2 border-[#542d13]">
          {/* Current Form */}
          <div className="flex flex-col items-center">
            <div className={`transition-all duration-700 ${isEvolving && !evolved ? "animate-pulse scale-90 opacity-60" : ""}`}>
              <PokemonSprite
                pokemonId={candidate.fromPokemonId}
                name={candidate.fromPokemonName || "Current Form"}
                size={84}
              />
            </div>
            <span className="font-press-start text-[9px] text-[#cbb393] mt-2 block">
              {candidate.fromPokemonName || "CURRENT"}
            </span>
          </div>

          {/* Arrow */}
          <div className="text-[#ffe272] font-black text-xl animate-pulse">
            &rarr;
          </div>

          {/* Evolved Form */}
          <div className="flex flex-col items-center">
            <div className={`transition-all duration-700 ${evolved ? "scale-110 drop-shadow-[0_0_16px_rgba(255,226,114,0.9)]" : "brightness-75"}`}>
              <PokemonSprite
                pokemonId={candidate.toSpriteUrl || candidate.toPokemonId}
                name={candidate.toPokemonName}
                size={96}
              />
            </div>
            <span className="font-press-start text-[10px] text-[#ffe272] mt-2 block font-black">
              {candidate.toPokemonName}
            </span>
          </div>
        </div>

        {/* Condition details */}
        <p className="text-xs text-[#e8d5b5] mb-4">
          {candidate.conditionType === "item" ? (
            <>Requirement: <span className="text-[#ffe272] font-bold">{candidate.requiredItemName || "Evolution Stone"}</span></>
          ) : (
            <>Requirement: Reached <span className="text-[#ffe272] font-bold">Level {candidate.requiredLevel}</span></>
          )}
        </p>

        {error && (
          <div className="mb-4 p-2.5 rounded-xl bg-red-900/60 border border-red-500 text-red-200 text-xs font-bold">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        {!evolved && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={isEvolving}
              onClick={handleConfirmEvolution}
              className="cursor-pointer px-6 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] border-2 border-black text-black font-press-start text-xs uppercase shadow-[0_4px_0_#14532d] active:translate-y-0.5 active:shadow-[0_1px_0_#14532d] disabled:opacity-50"
            >
              {isEvolving ? "EVOLVING..." : "EVOLVE NOW!"}
            </button>

            <button
              type="button"
              disabled={isEvolving}
              onClick={onDecline}
              className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#4a2714] hover:bg-[#5a311b] border-2 border-black text-[#e8d5b5] font-press-start text-[10px] uppercase shadow-[0_4px_0_#200e03] active:translate-y-0.5 disabled:opacity-50"
            >
              DECIDE LATER
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
