
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import ShopPokemonCard from "@/app/components/pokemon/ShopPokemonCard";
import PokemonFilters from "@/app/components/pokemon/PokemonFilters";
import { ShopPokemon } from "@/lib/pokemon/shopTypes";

interface Trainer {
  id: string;
  coins: number;
}

export default function PokeMartPage() {
  const router = useRouter();

  const supabase = useMemo(() => createClient(), []);

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [pokemon, setPokemon] = useState<ShopPokemon[]>([]);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedRarity, setSelectedRarity] = useState("All");
  const [sortBy, setSortBy] = useState("name");

  useEffect(() => {
    async function loadPokeMart() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setError("Please log in to access PokéMart.");
          return;
        }

        const { data: trainerData, error: trainerError } =
          await supabase
            .from("trainers")
            .select("id, coins")
            .eq("user_id", user.id)
            .single();

        if (trainerError || !trainerData) {
          throw new Error("Trainer profile not found.");
        }

        setTrainer(trainerData);

        const { data: speciesData, error: speciesError } =
          await supabase
            .from("pokemon_species")
            .select(
              "id, name, type, image_url, price, rarity, base_hp, base_attack, base_defense"
            )
            .eq("is_available", true)
            .order("name");

        if (speciesError) {
          throw speciesError;
        }

        const formattedPokemon: ShopPokemon[] = (
          speciesData ?? []
        ).map((item) => ({
          id: String(item.id),
          name: item.name,
          type: item.type,
          image_url: item.image_url,
          price: Number(item.price),
          rarity: item.rarity as ShopPokemon["rarity"],
          hp: Number(item.base_hp),
          attack: Number(item.base_attack),
          defense: Number(item.base_defense),
        }));

        setPokemon(formattedPokemon);

        const { data: ownedData, error: ownedError } =
          await supabase
            .from("trainer_pokemon")
            .select("species_id")
            .eq("trainer_id", trainerData.id)
            .eq("is_released", false);

        if (ownedError) {
          throw ownedError;
        }

        setOwnedIds(
          (ownedData ?? []).map((item) => String(item.species_id))
        );
      } catch (err) {
        console.error("PokéMart loading error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load PokéMart."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPokeMart();
  }, [supabase]);

  const filteredPokemon = useMemo(() => {
    let result = [...pokemon];

    if (search.trim()) {
      result = result.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (selectedType !== "All") {
      result = result.filter((item) =>
        item.type
          .split("/")
          .some(
            (type) =>
              type.trim().toLowerCase() ===
              selectedType.toLowerCase()
          )
      );
    }

    if (selectedRarity !== "All") {
      result = result.filter(
        (item) => item.rarity === selectedRarity
      );
    }

    switch (sortBy) {
      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;

      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;

      case "strength":
        result.sort(
          (a, b) =>
            b.hp + b.attack + b.defense -
            (a.hp + a.attack + a.defense)
        );
        break;

      default:
        result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [
    pokemon,
    search,
    selectedType,
    selectedRarity,
    sortBy,
  ]);

  async function handleBuy(selectedPokemon: ShopPokemon) {
    if (!trainer || buyingId) return;

    setError("");
    setSuccess("");

    if (ownedIds.includes(selectedPokemon.id)) {
      setError("You already own this Pokémon.");
      return;
    }

    if (trainer.coins < selectedPokemon.price) {
      setError("You do not have enough coins.");
      return;
    }

    setBuyingId(selectedPokemon.id);

    try {
      const response = await fetch("/api/pokemart/buy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species_id: selectedPokemon.id,
        }),
      });

      const result = await response.json();

      if (
        !response.ok ||
        result.error ||
        result.success === false
      ) {
        throw new Error(result.error || "Purchase failed.");
      }

      setTrainer((previous) =>
        previous
          ? {
              ...previous,
              coins: Number(result.coins),
            }
          : previous
      );

      setOwnedIds((previous) => [
        ...previous,
        selectedPokemon.id,
      ]);

      setSuccess(
        `${selectedPokemon.name} has been added to your collection!`
      );
    } catch (err) {
      console.error("Purchase error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to purchase Pokémon."
      );
    } finally {
      setBuyingId(null);
    }
  }

  if (loading) {
    return (
      <main className="game-page flex min-h-screen items-center justify-center">
        <p className="text-lg font-semibold text-yellow-400">
          Loading PokéMart...
        </p>
      </main>
    );
  }

  return (
    <main className="game-page min-h-screen px-5 py-8 md:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Back to Dashboard */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-[#182638] px-5 py-3 font-semibold text-yellow-400 transition hover:border-yellow-400 hover:bg-[#22354b]"
        >
          <span>←</span>
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[3px] text-yellow-400">
              Pokémon Marketplace
            </p>

            <h1 className="text-4xl font-extrabold text-white">
              PokéMart
            </h1>

            <p className="mt-2 text-gray-400">
              Discover, collect and strengthen your Pokémon team.
            </p>
          </div>

          {/* Coins */}
          <div className="min-w-[190px] rounded-xl border border-yellow-500/30 bg-[#182638] px-6 py-4">
            <p className="text-sm text-gray-400">
              Your Coin Balance
            </p>

            <p className="mt-1 text-2xl font-extrabold text-yellow-400">
              🪙 {trainer?.coins ?? 0}
            </p>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-green-300">
            {success}
          </div>
        )}

        {/* Filters */}
        <div className="mb-7 rounded-xl border border-white/10 bg-[#182638] p-5">
          <PokemonFilters
            search={search}
            setSearch={setSearch}
            selectedType={selectedType}
            setSelectedType={setSelectedType}
            selectedRarity={selectedRarity}
            setSelectedRarity={setSelectedRarity}
            sortBy={sortBy}
            setSortBy={setSortBy}
          />
        </div>

        {/* Catalogue heading */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Available Pokémon
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Choose your next battle companion.
            </p>
          </div>

          <span className="rounded-lg border border-yellow-500/20 bg-[#182638] px-4 py-2 text-sm font-semibold text-yellow-400">
            {filteredPokemon.length} Pokémon Found
          </span>
        </div>

        {/* Pokémon grid */}
        {filteredPokemon.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#182638] p-12 text-center">
            <h3 className="text-xl font-bold text-white">
              No Pokémon Found
            </h3>

            <p className="mt-2 text-gray-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPokemon.map((item) => (
              <ShopPokemonCard
                key={item.id}
                pokemon={item}
                coins={trainer?.coins ?? 0}
                onBuy={handleBuy}
                buying={buyingId === item.id}
                isOwned={ownedIds.includes(item.id)}
              />
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
