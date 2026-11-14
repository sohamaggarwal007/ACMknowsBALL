
"use client";

import Image from "next/image";

import type { Pokemon } from "@/lib/pokemon/types";

interface PokemonCardProps {
  pokemon: Pokemon;
  selected?: boolean;
  onSelect?: (pokemonId: string) => void;
  onRelease?: (pokemonId: string) => void;
}

export default function PokemonCard({
  pokemon,
  selected = false,
  onSelect,
  onRelease,
}: PokemonCardProps) {
  return (
    <div
      className={`rounded-2xl border p-4 bg-white text-gray-900 shadow-md ${
        selected ? "border-blue-500 border-2" : "border-gray-200"
      }`}
    >
      <Image
  src={pokemon.image_url}
  alt={pokemon.pokemon_name}
  width={144}
  height={144}
  unoptimized
  className="w-36 h-36 object-contain mx-auto"
/>

      <h2 className="text-xl font-bold text-center">
        {pokemon.pokemon_name}
      </h2>

      <p className="text-center text-sm text-gray-500">
        #{pokemon.pokemon_number}
      </p>

      <div className="flex justify-center flex-wrap gap-2 my-3">
        {pokemon.types.map((type) => (
          <span
            key={type}
            className="rounded-full bg-gray-200 px-3 py-1 text-sm capitalize"
          >
            {type}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <p>HP: {pokemon.stats.hp}</p>
        <p>Attack: {pokemon.stats.attack}</p>
        <p>Defense: {pokemon.stats.defense}</p>
        <p>Sp. Attack: {pokemon.stats.specialAttack}</p>
        <p>Sp. Defense: {pokemon.stats.specialDefense}</p>
        <p>Speed: {pokemon.stats.speed}</p>
      </div>

      <div className="mt-4">
        <h3 className="font-semibold mb-2">Moves</h3>

        <div className="space-y-2">
          {pokemon.moves.map((move) => (
            <div
              key={move.id}
              className="rounded-lg bg-gray-100 p-2 text-sm"
            >
              <p className="font-medium">{move.name}</p>
              <p className="capitalize text-gray-600">
                {move.type} · {move.category} · Power: {move.power}
              </p>
            </div>
          ))}
        </div>
      </div>

      {!pokemon.is_released && onSelect && (
        <button
          type="button"
          onClick={() => onSelect(pokemon.id)}
          className={`w-full mt-4 rounded-lg py-2 text-white ${
            selected ? "bg-green-600" : "bg-blue-600"
          }`}
        >
          {selected ? "Selected" : "Select for Battle"}
        </button>
      )}

      {!pokemon.is_released && onRelease && (
        <button
          type="button"
          onClick={() => onRelease(pokemon.id)}
          className="w-full mt-2 rounded-lg bg-red-600 py-2 text-white"
        >
          Release Pokémon
        </button>
      )}

      {pokemon.is_released && (
        <p className="mt-4 text-center font-semibold text-red-600">
          Released — Cannot Battle
        </p>
      )}
    </div>
  );
}
