"use client";

import React from "react";

interface BattleHeaderProps {
  roundNum: number;
  coinBet: number;
  timeLeft: number;
  isResolvingTurn: boolean;
  isForcedSwitch?: boolean;
  oppNeedsForcedSwitch?: boolean;
  oppDisconnected?: boolean;
  disconnectTimeLeft?: number;
  myReady: boolean;
  onForfeit: () => void;
  onClaimWin?: () => void;
}

export function BattleHeader({
  roundNum,
  coinBet,
  timeLeft,
  isResolvingTurn,
  isForcedSwitch = false,
  oppNeedsForcedSwitch = false,
  oppDisconnected = false,
  disconnectTimeLeft = 60,
  myReady,
  onForfeit,
  onClaimWin,
}: BattleHeaderProps) {
  return (
    <header className="z-20 w-full flex items-center justify-between p-3 sm:p-5 select-none">
      <button
        type="button"
        onClick={onForfeit}
        className="cursor-pointer px-4 py-1.5 bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-black uppercase border-[3px] border-black shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
      >
        &larr; FORFEIT
      </button>

      {/* Center Round & Countdown Timer */}
      <div className="flex items-center gap-2 sm:gap-3 bg-black/85 border-[3px] border-[#ffe272] px-3.5 py-1.5 shadow-[3px_3px_0_#000]">
        <span className="text-xs font-black text-[#ffe272] uppercase tracking-wider">
          ROUND {roundNum} • BET: {coinBet} COINS
        </span>
        <span className="text-gray-500 font-bold">|</span>
        {oppDisconnected ? (
          disconnectTimeLeft <= 0 ? (
            <button
              type="button"
              onClick={onClaimWin}
              className="cursor-pointer px-2 py-0.5 bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-black uppercase tracking-wider rounded border border-white animate-bounce shadow-[0_0_8px_#ef4444]"
            >
              CLAIM WIN NOW!
            </button>
          ) : (
            <span className="text-xs font-black font-mono tracking-wider text-[#ef4444] animate-pulse">
              CLAIM WIN: {disconnectTimeLeft}s
            </span>
          )
        ) : (
          <span
            className={`text-xs font-black font-mono tracking-wider ${
              timeLeft <= 5 ? "text-[#ef4444] animate-pulse" : "text-[#4ade80]"
            }`}
          >
            {timeLeft}s
          </span>
        )}
      </div>

      <div className="bg-black/80 border-[3px] border-black px-3 py-1.5 shadow-[3px_3px_0_#000]">
        <span
          className={`text-xs font-black uppercase ${
            oppDisconnected
              ? "text-[#ef4444] animate-pulse"
              : isForcedSwitch
              ? "text-[#ef4444] animate-pulse"
              : oppNeedsForcedSwitch
              ? "text-[#fcd34d] animate-pulse"
              : isResolvingTurn
              ? "text-[#38bdf8] animate-pulse"
              : myReady
              ? "text-[#4ade80]"
              : "text-[#fcd34d] animate-pulse"
          }`}
        >
          {oppDisconnected
            ? `OPPONENT DISCONNECTED (WAITING ${disconnectTimeLeft}s)`
            : isForcedSwitch
            ? "SELECT REPLACEMENT"
            : oppNeedsForcedSwitch
            ? "ENEMY FAINTED! OPPONENT CHOOSING REPLACEMENT..."
            : isResolvingTurn
            ? "RESOLVING ROUND..."
            : myReady
            ? "LOCKED IN"
            : "SELECT ATTACK OR SWITCH"}
        </span>
      </div>
    </header>
  );
}
