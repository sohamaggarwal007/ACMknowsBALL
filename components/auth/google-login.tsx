"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface GoogleLoginProps {
  redirectTo?: string;
  className?: string;
}

export default function GoogleLogin({
  redirectTo = "/dashboard",
  className = "",
}: GoogleLoginProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginHandler = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const supabase = createClient();

      const rawOrigin = typeof window !== "undefined" ? window.location.origin : "";
      const safeOrigin = rawOrigin.replace("0.0.0.0", "localhost");
      const callbackUrl = `${safeOrigin}/api/auth/callback?next=${encodeURIComponent(
        redirectTo
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to initiate login");
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={loginHandler}
        disabled={loading}
        className={`
          group relative inline-flex items-center justify-center gap-3
          select-none rounded-2xl border-[3.5px] border-[#1e293b]
          bg-white px-7 py-3.5 text-lg font-black tracking-wider text-[#1e293b] uppercase
          shadow-[0_6px_0_#0f172a,0_9px_0_rgba(0,0,0,0.35)]
          transition-all duration-100
          ${
            loading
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
          {loading ? "Connecting..." : "Continue with Google"}
        </span>

        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-2.5 rounded-b-xl bg-[#cbd5e1]" />
      </button>

      {errorMsg && (
        <p className="text-xs font-bold text-red-400 drop-shadow-[1px_1px_0_#000]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
