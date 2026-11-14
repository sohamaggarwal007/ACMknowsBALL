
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
  | "existing-trainer";

export default function Home() {
  const [currentScreen, setCurrentScreen] =
    useState<GameScreen>("loading");

  return (
    <main className="min-h-dvh w-full bg-[#142e36]">

      {currentScreen === "loading" && (
        <Loading
          onComplete={() =>
            setCurrentScreen("trainer-entry")
          }
        />
      )}

      {currentScreen === "trainer-entry" && (
        <TrainerEntry
          onNewTrainer={() =>
            setCurrentScreen("new-trainer")
          }
          onExistingTrainer={() =>
            setCurrentScreen("existing-trainer")
          }
        />
      )}

      {currentScreen === "new-trainer" && (
        <NewTrainer
          onBack={() =>
            setCurrentScreen("trainer-entry")
          }
        />
      )}

      {currentScreen === "existing-trainer" && (
        <ExistingTrainer
          onBack={() =>
            setCurrentScreen("trainer-entry")
          }
        />
      )}

    </main>
  );
}
