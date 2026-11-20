/**
 * Centralized utility for local Pokemon sprite URLs.
 * Fetches sprites locally from public/pokemon_sprites/ using numeric Pokedex IDs.
 */

export const LOCAL_POKEMON_SPRITE_DIR = "/pokemon_sprites";

export const ITEM_SPRITE_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dream-world";

export const ITEM_FALLBACK_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";

/**
 * Normalizes an item or Pokemon name into a kebab-case slug.
 * e.g., "Super Potion" -> "super-potion", "bulbasaur" -> "bulbasaur"
 */
export function formatAssetSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/**
 * Returns the local front sprite URL for a given Pokemon ID.
 * Defaults to .webp (Gen 9 animated WebP).
 * Example: getPokemonSpriteUrl(1) -> "/pokemon_sprites/1.webp"
 */
export function getPokemonSpriteUrl(id: number | string, ext = "webp"): string {
  if (typeof id === "string" && (id.startsWith("http://") || id.startsWith("https://") || id.startsWith("/"))) {
    return id;
  }
  const numericId = typeof id === "string" ? id.trim() : id;
  return `${LOCAL_POKEMON_SPRITE_DIR}/${numericId}.${ext}`;
}

/**
 * Returns the local back sprite URL for battle screens.
 * Defaults to .webp (Gen 9 animated WebP back).
 * Example: getPokemonBackSpriteUrl(208) -> "/pokemon_sprites/back/208.webp"
 */
export function getPokemonBackSpriteUrl(id: number | string, ext = "webp"): string {
  if (typeof id === "string" && (id.startsWith("http://") || id.startsWith("https://") || id.startsWith("/"))) {
    return id;
  }
  const numericId = typeof id === "string" ? id.trim() : id;
  return `${LOCAL_POKEMON_SPRITE_DIR}/back/${numericId}.${ext}`;
}

export const getPokemonLocalSpriteUrl = getPokemonSpriteUrl;
export const getPokemonLocalBackSpriteUrl = getPokemonBackSpriteUrl;
export const getPokemonFallbackSpriteUrl = getPokemonSpriteUrl;
export const getPokemonFallbackBackSpriteUrl = getPokemonBackSpriteUrl;
export const getPokemonGen8SpriteUrl = getPokemonSpriteUrl;
export const getPokemonGen8BackSpriteUrl = getPokemonBackSpriteUrl;
export const getPokemonHomeSpriteUrl = getPokemonSpriteUrl;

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

