"use client";

import { useState } from "react";
import Image from "next/image";

export interface BattlePokemon {
  id: string;
  species_id: string;
  level: number;
  current_hp: number;
  max_hp: number;
  is_starter: boolean;
  is_released?: boolean;
  is_selected?: boolean;
  species: {
    id: string;
    name: string;
    type: string;
    image_url: string;
  };
}

interface TeamSelectionProps {
  pokemon: BattlePokemon[];
  onConfirm: (pokemonIds: string[]) => void;
  submitting?: boolean;
}

export default function TeamSelection({
  pokemon,
  onConfirm,
  submitting = false,
}: TeamSelectionProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const availablePokemon = pokemon.filter(
    (item) =>
      !item.is_released &&
      item.is_selected &&
      item.current_hp > 0
  );

  const togglePokemon = (id: string) => {
    setSelectedIds((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      if (previous.length >= 3) {
        return previous;
      }

      return [...previous, id];
    });
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#182638] p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Choose Your Battle Team
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Choose any 3 Pokémon from your active team of 6.
          </p>
        </div>

        <span className="rounded-full bg-yellow-400/10 px-4 py-2 font-bold text-yellow-400">
          Selected: {selectedIds.length}/3
        </span>
      </div>

      {availablePokemon.length < 3 ? (
        <p className="rounded-xl bg-red-500/10 p-4 text-red-300">
          You need at least 3 healthy active Pokémon.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availablePokemon.map((item) => {
              const isChosen = selectedIds.includes(item.id);

              const hpPercentage =
                item.max_hp > 0
                  ? Math.max(
                      0,
                      Math.min(
                        100,
                        (item.current_hp / item.max_hp) * 100
                      )
                    )
                  : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => togglePokemon(item.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    isChosen
                      ? "border-yellow-400 bg-yellow-400/10"
                      : "border-white/10 bg-[#101c2c] hover:border-yellow-400/50"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <Image
                      src={item.species.image_url}
                      alt={item.species.name}
                      width={76}
                      height={76}
                      unoptimized
                      className="h-16 w-16 object-contain"
                    />

                    <div>
                      <h3 className="font-bold text-white">
                        {item.species.name}
                      </h3>

                      <p className="text-sm capitalize text-gray-400">
                        {item.species.type} Type
                      </p>

                      <p className="text-xs text-gray-400">
                        Level {item.level}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-gray-400">
                      <span>HP</span>
                      <span>
                        {item.current_hp}/{item.max_hp}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-gray-700">
                      <div
                        className="h-full rounded-full bg-green-400"
                        style={{ width: `${hpPercentage}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-bold">
                    {isChosen ? (
                      <span className="text-yellow-400">
                        Selected ✓
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        Select Pokémon
                      </span>
                    )}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={selectedIds.length !== 3 || submitting}
            onClick={() => onConfirm(selectedIds)}
            className="mt-6 w-full rounded-xl bg-yellow-400 px-6 py-3 font-bold text-[#17202e] transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:text-gray-300"
          >
            {submitting
              ? "Confirming Team..."
              : "Confirm Battle Team"}
          </button>
        </>
      )}
    </section>
  );
}
