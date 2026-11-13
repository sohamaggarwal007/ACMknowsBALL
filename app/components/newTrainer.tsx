
"use client";

import { useState } from "react";

interface NewTrainerProps {
  onContinue: (name: string) => void;
  onBack: () => void;
}

export default function NewTrainer({
  onContinue,
  onBack,
}: NewTrainerProps) {
  const [trainerName, setTrainerName] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const name = trainerName.trim();

    if (!name) return;

    onContinue(name);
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

            <div className="text-5xl mb-4">⚡</div>

            <h1 className="text-3xl font-extrabold text-yellow-400">
              New Trainer
            </h1>

            <p className="text-gray-300 mt-3">
              Every great Pokémon journey starts somewhere!
            </p>

          </div>

          <form onSubmit={handleSubmit}>

            <label className="block text-white font-semibold mb-3">
              Enter Your Trainer Name
            </label>

            <input
              type="text"
              value={trainerName}
              onChange={(e) => setTrainerName(e.target.value)}
              placeholder="Example: Ash Ketchum"
              maxLength={20}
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
              disabled={!trainerName.trim()}
              className="
                w-full mt-6 py-4 rounded-xl
                bg-yellow-400 hover:bg-yellow-300
                text-gray-900 font-bold text-lg
                transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              Create My Trainer Profile →
            </button>

          </form>

          <p className="text-center text-gray-400 text-sm mt-6">
            Your adventure is about to begin!
          </p>

        </div>

      </div>

    </main>
  );
}
