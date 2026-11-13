"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import PixelButton from "./pixel-button";
import Leaderboard from "./leaderboard";

export default function LandingScreen() {
  const [inputName, setInputName] = useState("");
  const [trainerName, setTrainerName] = useState("");
  const [isStarted, setIsStarted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setBalance(null); return; }
    supabase
      .from("players")
      .select("balance")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => setBalance(data?.balance ?? 0));
  }, [session]);

  useEffect(() => {
    if (session && localStorage.getItem("trainer_name")) {
      setTrainerName(localStorage.getItem("trainer_name")!);
      setIsStarted(true);
    }
  }, [session]);

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  };

  const handleStart = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!session) return;
    const name = inputName.trim() || session.user.user_metadata?.full_name || "TRAINER";
    setTrainerName(name);
    localStorage.setItem("trainer_name", name);
    setIsStarted(true);
  };

  const displayName = trainerName || session?.user?.user_metadata?.full_name || "TRAINER";

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated]">

      {!isStarted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2 shadow-[0_8px_0_#2b1203,0_16px_24px_rgba(0,0,0,0.6)]">
            <div className="rounded-xl border-2 border-[#8b4513] bg-gradient-to-b from-[#8f4e20] to-[#6a3411] p-6 text-center">
              <h1 className="text-xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08]">
                Enter Trainer Name
              </h1>
              <form onSubmit={handleStart} className="mt-5 space-y-4">
                <input
                  type="text"
                  maxLength={15}
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  placeholder="Trainer Name"
                  autoFocus
                  className="w-full rounded-xl border-2 border-[#3e1d08] bg-[#fef3c7] px-4 py-2.5 text-center text-lg font-black tracking-wider text-[#3e1d08] placeholder:text-[#92400e]/60 focus:border-[#f59e0b] focus:outline-none"
                />
                <div className="flex flex-col gap-2.5 pt-1">
                  <PixelButton variant="blue" size="md" className="w-full" type="button" onClick={handleLogin}>
                    {session ? "Logged In" : "Login with Google"}
                  </PixelButton>
                  <PixelButton
                    variant={session ? "green" : "locked"}
                    size="md"
                    className="w-full"
                    type="submit"
                    disabled={!session}
                  >
                    Start Adventure
                  </PixelButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className={`transition-all duration-300 ${!isStarted ? "blur-sm pointer-events-none" : ""}`}>

        <header className="fixed top-3 left-4 right-4 z-30 flex items-start justify-between pointer-events-none">

          <div className="pointer-events-auto rounded-2xl border-2 border-[#3e1d08] bg-[#6d3b14]/90 px-4 py-2 text-left shadow-[0_4px_0_#2b1203]">
            <span className="text-xs font-bold text-[#fef3c7] block">LV. 1</span>
            <span className="text-base font-black text-[#ffe272] block">{displayName}</span>
            <span className="text-xs font-bold text-[#fef3c7] block mt-1">
              BAL: <span className="text-[#ffe272]">
                {balance === null ? "---" : `$${balance.toLocaleString()}`}
              </span>
            </span>
          </div>

          <Link
            href="/health-center"
            className="pointer-events-auto absolute left-1/2 -translate-x-1/2"
          >
            <PixelButton variant="green" size="md">
              HEALTH CENTER
            </PixelButton>
          </Link>

        </header>

        <Leaderboard />

        <section className="absolute bottom-48 sm:bottom-52 left-0 right-0 flex items-end justify-center gap-6 sm:gap-12 md:gap-20 pointer-events-none">
          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#15803d] bg-[#22c55e] shadow-[0_6px_0_#14532d]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>

          <div className="flex flex-col items-center -translate-y-4">
            <div className="animate-float-delayed flex flex-col items-center">
              <div className="h-28 w-32 sm:h-36 sm:w-44 rounded-2xl border-2 border-dashed border-[#fef3c7]/50 bg-black/15" />
              <div className="-mt-4 h-8 w-36 sm:w-48 rounded-[50%] border-2 border-[#be123c] bg-[#f43f5e] shadow-[0_7px_0_#881337]" />
            </div>
            <div className="animate-shadow-scale mt-3 h-3.5 w-32 sm:w-44 rounded-[50%] bg-black/45 blur-[1px]" />
          </div>

          <div className="flex flex-col items-center">
            <div className="animate-float flex flex-col items-center">
              <div className="h-24 w-28 sm:h-32 sm:w-36 rounded-2xl border-2 border-dashed border-[#fef3c7]/40 bg-black/10" />
              <div className="-mt-3 h-7 w-32 sm:w-40 rounded-[50%] border-2 border-[#0369a1] bg-[#0ea5e9] shadow-[0_6px_0_#075985]" />
            </div>
            <div className="animate-shadow-scale mt-2 h-3 w-28 sm:w-36 rounded-[50%] bg-black/40 blur-[1px]" />
          </div>
        </section>

        <footer className="fixed bottom-4 left-0 right-0 z-30 flex items-center justify-between px-6 sm:px-12 md:px-16">
          <PixelButton variant="yellow" size="lg">SHOP</PixelButton>
          <PixelButton variant="magenta" size="xl">PLAY</PixelButton>
          <PixelButton variant="locked" size="lg" disabled>BOSS</PixelButton>
        </footer>
      </div>
    </main>
  );
}
