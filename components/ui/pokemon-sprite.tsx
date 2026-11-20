"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  getPokemonSpriteUrl,
  getPokemonBackSpriteUrl,
} from "@/lib/pokemon/sprites";
import { getPokemonScaleFactor } from "@/lib/pokemon/heights";

export interface PokemonSpriteProps {
  pokemonId?: number | string;
  src?: string;
  name: string;
  view?: "front" | "back";
  size?: number;
  className?: string;
  priority?: boolean;
  animated?: boolean;
  scaleByHeight?: boolean;
}

const POKEMON_NAME_TO_ID: Record<string, number> = {
  bulbasaur: 1, ivysaur: 2, venusaur: 3,
  charmander: 4, charmeleon: 5, charizard: 6,
  squirtle: 7, wartortle: 8, blastoise: 9,
  caterpie: 10, metapod: 11, butterfree: 12,
  weedle: 13, kakuna: 14, beedrill: 15,
  pidgey: 16, pidgeotto: 17, pidgeot: 18,
  rattata: 19, raticate: 20,
  spearow: 21, fearow: 22,
  ekans: 23, arbok: 24,
  pikachu: 25, raichu: 26,
  sandshrew: 27, sandslash: 28,
  nidoran: 29, nidorina: 30, nidoqueen: 31,
  clefairy: 35, clefable: 36,
  vulpix: 37, ninetales: 38,
  jigglypuff: 39, wigglytuff: 40,
  zubat: 41, golbat: 42,
  oddish: 43, gloom: 44, vileplume: 45,
  psyduck: 54, golduck: 55,
  mankey: 56, primeape: 57,
  growlithe: 58, arcanine: 59,
  poliwag: 60, poliwhirl: 61, poliwrath: 62,
  abra: 63, kadabra: 64, alakazam: 65,
  machop: 66, machoke: 67, machamp: 68,
  gastly: 92, haunter: 93, gengar: 94,
  onix: 95, drowzee: 96, hypno: 97,
  krabby: 98, kingler: 99,
  voltorb: 100, electrode: 101,
  exeggcute: 102, exeggutor: 103,
  cubone: 104, marowak: 105,
  hitmonlee: 106, hitmonchan: 107,
  lickitung: 108, koffing: 109, weezing: 110,
  rhyhorn: 111, rhydon: 112,
  chansey: 113, tangela: 114, kangaskhan: 115,
  horsea: 116, seadra: 117,
  goldeen: 118, seaking: 119,
  staryu: 120, starmie: 121,
  scyther: 123, jynx: 124, electabuzz: 125, magmar: 126,
  pinsir: 127, tauros: 128, magikarp: 129, gyarados: 130,
  lapras: 131, ditto: 132, eevee: 133, vaporeon: 134,
  jolteon: 135, flareon: 136, porygon: 137,
  omanyte: 138, omastar: 139, kabuto: 140, kabutops: 141,
  aerodactyl: 142, snorlax: 143,
  articuno: 144, zapdos: 145, moltres: 146,
  dratini: 147, dragonair: 148, dragonite: 149,
  mewtwo: 150, mew: 151,
  chikorita: 152, bayleef: 153, meganium: 154,
  cyndaquil: 155, quilava: 156, typhlosion: 157,
  totodile: 158, croconaw: 159, feraligatr: 160,
  pichu: 172,
  espeon: 196, umbreon: 197,
  steelix: 208,
  treecko: 252, grovyle: 253, sceptile: 254,
  torchic: 255, combusken: 256, blaziken: 257,
  mudkip: 258, marshtomp: 259, swampert: 260,
  turtwig: 387, grotle: 388, torterra: 389,
  chimchar: 390, monferno: 391, infernape: 392,
  piplup: 393, prinplup: 394, empoleon: 395,
  munchlax: 446, riolu: 447, lucario: 448,
  leafeon: 470, glaceon: 471,
  froakie: 656, frogadier: 657, greninja: 658,
  sylveon: 700,
  goomy: 704, sliggoo: 705, goodra: 706,
  grookey: 810, thwackey: 811, rillaboom: 812,
  scorbunny: 813, raboot: 814, cinderace: 815,
  sobble: 816, drizzile: 817, inteleon: 818,
};

export default function PokemonSprite({
  pokemonId,
  src,
  name,
  view = "front",
  size = 112,
  className = "",
  priority = false,
  animated = false,
  scaleByHeight = false,
}: PokemonSpriteProps) {
  const targetSource = src || pokemonId || 1;
  let resolvedId: string | number = 25;
  const isHttpUrl =
    typeof targetSource === "string" &&
    (targetSource.startsWith("http://") || targetSource.startsWith("https://"));

  if (isHttpUrl) {
    resolvedId = targetSource;
  } else if (typeof targetSource === "number" && targetSource > 0 && targetSource <= 1025) {
    resolvedId = targetSource;
  } else if (typeof targetSource === "string") {
    const trimmed = targetSource.trim();
    // Check if pure integer digits
    if (/^\d+$/.test(trimmed) && Number(trimmed) <= 1025) {
      resolvedId = parseInt(trimmed, 10);
    } else if (name && POKEMON_NAME_TO_ID[name.toLowerCase().trim()]) {
      resolvedId = POKEMON_NAME_TO_ID[name.toLowerCase().trim()];
    } else {
      const match = trimmed.match(/(\d+)(?:\.png|\.webp|\.gif)?$/);
      if (match && Number(match[1]) <= 1025) {
        resolvedId = parseInt(match[1], 10);
      } else if (name && POKEMON_NAME_TO_ID[name.toLowerCase().trim()]) {
        resolvedId = POKEMON_NAME_TO_ID[name.toLowerCase().trim()];
      } else {
        resolvedId = 25; // Default Pikachu
      }
    }
  } else if (name && POKEMON_NAME_TO_ID[name.toLowerCase().trim()]) {
    resolvedId = POKEMON_NAME_TO_ID[name.toLowerCase().trim()];
  }

  const isBack = view === "back";
  const webpUrl = isBack
    ? `/pokemon_sprites/back/${resolvedId}.webp`
    : `/pokemon_sprites/${resolvedId}.webp`;
  const gifUrl = isBack
    ? `/pokemon_sprites/back/${resolvedId}.gif`
    : `/pokemon_sprites/${resolvedId}.gif`;
  const pngUrl = isBack
    ? `/pokemon_sprites/back/${resolvedId}.png`
    : `/pokemon_sprites/${resolvedId}.png`;

  // Local Animated Resolution Order: Animated WebP (Gen 9) -> Animated GIF (Showdown) -> Animated/Static PNG (Gen 8)
  const initialUrl = isHttpUrl ? (targetSource as string) : webpUrl;
  const [currentSrc, setCurrentSrc] = useState(initialUrl);
  const [prevUrl, setPrevUrl] = useState(initialUrl);
  const [hasError, setHasError] = useState(false);

  // Sync state if props change
  if (initialUrl !== prevUrl) {
    setPrevUrl(initialUrl);
    setCurrentSrc(initialUrl);
    setHasError(false);
  }

  const handleError = () => {
    if (currentSrc === webpUrl) {
      setCurrentSrc(gifUrl);
    } else if (currentSrc === gifUrl) {
      setCurrentSrc(pngUrl);
    } else {
      setHasError(true);
    }
  };

  const scale = scaleByHeight ? getPokemonScaleFactor(resolvedId || name) : 1;
  const effectiveSize = Math.round(size * scale);

  if (hasError) {
    return (
      <div
        className="flex items-center justify-center rounded-full border-2 border-[#18242b] shadow-[0_3px_0_#000]"
        style={{
          width: `${effectiveSize}px`,
          height: `${effectiveSize}px`,
          backgroundImage:
            "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
        }}
        title={`${name} (sprite unavailable)`}
      />
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={name}
      width={effectiveSize}
      height={effectiveSize}
      style={{
        width: `${effectiveSize}px`,
        height: `${effectiveSize}px`,
      }}
      priority={priority}
      unoptimized={true}
      onError={handleError}
      className={`object-contain [image-rendering:pixelated] select-none ${className}`}
    />
  );
}
