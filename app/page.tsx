
"use client";

import { useState } from "react";

import Loading from "./components/loading";
import TrainerEntry from "./components/trainerEntry";
import NewTrainer from "./components/newTrainer";
import ExistingTrainer from "./components/existingTrainer";

type GameScreen =
  | "loading"
  | "trainer-entry"
  | "new-trainer"
  | "existing-trainer"
  | "next-step";

export default function Home() {
  const [currentScreen, setCurrentScreen] =
    useState<GameScreen>("loading");

  const [trainerName, setTrainerName] = useState("");
  const [trainerId, setTrainerId] = useState("");

  return (
    <main className="min-h-dvh w-full bg-[#142e36]">

      {/* STEP 1: LOADING */}
      {currentScreen === "loading" && (
        <Loading
          onComplete={() => {
            setCurrentScreen("trainer-entry");
          }}
        />
      )}

      {/* STEP 2: TRAINER ENTRY */}
      {currentScreen === "trainer-entry" && (
        <TrainerEntry
          onNewTrainer={() => {
            setCurrentScreen("new-trainer");
          }}
          onExistingTrainer={() => {
            setCurrentScreen("existing-trainer");
          }}
        />
      )}

      {/* STEP 3A: NEW TRAINER */}
      {currentScreen === "new-trainer" && (
        <NewTrainer
          onContinue={(name) => {
            setTrainerName(name);
            setCurrentScreen("next-step");
          }}
          onBack={() => {
            setCurrentScreen("trainer-entry");
          }}
        />
      )}

      {/* STEP 3B: EXISTING TRAINER */}
      {currentScreen === "existing-trainer" && (
        <ExistingTrainer
          onContinue={(id) => {
            setTrainerId(id);
            setCurrentScreen("next-step");
          }}
          onBack={() => {
            setCurrentScreen("trainer-entry");
          }}
        />
      )}

      {/* TEMPORARY NEXT STEP */}
      {currentScreen === "next-step" && (
        <div className="min-h-dvh flex flex-col items-center justify-center px-4 text-center text-white">

          <h1 className="text-3xl font-bold text-yellow-400">
            {trainerName
              ? `Welcome, ${trainerName}!`
              : "Welcome Back, Trainer!"}
          </h1>

          {trainerName && (
            <p className="mt-4 text-gray-300">
              Your trainer registration details have been collected.
            </p>
          )}

          {trainerId && (
            <p className="mt-4 text-gray-300">
              Trainer ID entered: {trainerId}
            </p>
          )}

          <p className="mt-3 text-gray-400">
            Next: Trainer verification and Pokémon selection.
          </p>

          <button
            onClick={() => {
              setCurrentScreen("trainer-entry");
              setTrainerName("");
              setTrainerId("");
            }}
            className="mt-8 bg-yellow-400 text-black px-6 py-3 rounded-xl font-bold"
          >
            Back to Main Entry
          </button>

        </div>
      )}

    </main>
  );
}
