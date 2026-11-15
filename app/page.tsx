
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

  const [registrationStatus, setRegistrationStatus] =
    useState<string | null>(null);

  const handleLoadingComplete = () => {
    const params = new URLSearchParams(window.location.search);

    const screen = params.get("screen");
    const status = params.get("status");

    if (screen === "new-trainer" && status) {
      setRegistrationStatus(status);
      setCurrentScreen("new-trainer");

      // Remove query parameters after reading them.
      window.history.replaceState({}, "", "/");
      return;
    }

    setCurrentScreen("trainer-entry");
  };

  return (
    <main className="min-h-dvh w-full bg-[#142e36]">

      {currentScreen === "loading" && (
        <Loading onComplete={handleLoadingComplete} />
      )}

      {currentScreen === "trainer-entry" && (
        <TrainerEntry
          onNewTrainer={() => {
            setRegistrationStatus(null);
            setCurrentScreen("new-trainer");
          }}
          onExistingTrainer={() =>
            setCurrentScreen("existing-trainer")
          }
        />
      )}

      {currentScreen === "new-trainer" && (
        <NewTrainer
          onBack={() => {
            setRegistrationStatus(null);
            setCurrentScreen("trainer-entry");
          }}
          status={registrationStatus}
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
