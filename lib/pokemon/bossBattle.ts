
import type { PokemonType } from "@/lib/pokemon/types";

export interface BossMove {
  id: string;
  name: string;
  type: PokemonType;
  power: number;
  accuracy: number;
}

export interface BossTeamPokemon {
  id: string;
  name: string;
  image_url: string;
  type: string;
  level: number;
  current_hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  moves: BossMove[];
}

export interface BossState {
  boss: {
    name: "Mewtwo";
    image_url: string;
    current_hp: number;
    max_hp: number;
    attack: number;
    defense: number;
    phase: 1 | 2;
  };
  team: BossTeamPokemon[];
  active_index: number;
  turn: number;
  log: string[];
  status: "active" | "won" | "lost";
}

export const MEWTWO_IMAGE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png";

export const MEWTWO_MAX_HP = 900;

export const MEWTWO_MOVES: BossMove[] = [
  {
    id: "psychic",
    name: "Psychic",
    type: "psychic",
    power: 95,
    accuracy: 95,
  },
  {
    id: "shadow-ball",
    name: "Shadow Ball",
    type: "ghost",
    power: 85,
    accuracy: 95,
  },
  {
    id: "aura-sphere",
    name: "Aura Sphere",
    type: "fighting",
    power: 80,
    accuracy: 100,
  },
  {
    id: "psystrike",
    name: "Psystrike",
    type: "psychic",
    power: 120,
    accuracy: 85,
  },
];

const VALID_TYPES: PokemonType[] = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic",
  "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

export function normalisePokemonType(value: string): PokemonType[] {
  return value
    .toLowerCase()
    .split(/[\/,\s]+/)
    .map((item) => item.trim())
    .filter((item): item is PokemonType =>
      VALID_TYPES.includes(item as PokemonType)
    );
}

export function getMovesForPokemon(type: string): BossMove[] {
  const types = normalisePokemonType(type);
  const mainType = types[0] || "normal";

  return [
    {
      id: `${mainType}-strike`,
      name: `${mainType[0].toUpperCase()}${mainType.slice(1)} Strike`,
      type: mainType,
      power: 75,
      accuracy: 95,
    },
    {
      id: "power-hit",
      name: "Power Hit",
      type: "normal",
      power: 60,
      accuracy: 100,
    },
  ];
}

export function calculateBossDamage(
  attack: number,
  defense: number,
  power: number,
  effectiveness: number,
  phaseMultiplier = 1
): number {
  const randomFactor = 0.9 + Math.random() * 0.1;

  const baseDamage =
    (power * Math.max(1, attack)) /
    Math.max(1, attack + defense);

  return Math.max(
    1,
    Math.floor(
      baseDamage * 2.5 * effectiveness *
      phaseMultiplier * randomFactor
    )
  );
}

export function getActiveTeamIndex(state: BossState): number {
  return state.team.findIndex(
    (pokemon) => pokemon.current_hp > 0
  );
}
