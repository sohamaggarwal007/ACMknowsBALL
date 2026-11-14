
export type PokemonType =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

// Pokemon move structure
export interface PokemonMove {
  id: string;
  name: string;
  type: PokemonType;
  power: number;
  accuracy: number;
  category: "physical" | "special" | "status";
}

// Pokemon battle stats
export interface PokemonStats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

// Battle-ready Pokemon structure
export interface Pokemon {
  id: string;
  pokemon_name: string;
  pokemon_number: number;
  image_url: string;
  types: PokemonType[];
  stats: PokemonStats;
  moves: PokemonMove[];
  is_released: boolean;
}

// Existing database structure
export interface OwnedPokemon {
  id: string;
  species_id: string;
  level: number;
  current_hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  experience: number;
  is_starter: boolean;
  is_released?: boolean;
}

// Existing Pokemon species table
export interface PokemonSpecies {
  id: string;
  name: string;
  type: string;
  image_url: string;
}

// Combined database record
export interface PokemonCardData extends OwnedPokemon {
  species: PokemonSpecies;
  moves?: PokemonMove[];
}

// Battle scoring
export type BattleResult = "win" | "draw" | "loss";

export const BATTLE_POINTS: Record<BattleResult, number> = {
  win: 3,
  draw: 1,
  loss: 0,
};

// Game rules
export const TEAM_SIZE = 3;
export const COLLECTION_SIZE = 6;
