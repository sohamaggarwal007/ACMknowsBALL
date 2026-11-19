"use client";

import React from "react";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import ItemSprite from "@/components/ui/item-sprite";
import {
  PokedexEvolutionTreeNode,
  PokedexEvolutionRequirement,
  TYPE_BADGE_COLORS,
} from "./types";

interface EvolutionTreeProps {
  tree: PokedexEvolutionTreeNode | null;
  currentPokemonId: string;
  onSelectPokemon: (pokemonId: string) => void;
}

export default function EvolutionTree({
  tree,
  currentPokemonId,
  onSelectPokemon,
}: EvolutionTreeProps) {
  if (!tree) {
    return (
      <div className="py-6 text-center text-[#cbb393] text-xs font-mono">
        No evolution data recorded for this Pokémon species.
      </div>
    );
  }

  const hasEvolutions = tree.evolves_to && tree.evolves_to.length > 0;

  if (!hasEvolutions && !tree.requirement) {
    return (
      <div className="py-6 text-center text-[#cbb393] text-xs font-mono">
        <p className="font-press-start text-[10px] text-[#ffe272] mb-1">
          {tree.name.toUpperCase()} (DOES NOT EVOLVE)
        </p>
        <p className="text-[11px] text-[#a89582]">
          This species has reached its standalone evolutionary pinnacle.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-6 py-2">
      {/* Root Node */}
      <div className="w-full flex flex-col md:flex-row items-center justify-center gap-4 flex-wrap">
        <EvolutionCard
          node={tree}
          isCurrent={tree.pokemon_id === currentPokemonId}
          onSelect={onSelectPokemon}
        />

        {hasEvolutions && (
          <div className="flex flex-col gap-4 w-full md:w-auto items-center">
            {tree.evolves_to.map((stage2) => (
              <div
                key={stage2.pokemon_id}
                className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 p-2 rounded-2xl bg-[#241105]/60 border border-[#451f0b]"
              >
                {/* Evolution Arrow & Condition */}
                <EvolutionConnector requirement={stage2.requirement} />

                {/* Stage 2 Card */}
                <EvolutionCard
                  node={stage2}
                  isCurrent={stage2.pokemon_id === currentPokemonId}
                  onSelect={onSelectPokemon}
                />

                {/* Stage 3 (if any) */}
                {stage2.evolves_to && stage2.evolves_to.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
                    {stage2.evolves_to.map((stage3) => (
                      <React.Fragment key={stage3.pokemon_id}>
                        <EvolutionConnector requirement={stage3.requirement} />
                        <EvolutionCard
                          node={stage3}
                          isCurrent={stage3.pokemon_id === currentPokemonId}
                          onSelect={onSelectPokemon}
                        />
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EvolutionCard({
  node,
  isCurrent,
  onSelect,
}: {
  node: PokedexEvolutionTreeNode;
  isCurrent: boolean;
  onSelect: (pokemonId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(node.pokemon_id)}
      className={`group relative flex flex-col items-center justify-between p-3 rounded-2xl transition-all cursor-pointer min-w-[130px] sm:min-w-[150px] border-2 shadow-md ${
        isCurrent
          ? "bg-[#4a2612] border-[#ffe272] shadow-[0_0_12px_rgba(255,226,114,0.4)] scale-105"
          : "bg-[#2b1407] hover:bg-[#381a0a] border-[#522b15] hover:border-[#8b4513]"
      }`}
    >
      {/* Current indicator badge */}
      {isCurrent && (
        <span className="absolute -top-2.5 bg-[#f59e0b] text-[#3e1d08] text-[8px] font-black uppercase px-2 py-0.5 rounded-full border border-[#fbbf24] shadow-sm">
          CURRENT
        </span>
      )}

      {/* Dex Number */}
      <span className="text-[10px] font-mono font-bold text-[#cbb393]/80">
        #{String(node.pokedex_id).padStart(3, "0")}
      </span>

      {/* Sprite */}
      <div className="h-16 w-16 sm:h-20 sm:w-20 relative flex items-center justify-center my-1 group-hover:scale-110 transition-transform">
        <PokemonSprite
          pokemonId={node.pokedex_id}
          name={node.name}
          size={68}
          className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.8)]"
        />
      </div>

      {/* Name */}
      <span className="font-press-start text-[10px] sm:text-xs text-[#ffe272] uppercase tracking-wider text-center mt-1">
        {node.name}
      </span>

      {/* Types */}
      <div className="flex items-center gap-1 mt-1.5 flex-wrap justify-center">
        {node.types.map((t) => {
          const upper = t.toUpperCase();
          const badgeClass =
            TYPE_BADGE_COLORS[upper] || "bg-stone-600 text-white border-stone-400";
          return (
            <span
              key={t}
              className={`text-[8px] font-bold px-1.5 py-0.5 rounded-md border ${badgeClass}`}
            >
              {upper}
            </span>
          );
        })}
      </div>
    </button>
  );
}

function EvolutionConnector({
  requirement,
}: {
  requirement?: PokedexEvolutionRequirement | null;
}) {
  if (!requirement) {
    return (
      <div className="flex flex-col items-center justify-center px-1 text-[#ffe272]/70 font-black">
        <span className="hidden sm:inline text-lg">➔</span>
        <span className="sm:hidden text-lg">↓</span>
      </div>
    );
  }

  const isItem = requirement.condition_type === "item" || requirement.required_item;
  const isLevel = requirement.condition_type === "level" || requirement.condition_value;

  return (
    <div className="flex flex-col items-center justify-center gap-1 px-1 sm:px-2 py-1">
      {/* Condition Badge */}
      {isItem ? (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#581c87]/80 border border-[#a855f7] shadow-sm">
          <span className="text-xs">💎</span>
          {requirement.required_item?.sprite_url && (
            <ItemSprite
              itemName={requirement.required_item.sprite_url}
              size={18}
              className="drop-shadow"
            />
          )}
          <span className="font-mono text-[9px] sm:text-[10px] font-black text-[#f3e8ff] tracking-tight uppercase">
            {requirement.required_item?.name || "Evolution Stone"}
          </span>
        </div>
      ) : isLevel ? (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#065f46]/80 border border-[#10b981] shadow-sm">
          <span className="text-xs">⚡</span>
          <span className="font-mono text-[9px] sm:text-[10px] font-black text-[#d1fae5] tracking-tight uppercase">
            LEVEL {requirement.condition_value || "Up"}
          </span>
        </div>
      ) : (
        <div className="px-2 py-0.5 rounded-lg bg-black/40 border border-white/20 text-[9px] font-mono text-[#fef08a]">
          Special
        </div>
      )}

      {/* Direction Arrow */}
      <span className="hidden sm:inline text-[#ffe272] text-sm font-bold">➔</span>
      <span className="sm:hidden text-[#ffe272] text-sm font-bold">↓</span>
    </div>
  );
}

