
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface Trainer {
  id: string;
  trainer_name: string;
  coins: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
}

export default function Dashboard() {
  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  useEffect(() => {
    const fetchTrainer = async () => {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("trainers")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Could not fetch trainer:", error.message);
      } else {
        setTrainer(data as Trainer);
      }

      setLoading(false);
    };

    fetchTrainer();
  }, []);

  if (loading) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-yellow-400 text-xl">
        Loading Trainer Profile...
      </main>
    );
  }

  if (!trainer) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[#142e36] text-white">
        Trainer profile could not be loaded.
      </main>
    );
  }

  const stats = [
    { label: "Wins", value: trainer.wins, icon: "🏆" },
    { label: "Draws", value: trainer.draws, icon: "🤝" },
    { label: "Losses", value: trainer.losses, icon: "⚔️" },
    { label: "Points", value: trainer.points, icon: "⭐" },
  ];

  const gameModes = [
  {
    title: "Battle Arena",
    description: "Challenge other Pokémon Trainers.",
    icon: "⚔️",
    href: "/battle-arena",
  },
  {
    title: "Boss Battle",
    description: "Defeat powerful Boss Pokémon.",
    icon: "👑",
    href: "/boss-battle",
  },
  {
    title: "My Pokémon",
    description: "View and manage your Pokémon collection.",
    icon: "🐉",
    href: "/my-pokemon",
  },
  {
    title: "PokéMart",
    description: "Purchase Pokémon and items using your coins.",
    icon: "🛒",
    href: "/pokemart",
  },
  {
    title: "Pokémon Center",
    description: "Heal your injured Pokémon.",
    icon: "🧪",
    href: "/pokemon-center",
  },
  {
    title: "Leaderboard",
    description: "See where you stand against other trainers.",
    icon: "🏆",
    href: "/leaderboard",
  },
];

  return (
    <main className="min-h-dvh bg-[#142e36] px-4 py-10 text-white">
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}
<div className="flex flex-wrap justify-between items-center gap-4 mb-10">

  <div>
    <h1 className="text-3xl md:text-4xl font-extrabold text-yellow-400">
      Pokémon Battle Arena
    </h1>

    <p className="text-gray-300 mt-2">
      Welcome back, {trainer.trainer_name}!
    </p>
  </div>

  <div className="flex items-center gap-4">

    {/* POKÉ COINS */}
    <div className="bg-[#203f49] border border-yellow-400 rounded-xl px-5 py-3">
      <p className="text-sm text-gray-300">Poké Coins</p>

      <p className="text-2xl font-bold text-yellow-400">
        🪙 {trainer.coins}
      </p>
    </div>

    {/* EXIT BUTTON */}
    <button
      onClick={() => router.push("/")}
      className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-3 rounded-xl transition-all"
    >
      ← Exit
    </button>

  </div>

</div>

        {/* TRAINER STATISTICS */}
        <h2 className="text-2xl font-bold mb-5">
          Trainer Statistics
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">

          {stats.map((stat) => (
            <div
              key={stat.label}
              className="bg-[#203f49] border border-[#42616b] rounded-xl p-5"
            >
              <p className="text-gray-300 text-sm">{stat.label}</p>

              <p className="text-3xl font-bold mt-2">
                {stat.icon} {stat.value}
              </p>
            </div>
          ))}

        </div>

        {/* GAME MODES */}
        <h2 className="text-2xl font-bold mb-5">
          Choose Your Adventure
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

          {gameModes.map((item) => (
            <button
              key={item.title}
              onClick={() => router.push(item.href)}
              className="text-left bg-[#203f49] border border-[#42616b] rounded-2xl p-6 hover:border-yellow-400 hover:bg-[#294d59] transition-all"
            >
              <span className="text-4xl">{item.icon}</span>

              <h3 className="text-xl font-bold text-yellow-400 mt-4">
                {item.title}
              </h3>

              <p className="text-gray-300 text-sm mt-2">
                {item.description}
              </p>
            </button>
          ))}

        </div>

      </div>
    </main>
  );
}
