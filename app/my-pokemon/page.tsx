
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";

interface OwnedPokemon {
  id: string;
  species_id: string;
  level: number;
  current_hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  experience: number;
  is_starter: boolean;
}

interface PokemonSpecies {
  id: string;
  name: string;
  type: string;
  image_url: string;
}

interface PokemonCardData extends OwnedPokemon {
  species: PokemonSpecies;
}

export default function MyPokemonPage() {
  const router = useRouter();

  const [pokemon, setPokemon] = useState<PokemonCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPokemon = async () => {
      const supabase = createClient();

      // Get authenticated user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      // Find trainer
      const { data: trainer, error: trainerError } =
        await supabase
          .from("trainers")
          .select("id")
          .eq("user_id", user.id)
          .single();

      if (trainerError || !trainer) {
        setError("Trainer profile not found.");
        setLoading(false);
        return;
      }

      // Fetch owned Pokemon
      const { data: ownedPokemon, error: ownedError } =
        await supabase
          .from("trainer_pokemon")
          .select("*")
          .eq("trainer_id", trainer.id)
          .order("created_at", { ascending: true });

      if (ownedError) {
        setError(ownedError.message);
        setLoading(false);
        return;
      }

      if (!ownedPokemon || ownedPokemon.length === 0) {
        setPokemon([]);
        setLoading(false);
        return;
      }

      // Fetch Pokemon species details
      const speciesIds = [
        ...new Set(ownedPokemon.map((p) => p.species_id)),
      ];

      const { data: species, error: speciesError } =
        await supabase
          .from("pokemon_species")
          .select("id, name, type, image_url")
          .in("id", speciesIds);

      if (speciesError) {
        setError(speciesError.message);
        setLoading(false);
        return;
      }

      const speciesMap = new Map(
        (species || []).map((item) => [item.id, item])
      );

      const combined = ownedPokemon
        .map((item) => {
          const speciesInfo = speciesMap.get(item.species_id);

          if (!speciesInfo) return null;

          return {
            ...item,
            species: speciesInfo,
          };
        })
        .filter(
          (item): item is PokemonCardData => item !== null
        );

      setPokemon(combined);
      setLoading(false);
    };

    fetchPokemon();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-yellow-400">
        Loading your Pokémon...
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#142e36] text-white px-4 py-10">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-300 hover:text-yellow-400 mb-8"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-10">
          <h1 className="text-4xl font-extrabold text-yellow-400">
            My Pokémon
          </h1>

          <p className="text-gray-300 mt-3">
            Your Pokémon collection and their stats.
          </p>
        </div>

        {error && (
          <p className="text-red-400">{error}</p>
        )}

        {!error && pokemon.length === 0 && (
          <div className="bg-[#203f49] rounded-2xl p-8 text-center">
            <p className="text-xl font-bold">
              Your collection is empty!
            </p>

            <p className="text-gray-300 mt-3">
              Choose your starter Pokémon to begin.
            </p>

            <button
              onClick={() => router.push("/choose-starter")}
              className="mt-6 bg-yellow-400 text-black font-bold px-6 py-3 rounded-xl"
            >
              Choose Starter
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {pokemon.map((item) => {
            const healthPercentage =
              (item.current_hp / item.max_hp) * 100;

            return (
              <div
                key={item.id}
                className="bg-[#203f49] border border-[#42616b] rounded-2xl p-6"
              >
                <div className="flex justify-between items-center">
                  <span className="text-yellow-400 text-sm font-bold">
                    {item.is_starter ? "STARTER POKÉMON" : "POKÉMON"}
                  </span>

                  <span className="text-gray-300 text-sm">
                    Lv. {item.level}
                  </span>
                </div>

                <div className="bg-[#142e36] rounded-xl mt-4 p-4">
                  <Image
  src={item.species.image_url}
  alt={item.species.name}
  width={160}
  height={160}
  unoptimized
  className="w-40 h-40 object-contain mx-auto pixelated"
/>
                </div>

                <h2 className="text-2xl font-bold text-yellow-400 mt-5">
                  {item.species.name}
                </h2>

                <p className="text-gray-300 text-sm mt-1">
                  {item.species.type}
                </p>

                {/* HP */}
                <div className="mt-5">
                  <div className="flex justify-between text-sm mb-2">
                    <span>HP</span>
                    <span>
                      {item.current_hp}/{item.max_hp}
                    </span>
                  </div>

                  <div className="w-full bg-[#142e36] rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-green-500 h-3 rounded-full transition-all"
                      style={{
                        width: `${healthPercentage}%`,
                      }}
                    />
                  </div>
                </div>

                {/* STATS */}
                <div className="grid grid-cols-3 gap-2 mt-5 text-center">
                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">
                      Attack
                    </p>
                    <p className="font-bold mt-1">
                      {item.attack}
                    </p>
                  </div>

                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">
                      Defense
                    </p>
                    <p className="font-bold mt-1">
                      {item.defense}
                    </p>
                  </div>

                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">
                      XP
                    </p>
                    <p className="font-bold mt-1">
                      {item.experience}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

        </div>
      </div>
    </main>
  );
}
