"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import PixelButton from "@/components/ui/pixel-button";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";
import { io, Socket } from "socket.io-client";

interface PokeMove {
  name: string;
  damage: number;
  type: string;
  category: string;
  pp: number;
  current_pp: number;
}

interface TeamMember {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  spriteUrl: string | number;
  type: string;
  moves: PokeMove[];
}

const MEWTWO_MAX_HP = 850;
const MEWTWO_LEVEL = 50;

export default function BossBattlePage() {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);

  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Mewtwo State
  const [mewtwoHp, setMewtwoHp] = useState(MEWTWO_MAX_HP);
  const [mewtwoStatus, setMewtwoStatus] = useState<string | null>(null);

  // Floating damage indicators
  const [floatingDamage, setFloatingDamage] = useState<{
    target: "mewtwo" | "player";
    amount: number;
    color: string;
  } | null>(null);

  // Animations & Turn States
  const [turn, setTurn] = useState<"player" | "boss">("player");
  const [animState, setAnimState] = useState<"none" | "player-attack" | "boss-attack" | "boss-hit" | "player-hit">("none");
  const [screenShake, setScreenShake] = useState(false);
  const [battleMessage, setBattleMessage] = useState<string>("LEGENDARY RAID: MEWTWO CHALLENGES YOU!");

  // Modals
  const [gameOver, setGameOver] = useState<"VICTORY" | "DEFEAT" | null>(null);
  const [isFirstWinner, setIsFirstWinner] = useState(false);
  const [tournamentWinner, setTournamentWinner] = useState<{ gameTag: string; userId: string } | null>(null);

  // Initialize Socket.io and Load Server-Authoritative Boss State
  useEffect(() => {
    const socket = io({ path: "/socket.io" });
    socketRef.current = socket;

    socket.on("tournament_ended", (data: any) => {
      setTournamentWinner({
        gameTag: data.winnerTag || data.gameTag || "A CHAMPION",
        userId: data.winnerId || data.userId || "",
      });
    });

    async function initBattle() {
      try {
        const res = await fetch("/api/boss/start", { method: "POST" });
        const json = await res.json();

        if (json.tournamentOver && json.winner) {
          setTournamentWinner(json.winner);
          setLoading(false);
          return;
        }

        if (!res.ok || !json.data?.success) {
          router.push("/dashboard");
          return;
        }

        const session = json.data.session;
        setTeam(session.team || []);
        setActiveIdx(session.activeIdx || 0);
        setMewtwoHp(session.mewtwoHp ?? MEWTWO_MAX_HP);
      } catch (err) {
        console.error("Boss init error:", err);
        router.push("/dashboard");
      } finally {
        setLoading(false);
      }
    }

    initBattle();

    return () => {
      socket.disconnect();
    };
  }, [router]);

  const activePokemon = team[activeIdx];

  // Trigger screen shake animation
  const triggerShake = () => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 450);
  };

  // Trigger floating damage number
  const triggerFloatingNumber = (target: "mewtwo" | "player", amount: number, color = "text-amber-400") => {
    setFloatingDamage({ target, amount, color });
    setTimeout(() => setFloatingDamage(null), 900);
  };

  // Execute Player Attack Server-Authoritatively
  const handlePlayerAttack = async (moveIndex: number) => {
    if (turn !== "player" || gameOver || !activePokemon) return;

    const move = activePokemon.moves[moveIndex];
    if (!move || move.current_pp <= 0) return;

    setTurn("boss");
    setAnimState("player-attack");
    setBattleMessage(`${activePokemon.name} used ${move.name}!`);

    try {
      const res = await fetch("/api/boss/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moveIndex }),
      });
      const json = await res.json();
      const data = json.data;

      if (!res.ok || !data) {
        setTurn("player");
        setAnimState("none");
        return;
      }

      // If someone else already won the global tournament
      if (data.tournamentOver && data.winner && !data.isFirstWinner) {
        setTournamentWinner(data.winner);
        return;
      }

      // Animate hit on Mewtwo
      setTimeout(() => {
        setAnimState("boss-hit");
        triggerShake();
        triggerFloatingNumber("mewtwo", data.playerDmg, "text-yellow-300");
        setMewtwoHp(data.mewtwoHp);

        if (data.effectiveness === "super_effective") {
          setBattleMessage("⚡ IT'S SUPER EFFECTIVE! ⚡");
        }

        // Check Victory
        if (data.outcome === "VICTORY") {
          setTimeout(() => {
            setIsFirstWinner(Boolean(data.isFirstWinner));
            setGameOver("VICTORY");
            setBattleMessage(data.message || "MEWTWO WAS DEFEATED!");
          }, 800);
          return;
        }

        // Mewtwo Counter-Attack Reaction
        setTimeout(() => {
          if (data.bossHealed > 0) {
            setMewtwoStatus("+90 HP");
            setBattleMessage("MEWTWO used RECOVER! Health restored.");
            setTimeout(() => {
              setMewtwoStatus(null);
              setAnimState("none");
              setTurn("player");
            }, 800);
          } else {
            setAnimState("boss-attack");
            setBattleMessage(`MEWTWO attacked with ${data.bossMove}!`);

            setTimeout(() => {
              setAnimState("player-hit");
              triggerShake();
              triggerFloatingNumber("player", data.bossDmg, "text-red-400");

              // Sync updated Pokémon HP and team
              if (data.team) setTeam(data.team);
              if (data.activeIdx !== undefined) setActiveIdx(data.activeIdx);

              if (data.outcome === "DEFEAT") {
                setTimeout(() => {
                  setGameOver("DEFEAT");
                  setBattleMessage("Your entire team has fainted...");
                }, 800);
              } else {
                setTimeout(() => {
                  setAnimState("none");
                  setTurn("player");
                  if (data.nextPokemonName) {
                    setBattleMessage(`Go! ${data.nextPokemonName}!`);
                  }
                }, 700);
              }
            }, 500);
          }
        }, 900);
      }, 500);
    } catch (err) {
      console.error("Attack turn error:", err);
      setTurn("player");
      setAnimState("none");
    }
  };

  const mewtwoHpPct = Math.max(0, Math.min(100, (mewtwoHp / MEWTWO_MAX_HP) * 100));
  const playerHpPct = activePokemon ? Math.max(0, Math.min(100, (activePokemon.currentHp / activePokemon.maxHp) * 100)) : 0;

  const getHpColor = (pct: number) => {
    if (pct > 50) return "bg-[#22c55e]";
    if (pct > 20) return "bg-[#eab308]";
    return "bg-[#ef4444]";
  };

  if (loading || !activePokemon) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-black text-[#ffe272] font-mono text-lg font-black uppercase tracking-widest">
        Summoning Mewtwo Arena...
      </main>
    );
  }

  return (
    <main
      className={`relative min-h-screen w-full select-none bg-[url('/boss_battle_background.png')] bg-cover bg-center bg-no-repeat flex flex-col justify-between overflow-hidden font-mono p-4 sm:p-6 ${
        screenShake ? "anim-screen-shake" : ""
      }`}
    >
      <style jsx>{`
        @keyframes playerLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(75px, -45px) scale(1.15); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes bossLunge {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-75px, 45px) scale(1.18); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes hitShake {
          0%, 100% { transform: translate(0, 0); filter: none; }
          20% { transform: translate(-14px, 8px); filter: brightness(2.4) contrast(1.8); }
          40% { transform: translate(14px, -8px); filter: brightness(2.4) contrast(1.8); }
          60% { transform: translate(-10px, 6px); filter: brightness(1.8); }
          80% { transform: translate(10px, -6px); filter: none; }
        }
        @keyframes screenShake {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-8px, 6px); }
          40% { transform: translate(8px, -6px); }
          60% { transform: translate(-5px, 3px); }
          80% { transform: translate(5px, -3px); }
        }
        @keyframes floatDamage {
          0% { opacity: 0; transform: translateY(0) scale(0.8); }
          30% { opacity: 1; transform: translateY(-20px) scale(1.3); }
          100% { opacity: 0; transform: translateY(-50px) scale(1); }
        }
        @keyframes psychicAura {
          0%, 100% { filter: drop-shadow(0 0 20px rgba(168, 85, 247, 0.6)) drop-shadow(0 0 40px rgba(236, 72, 153, 0.4)); }
          50% { filter: drop-shadow(0 0 35px rgba(168, 85, 247, 0.9)) drop-shadow(0 0 60px rgba(236, 72, 153, 0.7)); }
        }
        .anim-player-lunge { animation: playerLunge 0.5s ease-out; }
        .anim-boss-lunge { animation: bossLunge 0.5s ease-out; }
        .anim-hit-shake { animation: hitShake 0.4s ease-out; }
        .anim-screen-shake { animation: screenShake 0.45s ease-out; }
        .anim-float-dmg { animation: floatDamage 0.9s ease-out forwards; }
        .anim-psychic-aura { animation: psychicAura 2s infinite ease-in-out; }
      `}</style>

      {/* TOP HEADER */}
      <header className="w-full flex items-center justify-between z-20">
        <button
          onClick={() => router.push("/dashboard")}
          className="bg-black/80 hover:bg-black/95 border-2 border-[#b45309] text-[#ffe272] px-3.5 py-1.5 rounded-lg text-xs font-black uppercase transition-transform active:scale-95 shadow-md"
        >
          ← FLEE
        </button>

        <div className="bg-black/85 border-2 border-[#7e22ce] px-4 py-1.5 rounded-xl shadow-[0_4px_0_#4c1d95] flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ec4899] animate-ping" />
          <span className="text-xs sm:text-sm font-black text-[#f5d0fe] tracking-widest uppercase">
            MEWTWO RAID BOSS
          </span>
        </div>

        {/* 3 Pokeballs Team Health Tracker */}
        <div className="flex items-center gap-1.5 bg-black/80 px-3 py-1.5 rounded-lg border border-[#b45309]">
          {team.map((poke, i) => (
            <span
              key={poke.id}
              className={`w-3.5 h-3.5 rounded-full border border-black shadow-[0_1px_2px_rgba(0,0,0,0.8)] ${
                poke.currentHp > 0
                  ? i === activeIdx
                    ? "bg-[#22c55e] animate-pulse"
                    : "bg-[#38bdf8]"
                  : "bg-neutral-600"
              }`}
              title={`${poke.name} (${poke.currentHp}/${poke.maxHp} HP)`}
            />
          ))}
        </div>
      </header>

      {/* BATTLE ARENA */}
      <section className="relative flex-1 w-full max-w-5xl mx-auto flex flex-col justify-between my-2">
        {/* TOP RIGHT: MEWTWO BOSS PLATFORM */}
        <div className="self-end flex flex-col items-end mr-4 sm:mr-12 -mt-1">
          {/* Boss Stats Card */}
          <div className="bg-[#18181b]/95 border-2 border-[#7e22ce] rounded-xl px-4 py-2 shadow-[0_4px_0_#4c1d95] min-w-[230px] sm:min-w-[280px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-[#f472b6] tracking-wider">MEWTWO</span>
              <span className="text-[10px] font-black bg-[#6b21a8] text-[#f5d0fe] px-2 py-0.5 rounded">
                LV. {MEWTWO_LEVEL}
              </span>
            </div>

            {/* Boss HP Bar */}
            <div className="w-full bg-black/70 rounded-full h-3.5 border border-black/80 mt-1.5 overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getHpColor(mewtwoHpPct)}`}
                style={{ width: `${mewtwoHpPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-bold text-neutral-300 mt-0.5">
              <span className="text-[#ec4899] font-black">PSYCHIC</span>
              <span>{mewtwoHp} / {MEWTWO_MAX_HP} HP</span>
            </div>
          </div>

          {/* Mewtwo Sprite with Psychic Glow */}
          <div
            className={`relative mt-2 flex flex-col items-center ${
              animState === "boss-attack" ? "anim-boss-lunge" : animState === "boss-hit" ? "anim-hit-shake" : ""
            }`}
          >
            {/* Floating Damage Popup on Mewtwo */}
            {floatingDamage && floatingDamage.target === "mewtwo" && (
              <span className={`absolute -top-10 text-2xl font-black ${floatingDamage.color} anim-float-dmg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                -{floatingDamage.amount}
              </span>
            )}

            {mewtwoStatus && (
              <span className="absolute -top-6 text-sm font-black text-[#22c55e] animate-bounce bg-black/80 px-2 py-0.5 rounded border border-[#22c55e]">
                {mewtwoStatus}
              </span>
            )}

            <div className="anim-psychic-aura">
              <PokemonSprite
                pokemonId={150}
                src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/150.gif"
                name="Mewtwo"
                size={145}
                className="h-32 w-32 sm:h-44 sm:w-44 drop-shadow-[0_12px_12px_rgba(0,0,0,0.85)]"
              />
            </div>

            {/* Glowing Arena Platform Shadow */}
            <div className="-mt-4 h-6 w-36 sm:w-52 rounded-[50%] bg-[#581c87]/70 blur-[1px] border-2 border-[#7e22ce] shadow-[0_5px_0_#3b0764]" />
          </div>
        </div>

        {/* BOTTOM LEFT: PLAYER ACTIVE POKÉMON PLATFORM */}
        <div className="self-start flex flex-col items-start ml-4 sm:ml-12 mb-2">
          {/* Player Sprite */}
          <div
            className={`relative flex flex-col items-center ${
              animState === "player-attack" ? "anim-player-lunge" : animState === "player-hit" ? "anim-hit-shake" : ""
            }`}
          >
            {/* Floating Damage Popup on Player */}
            {floatingDamage && floatingDamage.target === "player" && (
              <span className={`absolute -top-10 text-2xl font-black ${floatingDamage.color} anim-float-dmg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                -{floatingDamage.amount}
              </span>
            )}

            <PokemonSprite
              pokemonId={activePokemon.spriteUrl}
              src={getPokemonSpriteUrl(activePokemon.spriteUrl)}
              name={activePokemon.name}
              size={135}
              className="h-28 w-28 sm:h-36 sm:w-36 drop-shadow-[0_8px_8px_rgba(0,0,0,0.8)]"
            />
            {/* Platform Shadow */}
            <div className="-mt-3 h-6 w-32 sm:w-44 rounded-[50%] bg-[#15803d]/75 blur-[1px] border-2 border-[#22c55e] shadow-[0_4px_0_#14532d]" />
          </div>

          {/* Player Stats Card */}
          <div className="bg-[#18181b]/95 border-2 border-[#15803d] rounded-xl px-4 py-2 shadow-[0_4px_0_#14532d] min-w-[210px] sm:min-w-[260px] mt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-[#86efac] tracking-wider">{activePokemon.name}</span>
              <span className="text-[10px] font-black bg-[#166534] text-[#dcfce7] px-2 py-0.5 rounded">
                LV. {activePokemon.level}
              </span>
            </div>

            {/* HP Bar */}
            <div className="w-full bg-black/70 rounded-full h-3.5 border border-black/80 mt-1.5 overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getHpColor(playerHpPct)}`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-bold text-neutral-300 mt-0.5">
              <span className="uppercase text-emerald-400">{activePokemon.type}</span>
              <span>{activePokemon.currentHp} / {activePokemon.maxHp} HP</span>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER: Move Selector & Action Status */}
      <footer className="w-full max-w-4xl mx-auto z-20 flex flex-col gap-2">
        {/* Battle Message Toast */}
        <div className="bg-black/85 border border-[#b45309] text-[#ffe272] text-xs sm:text-sm font-black px-4 py-1.5 rounded-lg text-center uppercase tracking-wide shadow-lg">
          {battleMessage}
        </div>

        {/* 4 Attack Buttons Grid */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {activePokemon.moves.slice(0, 4).map((move, i) => (
            <PixelButton
              key={i}
              variant={turn === "player" && !gameOver && move.current_pp > 0 ? "yellow" : "locked"}
              size="md"
              disabled={turn !== "player" || Boolean(gameOver) || move.current_pp <= 0}
              onClick={() => handlePlayerAttack(i)}
              className="!py-2 flex flex-col items-center justify-center transition-transform active:scale-95"
            >
              <span className="text-xs sm:text-sm font-black tracking-wider text-black">{move.name}</span>
              <div className="flex items-center gap-2 text-[9px] font-bold text-neutral-800">
                <span className="uppercase font-black text-amber-950">{move.type}</span>
                <span>PWR: {move.damage}</span>
                <span>PP: {move.current_pp}/{move.pp}</span>
              </div>
            </PixelButton>
          ))}
        </div>
      </footer>

      {/* GLOBAL TOURNAMENT ENDED OVERLAY (When another trainer wins first) */}
      {tournamentWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="border-4 border-[#eab308] bg-[#422006] rounded-2xl p-6 text-center max-w-md w-full shadow-2xl animate-bounce">
            <h2 className="text-2xl sm:text-3xl font-black text-[#fef08a] uppercase tracking-wider mb-2">
              🏆 TOURNAMENT CONCLUDED! 🏆
            </h2>
            <p className="text-sm font-bold text-white mb-2">
              Trainer <span className="text-[#facc15] font-black underline">{tournamentWinner.gameTag}</span> has defeated Mewtwo!
            </p>
            <p className="text-xs text-[#fef3c7] mb-6">
              The championship has been claimed and the tournament has officially concluded for all players.
            </p>
            <PixelButton
              variant="magenta"
              size="md"
              onClick={() => router.push("/dashboard")}
            >
              RETURN TO DASHBOARD
            </PixelButton>
          </div>
        </div>
      )}

      {/* MODAL: VICTORY OR DEFEAT */}
      {!tournamentWinner && gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div
            className={`border-4 rounded-2xl p-6 text-center max-w-md w-full shadow-2xl ${
              gameOver === "VICTORY" ? "bg-[#14532d] border-[#22c55e]" : "bg-[#7f1d1d] border-[#ef4444]"
            }`}
          >
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider mb-2">
              {gameOver === "VICTORY"
                ? isFirstWinner
                  ? "👑 GRAND CHAMPION! 👑"
                  : "🏆 RAID CONQUERED! 🏆"
                : "💀 YOUR TEAM FAINTED 💀"}
            </h2>

            <p className="text-xs sm:text-sm font-bold text-[#fef3c7] mb-6">
              {gameOver === "VICTORY"
                ? isFirstWinner
                  ? "You were the FIRST trainer to defeat Mewtwo! You have won the entire tournament!"
                  : "You conquered Mewtwo! Excellent battle, trainer!"
                : "Mewtwo's psychic power overwhelmed your Pokémon. Level up your team in PvP battles and try again!"}
            </p>

            <div className="flex justify-center gap-3">
              {gameOver === "DEFEAT" && (
                <PixelButton
                  variant="yellow"
                  size="md"
                  onClick={() => router.push("/dashboard")}
                >
                  TRAIN MORE IN PVP
                </PixelButton>
              )}

              <PixelButton
                variant="magenta"
                size="md"
                onClick={() => router.push("/dashboard")}
              >
                RETURN TO ARENA
              </PixelButton>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
