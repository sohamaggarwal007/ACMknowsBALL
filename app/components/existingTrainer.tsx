
"use client";

import { useState } from "react";

interface ExistingTrainerProps {
  onContinue: (trainerId: string) => void;
  onBack: () => void;
}

export default function ExistingTrainer({
  onContinue,
  onBack,
}: ExistingTrainerProps) {
  const [trainerId, setTrainerId] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const id = trainerId.trim();

    if (!id) return;

    onContinue(id);
  };

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[#142e36] px-4">

      <div className="w-full max-w-xl">

        <button
          onClick={onBack}
          className="text-gray-300 hover:text-yellow-400 mb-8"
        >
          ← Back
        </button>

        <div className="bg-[#203f49] border border-[#42616b] rounded-2xl p-8 shadow-2xl">

          <div className="text-center mb-8">

            <div className="text-5xl mb-4">🎮</div>

            <h1 className="text-3xl font-extrabold text-yellow-400">
              Welcome Back, Trainer!
            </h1>

            <p className="text-gray-300 mt-3">
              Your Pokémon adventure is waiting for you.
            </p>

          </div>

          <form onSubmit={handleSubmit}>

            <label className="block text-white font-semibold mb-3">
              Enter Your Trainer ID
            </label>

            <input
              type="text"
              value={trainerId}
              onChange={(e) => setTrainerId(e.target.value)}
              placeholder="Enter your Trainer ID"
              required
              className="
                w-full rounded-xl bg-[#142e36]
                border border-[#42616b]
                px-4 py-4 text-white
                outline-none
                focus:border-yellow-400
                placeholder:text-gray-500
              "
            />

            <button
              type="submit"
              disabled={!trainerId.trim()}
              className="
                w-full mt-6 py-4 rounded-xl
                bg-yellow-400 hover:bg-yellow-300
                text-gray-900 font-bold text-lg
                transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              Continue Adventure →
            </button>

          </form>

          <p className="text-center text-gray-400 text-sm mt-6">
            Enter the Trainer ID provided when you registered.
          </p>

        </div>

      </div>

    </main>
  );
}
