export const getHpBarColor = (pct: number): string => {
  if (pct > 50) return "bg-[#22c55e]";
  if (pct > 20) return "bg-[#eab308]";
  return "bg-[#ef4444]";
};

export const getTypeBadgeStyle = (type?: string): string => {
  const t = (type || "normal").toLowerCase();
  switch (t) {
    case "fire": return "bg-[#ef4444] text-white";
    case "water": return "bg-[#3b82f6] text-white";
    case "grass": return "bg-[#22c55e] text-white";
    case "electric": return "bg-[#eab308] text-black";
    case "ice": return "bg-[#06b6d4] text-white";
    case "fighting": return "bg-[#b91c1c] text-white";
    case "poison": return "bg-[#a855f7] text-white";
    case "ground": return "bg-[#d97706] text-white";
    case "flying": return "bg-[#0284c7] text-white";
    case "psychic": return "bg-[#ec4899] text-white";
    case "bug": return "bg-[#84cc16] text-white";
    case "rock": return "bg-[#78716c] text-white";
    case "ghost": return "bg-[#6366f1] text-white";
    case "dragon": return "bg-[#7c3aed] text-white";
    case "dark": return "bg-[#334155] text-white";
    case "steel": return "bg-[#64748b] text-white";
    case "fairy": return "bg-[#f472b6] text-white";
    default: return "bg-[#6b7280] text-white";
  }
};

export const resolveCleanName = (poke: any, fallback = "POKÉMON"): string => {
  if (!poke) return fallback;
  const name = poke.nickname?.trim() || poke.pokemon?.name?.trim() || poke.name?.trim() || poke.species_name?.trim();
  return name || fallback;
};

export const resolvePokedexId = (poke: any, fallback: number): number | string => {
  const raw = poke?.sprite_url ?? poke?.pokemon?.sprite_url ?? poke?.pokedex_id ?? poke?.pokemon?.pokedex_id;
  if (raw && !isNaN(Number(raw)) && Number(raw) > 0 && Number(raw) <= 1025) {
    return Number(raw);
  }
  const name = String(poke?.name || poke?.pokemon?.name || poke?.nickname || "").toLowerCase().trim();
  if (name && name !== "null" && name !== "undefined" && name !== "pokémon" && name !== "pokemon") {
    return name;
  }
  return fallback;
};
