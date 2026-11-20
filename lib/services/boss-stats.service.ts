import type { SupabaseClient } from "@supabase/supabase-js";
import { redis } from "../redis.js";

export interface BossMoveConfig {
  name: string;
  damage: number;
  type: string;
  category: "physical" | "special" | "status";
  heal?: number;
}

export interface BossStatsConfig {
  id: "articuno" | "zapdos" | "moltres" | "mewtwo" | string;
  name: string;
  title: string;
  stage: number;
  pokedexId: number;
  type: string;
  type2: string | null;
  level: number;
  maxHp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  moves: BossMoveConfig[];
  rewards: {
    score: number;
    coins: number;
    xp: number;
    unlocksStage?: number;
  };
}

export interface UserBossProgress {
  defeated: string[];
  fought: string[];
}

export const DEFAULT_BOSS_STATS: Record<string, BossStatsConfig> = {
  articuno: {
    id: "articuno",
    name: "ARTICUNO",
    title: "The Freeze Pokémon",
    stage: 1,
    pokedexId: 144,
    type: "ice",
    type2: "flying",
    level: 25,
    maxHp: 1200,
    attack: 85,
    defense: 100,
    special_attack: 95,
    special_defense: 125,
    speed: 85,
    moves: [
      { name: "ICE BEAM", damage: 90, type: "ice", category: "special" },
      { name: "BLIZZARD", damage: 110, type: "ice", category: "special" },
      { name: "AERIAL ACE", damage: 60, type: "flying", category: "physical" },
      { name: "ROOST", damage: 0, type: "flying", category: "status", heal: 150 },
    ],
    rewards: {
      score: 250,
      coins: 150,
      xp: 1800,
      unlocksStage: 2,
    },
  },
  zapdos: {
    id: "zapdos",
    name: "ZAPDOS",
    title: "The Electric Pokémon",
    stage: 2,
    pokedexId: 145,
    type: "electric",
    type2: "flying",
    level: 45,
    maxHp: 2000,
    attack: 90,
    defense: 85,
    special_attack: 125,
    special_defense: 90,
    speed: 100,
    moves: [
      { name: "THUNDERBOLT", damage: 90, type: "electric", category: "special" },
      { name: "THUNDER", damage: 110, type: "electric", category: "special" },
      { name: "DRILL PECK", damage: 80, type: "flying", category: "physical" },
      { name: "CHARGE", damage: 0, type: "electric", category: "status", heal: 180 },
    ],
    rewards: {
      score: 500,
      coins: 300,
      xp: 2800,
      unlocksStage: 3,
    },
  },
  moltres: {
    id: "moltres",
    name: "MOLTRES",
    title: "The Flame Pokémon",
    stage: 3,
    pokedexId: 146,
    type: "fire",
    type2: "flying",
    level: 60,
    maxHp: 2800,
    attack: 100,
    defense: 90,
    special_attack: 125,
    special_defense: 85,
    speed: 90,
    moves: [
      { name: "FLAMETHROWER", damage: 90, type: "fire", category: "special" },
      { name: "FIRE BLAST", damage: 110, type: "fire", category: "special" },
      { name: "AIR SLASH", damage: 75, type: "flying", category: "special" },
      { name: "MORNING SUN", damage: 0, type: "normal", category: "status", heal: 200 },
    ],
    rewards: {
      score: 800,
      coins: 500,
      xp: 3800,
      unlocksStage: 4,
    },
  },
  mewtwo: {
    id: "mewtwo",
    name: "MEWTWO",
    title: "The Genetic Pokémon",
    stage: 4,
    pokedexId: 150,
    type: "psychic",
    type2: null,
    level: 70,
    maxHp: 3500,
    attack: 110,
    defense: 90,
    special_attack: 154,
    special_defense: 90,
    speed: 130,
    moves: [
      { name: "PSYSTRIKE", damage: 95, type: "psychic", category: "special" },
      { name: "SHADOW BALL", damage: 85, type: "ghost", category: "special" },
      { name: "AURA SPHERE", damage: 80, type: "fighting", category: "special" },
      { name: "RECOVER", damage: 0, type: "normal", category: "status", heal: 200 },
    ],
    rewards: {
      score: 1500,
      coins: 1000,
      xp: 4500,
    },
  },
};

// In-memory 30s cache for DB boss stats
let statsCache: Record<string, BossStatsConfig> = { ...DEFAULT_BOSS_STATS };
let cacheExpiresAt = 0;

/**
 * Fetch all boss stats from database table `boss_stats`, falling back cleanly to DEFAULT_BOSS_STATS.
 * Updates in-memory cache for 30 seconds so runtime queries are fast while live DB edits take effect immediately.
 */
export async function getAllBossStats(supabase?: SupabaseClient | null): Promise<Record<string, BossStatsConfig>> {
  const now = Date.now();
  if (now < cacheExpiresAt && Object.keys(statsCache).length >= 4) {
    return statsCache;
  }

  if (!supabase) {
    return statsCache;
  }

  try {
    const { data, error } = await supabase.from("boss_stats").select("*");
    if (!error && data && data.length > 0) {
      const mapped: Record<string, BossStatsConfig> = { ...DEFAULT_BOSS_STATS };
      data.forEach((row: any) => {
        if (row.id) {
          mapped[row.id] = {
            id: row.id,
            name: row.name || row.id.toUpperCase(),
            title: row.title || "",
            stage: Number(row.stage || 1),
            pokedexId: Number(row.pokedex_id || 144),
            type: String(row.type || "normal").toLowerCase(),
            type2: row.type2 ? String(row.type2).toLowerCase() : null,
            level: Number(row.level || 50),
            maxHp: Number(row.max_hp || 2000),
            attack: Number(row.attack || 100),
            defense: Number(row.defense || 100),
            special_attack: Number(row.special_attack || 100),
            special_defense: Number(row.special_defense || 100),
            speed: Number(row.speed || 100),
            moves: Array.isArray(row.moves) ? row.moves : (DEFAULT_BOSS_STATS[row.id]?.moves || []),
            rewards: row.rewards || DEFAULT_BOSS_STATS[row.id]?.rewards || { score: 200, coins: 100, xp: 1000 },
          };
        }
      });
      statsCache = mapped;
      cacheExpiresAt = now + 30_000; // 30 second TTL
      return statsCache;
    }
  } catch (err) {
    console.warn("[BossStatsService] Database fetch error, using defaults:", err);
  }

  return statsCache;
}

/**
 * Get stats configuration for a specific boss (mini-boss or Mewtwo).
 */
export async function getBossStats(bossId: string, supabase?: SupabaseClient | null): Promise<BossStatsConfig> {
  const all = await getAllBossStats(supabase);
  return all[bossId] || DEFAULT_BOSS_STATS[bossId] || DEFAULT_BOSS_STATS.articuno;
}

/**
 * Retrieves user boss progression state: which bosses have been fought and defeated.
 * Combines Redis and Supabase `users.boss_progress` column.
 */
export async function getUserBossProgress(
  userId: string,
  supabase?: SupabaseClient | null
): Promise<UserBossProgress> {
  let defeated: string[] = [];
  let fought: string[] = [];

  // 1. Try reading from Redis first (fast)
  try {
    const raw = await redis.get(`boss_progress:${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.defeated)) defeated = parsed.defeated;
      if (Array.isArray(parsed?.fought)) fought = parsed.fought;
    }
  } catch (err) {
    console.warn("[BossStatsService] Redis progress get error:", err);
  }

  // 2. Read from Supabase users.boss_progress
  if (supabase) {
    try {
      const { data: userRow } = await supabase
        .from("users")
        .select("boss_progress")
        .eq("id", userId)
        .maybeSingle();

      const dbProg = userRow?.boss_progress;
      if (dbProg) {
        if (Array.isArray(dbProg.defeated)) {
          defeated = Array.from(new Set([...defeated, ...dbProg.defeated]));
        }
        if (Array.isArray(dbProg.fought)) {
          fought = Array.from(new Set([...fought, ...dbProg.fought]));
        }
      }
    } catch (err) {
      console.warn("[BossStatsService] Supabase boss_progress fetch error:", err);
    }
  }

  const result: UserBossProgress = { defeated, fought };

  // Sync back to Redis
  try {
    await redis.set(`boss_progress:${userId}`, JSON.stringify(result));
  } catch {
    // Ignored
  }

  return result;
}

/**
 * Records that a user has entered battle against a boss.
 */
export async function recordBossFought(
  userId: string,
  bossId: string,
  supabase?: SupabaseClient | null
): Promise<UserBossProgress> {
  const current = await getUserBossProgress(userId, supabase);
  if (!current.fought.includes(bossId)) {
    current.fought.push(bossId);
  }

  // 1. Save to Redis
  try {
    await redis.set(`boss_progress:${userId}`, JSON.stringify(current));
  } catch (err) {
    console.warn("[BossStatsService] Redis save fought error:", err);
  }

  // 2. Save to Supabase users table
  if (supabase) {
    try {
      await supabase
        .from("users")
        .update({
          boss_progress: current,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
    } catch (err) {
      console.warn("[BossStatsService] Supabase save fought error:", err);
    }
  }

  return current;
}

/**
 * Records that a user has defeated a boss.
 * Marks the boss as defeated so mini-bosses cannot be fought again and are hidden from selection.
 */
export async function recordBossDefeated(
  userId: string,
  bossId: string,
  supabase?: SupabaseClient | null
): Promise<UserBossProgress> {
  const current = await getUserBossProgress(userId, supabase);
  if (!current.defeated.includes(bossId)) {
    current.defeated.push(bossId);
  }
  if (!current.fought.includes(bossId)) {
    current.fought.push(bossId);
  }

  // 1. Save to Redis
  try {
    await redis.set(`boss_progress:${userId}`, JSON.stringify(current));
  } catch (err) {
    console.warn("[BossStatsService] Redis save defeated error:", err);
  }

  // 2. Save to Supabase users table
  if (supabase) {
    try {
      await supabase
        .from("users")
        .update({
          boss_progress: current,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
    } catch (err) {
      console.warn("[BossStatsService] Supabase save defeated error:", err);
    }
  }

  return current;
}
