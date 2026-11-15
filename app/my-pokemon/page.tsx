
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";

const TEAM_SIZE = 6;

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
  is_released: boolean;
  is_selected: boolean;
  purchase_price: number | null;
  created_at: string;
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
  const [success, setSuccess] = useState("");
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPokemon = async () => {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/");
        return;
      }

      const { data: trainer, error: trainerError } = await supabase
        .from("trainers")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (trainerError || !trainer) {
        setError("Trainer profile not found.");
        setLoading(false);
        return;
      }

      const { data: ownedPokemon, error: ownedError } = await supabase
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

      const speciesIds = [
        ...new Set(ownedPokemon.map((item) => item.species_id)),
      ];

      const { data: species, error: speciesError } = await supabase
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
        .map((item) => ({
          ...item,
          is_selected: item.is_selected ?? false,
          is_released: item.is_released ?? false,
          species: speciesMap.get(item.species_id),
        }))
        .filter(
          (item): item is PokemonCardData =>
            item.species !== undefined
        );

      setPokemon(combined);
      setLoading(false);
    };

    fetchPokemon();
  }, [router]);

  const selectedPokemon = pokemon.filter(
    (item) => item.is_selected && !item.is_released
  );

  const activeCount = selectedPokemon.length;

  const toggleSelection = async (pokemonId: string) => {
    const selected = pokemon.find((item) => item.id === pokemonId);

    if (!selected || selected.is_released) return;

    const newSelection = !selected.is_selected;

    if (newSelection && activeCount >= TEAM_SIZE) {
      setError(
        "You can select a maximum of 6 Pokémon for your battle team."
      );
      setSuccess("");
      return;
    }

    setSelectingId(pokemonId);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("trainer_pokemon")
      .update({ is_selected: newSelection })
      .eq("id", pokemonId)
      .eq("is_released", false);

    if (updateError) {
      setError(`Could not update your team: ${updateError.message}`);
      setSelectingId(null);
      return;
    }

    setPokemon((current) =>
      current.map((item) =>
        item.id === pokemonId
          ? { ...item, is_selected: newSelection }
          : item
      )
    );

    setSelectingId(null);
  };

  const releasePokemon = async (pokemonId: string) => {
    const selected = pokemon.find((item) => item.id === pokemonId);

    if (!selected || selected.is_released) return;

    if (selected.is_starter) {
      setError("Your starter Pokémon cannot be released!");
      setSuccess("");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to release ${selected.species.name}?\n\nYou will receive 60% of its original purchase price in coins.\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setReleasingId(pokemonId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/pokemon/release", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pokemonId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not release Pokémon.");
      }

      setPokemon((current) =>
        current.map((item) =>
          item.id === pokemonId
            ? {
                ...item,
                is_released: true,
                is_selected: false,
              }
            : item
        )
      );

      setSuccess(
        `${selected.species.name} released successfully! ${result.refund} coins have been added to your balance.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while releasing Pokémon."
      );
    } finally {
      setReleasingId(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-yellow-400">
        Loading your Pokémon...
      </main>
    );
  }

  return (
    <main className="game-page px-4 py-10">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-300 hover:text-yellow-400 mb-8 transition"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-4xl font-extrabold text-yellow-400">
            My Pokémon
          </h1>

          <p className="text-gray-300 mt-3">
            Manage your collection and choose your Battle Arena team.
          </p>
        </div>

        {/* Battle Team Selection Summary */}
        <div className="bg-[#203f49] border border-[#42616b] rounded-2xl p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-yellow-400">
                Your Battle Team
              </h2>

              <p className="text-gray-300 text-sm mt-2">
                Select any 6 Pokémon from your collection.
                Your starter is optional.
              </p>
            </div>

            <div className="text-center bg-[#142e36] rounded-xl px-6 py-3">
              <p className="text-3xl font-extrabold text-yellow-400">
                {activeCount}/{TEAM_SIZE}
              </p>

              <p className="text-xs text-gray-400 mt-1">
                Pokémon Selected
              </p>
            </div>
          </div>

          <div className="w-full bg-[#142e36] rounded-full h-3 mt-5 overflow-hidden">
            <div
              className="bg-yellow-400 h-3 rounded-full transition-all"
              style={{
                width: `${(activeCount / TEAM_SIZE) * 100}%`,
              }}
            />
          </div>

          {activeCount === TEAM_SIZE ? (
            <p className="text-green-400 text-sm mt-4 font-bold">
              Your Battle Team is ready!
            </p>
          ) : (
            <p className="text-gray-400 text-sm mt-4">
              Select {TEAM_SIZE - activeCount} more Pokémon to complete your team.
            </p>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 rounded-xl p-4 mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-500/10 border border-green-500/40 text-green-300 rounded-xl p-4 mb-6">
            {success}
          </div>
        )}

        {pokemon.length === 0 && (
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
              item.max_hp > 0
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      (item.current_hp / item.max_hp) * 100
                    )
                  )
                : 0;

            return (
              <div
                key={item.id}
                className={`bg-[#203f49] border rounded-2xl p-6 transition ${
                  item.is_released
                    ? "border-red-500/40 opacity-60"
                    : item.is_selected
                    ? "border-yellow-400 shadow-lg shadow-yellow-400/10"
                    : "border-[#42616b]"
                }`}
              >
                <div className="flex justify-between items-center gap-2">
                  <span
                    className={`text-sm font-bold ${
                      item.is_released
                        ? "text-red-400"
                        : item.is_selected
                        ? "text-yellow-400"
                        : "text-gray-300"
                    }`}
                  >
                    {item.is_released
                      ? "RELEASED"
                      : item.is_starter
                      ? "STARTER POKÉMON"
                      : "POKÉMON"}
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

                <h2 className="text-2xl font-bold text-yellow-400 mt-5 capitalize">
                  {item.species.name}
                </h2>

                <p className="text-gray-300 text-sm mt-1 capitalize">
                  {item.species.type}
                </p>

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

                <div className="grid grid-cols-3 gap-2 mt-5 text-center">
                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Attack</p>
                    <p className="font-bold mt-1">{item.attack}</p>
                  </div>

                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Defense</p>
                    <p className="font-bold mt-1">{item.defense}</p>
                  </div>

                  <div className="bg-[#142e36] rounded-lg p-3">
                    <p className="text-gray-400 text-xs">XP</p>
                    <p className="font-bold mt-1">{item.experience}</p>
                  </div>
                </div>

                {/* Battle Team Selection */}
                {!item.is_released && (
                  <button
                    onClick={() => toggleSelection(item.id)}
                    disabled={selectingId === item.id}
                    className={`mt-6 w-full font-bold py-3 rounded-xl transition disabled:opacity-50 ${
                      item.is_selected
                        ? "bg-yellow-400 text-black hover:bg-yellow-300"
                        : "bg-[#142e36] border border-yellow-400/50 text-yellow-400 hover:bg-yellow-400 hover:text-black"
                    }`}
                  >
                    {selectingId === item.id
                      ? "Updating..."
                      : item.is_selected
                      ? "✓ Selected for Battle"
                      : "Select for Battle"}
                  </button>
                )}

                {/* Starter Protection / Release */}
                {item.is_starter ? (
                  <div className="mt-3 w-full text-center bg-yellow-400/10 text-yellow-300 border border-yellow-400/30 rounded-xl py-3 font-bold">
                    ⭐ Starter – Protected
                  </div>
                ) : item.is_released ? (
                  <div className="mt-3 w-full text-center bg-red-500/10 text-red-300 border border-red-500/30 rounded-xl py-3 font-bold">
                    Pokémon Released
                  </div>
                ) : (
                  <button
                    onClick={() => releasePokemon(item.id)}
                    disabled={releasingId === item.id}
                    className="mt-3 w-full bg-red-500/15 border border-red-500/50 text-red-300 font-bold py-3 rounded-xl hover:bg-red-500 hover:text-white transition disabled:opacity-50"
                  >
                    {releasingId === item.id
                      ? "Releasing..."
                      : "Release Pokémon (60% Refund)"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
