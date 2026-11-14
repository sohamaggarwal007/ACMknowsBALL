
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";

interface Pokemon {
  id: string;
  name: string;
  type: string;
  image_url: string;
  base_hp: number;
  base_attack: number;
  base_defense: number;
}

export default function ChooseStarterPage() {
  const router = useRouter();

  const [pokemon, setPokemon] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState("");
  const [error, setError] = useState("");

  // =====================================
  // LOAD STARTER POKEMON
  // =====================================

  useEffect(() => {
    const loadData = async () => {
      const supabase = createClient();

      // Check authentication
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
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
        setError("Trainer profile could not be found.");
        setLoading(false);
        return;
      }

      // Check if starter already selected
      const { data: existingStarter, error: starterError } =
        await supabase
          .from("trainer_pokemon")
          .select("id")
          .eq("trainer_id", trainer.id)
          .eq("is_starter", true)
          .maybeSingle();

      if (starterError) {
        setError(starterError.message);
        setLoading(false);
        return;
      }

      if (existingStarter) {
        router.replace("/my-pokemon");
        return;
      }

      // Fetch starter Pokemon
      const { data: species, error: speciesError } =
        await supabase
          .from("pokemon_species")
          .select(
            "id, name, type, image_url, base_hp, base_attack, base_defense"
          )
          .eq("is_available", true)
          .in("id", [
            "bulbasaur",
            "charmander",
            "squirtle",
          ]);

      if (speciesError) {
        setError(speciesError.message);
      } else {
        setPokemon(species || []);
      }

      setLoading(false);
    };

    loadData();
  }, [router]);

  // =====================================
  // SELECT STARTER POKEMON
  // =====================================

  const choosePokemon = async (selected: Pokemon) => {
    if (selecting) return;

    setSelecting(selected.id);
    setError("");

    const supabase = createClient();

    // Call secure Supabase database function
    const { error: insertError } = await supabase.rpc(
      "claim_starter_pokemon",
      {
        p_species_id: selected.id,
      }
    );

    if (insertError) {
      console.error(
        "Starter selection error:",
        insertError.message
      );

      // Check whether starter was already claimed
      if (
        insertError.message.toLowerCase().includes("already selected")
      ) {
        router.replace("/my-pokemon");
        return;
      }

      setError(insertError.message);
      setSelecting("");
      return;
    }

    // Starter successfully saved
    router.push("/my-pokemon");
  };

  // =====================================
  // LOADING SCREEN
  // =====================================

  if (loading) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-yellow-400 text-xl">
        Preparing your Pokémon journey...
      </main>
    );
  }

  // =====================================
  // STARTER SELECTION SCREEN
  // =====================================

  return (
    <main className="min-h-dvh bg-[#142e36] text-white px-4 py-12">

      <div className="max-w-5xl mx-auto">

        {/* HEADER */}

        <div className="text-center mb-12">

          <div className="text-6xl mb-4">
            ⚡
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-yellow-400">
            Choose Your Starter!
          </h1>

          <p className="text-gray-300 mt-4">
            Every great Pokémon journey begins with a partner.
          </p>

          <p className="text-gray-400 text-sm mt-2">
            You can choose only once, so choose wisely!
          </p>

        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-300 rounded-xl p-4 text-center mb-8">
            {error}
          </div>
        )}

        {/* POKEMON CARDS */}

        {pokemon.length === 0 && !error && (
          <p className="text-center text-gray-300">
            No starter Pokémon available.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">

          {pokemon.map((item) => (

            <div
              key={item.id}
              className="bg-[#203f49] border border-[#42616b] rounded-2xl p-6 text-center hover:border-yellow-400 transition-all"
            >

              {/* POKEMON IMAGE */}

              <div className="bg-[#142e36] rounded-xl mb-5 p-3">

                <Image
  src={item.image_url}
  alt={item.name}
  width={160}
  height={160}
  unoptimized
  className="w-40 h-40 object-contain mx-auto pixelated"
/>

              </div>

              {/* NAME */}

              <h2 className="text-2xl font-bold text-yellow-400">
                {item.name}
              </h2>

              <p className="text-gray-300 mt-2">
                {item.type}
              </p>

              {/* STATS */}

              <div className="grid grid-cols-3 gap-2 mt-6 text-sm">

                <div className="bg-[#142e36] rounded-lg p-2">
                  <p className="text-gray-400">HP</p>
                  <p className="font-bold">
                    {item.base_hp}
                  </p>
                </div>

                <div className="bg-[#142e36] rounded-lg p-2">
                  <p className="text-gray-400">Attack</p>
                  <p className="font-bold">
                    {item.base_attack}
                  </p>
                </div>

                <div className="bg-[#142e36] rounded-lg p-2">
                  <p className="text-gray-400">Defense</p>
                  <p className="font-bold">
                    {item.base_defense}
                  </p>
                </div>

              </div>

              {/* SELECT BUTTON */}

              <button
                onClick={() => choosePokemon(item)}
                disabled={!!selecting}
                className="w-full mt-6 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {selecting === item.id
                  ? "Selecting..."
                  : selecting
                    ? "Please wait..."
                    : `Choose ${item.name}`}
              </button>

            </div>

          ))}

        </div>

      </div>

    </main>
  );
}
