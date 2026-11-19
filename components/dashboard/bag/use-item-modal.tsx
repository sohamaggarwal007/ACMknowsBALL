"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { UserOwnedItem, UserOwnedPokemon } from "./types";

interface UseItemModalProps {
  item: UserOwnedItem | null;
  userDeck: UserOwnedPokemon[];
  onSelectTarget: (targetUserPokemonId: string) => void;
  onCancel: () => void;
}

export default function UseItemModal({
  item,
  userDeck,
  onSelectTarget,
  onCancel,
}: UseItemModalProps) {
  if (!item) return null;

  const itemName = item.item?.name || item.name || "Item";

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-[#542d13] border-[3px] border-[#291204] rounded-3xl p-5 shadow-[0_12px_28px_rgba(0,0,0,0.9)] text-center">
        <h3 className="font-press-start text-sm text-[#ffe272] uppercase mb-1">
          USE {itemName}
        </h3>
        <p className="text-xs text-[#e8d5b5] mb-4">
          Select a partner Pokémon to apply this effect:
        </p>

        <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-1">
          {userDeck.length === 0 ? (
            <p className="text-xs text-[#cbb393] py-4">No Pokémon in deck</p>
          ) : (
            userDeck.map((p) => {
              const pokeName = (p.pokemon?.name || p.nickname || "Pokémon").toUpperCase();
              const hp = p.current_hp ?? p.pokemon?.hp ?? 50;
              const maxHp = p.pokemon?.hp ?? 50;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectTarget(p.id)}
                  className="cursor-pointer flex items-center justify-between p-3 rounded-2xl bg-[#3a1d0b] hover:bg-[#4a260f] border-2 border-[#200e03] text-left transition-all"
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

                  <span className="text-[10px] font-black uppercase text-[#86efac] px-2.5 py-1 rounded-lg bg-black/40 border border-[#86efac]/30">
                    APPLY
                  </span>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer mt-4 px-4 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] border-2 border-[#261206] text-xs font-black text-[#e8d5b5] uppercase"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
