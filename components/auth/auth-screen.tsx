"use client";

import React, { useState, useEffect, useMemo, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLogout } from "@/lib/hooks/use-logout";
import type { Session } from "@supabase/supabase-js";
import PixelButton from "@/components/ui/pixel-button";

export default function AuthScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const { logout } = useLogout();

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const authError = searchParams.get("error") === "auth";
  const errorMessage =
    customError ||
    (authError ? "Authentication failed. Please try signing in again." : null);

  useEffect(() => {
    let isCancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (!isCancelled) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => {
      if (!isCancelled) {
        setSession(s);
        setLoading(false);
      }
    });

    return () => {
      isCancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleGoogleLogin = async () => {
    try {
      setOauthLoading(true);
      setCustomError(null);
      const rawOrigin = typeof window !== "undefined" ? window.location.origin : "";
      const safeOrigin = rawOrigin.replace("0.0.0.0", "localhost");
      const callbackUrl = `${safeOrigin}/api/auth/callback?next=/dashboard`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (error) {
        setCustomError(error.message);
        setOauthLoading(false);
      }
    } catch (err: unknown) {
      setCustomError(err instanceof Error ? err.message : "Failed to initiate login");
      setOauthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setSession(null);
  };

  const handleEnterDashboard = () => {
    startTransition(() => {
      router.push("/dashboard");
    });
  };

  const displayName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.email?.split("@")[0] ||
    "TRAINER";

  return (
    <main className="relative min-h-screen w-full select-none overflow-hidden bg-[url('/landing_page_background.png')] bg-cover bg-center bg-no-repeat [image-rendering:pixelated] flex flex-col items-center justify-center p-4">
      {/* Background Dark Overlay */}
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[1.5px]" />

      {/* Decorative floating Pokéballs in background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-12 -left-12 h-44 w-44 rounded-full opacity-20 blur-sm"
          style={{
            backgroundImage:
              "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
          }}
        />
        <div
          className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full opacity-20 blur-sm"
          style={{
            backgroundImage:
              "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex flex-col items-center max-w-lg w-full">
        {/* Top Header Ribbon */}
        <div className="relative z-20 -mb-4">
          <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-6 py-1.5 shadow-[0_4px_0_#991b1b]">
            <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#7f1d1d]">
              ACM THAPAR PRESENTS
            </span>
          </div>
        </div>

        {/* Title Hero Container */}
        <div className="w-full text-center pt-6 pb-4">
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-wider uppercase text-[#ffe272] drop-shadow-[0_4px_0_#3e1d08] [text-shadow:3px_3px_0_#3e1d08,6px_6px_0_#1a0c03]">
            Project Mewtoo
          </h1>
          <p className="mt-2 text-sm sm:text-base font-bold tracking-wide text-[#fef3c7] drop-shadow-[1px_1px_0_#3e1d08]">
            ACM Knows Ball • The Pokémon Battle & Trivia Arena
          </p>
        </div>

        {/* Auth Card */}
        <div className="w-full rounded-2xl border-4 border-[#3e1d08] bg-[#6d3b14] p-2.5 shadow-[0_8px_0_#2b1203,0_16px_28px_rgba(0,0,0,0.6)] mt-2">
          <div className="rounded-xl border-2 border-[#8b4513] bg-linear-to-b from-[#8f4e20] to-[#6a3411] p-6 sm:p-8 text-center">
            {/* Pokeball decorative icon */}
            <div className="mx-auto mb-4 flex items-center justify-center">
              <div
                className="h-10 w-10 rounded-full border-2 border-[#18242b] shadow-[0_3px_0_#000] animate-bounce"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                  animationDuration: "2s",
                }}
              />
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[1px_1px_0_#3e1d08]">
              {session ? "Trainer Logged In" : "Trainer Sign In"}
            </h2>

            <p className="mt-2 text-xs sm:text-sm text-[#fffde8]/90">
              {session
                ? `Ready for battle, ${displayName}? Enter the arena dashboard to continue.`
                : "Sign in with your Google account to access your Pokémon team and compete on the leaderboard."}
            </p>

            {/* Error Message */}
            {errorMessage && (
              <div className="mt-4 rounded-xl border-2 border-[#991b1b] bg-[#ef4444]/90 p-2.5 text-xs font-black text-white shadow-[0_3px_0_#7f1d1d]">
                {errorMessage}
              </div>
            )}

            {/* Auth Action Buttons */}
            <div className="mt-6 flex flex-col items-center gap-3">
              {loading ? (
                <div className="py-4 text-sm font-bold text-[#ffe272] animate-pulse">
                  Checking trainer status...
                </div>
              ) : session ? (
                /* Authenticated state */
                <div className="w-full space-y-3">
                  <div className="rounded-xl border-2 border-[#3e1d08] bg-[#fef3c7] p-3 text-center shadow-[0_3px_0_#3e1d08]">
                    <span className="text-xs font-bold text-[#92400e] block">
                      SIGNED IN AS
                    </span>
                    <span className="text-base font-black text-[#3e1d08] truncate block">
                      {displayName}
                    </span>
                  </div>

                  <PixelButton
                    variant="green"
                    size="lg"
                    className="w-full"
                    type="button"
                    onClick={handleEnterDashboard}
                  >
                    ENTER DASHBOARD
                  </PixelButton>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="cursor-pointer text-xs font-bold text-[#fef3c7]/80 hover:text-white underline"
                  >
                    Sign Out / Switch Account
                  </button>
                </div>
              ) : (
                /* OAuth login button */
                <div className="w-full flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={oauthLoading}
                    className={`
                      group relative inline-flex w-full select-none items-center justify-center gap-3
                      rounded-2xl border-[3.5px] border-[#1e293b] bg-white px-6 py-3.5
                      font-black tracking-wider text-base sm:text-lg text-[#1e293b] uppercase
                      shadow-[0_6px_0_#0f172a,0_9px_0_rgba(0,0,0,0.35)]
                      transition-all duration-100
                      ${oauthLoading
                        ? "cursor-wait opacity-75"
                        : "cursor-pointer hover:bg-[#f8fafc] hover:brightness-105 active:translate-y-1.5 active:shadow-[0_1px_0_#0f172a]"
                      }
                    `}
                  >
                    <div className="pointer-events-none absolute left-2 right-2 top-1 h-2 rounded-t-xl bg-white/80 opacity-70" />

                    <svg
                      className="relative z-10 h-6 w-6 shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        fill="#EA4335"
                      />
                    </svg>

                    <span className="relative z-10 drop-shadow-[0_1px_0_rgba(0,0,0,0.1)]">
                      {oauthLoading ? "Connecting..." : "Continue with Google"}
                    </span>

                    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-2.5 rounded-b-xl bg-[#cbd5e1]" />
                  </button>

                  <span className="text-[11px] text-[#fef3c7]/60 tracking-wider">
                    SECURE OAUTH VIA GOOGLE
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer info badge */}
        <div className="mt-6 flex items-center gap-3 text-xs font-bold text-[#fef3c7]/80">
          <span>ACM Knows Ball</span>
          <span>•</span>
          <span>Thapar University</span>
        </div>
      </div>
    </main>
  );
}
