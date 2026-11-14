
"use client";

import Image from "next/image";
import { ShopPokemon } from "@/lib/pokemon/shopTypes";

interface ShopPokemonCardProps {
  pokemon: ShopPokemon;
  coins: number;
  onBuy: (pokemon: ShopPokemon) => void;
  buying: boolean;
  isOwned: boolean;
}

const rarityColors: Record<string, string> = {
  Common: "border-gray-500 text-gray-300",
  Uncommon: "border-green-500 text-green-400",
  Rare: "border-blue-500 text-blue-400",
  Epic: "border-purple-500 text-purple-400",
  Legendary: "border-yellow-500 text-yellow-400",
};

export default function ShopPokemonCard({
  pokemon,
  coins,
  onBuy,
  buying,
  isOwned,
}: ShopPokemonCardProps) {
  const canAfford = coins >= pokemon.price;

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#182638] p-4 transition duration-300 hover:-translate-y-1 hover:border-yellow-500/50">

      <div className="relative mx-auto mb-3 h-36 w-36">
        <Image
          src={pokemon.image_url}
          alt={pokemon.name}
          fill
          unoptimized
          className="object-contain"
          sizes="144px"
        />
      </div>

      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-white">
          {pokemon.name}
        </h3>

        <span
          className={`rounded-full border px-2 py-1 text-xs font-semibold ${
            rarityColors[pokemon.rarity] ?? rarityColors.Common
          }`}
        >
          {pokemon.rarity}
        </span>
      </div>

      <p className="mb-4 text-sm text-gray-400">
        {pokemon.type}
      </p>

      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {[
          ["HP", pokemon.hp],
          ["Attack", pokemon.attack],
          ["Defense", pokemon.defense],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg bg-[#101c2c] p-2"
          >
            <p className="text-xs text-gray-400">{label}</p>
            <p className="mt-1 font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <p className="font-bold text-yellow-400">
          🪙 {pokemon.price}
        </p>

        <button
          onClick={() => onBuy(pokemon)}
          disabled={buying || isOwned || !canAfford}
          className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-bold text-[#101c2c] transition hover:bg-yellow-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isOwned
            ? "Owned"
            : buying
            ? "Buying..."
            : !canAfford
            ? "Not Enough Coins"
            : "Buy"}
        </button>
      </div>
    </div>
  );
}
