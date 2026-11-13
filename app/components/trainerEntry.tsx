
"use client";

interface TrainerEntryProps {
  onNewTrainer: () => void;
  onExistingTrainer: () => void;
}

export default function TrainerEntry({
  onNewTrainer,
  onExistingTrainer,
}: TrainerEntryProps) {
  return (
    <main className="min-h-dvh w-full flex items-center justify-center bg-[#142e36] px-4">

      <div className="w-full max-w-xl text-center">

        {/* GAME TITLE */}
        <h1 className="text-5xl md:text-6xl font-extrabold text-yellow-400 mb-4">
          Project Mewtoo
        </h1>

        <p className="text-gray-300 text-lg mb-12">
          Welcome, aspiring Pokémon Trainer!
        </p>

        {/* ENTRY CARD */}
        <div className="bg-[#203f49] rounded-2xl p-8 shadow-2xl border border-[#42616b]">

          <h2 className="text-2xl font-bold text-white mb-3">
            Begin Your Adventure
          </h2>

          <p className="text-gray-300 mb-8">
            Are you a new trainer or returning to your journey?
          </p>

          {/* NEW TRAINER */}
          <button
            onClick={onNewTrainer}
            className="
              w-full bg-yellow-400 hover:bg-yellow-300
              text-gray-900 font-bold py-4 px-6 rounded-xl
              transition-all duration-200 hover:scale-[1.02]
              mb-4
            "
          >
            <span className="block text-lg">
              New Trainer
            </span>

            <span className="block text-sm font-normal">
              Start a new Pokémon adventure
            </span>
          </button>

          {/* EXISTING TRAINER */}
          <button
            onClick={onExistingTrainer}
            className="
              w-full bg-[#315b68] hover:bg-[#3d6e7c]
              text-white font-bold py-4 px-6 rounded-xl
              transition-all duration-200 hover:scale-[1.02]
            "
          >
            <span className="block text-lg">
              Existing Trainer
            </span>

            <span className="block text-sm font-normal">
              Continue your previous adventure
            </span>
          </button>

        </div>

        <p className="text-gray-500 text-sm mt-8">
          Your Pokémon adventure begins here!
        </p>

      </div>

    </main>
  );
}
