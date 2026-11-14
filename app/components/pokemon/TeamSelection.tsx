
"use client";

import { useState } from "react";
import type { Pokemon } from "@/lib/pokemon/types";
import { TEAM_SIZE } from "@/lib/pokemon/types";
import PokemonCard from "./PokemonCard";

interface TeamSelectionProps {
  pokemon: Pokemon[];
  onConfirm: (pokemonIds: string[]) => void;
}

export default function TeamSelection({
  pokemon,
  onConfirm,
}: TeamSelectionProps) {
  const [selected, setSelected] = useState<string[]>([]);

  const activePokemon = pokemon.filter(
    (item) => !item.is_released
  );

  function togglePokemon(id: string) {
    setSelected((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      if (current.length >= TEAM_SIZE) {
        return current;
      }

      return [...current, id];
    });
  }

  function confirmTeam() {
    if (selected.length !== TEAM_SIZE) {
      return;
    }

    onConfirm(selected);
  }

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          Choose Your Battle Team
        </h1>

        <p className="mt-2 text-gray-500">
          Select 3 Pokémon for your next battle.
        </p>

        <p className="mt-2 font-semibold">
          Selected: {selected.length}/{TEAM_SIZE}
        </p>
      </div>

      {activePokemon.length < TEAM_SIZE ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
          You need at least 3 active Pokémon to enter the Battle Arena.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activePokemon.map((item) => (
              <PokemonCard
                key={item.id}
                pokemon={item}
                selected={selected.includes(item.id)}
                onSelect={togglePokemon}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={selected.length !== TEAM_SIZE}
            onClick={confirmTeam}
            className="mt-6 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirm Team ({selected.length}/3)
          </button>
        </>
      )}
    </div>
  );
}
