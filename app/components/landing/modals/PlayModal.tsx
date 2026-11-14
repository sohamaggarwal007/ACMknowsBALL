"use client";

import React, { useState } from "react";
import Image from "next/image";
import { soundManager } from "@/app/lib/audio";
import PixelButton from "../../pixel-button";
import {
  TrainerProfile,
  PokemonInstance,
  CANONICAL_SPECIES,
  getPokemonSpriteUrl,
  getTrainerAvatarUrl,
  awardBattleWin,
  evolvePokemon,
} from "@/lib/gameState";

interface PlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TrainerProfile | null;
  onUpdateProfile: (newProfile: TrainerProfile) => void;
}

interface RivalOpponent {
  trainerName: string;
  avatar: string;
  pokemonName: string;
  speciesId: number;
  level: number;
  hp: number;
  maxHp: number;
  moves: string[];
  rewardCoins: number;
  rewardXp: number;
}

const RIVAL_LIST: RivalOpponent[] = [
  {
    trainerName: "Youngster Joey",
    avatar: "red",
    pokemonName: "Pidgey",
    speciesId: 16,
    level: 4,
    hp: 35,
    maxHp: 35,
    moves: ["Gust", "Tackle"],
    rewardCoins: 120,
    rewardXp: 45,
  },
  {
    trainerName: "Bug Catcher Sammy",
    avatar: "brendan",
    pokemonName: "Geodude",
    speciesId: 74,
    level: 6,
    hp: 42,
    maxHp: 42,
    moves: ["Rock Throw", "Tackle"],
    rewardCoins: 180,
    rewardXp: 65,
  },
  {
    trainerName: "Rival Blue",
    avatar: "blue",
    pokemonName: "Pikachu",
    speciesId: 25,
    level: 8,
    hp: 48,
    maxHp: 48,
    moves: ["Thunder Shock", "Quick Attack"],
    rewardCoins: 280,
    rewardXp: 95,
  },
  {
    trainerName: "Ace Trainer Dawn",
    avatar: "dawn",
    pokemonName: "Machop",
    speciesId: 66,
    level: 12,
    hp: 65,
    maxHp: 65,
    moves: ["Karate Chop", "Low Kick"],
    rewardCoins: 400,
    rewardXp: 140,
  },
];

export default function PlayModal({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
}: PlayModalProps) {
  const [battleState, setBattleState] = useState<"lobby" | "battling" | "victory" | "evolve_screen">("lobby");
  const [activePokemonIdx, setActivePokemonIdx] = useState(0);
  const [opponent, setOpponent] = useState<RivalOpponent>(RIVAL_LIST[0]);
  const [opponentCurrentHp, setOpponentCurrentHp] = useState<number>(35);
  const [playerCurrentHp, setPlayerCurrentHp] = useState<number>(45);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [isTurnLocked, setIsTurnLocked] = useState(false);
  const [evolutionCandidate, setEvolutionCandidate] = useState<{ instanceId: string; nextName: string; nextSpeciesId: number } | null>(null);

  if (!isOpen) return null;

  const playerPokemon: PokemonInstance | undefined = profile?.party[activePokemonIdx] || profile?.party[0];

  const handleStartBattle = (oppIndex: number) => {
    if (!playerPokemon) return;
    const chosenOpp = { ...RIVAL_LIST[oppIndex] };
    soundManager.playBattleStart();
    setOpponent(chosenOpp);
    setOpponentCurrentHp(chosenOpp.maxHp);
    setPlayerCurrentHp(playerPokemon.currentHp);
    setBattleLog([`Battle started! ${chosenOpp.trainerName} sent out ${chosenOpp.pokemonName}!`, `Go, ${playerPokemon.name}!`]);
    setBattleState("battling");
  };

  const handlePlayerAttack = (moveName: string, movePower: number) => {
    if (isTurnLocked || !playerPokemon || !profile) return;
    setIsTurnLocked(true);
    soundManager.playAttack();

    // Damage calculation
    const playerDamage = Math.max(8, Math.floor((movePower * (playerPokemon.attack / 10)) / 4) + Math.floor(Math.random() * 5));
    const nextOppHp = Math.max(0, opponentCurrentHp - playerDamage);
    setOpponentCurrentHp(nextOppHp);

    setBattleLog((prev) => [
      `${playerPokemon.name} used ${moveName}! Dealt ${playerDamage} damage.`,
      ...prev.slice(0, 4),
    ]);

    // Check if opponent is defeated
    if (nextOppHp <= 0) {
      setTimeout(() => {
        handleVictory(playerDamage);
      }, 800);
      return;
    }

    // Opponent counter-attack
    setTimeout(() => {
      soundManager.playAttack();
      const oppMove = opponent.moves[Math.floor(Math.random() * opponent.moves.length)];
      const oppDamage = Math.max(5, Math.floor(8 + opponent.level * 1.5 + Math.random() * 4));
      const nextPlayerHp = Math.max(1, playerCurrentHp - oppDamage);
      setPlayerCurrentHp(nextPlayerHp);

      setBattleLog((prev) => [
        `Enemy ${opponent.pokemonName} used ${oppMove}! Dealt ${oppDamage} damage.`,
        ...prev.slice(0, 4),
      ]);

      setIsTurnLocked(false);
    }, 900);
  };

  const handleVictory = (lastDamage: number) => {
    if (!profile || !playerPokemon) return;
    soundManager.playBattleStart();

    const damageTaken = Math.max(3, playerPokemon.currentHp - playerCurrentHp);
    const winResult = awardBattleWin(
      profile,
      playerPokemon.instanceId,
      opponent.rewardCoins,
      opponent.rewardXp,
      damageTaken
    );

    onUpdateProfile(winResult.newState);

    if (winResult.didLevelUp) {
      soundManager.playLevelUp();
    }

    // Check for evolution!
    if (winResult.canEvolve && winResult.evolvedToName && playerPokemon.evolvesToId) {
      setEvolutionCandidate({
        instanceId: playerPokemon.instanceId,
        nextName: winResult.evolvedToName,
        nextSpeciesId: playerPokemon.evolvesToId,
      });
      setBattleState("evolve_screen");
    } else {
      setBattleState("victory");
    }
    setIsTurnLocked(false);
  };

  const handleConfirmEvolution = () => {
    if (!profile || !evolutionCandidate) return;
    soundManager.playEvolve();
    const result = evolvePokemon(profile, evolutionCandidate.instanceId);
    if (result.evolved) {
      onUpdateProfile(result.newState);
      setBattleState("victory");
    }
  };

  const handleClose = () => {
    soundManager.playClick();
    setBattleState("lobby");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn select-none">
      <div className="relative w-full max-w-2xl rounded-3xl border-4 border-[#2b0313] bg-[#700f37] p-2.5 shadow-[0_10px_0_#1c020c,0_16px_32px_rgba(0,0,0,0.85)] text-white">
        <div className="rounded-2xl border-2 border-[#be123c] bg-gradient-to-b from-[#881337] to-[#4c0519] p-4 sm:p-5">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-rose-950/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">⚔️</span>
              <div>
                <h2 className="font-press-start text-xs sm:text-sm font-black tracking-wide text-[#ffe4e6] pixel-text-dark uppercase">
                  POKÉMON BATTLE ARENA
                </h2>
                <p className="text-[10px] text-rose-200/70 font-mono">
                  {battleState === "lobby"
                    ? "Select an opponent to duel"
                    : battleState === "battling"
                    ? "Live Turn-Based Combat"
                    : battleState === "evolve_screen"
                    ? "Evolution Chamber"
                    : "Match Complete"}
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all shadow-md cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* SCREEN 1: BATTLE LOBBY */}
          {battleState === "lobby" && (
            <div className="mt-4 space-y-4">
              {/* Active Pokemon Selector */}
              {profile && profile.party.length > 0 && (
                <div className="rounded-2xl border border-rose-900 bg-black/40 p-3">
                  <div className="text-[10px] font-press-start text-rose-200 mb-2">
                    ACTIVE BATTLING POKÉMON:
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {profile.party.map((pk, idx) => (
                      <button
                        key={pk.instanceId}
                        onClick={() => {
                          soundManager.playClick();
                          setActivePokemonIdx(idx);
                        }}
                        className={`flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 transition-all cursor-pointer ${
                          activePokemonIdx === idx
                            ? "border-amber-400 bg-rose-900/80 shadow-md ring-2 ring-amber-400/50"
                            : "border-rose-950 bg-black/30 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <div className="relative h-8 w-8">
                          <Image
                            src={getPokemonSpriteUrl(pk.speciesId)}
                            alt={pk.name}
                            width={32}
                            height={32}
                            className="object-contain [image-rendering:pixelated]"
                            unoptimized
                          />
                        </div>
                        <div className="text-left font-press-start text-[9px]">
                          <div className="text-white">{pk.name}</div>
                          <div className="text-emerald-400 font-mono">
                            Lv.{pk.level} ({pk.currentHp}/{pk.maxHp} HP)
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Rival Opponents List */}
              <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                {RIVAL_LIST.map((opp, idx) => (
                  <div
                    key={opp.trainerName}
                    className="rounded-2xl border-2 border-rose-950 bg-black/40 p-3 flex items-center justify-between gap-3 hover:bg-black/60 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-rose-700 bg-white/20">
                        <Image
                          src={getTrainerAvatarUrl(opp.avatar)}
                          alt={opp.trainerName}
                          width={48}
                          height={48}
                          className="object-cover object-top scale-125"
                          unoptimized
                        />
                      </div>

                      <div>
                        <div className="font-press-start text-[11px] text-[#ffe4e6] font-black">
                          {opp.trainerName}
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-rose-200/80">
                          <span>Partner: {opp.pokemonName} (Lv.{opp.level})</span>
                          <span>•</span>
                          <span className="text-amber-400">+${opp.rewardCoins}</span>
                        </div>
                      </div>
                    </div>

                    <PixelButton
                      variant="magenta"
                      size="sm"
                      soundEffect="battle"
                      onClick={() => handleStartBattle(idx)}
                    >
                      BATTLE
                    </PixelButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SCREEN 2: ACTIVE BATTLE */}
          {battleState === "battling" && playerPokemon && (
            <div className="mt-3 space-y-3">
              {/* Battle Stage */}
              <div className="rounded-2xl border-2 border-rose-950 bg-gradient-to-b from-[#2b0816] to-[#12020a] p-4 relative overflow-hidden min-h-[210px] flex flex-col justify-between">
                
                {/* Top-Right: Opponent Pokemon & HP */}
                <div className="flex justify-between items-start">
                  <div className="rounded-xl border border-rose-800/60 bg-black/60 px-3 py-1.5 min-w-[150px]">
                    <div className="flex justify-between font-press-start text-[9px] text-white">
                      <span>{opponent.pokemonName}</span>
                      <span className="text-rose-300">Lv.{opponent.level}</span>
                    </div>
                    {/* HP Bar */}
                    <div className="mt-1 h-2 w-full rounded-full bg-zinc-800 overflow-hidden border border-black/40">
                      <div
                        style={{ width: `${Math.round((opponentCurrentHp / opponent.maxHp) * 100)}%` }}
                        className="h-full bg-emerald-500 transition-all duration-300"
                      />
                    </div>
                    <div className="mt-0.5 text-right font-mono text-[8px] text-zinc-300">
                      {opponentCurrentHp} / {opponent.maxHp} HP
                    </div>
                  </div>

                  {/* Opponent Sprite */}
                  <div className="relative h-20 w-20 animate-float">
                    <Image
                      src={getPokemonSpriteUrl(opponent.speciesId)}
                      alt={opponent.pokemonName}
                      width={80}
                      height={80}
                      className="object-contain [image-rendering:pixelated]"
                      unoptimized
                    />
                  </div>
                </div>

                {/* Bottom-Left: Player Pokemon & HP */}
                <div className="flex justify-between items-end mt-4">
                  {/* Player Sprite */}
                  <div className="relative h-24 w-24">
                    <Image
                      src={getPokemonSpriteUrl(playerPokemon.speciesId)}
                      alt={playerPokemon.name}
                      width={96}
                      height={96}
                      className="object-contain [image-rendering:pixelated] scale-x-[-1]"
                      unoptimized
                    />
                  </div>

                  <div className="rounded-xl border border-rose-800/60 bg-black/60 px-3 py-1.5 min-w-[160px]">
                    <div className="flex justify-between font-press-start text-[9px] text-[#ffe4e6]">
                      <span>{playerPokemon.name}</span>
                      <span className="text-amber-300">Lv.{playerPokemon.level}</span>
                    </div>
                    {/* HP Bar */}
                    <div className="mt-1 h-2 w-full rounded-full bg-zinc-800 overflow-hidden border border-black/40">
                      <div
                        style={{ width: `${Math.round((playerCurrentHp / playerPokemon.maxHp) * 100)}%` }}
                        className="h-full bg-emerald-400 transition-all duration-300"
                      />
                    </div>
                    <div className="mt-0.5 text-right font-mono text-[8px] text-zinc-300">
                      {playerCurrentHp} / {playerPokemon.maxHp} HP
                    </div>
                  </div>
                </div>

              </div>

              {/* Combat Log */}
              <div className="rounded-xl border border-rose-950 bg-black/50 p-2 font-mono text-[10px] text-rose-200/90 min-h-[45px] space-y-0.5">
                {battleLog.map((log, i) => (
                  <div key={i} className="truncate">
                    › {log}
                  </div>
                ))}
              </div>

              {/* Moves Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {playerPokemon.moves.map((move) => (
                  <button
                    key={move.name}
                    disabled={isTurnLocked}
                    onClick={() => handlePlayerAttack(move.name, move.power)}
                    className="rounded-xl border-2 border-rose-900 bg-rose-950/80 hover:bg-rose-900 px-3 py-2 text-left font-press-start text-[9px] text-[#ffe4e6] disabled:opacity-50 cursor-pointer shadow-md transition-all active:scale-95"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold">{move.name}</span>
                      <span className="rounded bg-black/50 px-1.5 py-0.5 text-[7px] text-amber-300">
                        PWR {move.power}
                      </span>
                    </div>
                    <div className="text-[8px] text-rose-300/70 font-mono mt-0.5">
                      Type: {move.type}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SCREEN 3: EVOLUTION CELEBRATION */}
          {battleState === "evolve_screen" && evolutionCandidate && (
            <div className="mt-4 rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-950 to-black p-6 text-center animate-fadeIn">
              <div className="font-press-start text-xs sm:text-sm text-amber-300 animate-pulse">
                ✨ WHAT? YOUR POKÉMON IS EVOLVING! ✨
              </div>

              <div className="my-6 flex items-center justify-center gap-6">
                <div className="relative h-20 w-20 opacity-60">
                  <Image
                    src={getPokemonSpriteUrl(playerPokemon?.speciesId || 4)}
                    alt="Pre-evolution"
                    width={80}
                    height={80}
                    className="object-contain [image-rendering:pixelated]"
                    unoptimized
                  />
                </div>
                <span className="text-3xl text-amber-400 font-black">➔</span>
                <div className="relative h-28 w-28 animate-bounce">
                  <Image
                    src={getPokemonSpriteUrl(evolutionCandidate.nextSpeciesId)}
                    alt="Evolved Pokemon"
                    width={112}
                    height={112}
                    className="object-contain [image-rendering:pixelated]"
                    unoptimized
                  />
                </div>
              </div>

              <p className="font-mono text-sm text-amber-200">
                Congratulations! Your Pokémon has fulfilled all growth requirements and is ready to transform into{" "}
                <span className="font-bold text-white uppercase">{evolutionCandidate.nextName}</span>!
              </p>

              <div className="mt-6 flex justify-center">
                <PixelButton
                  variant="yellow"
                  size="lg"
                  soundEffect="battle"
                  onClick={handleConfirmEvolution}
                >
                  COMPLETE EVOLUTION! 🌟
                </PixelButton>
              </div>
            </div>
          )}

          {/* SCREEN 4: VICTORY SCREEN */}
          {battleState === "victory" && (
            <div className="mt-4 rounded-2xl border-2 border-emerald-500 bg-emerald-950/70 p-6 text-center animate-fadeIn">
              <span className="text-4xl">🏆</span>
              <h3 className="mt-2 font-press-start text-base text-emerald-300 font-black pixel-text-dark">
                VICTORY!
              </h3>
              <p className="mt-1 font-mono text-xs text-emerald-100">
                You defeated {opponent.trainerName} and earned high league honors!
              </p>

              <div className="mt-4 grid grid-cols-3 gap-3 max-w-sm mx-auto font-press-start text-[10px]">
                <div className="rounded-xl bg-black/50 p-2.5 border border-emerald-800">
                  <div className="text-amber-400 font-black">+${opponent.rewardCoins}</div>
                  <div className="text-zinc-400 text-[8px] mt-0.5">COINS</div>
                </div>
                <div className="rounded-xl bg-black/50 p-2.5 border border-emerald-800">
                  <div className="text-sky-300 font-black">+{opponent.rewardXp} XP</div>
                  <div className="text-zinc-400 text-[8px] mt-0.5">EXPERIENCE</div>
                </div>
                <div className="rounded-xl bg-black/50 p-2.5 border border-emerald-800">
                  <div className="text-emerald-300 font-black">+1 WIN</div>
                  <div className="text-zinc-400 text-[8px] mt-0.5">LEADERBOARD</div>
                </div>
              </div>

              <div className="mt-6 flex justify-center gap-3">
                <PixelButton
                  variant="magenta"
                  size="md"
                  soundEffect="battle"
                  onClick={() => setBattleState("lobby")}
                >
                  NEXT DUEL
                </PixelButton>
                <PixelButton
                  variant="yellow"
                  size="md"
                  onClick={handleClose}
                >
                  RETURN TO ARENA
                </PixelButton>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
