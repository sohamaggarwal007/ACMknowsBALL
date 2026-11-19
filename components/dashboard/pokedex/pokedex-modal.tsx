"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Image from "next/image";
import PokemonSprite from "@/components/ui/pokemon-sprite";
import { sfx } from "../shared/sound-effects";
import EvolutionTree from "./evolution-tree";
import {
  PokedexPokemon,
  PokedexAttack,
  PokedexModalProps,
  POKEMON_TYPES,
  TYPE_BADGE_COLORS,
  MOVE_CATEGORY_CONFIG,
} from "./types";

type InspectorTab = "attacks" | "evolutions" | "stats";

export default function PokedexModal({
  isOpen,
  onClose,
  initialPokemonId,
}: PokedexModalProps) {
  const [pokemonList, setPokemonList] = useState<PokedexPokemon[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [stageFilter, setStageFilter] = useState<"all" | "starters" | "evolved" | "basic">("all");

  // Selected Pokemon in Inspector
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("attacks");
  const [animatedSprites, setAnimatedSprites] = useState<boolean>(true);
  const [spriteView, setSpriteView] = useState<"front" | "back">("front");

  // Fetch Pokedex Catalog
  const loadPokedex = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/pokedex");
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data?.pokemon)) {
        setPokemonList(json.data.pokemon);
        if (!selectedId && json.data.pokemon.length > 0) {
          // Default to initial requested or #1 Bulbasaur
          if (initialPokemonId) {
            const found = json.data.pokemon.find(
              (p: PokedexPokemon) =>
                p.id === String(initialPokemonId) || p.pokedex_id === Number(initialPokemonId)
            );
            setSelectedId(found ? found.id : json.data.pokemon[0].id);
          } else {
            setSelectedId(json.data.pokemon[0].id);
          }
        }
      } else {
        throw new Error(json.error?.message || "Failed to load Pokédex data");
      }
    } catch (err: any) {
      console.error("[Pokedex Load Error]:", err);
      setLoadError(err.message || "Failed to load Pokédex catalog");
    } finally {
      setIsLoading(false);
    }
  }, [initialPokemonId, selectedId]);

  useEffect(() => {
    if (isOpen) {
      loadPokedex();
    }
  }, [isOpen, loadPokedex]);

  // Filtered Pokemon List
  const filteredPokemon = useMemo(() => {
    return pokemonList.filter((poke) => {
      // Search filter
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchesName = poke.name.toLowerCase().includes(q);
        const matchesId = String(poke.pokedex_id) === q || `#${poke.pokedex_id}` === q;
        if (!matchesName && !matchesId) return false;
      }

      // Type filter
      if (selectedType !== "ALL") {
        const hasType = poke.types.some(
          (t) => t.toUpperCase() === selectedType.toUpperCase()
        );
        if (!hasType) return false;
      }

      // Stage / Category filter
      if (stageFilter === "starters" && !poke.isstarter) return false;
      if (stageFilter === "evolved" && !poke.evolves_from) return false;
      if (stageFilter === "basic" && poke.evolves_from) return false;

      return true;
    });
  }, [pokemonList, searchQuery, selectedType, stageFilter]);

  // Currently selected Pokemon object
  const selectedPokemon = useMemo(() => {
    return pokemonList.find((p) => p.id === selectedId) || pokemonList[0] || null;
  }, [pokemonList, selectedId]);

  // Current index in filtered list for Next / Prev
  const currentIndex = useMemo(() => {
    if (!selectedPokemon) return -1;
    return filteredPokemon.findIndex((p) => p.id === selectedPokemon.id);
  }, [filteredPokemon, selectedPokemon]);

  const handlePrevPokemon = () => {
    if (filteredPokemon.length === 0) return;
    sfx.playTabClick();
    const prevIdx =
      currentIndex > 0 ? currentIndex - 1 : filteredPokemon.length - 1;
    setSelectedId(filteredPokemon[prevIdx].id);
  };

  const handleNextPokemon = () => {
    if (filteredPokemon.length === 0) return;
    sfx.playTabClick();
    const nextIdx =
      currentIndex < filteredPokemon.length - 1 ? currentIndex + 1 : 0;
    setSelectedId(filteredPokemon[nextIdx].id);
  };

  const handleSelectPokemon = (pokeId: string) => {
    sfx.playTabClick();
    setSelectedId(pokeId);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 bg-black/80 backdrop-blur-[3px] select-none">
      {/* Outer Wooden Frame Container */}
      <div className="relative w-full h-[96vh] max-w-[98vw] bg-[#67381b] border-[4px] border-[#381a07] rounded-[24px] sm:rounded-[32px] shadow-[0_16px_36px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.18)] p-3 sm:p-5 md:p-6 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3 border-b-2 border-[#451f0b] pb-2.5">
          {/* Left badge with Pokedex device image */}
          <div className="flex items-center gap-2 bg-[#311709] px-3 py-1.5 rounded-xl border-2 border-[#200e04] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <div className="relative h-6 w-7 flex-shrink-0">
              <Image
                src="/Pokedex.png"
                alt="Pokédex"
                fill
                className="object-contain"
              />
            </div>
            <span className="font-press-start text-xs sm:text-sm text-[#ef4444] tracking-wider uppercase drop-shadow">
              POKÉDEX ARCHIVE
            </span>
          </div>

          {/* Title in Center */}
          <h1 className="hidden md:block font-press-start text-lg sm:text-xl text-[#ffe272] tracking-wider uppercase drop-shadow-[2px_2px_0_#381a07]">
            NATIONAL POKÉDEX
          </h1>

          {/* Stats Badge */}
          <div className="flex items-center gap-2 bg-[#3e2010] border-2 border-[#261206] rounded-xl px-3 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <div className="h-3 w-3 rounded-full bg-[#ef4444] animate-pulse" />
            <span className="font-press-start text-[10px] sm:text-xs text-[#ffe272] font-black">
              {pokemonList.length} REGISTERED
            </span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col gap-2 mb-3 bg-[#331706] p-2.5 rounded-2xl border-2 border-[#261206]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#ffe272]">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search by Pokémon name or #ID (e.g., Lucario, 25)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#1e0e04] border border-[#4a2612] text-xs sm:text-sm text-[#ffe272] pl-9 pr-8 py-2 rounded-xl placeholder-[#a89582] focus:outline-none focus:border-[#ffe272]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#cbb393] hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Stage Quick Filter */}
            <div className="flex items-center gap-1">
              {(
                [
                  { key: "all", label: "ALL" },
                  { key: "starters", label: "STARTERS" },
                  { key: "basic", label: "BASIC" },
                  { key: "evolved", label: "EVOLVED" },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStageFilter(f.key)}
                  className={`cursor-pointer px-2.5 py-1.5 rounded-xl text-[10px] font-black tracking-wider uppercase transition-all ${
                    stageFilter === f.key
                      ? "bg-[#ff9e1f] text-[#381a07] border border-[#d4a82a] shadow-sm font-bold"
                      : "bg-[#251004] text-[#cbb393] hover:text-[#ffe272] border border-[#1b0c04]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Type Filter Pills Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 custom-scrollbar">
            <span className="text-[10px] font-mono font-bold text-[#cbb393] flex-shrink-0 mr-1 hidden sm:inline">
              TYPE:
            </span>
            {POKEMON_TYPES.map((type) => {
              const isSelected = selectedType === type;
              const badgeClass =
                type === "ALL"
                  ? isSelected
                    ? "bg-[#ffe272] text-[#381a07] border-[#d4a82a]"
                    : "bg-[#241005] text-[#cbb393] border-[#180902]"
                  : TYPE_BADGE_COLORS[type] || "bg-stone-600 text-white";

              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    sfx.playTabClick();
                    setSelectedType(type);
                  }}
                  className={`cursor-pointer px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase whitespace-nowrap transition-all border ${badgeClass} ${
                    isSelected ? "ring-2 ring-white/70 scale-105" : "opacity-80 hover:opacity-100"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content Area: Split 2-Pane Screen */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden">
          {/* LEFT PANE: POKEMON LIST (45% width on desktop) */}
          <div className="w-full lg:w-[42%] xl:w-[38%] flex flex-col bg-[#241105]/70 rounded-2xl border-2 border-[#381807] p-2.5 overflow-hidden">
            {/* Header info bar */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#3d1d0a] text-[10px] font-mono text-[#cbb393]">
              <span>
                SHOWING:{" "}
                <span className="font-bold text-[#ffe272]">
                  {filteredPokemon.length}
                </span>{" "}
                OF {pokemonList.length}
              </span>
              <span>CLICK TO INSPECT</span>
            </div>

            {/* Scrollable Pokemon Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 custom-scrollbar">
              {isLoading ? (
                <div className="py-24 flex flex-col items-center justify-center gap-3">
                  <div className="relative h-12 w-12 animate-spin">
                    <div className="h-full w-full rounded-full border-4 border-t-[#ef4444] border-r-[#ef4444] border-b-white border-l-white shadow-lg" />
                  </div>
                  <span className="font-press-start text-xs text-[#ffe272] animate-pulse">
                    Scanning Pokédex Database...
                  </span>
                </div>
              ) : loadError ? (
                <div className="py-20 text-center text-[#f87171] space-y-2">
                  <p className="font-press-start text-xs">{loadError}</p>
                  <button
                    type="button"
                    onClick={loadPokedex}
                    className="px-4 py-1.5 rounded-xl bg-[#534036] text-[#ffe272] text-xs font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : filteredPokemon.length === 0 ? (
                <div className="py-20 text-center text-[#cbb393]">
                  <p className="font-press-start text-xs mb-1">No Pokémon Found</p>
                  <p className="text-xs">Try adjusting your search query or filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-2">
                  {filteredPokemon.map((poke) => {
                    const isSelected = selectedPokemon?.id === poke.id;
                    return (
                      <button
                        key={poke.id}
                        type="button"
                        onClick={() => handleSelectPokemon(poke.id)}
                        className={`group cursor-pointer p-2.5 rounded-xl flex items-center gap-2.5 transition-all text-left border-2 ${
                          isSelected
                            ? "bg-[#552c14] border-[#ffe272] shadow-[0_0_10px_rgba(255,226,114,0.4)] translate-x-1"
                            : "bg-[#331707] hover:bg-[#42200b] border-[#220d03] hover:border-[#67381b]"
                        }`}
                      >
                        {/* Sprite Thumbnail */}
                        <div className="h-12 w-12 flex-shrink-0 relative flex items-center justify-center bg-black/30 rounded-lg p-0.5 border border-[#4a2612]">
                          <PokemonSprite
                            pokemonId={poke.pokedex_id}
                            name={poke.name}
                            size={44}
                            className="drop-shadow"
                          />
                        </div>

                        {/* Name & Types */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[9px] font-bold text-[#cbb393]/70">
                              #{String(poke.pokedex_id).padStart(3, "0")}
                            </span>
                            {poke.isstarter && (
                              <span className="text-[8px] bg-[#065f46] text-[#6ee7b7] px-1 py-0.2 rounded font-black">
                                STARTER
                              </span>
                            )}
                          </div>
                          <h3 className="font-press-start text-[10px] text-[#ffe272] truncate uppercase">
                            {poke.name}
                          </h3>

                          {/* Types list */}
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {poke.types.map((t) => {
                              const upper = t.toUpperCase();
                              const badgeStyle =
                                TYPE_BADGE_COLORS[upper] || "bg-stone-600 text-white";
                              return (
                                <span
                                  key={t}
                                  className={`text-[7px] font-black uppercase px-1.5 py-0.2 rounded border ${badgeStyle}`}
                                >
                                  {upper}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* BST Stat badge */}
                        <div className="text-right flex-shrink-0">
                          <span className="block text-[8px] font-mono text-[#cbb393]">
                            BST
                          </span>
                          <span className="font-press-start text-[9px] text-[#86efac]">
                            {poke.total_stats}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANE: POKEDEX INSPECTOR DEVICE (58-62% width on desktop) */}
          <div className="flex-1 flex flex-col bg-[#1e0e04] rounded-2xl border-2 border-[#3d1d0a] p-3 sm:p-4 overflow-hidden shadow-[inset_0_4px_12px_rgba(0,0,0,0.8)]">
            {selectedPokemon ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Inspector Top Device Screen */}
                <div className="bg-[#2c1407] rounded-2xl border-2 border-[#451f0b] p-3 sm:p-4 mb-3 shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    {/* Sprite Display Box */}
                    <div className="relative h-24 w-24 sm:h-28 sm:w-28 flex-shrink-0 rounded-2xl bg-[#160a02] border-2 border-[#3b1906] flex items-center justify-center p-2 shadow-inner">
                      <PokemonSprite
                        pokemonId={selectedPokemon.pokedex_id}
                        name={selectedPokemon.name}
                        size={88}
                        view={spriteView}
                        animated={animatedSprites}
                        className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.9)]"
                      />

                      {/* Small view switchers */}
                      <div className="absolute bottom-1 right-1 flex items-center gap-0.5 bg-black/60 rounded px-1">
                        <button
                          type="button"
                          onClick={() => setSpriteView(spriteView === "front" ? "back" : "front")}
                          className="text-[8px] font-mono text-[#ffe272] hover:text-white cursor-pointer"
                          title="Toggle front/back view"
                        >
                          {spriteView === "front" ? "FRONT" : "BACK"}
                        </button>
                        <span className="text-[8px] text-[#a89582]">|</span>
                        <button
                          type="button"
                          onClick={() => setAnimatedSprites(!animatedSprites)}
                          className="text-[8px] font-mono text-[#ffe272] hover:text-white cursor-pointer"
                          title="Toggle animation"
                        >
                          {animatedSprites ? "ANIM" : "STATIC"}
                        </button>
                      </div>
                    </div>

                    {/* Pokemon Title & Details */}
                    <div className="flex-1 min-w-[180px]">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-mono text-xs sm:text-sm font-black text-[#cbb393]">
                          #{String(selectedPokemon.pokedex_id).padStart(3, "0")}
                        </span>
                        {selectedPokemon.isstarter && (
                          <span className="text-[9px] bg-[#065f46] text-[#6ee7b7] border border-[#10b981] px-2 py-0.5 rounded-full font-black">
                            🌟 STARTER SPECIES
                          </span>
                        )}
                        {selectedPokemon.evolves_from && (
                          <span className="text-[9px] bg-[#312e81] text-[#c7d2fe] border border-[#6366f1] px-2 py-0.5 rounded-full font-black">
                            EVOLVED FROM {selectedPokemon.evolves_from.name.toUpperCase()}
                          </span>
                        )}
                      </div>

                      <h2 className="font-press-start text-base sm:text-2xl text-[#ffe272] uppercase tracking-wider drop-shadow-[2px_2px_0_#2b1203]">
                        {selectedPokemon.name}
                      </h2>

                      {/* Type Badges */}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {selectedPokemon.types.map((t) => {
                          const upper = t.toUpperCase();
                          const badgeStyle =
                            TYPE_BADGE_COLORS[upper] || "bg-stone-600 text-white";
                          return (
                            <span
                              key={t}
                              className={`text-[10px] sm:text-xs font-black uppercase px-3 py-1 rounded-lg border shadow-sm ${badgeStyle}`}
                            >
                              {upper}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Cycle Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrevPokemon}
                        className="cursor-pointer px-3 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] active:scale-95 border-2 border-[#261206] text-xs font-black text-[#ffe272] shadow-sm uppercase"
                      >
                        ◀ PREV
                      </button>
                      <button
                        type="button"
                        onClick={handleNextPokemon}
                        className="cursor-pointer px-3 py-2 rounded-xl bg-[#3e2010] hover:bg-[#4a2714] active:scale-95 border-2 border-[#261206] text-xs font-black text-[#ffe272] shadow-sm uppercase"
                      >
                        NEXT ▶
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inspector Navigation Tabs */}
                <div className="flex items-center gap-2 mb-3 border-b-2 border-[#381807] pb-2 flex-wrap">
                  {(
                    [
                      { key: "attacks", label: "⚔️ ATTACKS & MOVES", count: selectedPokemon.all_attacks.length },
                      { key: "evolutions", label: "🧬 EVOLUTION CHAIN", count: null },
                      { key: "stats", label: "📊 BASE STATS", count: `BST ${selectedPokemon.total_stats}` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        sfx.playTabClick();
                        setInspectorTab(tab.key);
                      }}
                      className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all uppercase ${
                        inspectorTab === tab.key
                          ? "bg-[#ff9e1f] text-[#381a07] border-2 border-[#d4a82a] shadow-[0_3px_0_#996f08] -translate-y-0.5"
                          : "bg-[#2b1407] text-[#cbb393] hover:text-[#ffe272] border-2 border-[#1c0c04] hover:bg-[#381a0a]"
                      }`}
                    >
                      {tab.label} {tab.count ? `(${tab.count})` : ""}
                    </button>
                  ))}
                </div>

                {/* Inspector Scrollable Tab Body */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 custom-scrollbar">
                  {/* TAB 1: ATTACKS & MOVES */}
                  {inspectorTab === "attacks" && (
                    <div className="space-y-5">
                      {/* Section 1: Starting / Currently Having Attacks */}
                      <div>
                        <div className="flex items-center gap-2 bg-[#2a1306] px-3 py-1.5 rounded-xl border border-[#451f0b] mb-2.5">
                          <span className="text-[10px] font-black uppercase text-[#86efac] bg-[#064e3b] px-2 py-0.5 rounded border border-[#059669]">
                            ACTIVE STARTING MOVES
                          </span>
                          <span className="font-press-start text-[10px] text-[#ffe272] uppercase tracking-wider">
                            ATTACKS ALREADY OWNED (LV. 1)
                          </span>
                        </div>

                        {selectedPokemon.initial_attacks.length === 0 ? (
                          <p className="text-xs font-mono text-[#cbb393]/70 pl-2">
                            No base starting attacks recorded.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {selectedPokemon.initial_attacks.map((atk) => (
                              <AttackCard key={atk.id} attack={atk} badgeLabel="INITIAL MOVE" />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Section 2: Level-Up Learnable Moves */}
                      <div>
                        <div className="flex items-center gap-2 bg-[#2a1306] px-3 py-1.5 rounded-xl border border-[#451f0b] mb-2.5">
                          <span className="text-[10px] font-black uppercase text-[#fef08a] bg-[#78350f] px-2 py-0.5 rounded border border-[#d97706]">
                            LEVEL-UP PROGRESSION
                          </span>
                          <span className="font-press-start text-[10px] text-[#ffe272] uppercase tracking-wider">
                            ATTACKS LEARNED BY LEVEL
                          </span>
                        </div>

                        {selectedPokemon.level_up_attacks.length === 0 ? (
                          <p className="text-xs font-mono text-[#cbb393]/70 pl-2">
                            No further level-up attacks for this species.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {selectedPokemon.level_up_attacks.map((atk) => (
                              <AttackCard
                                key={atk.id}
                                attack={atk}
                                badgeLabel={`UNLOCKS AT LV. ${atk.unlock_level}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Section 3: TM Moves */}
                      {selectedPokemon.tm_attacks.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 bg-[#2a1306] px-3 py-1.5 rounded-xl border border-[#451f0b] mb-2.5">
                            <span className="text-[10px] font-black uppercase text-[#c7d2fe] bg-[#312e81] px-2 py-0.5 rounded border border-[#6366f1]">
                              TECHNICAL MACHINES
                            </span>
                            <span className="font-press-start text-[10px] text-[#ffe272] uppercase tracking-wider">
                              TM & SPECIAL MOVE COMPATIBILITY
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {selectedPokemon.tm_attacks.map((atk) => (
                              <AttackCard key={atk.id} attack={atk} badgeLabel="TEACHABLE BY TM" />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: EVOLUTION CHAIN */}
                  {inspectorTab === "evolutions" && (
                    <div className="bg-[#2a1306] rounded-2xl border border-[#451f0b] p-4">
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#3d1d0a] pb-2">
                        <span className="font-press-start text-xs text-[#ffe272] uppercase">
                          EVOLUTIONARY LINEAGE & CONDITIONS
                        </span>
                        <span className="text-[10px] font-mono text-[#cbb393]">
                          CLICK ANY SPECIES TO SWITCH INSPECTOR
                        </span>
                      </div>

                      {/* Evolution Tree Component */}
                      <EvolutionTree
                        tree={selectedPokemon.evolution_tree}
                        currentPokemonId={selectedPokemon.id}
                        onSelectPokemon={handleSelectPokemon}
                      />
                    </div>
                  )}

                  {/* TAB 3: BASE STATS */}
                  {inspectorTab === "stats" && (
                    <div className="bg-[#2a1306] rounded-2xl border border-[#451f0b] p-4 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#3d1d0a] pb-2">
                        <span className="font-press-start text-xs text-[#ffe272] uppercase">
                          SPECIES COMBAT ATTRIBUTES
                        </span>
                        <span className="font-press-start text-xs text-[#86efac]">
                          BST: {selectedPokemon.total_stats}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <StatBar label="HP" value={selectedPokemon.hp} max={255} color="bg-[#22c55e]" />
                        <StatBar label="ATTACK" value={selectedPokemon.attack} max={190} color="bg-[#ef4444]" />
                        <StatBar label="DEFENSE" value={selectedPokemon.defense} max={230} color="bg-[#f97316]" />
                        <StatBar
                          label="SP. ATK"
                          value={selectedPokemon.special_attack}
                          max={194}
                          color="bg-[#3b82f6]"
                        />
                        <StatBar
                          label="SP. DEF"
                          value={selectedPokemon.special_defense}
                          max={230}
                          color="bg-[#a855f7]"
                        />
                        <StatBar label="SPEED" value={selectedPokemon.speed} max={180} color="bg-[#ec4899]" />
                      </div>

                      <div className="pt-2 border-t border-[#3d1d0a] text-center">
                        <p className="text-[11px] font-mono text-[#cbb393]">
                          Total Base Stat Total (BST):{" "}
                          <span className="font-bold text-[#ffe272]">
                            {selectedPokemon.total_stats}
                          </span>{" "}
                          • Higher BST gives your Pokémon combat superiority in battle arena.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[#cbb393] font-press-start text-xs">
                Select a Pokémon to view archive details.
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-3 sm:pt-4 mt-2 border-t border-[#4a2612] flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => {
              sfx.playBack();
              onClose();
            }}
            className="cursor-pointer px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#ff9e1f] hover:bg-[#ffa733] active:translate-y-1 border-2 border-[#3d1b00] text-xs sm:text-sm font-black text-[#fffde8] tracking-wider uppercase shadow-[0_4px_0_#2b1203] transition-transform"
          >
            ← BACK
          </button>

          <div className="flex-1 text-center min-w-[200px]">
            <span className="font-press-start text-[10px] sm:text-xs text-[#ffe272] drop-shadow-[1px_1px_0_#2b1203]">
              POKÉDEX READY • ARCHIVE ONLINE
            </span>
          </div>

          <div className="hidden sm:block text-[11px] font-bold text-[#cbb393]/80">
            NATIONAL ENCYCLOPEDIA
          </div>
        </div>
      </div>
    </div>
  );
}

function AttackCard({
  attack,
  badgeLabel,
}: {
  attack: PokedexAttack;
  badgeLabel: string;
}) {
  const cat = attack.category.toLowerCase();
  const catConf = MOVE_CATEGORY_CONFIG[cat] || MOVE_CATEGORY_CONFIG.physical;
  const upperType = attack.type.toUpperCase();
  const typeBadge = TYPE_BADGE_COLORS[upperType] || "bg-stone-600 text-white";

  return (
    <div className="p-3 rounded-xl bg-[#331707] border-2 border-[#261206] shadow-sm flex flex-col justify-between hover:border-[#522b15] transition-colors">
      <div>
        {/* Method Badge & Type */}
        <div className="flex items-center justify-between gap-1 mb-1.5">
          <span className="text-[8px] font-mono font-bold text-[#cbb393] bg-black/40 px-1.5 py-0.5 rounded border border-white/10 uppercase">
            {badgeLabel}
          </span>
          <div className="flex items-center gap-1">
            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${typeBadge}`}>
              {upperType}
            </span>
            <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded border ${catConf.style}`}>
              {catConf.icon} {catConf.label}
            </span>
          </div>
        </div>

        {/* Attack Name */}
        <h4 className="font-press-start text-xs text-[#ffe272] uppercase tracking-wide">
          {attack.name}
        </h4>

        {/* Description or Effect */}
        {attack.description && (
          <p className="text-[11px] font-sans text-[#d6c7af] mt-1 line-clamp-2">
            {attack.description}
          </p>
        )}
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between text-[10px] font-mono mt-2 pt-1.5 border-t border-[#4a2612] text-[#cbb393]">
        <span>
          PWR:{" "}
          <strong className="text-[#fef3c7]">
            {attack.damage !== null && attack.damage > 0 ? attack.damage : "—"}
          </strong>
        </span>
        <span>
          ACC:{" "}
          <strong className="text-[#fef3c7]">
            {attack.accuracy !== null ? `${attack.accuracy}%` : "—"}
          </strong>
        </span>
        <span>
          PP: <strong className="text-[#fef3c7]">{attack.pp}</strong>
        </span>
      </div>
    </div>
  );
}

function StatBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min(100, Math.round((value / max) * 100));

  return (
    <div className="flex items-center gap-3 text-xs font-mono">
      <span className="w-16 sm:w-20 font-bold text-[#cbb393] uppercase text-[10px] sm:text-xs">
        {label}
      </span>
      <span className="w-10 text-right font-black text-[#ffe272] text-[11px] sm:text-xs">
        {value}
      </span>
      <div className="flex-1 h-3 rounded-full bg-black/60 overflow-hidden border border-white/10 relative">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

