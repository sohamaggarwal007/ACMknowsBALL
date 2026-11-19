"use client";

import React, { useState } from "react";
import { UnlockedMove } from "@/lib/progression/types";

interface EquippedMove {
  slot: number;
  name: string;
  damage?: number | null;
  current_pp?: number;
  pp?: number;
  type?: string;
}

interface MoveLearnModalProps {
  userPokemonId: string;
  pokemonName: string;
  unlockedMove: UnlockedMove;
  equippedMoves: EquippedMove[];
  onComplete: () => void;
}

export default function MoveLearnModal({
  userPokemonId,
  pokemonName,
  unlockedMove,
  equippedMoves,
  onComplete,
}: MoveLearnModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLearnMove = async (replaceSlot?: number) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/pokemon/moves/learn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPokemonId,
          attackId: unlockedMove.attack_id,
          replaceSlot,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) {
        const errorMsg =
          json.error?.message ||
          (typeof json.error === "string" ? json.error : null) ||
          json.message ||
          "Failed to learn move";
        throw new Error(errorMsg);
      }
      onComplete();
    } catch (err: any) {
      const displayMsg =
        typeof err === "string"
          ? err
          : err?.message && err.message !== "[object Object]"
          ? err.message
          : "Failed to learn move";
      setError(displayMsg);
      setIsSubmitting(false);
    }
  };

  const handleDeclineMove = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await fetch("/api/pokemon/moves/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPokemonId,
          attackId: unlockedMove.attack_id,
        }),
      });
      onComplete();
    } catch {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#2b1407] border-[4px] border-[#ffe272] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,0,0,0.95)] text-center text-[#fef3c7]">
        {/* Badge */}
        <div className="inline-block px-4 py-1 rounded-full bg-[#38bdf8] text-[#082f49] font-press-start text-[10px] uppercase font-black mb-3 shadow-[0_3px_0_#0369a1]">
          NEW ATTACK DISCOVERED!
        </div>

        <h2 className="font-press-start text-xs sm:text-sm text-[#ffe272] uppercase mb-2 tracking-wider">
          {pokemonName} WANTS TO LEARN:
        </h2>

        {/* New Move Card */}
        <div className="p-3.5 rounded-2xl bg-black/50 border-2 border-[#ffe272] my-3 text-left">
          <div className="flex justify-between items-center mb-1">
            <span className="font-press-start text-xs text-[#ffe272]">{unlockedMove.name}</span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#f59e0b] text-black">
              {unlockedMove.type || "NORMAL"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px] text-[#e8d5b5] font-mono mt-2">
            <div>POWER: <span className="font-black text-white">{unlockedMove.damage}</span></div>
            <div>ACC: <span className="font-black text-white">{unlockedMove.accuracy}%</span></div>
            <div>PP: <span className="font-black text-white">{unlockedMove.pp}</span></div>
          </div>
        </div>

        {equippedMoves.length >= 4 ? (
          <>
            <p className="text-xs text-[#e8d5b5] mb-3">
              {pokemonName} already knows 4 moves! Choose a move to forget:
            </p>

            <div className="flex flex-col gap-2 mb-4">
              {equippedMoves.map((m) => (
                <button
                  key={m.slot}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleLearnMove(m.slot)}
                  className="cursor-pointer flex items-center justify-between p-2.5 rounded-xl bg-[#3a1d0b] hover:bg-[#542d13] border border-[#ffe272]/40 text-left transition-all group disabled:opacity-50"
                >
                  <div>
                    <span className="font-press-start text-[10px] text-[#ffe272] block">
                      {m.name.toUpperCase()}
                    </span>
                    <span className="text-[9px] text-[#cbb393] font-mono">
                      PWR: {m.damage ?? 40} • PP: {m.pp ?? 20}
                    </span>
                  </div>
                  <span className="text-[9px] font-black uppercase text-red-400 group-hover:text-red-300">
                    FORGET
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-[#e8d5b5] mb-4">
            Equip this move in an open slot?
          </p>
        )}

        {error && (
          <div className="mb-4 p-2 rounded-xl bg-red-900/60 border border-red-500 text-red-200 text-xs font-bold">
            {error}
          </div>
        )}

        {/* Decline or Add */}
        <div className="flex items-center justify-center gap-3 pt-1">
          {equippedMoves.length < 4 && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleLearnMove()}
              className="cursor-pointer px-5 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] border-2 border-black text-black font-press-start text-[10px] uppercase shadow-[0_4px_0_#14532d] disabled:opacity-50"
            >
              LEARN MOVE
            </button>
          )}

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleDeclineMove}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#4a2714] hover:bg-[#5a311b] border-2 border-black text-[#e8d5b5] font-press-start text-[10px] uppercase shadow-[0_4px_0_#200e03] disabled:opacity-50"
          >
            DECLINE
          </button>
        </div>
      </div>
    </div>
  );
}
