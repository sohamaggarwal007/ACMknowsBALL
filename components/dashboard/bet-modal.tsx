"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PixelButton from "@/components/ui/pixel-button";
import { getSocket, connectSocket, disconnectSocket } from "@/lib/socket";
import { createClient } from "@/lib/supabase/client";
import type { UserPokemonRecord } from "@/lib/services/pokemon.service";

interface BetModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerCoins: number;
  userId: string;
  gameTag: string;
  activePokemon?: UserPokemonRecord;
  team?: UserPokemonRecord[];
  activeBattle?: {
    active: boolean;
    roomId?: string;
    betAmount?: number;
    opponentName?: string;
  } | null;
}

const BET_AMOUNTS = [200, 500, 1000] as const;
type BetAmount = (typeof BET_AMOUNTS)[number];

export default function BetModal({
  isOpen,
  onClose,
  playerCoins,
  userId,
  gameTag,
  activePokemon,
  team,
  activeBattle,
}: BetModalProps) {
  const router = useRouter();
  const [selectedBet, setSelectedBet] = useState<BetAmount>(200);
  const [isSearching, setIsSearching] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [matchFoundData, setMatchFoundData] = useState<{
    roomId: string;
    betAmount: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsSearching(false);
      setErrorMessage(null);
      setMatchFoundData(null);
      disconnectSocket();
      return;
    }

    // Connect socket strictly when opening BetModal
    const socket = connectSocket();
    if (!socket) return;

    function handleQueueStatus(data: { status: string; message?: string; roomId?: string }) {
      if (data.status === "QUEUED") {
        setIsSearching(true);
        setStatusMessage(data.message || "Searching for an opponent...");
        setErrorMessage(null);
      } else if (data.status === "ALREADY_QUEUED") {
        setIsSearching(true);
        setStatusMessage("Already in queue! Waiting for opponent...");
      } else if (data.status === "ACTIVE_BATTLE_EXISTS") {
        setIsSearching(false);
        setErrorMessage(data.message || "Active match in progress! Rejoining...");
        if (data.roomId) {
          setTimeout(() => {
            onClose();
            router.push(`/battle/${data.roomId}`);
          }, 1200);
        }
      } else if (data.status === "IDLE") {
        setIsSearching(false);
        setStatusMessage("");
      }
    }

    function handleMatchFound(data: {
      roomId: string;
      betAmount: number;
      players: Array<{ userId: string; gameTag: string }>;
    }) {
      setIsSearching(false);
      setMatchFoundData({ roomId: data.roomId, betAmount: data.betAmount });
      setStatusMessage("Match Found! Entering Arena...");

      // Redirect after brief transition and ensure modal is closed
      setTimeout(() => {
        onClose();
        setIsSearching(false);
        setMatchFoundData(null);
        setStatusMessage("");
        router.push(`/battle/${data.roomId}`);
      }, 1200);
    }

    function handleQueueError(data: { message: string }) {
      setIsSearching(false);
      setErrorMessage(data.message || "Matchmaking error occurred.");
    }

    socket.on("queue_status", handleQueueStatus);
    socket.on("match_found", handleMatchFound);
    socket.on("queue_error", handleQueueError);

    return () => {
      socket.off("queue_status", handleQueueStatus);
      socket.off("match_found", handleMatchFound);
      socket.off("queue_error", handleQueueError);
      disconnectSocket();
    };
  }, [isOpen, router, onClose]);

  // Clean reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsSearching(false);
      setMatchFoundData(null);
      setStatusMessage("");
      setErrorMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartSearch = async () => {
    let effectiveUserId = userId;
    let effectiveGameTag = gameTag;

    // Safety fallback: ensure userId and gameTag are valid and non-empty
    if (!effectiveUserId || !effectiveGameTag || effectiveGameTag === "TRAINER") {
      try {
        const supabase = createClient();
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user?.id) {
          effectiveUserId = authData.user.id;
        }

        const res = await fetch("/api/user/me");
        if (res.ok) {
          const json = await res.json();
          const p = json.data?.player ?? json.player;
          if (p?.id) effectiveUserId = p.id;
          if (p?.game_tag) effectiveGameTag = p.game_tag;
        }
      } catch (err) {
        console.error("Matchmaking user check error:", err);
      }
    }

    if (activeBattle?.active && activeBattle.roomId) {
      try {
        const verifyRes = await fetch("/api/battle/active");
        if (verifyRes.ok) {
          const verifyJson = await verifyRes.json();
          const activeData = verifyJson?.data ?? verifyJson;
          if (activeData?.active && activeData?.roomId) {
            onClose();
            router.push(`/battle/${activeData.roomId}`);
            return;
          }
        }
      } catch {
        // Fallback: Proceed to matchmaking if server confirmed battle ended or check failed
      }
    }

    if (!effectiveUserId || !effectiveGameTag) {
      setErrorMessage("Unable to verify trainer profile. Please reload or sign in again.");
      return;
    }

    if (playerCoins < selectedBet) {
      setErrorMessage(`Insufficient coins! You need at least ${selectedBet} coins.`);
      return;
    }

    setErrorMessage(null);
    setIsSearching(true);
    setStatusMessage(`Entering ${selectedBet} coins queue...`);

    const socket = connectSocket();
    socket.emit("join_queue", {
      betAmount: selectedBet,
      userId: effectiveUserId,
      gameTag: effectiveGameTag,
      pokemon: activePokemon,
      team: Array.isArray(team) && team.length > 0 ? team : activePokemon ? [activePokemon] : [],
    });
  };

  const handleCancelSearch = () => {
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit("leave_queue", {
        betAmount: selectedBet,
        userId,
      });
    }
    disconnectSocket();
    setIsSearching(false);
    setStatusMessage("");
  };

  const handleCloseModal = () => {
    if (isSearching) {
      handleCancelSearch();
    } else {
      disconnectSocket();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-md rounded-3xl border-4 border-[#3e1d08] bg-[#6d3b14] p-3 shadow-[0_8px_0_#2b1203,0_20px_35px_rgba(0,0,0,0.8)]">
        {/* Ribbon Header Badge */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-fit">
          <div className="rounded-xl border-2 border-[#991b1b] bg-[#ef4444] px-6 py-1 shadow-[0_3px_0_#991b1b]">
            <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase drop-shadow-[1px_1px_0_#7f1d1d]">
              POKÉMON ARENA WAGER
            </span>
          </div>
        </div>

        {/* Modal Inner Container */}
        <div className="rounded-2xl border-2 border-[#8b4513] bg-linear-to-b from-[#8f4e20] to-[#6a3411] p-5 sm:p-6 text-center pt-7">
          {/* Header info */}
          <div className="mb-4">
            <h2 className="text-xl sm:text-2xl font-black tracking-wider text-[#ffe272] uppercase drop-shadow-[2px_2px_0_#3e1d08]">
              SELECT BET AMOUNT
            </h2>
            <p className="mt-1 text-xs font-bold text-[#fef3c7]/80">
              Matched with a player on the same bet tier. Winner takes pot!
            </p>
          </div>

          {/* Current Player Coins */}
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#3e1d08] bg-[#3e1d08]/60 px-4 py-1.5 mb-5 shadow-inner">
            <span className="text-xs font-bold text-[#fef3c7]">YOUR BALANCE:</span>
            <span className="text-sm font-black text-[#ffe272]">
              ${playerCoins.toLocaleString()} COINS
            </span>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-4 rounded-xl border-2 border-[#991b1b] bg-[#ef4444]/95 p-2.5 text-xs font-black text-white shadow-[0_2px_0_#7f1d1d]">
              {errorMessage}
            </div>
          )}

          {/* Active Battle In Progress Guard */}
          {activeBattle?.active && activeBattle.roomId ? (
            <div className="py-4 flex flex-col items-center gap-3">
              <div className="w-full rounded-2xl border-[3px] border-[#ffe272] bg-[#7f1d1d]/90 p-4 text-center shadow-lg">
                <h3 className="text-sm font-black text-[#ffe272] uppercase tracking-wider mt-1">
                  Active Match in Progress!
                </h3>
                <p className="text-xs font-bold text-white/90 mt-1">
                  You are already in a battle vs <span className="text-[#ffe272]">{activeBattle.opponentName}</span>.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <PixelButton
                    variant="green"
                    size="md"
                    className="w-full"
                    type="button"
                    onClick={() => {
                      onClose();
                      router.push(`/battle/${activeBattle.roomId}`);
                    }}
                  >
                    REJOIN BATTLE NOW &rarr;
                  </PixelButton>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-black text-gray-300 hover:text-white uppercase cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          ) : matchFoundData ? (
            <div className="py-6 flex flex-col items-center gap-3">
              <div
                className="h-12 w-12 rounded-full border-2 border-[#18242b] animate-spin"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                }}
              />
              <span className="text-base font-black text-[#86efac] tracking-wider uppercase animate-pulse">
                {statusMessage}
              </span>
              <span className="text-xs font-bold text-[#fef3c7]/80">
                Room: {matchFoundData.roomId} (Pot: ${matchFoundData.betAmount * 2})
              </span>
            </div>
          ) : isSearching ? (
            /* Searching State */
            <div className="py-5 flex flex-col items-center gap-4">
              <div
                className="h-12 w-12 rounded-full border-2 border-[#18242b] animate-bounce"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                }}
              />
              <div className="space-y-1">
                <span className="text-sm font-black text-[#ffe272] tracking-wider uppercase block">
                  LOOKING FOR OPPONENT...
                </span>
                <span className="text-xs font-bold text-[#fef3c7]/75 block">
                  Tier: ${selectedBet} Coins | Win: ${selectedBet * 2} Coins
                </span>
                <span className="text-[11px] font-bold text-[#93c5fd] block">
                  {statusMessage}
                </span>
              </div>

              <div className="w-full pt-2">
                <PixelButton
                  variant="magenta"
                  size="md"
                  className="w-full"
                  type="button"
                  onClick={handleCancelSearch}
                >
                  CANCEL SEARCH
                </PixelButton>
              </div>
            </div>
          ) : (
            /* Bet Tier Selection Options */
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {BET_AMOUNTS.map((amount) => {
                  const isSelected = selectedBet === amount;
                  const canAfford = playerCoins >= amount;

                  return (
                    <button
                      key={amount}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        setSelectedBet(amount);
                        setErrorMessage(null);
                      }}
                      className={`
                        relative flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all cursor-pointer
                        ${
                          !canAfford
                            ? "border-[#4a2e18] bg-[#3a2010]/60 opacity-50 cursor-not-allowed"
                            : isSelected
                            ? "border-[#ffe272] bg-gradient-to-b from-[#b45309] to-[#78350f] shadow-[0_4px_0_#451a03] scale-105"
                            : "border-[#8b4513] bg-gradient-to-b from-[#6b3512] to-[#451e06] hover:border-[#ffe272]/70 shadow-[0_3px_0_#2b1203]"
                        }
                      `}
                    >
                      <span className="text-[10px] font-black text-[#fef3c7]/70 uppercase">
                        BET
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-[#ffe272]">
                        ${amount}
                      </span>
                      <span className="text-[9px] font-bold text-[#86efac] mt-0.5">
                        WIN ${amount * 2}
                      </span>

                      {isSelected && (
                        <div className="absolute -top-2 right-2 h-2.5 w-2.5 rounded-full bg-[#22c55e] border border-white" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-1">
                <PixelButton
                  variant="green"
                  size="lg"
                  className="w-full"
                  type="button"
                  onClick={handleStartSearch}
                >
                  FIND MATCH (${selectedBet})
                </PixelButton>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="cursor-pointer text-xs font-bold text-[#fef3c7]/70 hover:text-white uppercase tracking-wider py-1"
                >
                  [Cancel & Back]
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
