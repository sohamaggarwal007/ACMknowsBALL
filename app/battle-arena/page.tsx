"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Trainer {
  id: string;
  trainer_name: string;
}

export default function BattleArenaPage() {
  const router = useRouter();

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [activeCount, setActiveCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [joiningQueue, setJoiningQueue] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canEnterArena = activeCount >= 3;

  useEffect(() => {
    let cancelled = false;

    const fetchArenaData = async () => {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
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
        if (!cancelled) {
          setError("Trainer profile not found.");
          setLoading(false);
        }
        return;
      }

      const { data: activePokemon, error: activeError } =
        await supabase
          .from("trainer_pokemon")
          .select("id")
          .eq("trainer_id", trainerData.id)
          .eq("is_selected", true)
          .eq("is_released", false);

      if (activeError) {
        if (!cancelled) {
          setError("Unable to load your active Pokémon.");
          setLoading(false);
        }
        return;
      }

      if (!cancelled) {
        setTrainer(trainerData);
        setActiveCount(activePokemon?.length ?? 0);
        setLoading(false);
      }
    };

    fetchArenaData();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleJoinQueue = async () => {
    if (joiningQueue) return;

    setError("");
    setSuccess("");

    if (!trainer || activeCount < 3) {
      setError(
        "You need at least 3 active Pokémon to enter the Battle Arena."
      );
      return;
    }

    setJoiningQueue(true);

    try {
      // The queue API must independently verify the trainer's
      // active Pokémon count before creating a queue entry.
      const response = await fetch("/api/battle/queue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to join the Battle Arena."
        );
      }

      setSuccess(
        result.message || "You have entered the Battle Arena queue!"
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setJoiningQueue(false);
    }
  };

  if (loading) {
    return (
      <main className="game-page flex min-h-dvh items-center justify-center text-yellow-400">
        Loading Battle Arena...
      </main>
    );
  }

  return (
    <main className="game-page min-h-dvh px-4 py-10 text-white md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back to Dashboard */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 rounded-lg border border-[#33445c] px-5 py-2 text-sm text-gray-300 hover:bg-[#182638] transition"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-10 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-yellow-400">
            Pokémon Battle Zone
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Battle Arena
          </h1>

          <p className="mt-3 text-gray-400">
            Find another trainer and battle with your Pokémon team.
          </p>
        </div>

        <div className="mb-8 rounded-2xl border border-white/10 bg-[#182638] p-6">
          <h2 className="text-2xl font-bold">
            Welcome, {trainer?.trainer_name}
          </h2>

          <p className="mt-2 text-gray-400">
            You can carry up to 6 Pokémon. You will choose your
            battle team after finding an opponent.
          </p>

          <div className="mt-6 rounded-xl bg-[#101c2c] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-400">
                  Your Active Pokémon
                </p>

                <p className="mt-1 text-3xl font-bold text-yellow-400">
                  {activeCount}/6
                </p>
              </div>

              <div
                className={`rounded-full px-4 py-2 text-sm font-bold ${
                  canEnterArena
                    ? "bg-green-500/10 text-green-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {canEnterArena ? "Eligible" : "Not Eligible"}
              </div>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-700">
              <div
                className="h-full rounded-full bg-yellow-400 transition-all"
                style={{
                  width: `${Math.min((activeCount / 6) * 100, 100)}%`,
                }}
              />
            </div>

            {canEnterArena ? (
              <p className="mt-4 text-sm text-green-400">
                You are eligible! You can enter the Battle Arena.
              </p>
            ) : (
              <p className="mt-4 text-sm text-red-400">
                You need at least 3 active Pokémon to enter.
                Visit My Pokémon to select more.
              </p>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-green-300">
            {success}
          </div>
        )}

        <div className="rounded-2xl border border-yellow-400/20 bg-[#182638] p-8 text-center">
          <div className="mb-5 text-5xl">⚔️</div>

          <h2 className="text-2xl font-bold">
            Ready for Battle?
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-gray-400">
            You do not need to select your three battle Pokémon
            now. Once an opponent is found, you can choose any
            three from your active team.
          </p>

          <button
            type="button"
            disabled={!canEnterArena || joiningQueue}
            onClick={handleJoinQueue}
            className="mt-7 rounded-xl bg-yellow-400 px-8 py-4 font-bold text-[#17202e] transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:text-gray-300"
          >
            {joiningQueue
              ? "Entering Arena..."
              : canEnterArena
                ? "Enter Battle Arena"
                : "Not Enough Active Pokémon"}
          </button>
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => router.push("/my-pokemon")}
            className="rounded-xl border border-white/20 px-6 py-3 font-semibold text-gray-300 transition hover:border-yellow-400 hover:text-yellow-400"
          >
            Manage My Pokémon
          </button>
        </div>
      </div>
    </main>
  );
}
