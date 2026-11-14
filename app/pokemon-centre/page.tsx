
"use client";

import {
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  calculatePokemonHealing,
  type PokemonHealingResult,
} from "@/lib/pokemon/healing";

interface OwnedPokemon {
  id: string;
  trainer_id: string;
  species_id: string;
  level: number;
  current_hp: number;
  max_hp: number;
  is_released: boolean;
  last_healed_at: string | null;
  species: {
    name: string;
    type: string;
    image_url: string;
  } | null;
}

interface PokemonDisplay extends OwnedPokemon {
  healing: PokemonHealingResult;
}

export default function PokemonCentrePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [pokemonList, setPokemonList] = useState<PokemonDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [healingId, setHealingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load trainer's Pokémon
  const loadPokemon = useCallback(async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push("/login");
        return;
      }

      const { data: trainer, error: trainerError } = await supabase
        .from("trainers")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (trainerError || !trainer) {
        setError("Trainer profile not found.");
        return;
      }

      const { data, error: pokemonError } = await supabase
        .from("trainer_pokemon")
        .select(`
          id,
          trainer_id,
          species_id,
          level,
          current_hp,
          max_hp,
          is_released,
          last_healed_at,
          species:pokemon_species (
            name,
            type,
            image_url
          )
        `)
        .eq("trainer_id", trainer.id)
        .eq("is_released", false)
        .order("created_at", { ascending: false });

      if (pokemonError) {
        throw pokemonError;
      }

      const now = new Date();

      const formattedPokemon: PokemonDisplay[] = (
        (data || []) as unknown as OwnedPokemon[]
      ).map((pokemon) => {
        const healing = calculatePokemonHealing(
          {
            current_hp: pokemon.current_hp,
            max_hp: pokemon.max_hp,
            last_healed_at: pokemon.last_healed_at,
          },
          now
        );

        return {
          ...pokemon,
          healing,
        };
      });

      setPokemonList(formattedPokemon);
      setError("");
    } catch (err) {
      console.error("Loading Pokémon Centre:", err);
      setError("Unable to load your Pokémon.");
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  // Quick Heal
  const healPokemon = async (pokemonId: string) => {
    setHealingId(pokemonId);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/pokemon-centre/heal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pokemonId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Healing failed.");
      }

      setMessage(
        result.message || "Your Pokémon has been healed!"
      );

      await loadPokemon();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to heal Pokémon."
      );
    } finally {
      setHealingId(null);
    }
  };

  // Initial Pokémon loading
  useEffect(() => {
  void Promise.resolve().then(() => loadPokemon());
}, [loadPokemon]);

  // Refresh passive healing display every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setPokemonList((previous) =>
        previous.map((pokemon) => ({
          ...pokemon,
          healing: calculatePokemonHealing({
            current_hp: pokemon.current_hp,
            max_hp: pokemon.max_hp,
            last_healed_at: pokemon.last_healed_at,
          }),
        }))
      );
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const damagedPokemon = pokemonList.filter(
    (pokemon) =>
      pokemon.healing.current_hp < pokemon.max_hp
  );

  const fullyHealedPokemon = pokemonList.filter(
    (pokemon) =>
      pokemon.healing.current_hp >= pokemon.max_hp
  );

  return (
    <main className="min-h-screen bg-[#0b1422] text-white px-4 py-8 md:px-10">
      <div className="max-w-7xl mx-auto">

        {/* Back to Dashboard */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 rounded-lg border border-[#33445c] px-5 py-2 text-sm text-gray-300 hover:bg-[#182638] transition"
        >
          ← Back to Dashboard
        </button>

        {/* Pokémon Centre Header */}
        <section className="rounded-2xl border border-[#31445c] bg-[#142338] p-6 md:p-10 mb-8">
          <div className="flex flex-col md:flex-row items-center gap-6">

            <div className="text-7xl">
              🏥
            </div>

            <div>
              <p className="text-yellow-400 uppercase tracking-[0.25em] text-sm font-bold">
                Pokémon World
              </p>

              <h1 className="text-3xl md:text-5xl font-extrabold mt-2">
                Pokémon Centre
              </h1>

              <p className="text-gray-300 mt-3 max-w-2xl">
                Welcome to the Pokémon Centre! Restore your
                Pokémon&apos;s HP and get your team ready for
                the next battle.
              </p>
            </div>

          </div>
        </section>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          <div className="rounded-xl bg-[#182638] border border-[#31445c] p-5">
            <p className="text-gray-400 text-sm">
              Total Pokémon
            </p>

            <p className="text-3xl font-bold mt-2">
              {pokemonList.length}
            </p>
          </div>

          <div className="rounded-xl bg-[#182638] border border-[#31445c] p-5">
            <p className="text-gray-400 text-sm">
              Need Healing
            </p>

            <p className="text-3xl font-bold mt-2 text-red-400">
              {damagedPokemon.length}
            </p>
          </div>

          <div className="rounded-xl bg-[#182638] border border-[#31445c] p-5">
            <p className="text-gray-400 text-sm">
              Fully Healed
            </p>

            <p className="text-3xl font-bold mt-2 text-green-400">
              {fullyHealedPokemon.length}
            </p>
          </div>

        </div>

        {/* Automatic Healing Information */}
        <div className="rounded-xl bg-[#142338] border border-[#31445c] p-5 mb-8">
          <h2 className="text-xl font-bold text-yellow-400">
            Automatic Healing
          </h2>

          <p className="text-gray-300 mt-2">
            Your Pokémon recover 1 HP every 5 minutes,
            even when you are away from the game.
          </p>
        </div>

        {/* Success Message */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-500/40 bg-green-500/10 p-4 text-green-300">
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {/* Pokémon Collection */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">
            Loading your Pokémon...
          </div>
        ) : pokemonList.length === 0 ? (
          <div className="text-center py-20 rounded-xl bg-[#142338] border border-[#31445c]">
            <p className="text-xl font-bold">
              No Pokémon found!
            </p>

            <p className="text-gray-400 mt-2">
              Catch or purchase Pokémon to use the Pokémon Centre.
            </p>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-bold mb-5">
              Your Pokémon
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

              {pokemonList.map((pokemon) => {
                const hp = pokemon.healing.current_hp;
                const maxHP = pokemon.max_hp;

                const percentage =
                  maxHP > 0 ? (hp / maxHP) * 100 : 0;

                const isHealed = hp >= maxHP;

                return (
                  <div
                    key={pokemon.id}
                    className="rounded-xl overflow-hidden border border-[#31445c] bg-[#182638] p-5"
                  >

                    {/* Pokémon Details */}
                    <div className="flex items-center gap-4">

                      {pokemon.species?.image_url ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={pokemon.species.image_url}
                            alt={
                              pokemon.species.name || "Pokémon"
                            }
                            className="w-24 h-24 object-contain"
                          />
                        </>
                      ) : (
                        <div className="w-24 h-24 flex items-center justify-center text-5xl">
                          🐾
                        </div>
                      )}

                      <div>
                        <h3 className="text-xl font-bold">
                          {pokemon.species?.name || "Pokémon"}
                        </h3>

                        <p className="text-sm text-gray-400 mt-1">
                          {pokemon.species?.type || "Unknown Type"}
                        </p>

                        <p className="text-sm text-yellow-400 mt-1">
                          Level {pokemon.level}
                        </p>
                      </div>

                    </div>

                    {/* HP Details */}
                    <div className="mt-5">

                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-300">
                          HP
                        </span>

                        <span className="font-bold">
                          {hp}/{maxHP}
                        </span>
                      </div>

                      {/* HP Bar */}
                      <div className="w-full h-3 rounded-full bg-[#0b1422] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            percentage > 50
                              ? "bg-green-500"
                              : percentage > 25
                              ? "bg-yellow-400"
                              : "bg-red-500"
                          }`}
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>

                      {/* Healing Status */}
                      <div className="mt-3 text-sm">

                        {isHealed ? (
                          <span className="text-green-400">
                            ✓ Fully Healed
                          </span>
                        ) : (
                          <span className="text-gray-400">
                            +1 HP in{" "}
                            {pokemon.healing.minutes_until_next_heal} min
                          </span>
                        )}

                      </div>

                    </div>

                    {/* Quick Heal Button */}
                    <button
                      onClick={() => healPokemon(pokemon.id)}
                      disabled={
                        isHealed ||
                        healingId === pokemon.id
                      }
                      className="w-full mt-5 rounded-lg bg-yellow-400 text-[#101b2b] font-bold py-3 hover:bg-yellow-300 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {healingId === pokemon.id
                        ? "Healing..."
                        : isHealed
                        ? "Already Healed"
                        : "Quick Heal"}
                    </button>

                  </div>
                );
              })}

            </div>
          </>
        )}

      </div>
    </main>
  );
}
