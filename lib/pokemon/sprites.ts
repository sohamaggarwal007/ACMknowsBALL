/**
 * Centralized utility for Pokemon and Item sprite URLs.
 * Uses PokeAPI assets with automatic fallbacks.
 */

export const POKEMON_SPRITE_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet";

export const ITEM_SPRITE_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dream-world";

export const ITEM_FALLBACK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";

/**
 * Normalizes an item or Pokemon name into a PokeAPI kebab-case slug.
 * e.g., "Super Potion" -> "super-potion", "poke_ball" -> "poke-ball"
 */
export function formatAssetSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/**
 * Returns the Scarlet & Violet Generation IX WebP sprite for a given Pokemon ID.
 * Example: getPokemonSpriteUrl(1) -> ".../scarlet-violet/1.webp"
 */
export function getPokemonSpriteUrl(id: number | string): string {
  if (typeof id === "string" && (id.startsWith("http://") || id.startsWith("https://") || id.startsWith("/"))) {
    return id;
  }
  const numericId = typeof id === "string" ? id.trim() : id;
  return `${POKEMON_SPRITE_BASE_URL}/${numericId}.webp`;
}

/**
 * Returns the Scarlet & Violet Generation IX WebP back sprite for battle screens.
 * Example: getPokemonBackSpriteUrl(208) -> ".../scarlet-violet/back/208.webp"
 */
export function getPokemonBackSpriteUrl(id: number | string): string {
  const numericId = typeof id === "string" ? id.trim() : id;
  return `${POKEMON_SPRITE_BASE_URL}/back/${numericId}.webp`;
}

/**
 * Fallback standard front sprite (Gen 1-7 compatible if a Gen 8 asset is missing).
 */
export function getPokemonFallbackSpriteUrl(id: number | string): string {
  const numericId = typeof id === "string" ? id.trim() : id;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${numericId}.png`;
}

/**
 * Fallback standard back sprite (Gen 1-7 compatible).
 * Example: getPokemonFallbackBackSpriteUrl(208) -> ".../sprites/pokemon/back/208.png"
 */
export function getPokemonFallbackBackSpriteUrl(id: number | string): string {
  const numericId = typeof id === "string" ? id.trim() : id;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${numericId}.png`;
}

/**
 * Returns the Dream World PNG sprite for a given item name or slug.
 * Example: getItemSpriteUrl("potion") -> ".../sprites/items/dream-world/potion.png"
 */
export function getItemSpriteUrl(itemIdentifier: string): string {
  if (
    typeof itemIdentifier === "string" &&
    (itemIdentifier.startsWith("http://") ||
      itemIdentifier.startsWith("https://") ||
      itemIdentifier.startsWith("/"))
  ) {
    return itemIdentifier;
  }
  const slug = formatAssetSlug(itemIdentifier);
  return `${ITEM_SPRITE_BASE_URL}/${slug}.png`;
}

/**
 * Fallback standard pixel sprite for items that don't have Dream World artwork.
 * Example: getItemFallbackSpriteUrl("potion") -> ".../sprites/items/potion.png"
 */
export function getItemFallbackSpriteUrl(itemIdentifier: string): string {
  if (
    typeof itemIdentifier === "string" &&
    (itemIdentifier.startsWith("http://") ||
      itemIdentifier.startsWith("https://") ||
      itemIdentifier.startsWith("/"))
  ) {
    return itemIdentifier;
  }
  const slug = formatAssetSlug(itemIdentifier);
  return `${ITEM_FALLBACK_BASE_URL}/${slug}.png`;
}

