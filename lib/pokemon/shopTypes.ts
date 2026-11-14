
export type PokemonRarity =
  | "Common"
  | "Uncommon"
  | "Rare"
  | "Epic"
  | "Legendary";

export interface ShopPokemon {
  id: string;
  name: string;
  type: string;
  image_url: string;
  price: number;
  rarity: PokemonRarity;
  hp: number;
  attack: number;
  defense: number;
}
