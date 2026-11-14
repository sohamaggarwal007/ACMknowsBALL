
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
  is_released: boolean;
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

interface Trainer {
  id: string;
  trainer_name: string;
}

export default function BattleArenaPage() {
  const router = useRouter();

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [pokemon, setPokemon] = useState<PokemonCardData[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchArenaData = async () => {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      const { data: trainerData, error: trainerError } =
        await supabase
          .from("trainers")
          .select("id, trainer_name")
          .eq("user_id", user.id)
          .single();

      if (trainerError || !trainerData) {
        setError("Trainer profile not found.");
        setLoading(false);
        return;
      }

      setTrainer(trainerData);

      const { data: ownedPokemon, error: ownedError } =
        await supabase
          .from("trainer_pokemon")
          .select("*")
          .eq("trainer_id", trainerData.id)
          .eq("is_released", false)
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

    fetchArenaData();
  }, [router]);

  const togglePokemon = (pokemonId: string) => {
    setSelected((current) => {
      if (current.includes(pokemonId)) {
        return current.filter((id) => id !== pokemonId);
      }

      if (current.length >= 3) {
        return current;
      }

      return [...current, pokemonId];
    });
  };

  const selectedPokemon = selected
    .map((id) => pokemon.find((p) => p.id === id))
    .filter((p): p is PokemonCardData => Boolean(p));

  const startMatchmaking = () => {
    if (selected.length !== 3) return;

    // Matchmaking API will be connected in the next step.
    alert("Your team is ready! Next, we will connect matchmaking.");
  };

  if (loading) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-yellow-400">
        Loading Battle Arena...
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#142e36] text-white px-4 py-8">
      <div className="max-w-7xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-300 hover:text-yellow-400 mb-8"
        >
          ← Back to Dashboard
        </button>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-yellow-400">
            BATTLE ARENA
          </h1>

          <p className="text-gray-300 mt-2">
            Choose your three Pokémon and prepare for battle!
          </p>
        </div>

        {error && (
          <p className="text-red-400 text-center mb-6">
            {error}
          </p>
        )}

        <div className="bg-[#203f49] border border-[#42616b] rounded-3xl p-5 md:p-8">

          {/* 2D BATTLE FIELD */}

          <div className="relative bg-gradient-to-b from-[#6b9e83] to-[#315e4d] rounded-2xl min-h-[300px] md:min-h-[400px] overflow-hidden border-4 border-[#a5c58a]">

            <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/30" />

            <div className="absolute left-4 top-4 text-white font-bold">
              {trainer?.trainer_name || "Your Trainer"}
            </div>

            <div className="absolute right-4 top-4 text-white font-bold">
              OPPONENT
            </div>

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl md:text-6xl font-black text-yellow-300 drop-shadow-lg">
              VS
            </div>

            {/* YOUR SIDE */}

            <div className="absolute left-4 md:left-12 bottom-5 flex flex-col items-center">
              <div className="w-24 h-24 md:w-36 md:h-36 rounded-full bg-[#b7d5a3] border-4 border-[#e3edbd] flex items-center justify-center text-5xl">
                🧢
              </div>

              <p className="font-bold text-white mt-2">
                {trainer?.trainer_name}
              </p>

              <p className="text-xs text-white/80">
                Your side
              </p>
            </div>

            {/* OPPONENT SIDE */}

            <div className="absolute right-4 md:right-12 top-16 md:top-20 flex flex-col items-center">
              <div className="w-24 h-24 md:w-36 md:h-36 rounded-full bg-[#b7d5a3] border-4 border-[#e3edbd] flex items-center justify-center text-5xl">
                🥷
              </div>

              <p className="font-bold text-white mt-2">
                Opponent
              </p>

              <p className="text-xs text-white/80">
                Waiting for trainer
              </p>
            </div>

            {/* SELECTED POKEMON PREVIEW */}

            <div className="absolute left-1/2 -translate-x-1/2 bottom-4 flex gap-2">
              {[0, 1, 2].map((index) => {
                const item = selectedPokemon[index];

                return (
                  <div
                    key={index}
                    className="w-16 h-16 md:w-20 md:h-20 bg-[#142e36]/90 rounded-xl border-2 border-yellow-400 flex items-center justify-center"
                  >
                    {item ? (
                      <Image
                        src={item.species.image_url}
                        alt={item.species.name}
                        width={64}
                        height={64}
                        unoptimized
                        className="w-full h-full object-contain pixelated"
                      />
                    ) : (
                      <span className="text-yellow-300 text-xl font-bold">
                        +
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* TEAM SELECTION */}

          <div className="mt-8">
            <div className="flex flex-col sm:flex-row justify-between gap-3 mb-5">
              <div>
                <h2 className="text-2xl font-bold text-yellow-400">
                  Select Your Team
                </h2>

                <p className="text-gray-300 text-sm mt-1">
                  Choose exactly three active Pokémon.
                </p>
              </div>

              <div className="text-yellow-400 font-bold">
                Selected: {selected.length}/3
              </div>
            </div>

            {pokemon.length < 3 ? (
              <div className="bg-[#142e36] rounded-xl p-6 text-center">
                <p className="text-red-400 font-bold">
                  You need at least 3 active Pokémon to enter Battle Arena.
                </p>

                <button
                  onClick={() => router.push("/my-pokemon")}
                  className="mt-4 bg-yellow-400 text-black font-bold px-5 py-2 rounded-lg"
                >
                  View My Pokémon
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {pokemon.map((item) => {
                  const isSelected = selected.includes(item.id);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => togglePokemon(item.id)}
                      className={`text-left rounded-2xl border-2 p-4 transition ${
                        isSelected
                          ? "border-yellow-400 bg-[#31535d]"
                          : "border-[#42616b] bg-[#142e36] hover:border-yellow-400"
                      }`}
                    >
                      <div className="flex justify-center">
                        <Image
                          src={item.species.image_url}
                          alt={item.species.name}
                          width={120}
                          height={120}
                          unoptimized
                          className="w-28 h-28 object-contain pixelated"
                        />
                      </div>

                      <h3 className="text-xl text-yellow-400 font-bold text-center mt-2">
                        {item.species.name}
                      </h3>

                      <p className="text-center text-gray-300 text-sm mt-1">
                        {item.species.type}
                      </p>

                      <div className="flex justify-between mt-4 text-sm">
                        <span>HP: {item.current_hp}/{item.max_hp}</span>
                        <span>Lv. {item.level}</span>
                      </div>

                      <div className="flex justify-between mt-2 text-sm">
                        <span>Attack: {item.attack}</span>
                        <span>Defense: {item.defense}</span>
                      </div>

                      <div className="mt-4 text-center font-bold text-sm">
                        {isSelected
                          ? "✓ SELECTED"
                          : "SELECT POKÉMON"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-center mt-8">
              <button
                disabled={selected.length !== 3}
                onClick={startMatchmaking}
                className="bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold px-10 py-4 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
              >
                FIND OPPONENT
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
