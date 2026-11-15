
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Trainer {
  id: string;
  trainer_name: string;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  rank: number;
}

interface LeaderboardResponse {
  leaderboard: Trainer[];
  currentTrainerId: string | null;
  currentRank: number | null;
}

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<Trainer[]>([]);
  const [currentTrainerId, setCurrentTrainerId] = useState<string | null>(
    null
  );
  const [currentRank, setCurrentRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  
const loadLeaderboard = useCallback(async () => {
  try {
    const response = await fetch("/api/leaderboard", {
      method: "GET",
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Unable to load leaderboard.");
    }

    const data = result as LeaderboardResponse;

    setError("");
    setLeaderboard(data.leaderboard || []);
    setCurrentTrainerId(data.currentTrainerId);
    setCurrentRank(data.currentRank);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
  } finally {
    setLoading(false);
  }
}, []);


  useEffect(() => {
  Promise.resolve().then(() => {
    void loadLeaderboard();
  });
}, [loadLeaderboard]);

  const topThree = leaderboard.slice(0, 3);

  const podiumStyles = [
    {
      position: "🥇",
      label: "1st Place",
      border: "border-yellow-400",
      background: "bg-yellow-400/10",
      text: "text-yellow-400",
    },
    {
      position: "🥈",
      label: "2nd Place",
      border: "border-gray-400",
      background: "bg-gray-400/10",
      text: "text-gray-300",
    },
    {
      position: "🥉",
      label: "3rd Place",
      border: "border-orange-500",
      background: "bg-orange-500/10",
      text: "text-orange-400",
    },
  ];

  return (
    <main className="min-h-screen bg-[#0b1422] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              🏆 Trainer Leaderboard
            </h1>

            <p className="mt-2 text-gray-400">
              Compete, earn points and become the ultimate Pokémon Trainer.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-white/10 bg-[#182638] px-5 py-3 font-semibold text-white transition hover:border-yellow-400 hover:text-yellow-400"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {/* Player Rank */}
        {!loading && !error && (
          <div className="mb-8 rounded-2xl border border-yellow-400/30 bg-[#182638] p-6">
            <p className="text-sm font-medium text-gray-400">
              Your Current Ranking
            </p>

            {currentRank !== null ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-extrabold text-yellow-400">
                    #{currentRank}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Out of {leaderboard.length} trainers
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold">
                    {leaderboard.find(
                      (trainer) => trainer.id === currentTrainerId
                    )?.points ?? 0}
                  </p>
                  <p className="text-sm text-gray-400">Your Points</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-gray-300">
                Your trainer profile is not present in the leaderboard.
              </p>
            )}
          </div>
        )}

        {/* Top Three */}
        {!loading && !error && topThree.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-5 text-2xl font-bold">
              Top Pokémon Trainers
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {topThree.map((trainer, index) => {
                const style = podiumStyles[index];
                const isCurrentTrainer =
                  trainer.id === currentTrainerId;

                return (
                  <div
                    key={trainer.id}
                    className={`rounded-2xl border ${style.border} ${style.background} p-6 ${
                      isCurrentTrainer
                        ? "ring-2 ring-yellow-400/40"
                        : ""
                    }`}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-4xl">
                        {style.position}
                      </span>

                      <span
                        className={`text-sm font-bold ${style.text}`}
                      >
                        {style.label}
                      </span>
                    </div>

                    <h3 className="truncate text-xl font-bold">
                      {trainer.trainer_name}
                    </h3>

                    {isCurrentTrainer && (
                      <p className="mt-1 text-xs font-semibold text-yellow-400">
                        YOU
                      </p>
                    )}

                    <p className="mt-4 text-3xl font-extrabold text-yellow-400">
                      {trainer.points}
                    </p>

                    <p className="text-sm text-gray-400">
                      Points
                    </p>

                    <div className="mt-4 flex justify-between border-t border-white/10 pt-3 text-sm">
                      <span className="text-gray-400">Wins</span>
                      <span className="font-bold">{trainer.wins}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Points Rules */}

        <div className="mt-6 rounded-2xl border border-white/10 bg-[#182638] p-5">
          <h3 className="mb-3 font-bold text-white">
            How to Earn Points | Battle Arena
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-green-500/10 p-4">
              <p className="font-bold text-green-400">Victory</p>
              <p className="mt-1 text-2xl font-extrabold">+3 Points</p>
            </div>

            <div className="rounded-xl bg-yellow-400/10 p-4">
              <p className="font-bold text-yellow-400">Draw</p>
              <p className="mt-1 text-2xl font-extrabold">+1 Point</p>
            </div>

            <div className="rounded-xl bg-red-500/10 p-4">
              <p className="font-bold text-red-400">Defeat</p>
              <p className="mt-1 text-2xl font-extrabold">+0 Points</p>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-[#182638] p-5">
          <h3 className="mb-3 font-bold text-white">
            How to Earn Points | Boss Battle
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-green-500/10 p-4">
              <p className="font-bold text-green-400">Victory</p>
              <p className="mt-1 text-2xl font-extrabold">+5 Points</p>
            </div>

            <div className="rounded-xl bg-yellow-400/10 p-4">
              <p className="font-bold text-yellow-400">Draw</p>
              <p className="mt-1 text-2xl font-extrabold">+1 Point</p>
            </div>

            <div className="rounded-xl bg-red-500/10 p-4">
              <p className="font-bold text-red-400">Defeat</p>
              <p className="mt-1 text-2xl font-extrabold">+0 Points</p>
            </div>
          </div>
        </div>

        {/* Full Leaderboard */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#182638] p-5">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#182638]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <div>
              <h2 className="text-xl font-bold">
                All Trainers
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Rankings based on points earned.
              </p>
            </div>

            <button
              onClick={() => void loadLeaderboard()}
              disabled={loading}
              className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-[#17202e] transition hover:bg-yellow-300 disabled:opacity-50"
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-400">
              Loading trainer rankings...
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-400">{error}</p>
              <button
                onClick={() => void loadLeaderboard()}
                className="mt-4 rounded-lg bg-yellow-400 px-5 py-2 font-bold text-[#17202e]"
              >
                Try Again
              </button>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              No trainers found yet. Start battling to appear here!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[#101c2c] text-sm text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Rank</th>
                    <th className="px-5 py-4">Trainer</th>
                    <th className="px-5 py-4 text-center">Points</th>
                    <th className="px-5 py-4 text-center">Wins</th>
                    <th className="px-5 py-4 text-center">Draws</th>
                    <th className="px-5 py-4 text-center">Losses</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {leaderboard.map((trainer) => {
                    const isCurrentTrainer =
                      trainer.id === currentTrainerId;

                    return (
                      <tr
                        key={trainer.id}
                        className={`transition hover:bg-white/5 ${
                          isCurrentTrainer
                            ? "bg-yellow-400/10"
                            : ""
                        }`}
                      >
                        <td className="px-5 py-4 font-bold">
                          {trainer.rank <= 3
                            ? ["🥇", "🥈", "🥉"][trainer.rank - 1]
                            : `#${trainer.rank}`}
                        </td>

                        <td className="px-5 py-4">
                          <div className="font-semibold">
                            {trainer.trainer_name}
                          </div>

                          {isCurrentTrainer && (
                            <span className="text-xs font-bold text-yellow-400">
                              YOU
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-center font-extrabold text-yellow-400">
                          {trainer.points}
                        </td>

                        <td className="px-5 py-4 text-center text-green-400">
                          {trainer.wins}
                        </td>

                        <td className="px-5 py-4 text-center text-gray-300">
                          {trainer.draws}
                        </td>

                        <td className="px-5 py-4 text-center text-red-400">
                          {trainer.losses}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        </div>

      </div>
    </main>
  );
}
