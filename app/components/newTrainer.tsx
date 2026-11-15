
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface NewTrainerProps {
  onBack: () => void;
  status?: string | null;
}

export default function NewTrainer({
  onBack,
  status,
}: NewTrainerProps) {
  const [trainerName, setTrainerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const statusMessages: Record<string, string> = {
    "already-registered":
      "You are already registered as a Trainer! Please choose Existing Trainer to continue your journey.",

    "name-taken":
      "This Trainer Name already exists. Please choose another name.",

    "registration-check-error":
      "We could not verify your existing trainer account. Please try again.",

    "registration-error":
      "Something went wrong while creating your trainer account. Please try again.",
  };

  const statusMessage = status
    ? statusMessages[status]
    : null;

  const handleRegistration = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const name = trainerName.trim();

    if (name.length < 3 || name.length > 20) {
      setError(
        "Trainer name must be between 3 and 20 characters."
      );
      return;
    }

    setLoading(true);
    setError("");

    const supabase = createClient();

    const { error: authError } =
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            `${window.location.origin}/api/auth/callback` +
            `?mode=new&trainerName=${encodeURIComponent(name)}`,
        },
      });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[#142e36] px-4">
      <div className="w-full max-w-xl">

        <button
          onClick={onBack}
          className="text-gray-300 mb-8 hover:text-yellow-400"
        >
          ← Back
        </button>

        <div className="bg-[#203f49] border border-[#42616b] rounded-2xl p-8 shadow-2xl">

          <div className="text-center mb-8">
            <div className="text-5xl mb-4">⚡</div>

            <h1 className="text-3xl font-extrabold text-yellow-400">
              Become a Trainer!
            </h1>

            <p className="text-gray-300 mt-3">
              Every great Pokémon journey starts somewhere.
            </p>
          </div>

          <form onSubmit={handleRegistration}>

            <label className="block text-white font-semibold mb-3">
              Choose Your Trainer Name
            </label>

            <input
              type="text"
              value={trainerName}
              onChange={(e) => {
                setTrainerName(e.target.value);
                setError("");
              }}
              placeholder="Example: Ash Ketchum"
              minLength={3}
              maxLength={20}
              required
              className="w-full rounded-xl bg-[#142e36] border border-[#42616b] px-4 py-4 text-white outline-none focus:border-yellow-400 placeholder:text-gray-500"
            />

            {statusMessage && (
              <p className="text-red-400 text-sm mt-3">
                {statusMessage}
              </p>
            )}

            {error && (
              <p className="text-red-400 text-sm mt-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || trainerName.trim().length < 3}
              className="w-full mt-6 py-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-lg transition-all disabled:opacity-50"
            >
              {loading ? "Connecting..." : "Continue with Google"}
            </button>

          </form>

          <p className="text-center text-gray-400 text-sm mt-6">
            Your Google account will be used to save your progress.
          </p>

        </div>
      </div>
    </main>
  );
}
