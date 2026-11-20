import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateBattleXP } from "./calculateBattleXP.ts";
import { processLevelUp } from "./processLevelUp.ts";
import { calculatePokemonStats, calculateUpdatedHp } from "./calculatePokemonStats.ts";
import { getUnlockedMoves } from "./getUnlockedMoves.ts";
import { checkEvolutionEligibility } from "./checkEvolutionEligibility.ts";
import type {
  BattleOutcome,
  PlayerProgressionResult,
  BattleSettlementResult,
} from "./types.ts";

export interface AwardBattleProgressionParams {
  roomId: string;
  battleState: any;
  supabase: SupabaseClient;
  redisClient?: any;
  winnerUserId?: string | null;
}

// In-memory settlement deduplication cache
const memorySettledBattles = new Map<string, BattleSettlementResult>();

/**
 * Server-authoritative post-battle progression handler:
 * - Deduplicated via Redis TTL and in-memory cache.
 * - Distributes base XP based on match outcome and opponent level.
 * - Processes multiple level-ups and carries over leftover XP.
 * - Automatically learns level-up moves if equipped moves < 4.
 * - Identifies evolution eligibility and returns structured payload for client UI.
 */
export async function awardBattleProgression(
  params: AwardBattleProgressionParams
): Promise<BattleSettlementResult> {
  const { roomId, battleState, supabase, redisClient } = params;

  if (!roomId || !battleState || battleState.status !== "FINISHED") {
    throw new Error("Cannot award battle progression: Battle is not in a finished state.");
  }

  // 1. Fast in-memory deduplication check
  if (memorySettledBattles.has(roomId)) {
    return memorySettledBattles.get(roomId)!;
  }

  // 2. Redis Deduplication Lock: ensure only one execution processes this roomId
  const lockKey = `settled_battle:${roomId}`;
  if (redisClient) {
    try {
      const existingSettlement = await redisClient.get(lockKey);
      if (existingSettlement) {
        const cachedResult: BattleSettlementResult = JSON.parse(existingSettlement);
        memorySettledBattles.set(roomId, cachedResult);
        return cachedResult;
      }
    } catch (err) {
      console.warn("[Progression] Redis read error:", err);
    }
  }

  // 3. Extract battle participants
  const u1 = battleState.user1 || battleState.player1;
  const u2 = battleState.user2 || battleState.player2;

  if (!u1 || !u2) {
    throw new Error("Cannot award battle progression: Missing battle participants.");
  }

  const p1UserId = String(u1.userId || u1.id);
  const p2UserId = String(u2.userId || u2.id);

  const rawWinner = params.winnerUserId || battleState.winner || battleState.winnerId;
  const winnerId = rawWinner ? String(rawWinner) : null;
  const rawLoser =
    battleState.loser ||
    battleState.loserId ||
    (winnerId && winnerId !== "DRAW" ? (winnerId === p1UserId ? p2UserId : p1UserId) : null);
  const loserId = rawLoser ? String(rawLoser) : null;

  const isDraw = !winnerId || winnerId === "DRAW" || (!loserId && winnerId === null);
  const p1Outcome: BattleOutcome = isDraw ? "DRAW" : winnerId === p1UserId ? "WIN" : "LOSS";
  const p2Outcome: BattleOutcome = isDraw ? "DRAW" : winnerId === p2UserId ? "WIN" : "LOSS";

  // Helper to safely resolve a valid user_pokemon UUID
  async function resolveUserPokemonId(userId: string, candidatePoke: any): Promise<string> {
    const rawId = candidatePoke?.user_pokemon_id || candidatePoke?.id;
    if (rawId && String(rawId).length > 10 && String(rawId).includes("-")) {
      return String(rawId);
    }
    // Fallback: lookup in user_pokemon table by user_id and active status
    const { data: userPoke } = await supabase
      .from("user_pokemon")
      .select("id")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("acquired_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (userPoke?.id) {
      return String(userPoke.id);
    }

    const { data: anyPoke } = await supabase
      .from("user_pokemon")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

    return anyPoke?.id ? String(anyPoke.id) : String(rawId || "");
  }

  // Extract active participating Pokemon details
  const p1ActiveIdx = Number(u1.activePokemonIndex || 0);
  const p2ActiveIdx = Number(u2.activePokemonIndex || 0);
  const p1Poke = (Array.isArray(u1.team) && u1.team[p1ActiveIdx]) || u1.poke || u1.pokemon || {};
  const p2Poke = (Array.isArray(u2.team) && u2.team[p2ActiveIdx]) || u2.poke || u2.pokemon || {};

  const p1UserPokemonId = await resolveUserPokemonId(p1UserId, p1Poke);
  const p2UserPokemonId = await resolveUserPokemonId(p2UserId, p2Poke);

  const p1Level = Math.min(100, Math.max(1, Number(p1Poke.level ?? 1)));
  const p2Level = Math.min(100, Math.max(1, Number(p2Poke.level ?? 1)));

  const p1Team: any[] = Array.isArray(u1.team) && u1.team.length > 0 ? u1.team : [u1.poke || u1.pokemon].filter(Boolean);
  const p2Team: any[] = Array.isArray(u2.team) && u2.team.length > 0 ? u2.team : [u2.poke || u2.pokemon].filter(Boolean);

  const p1AllLevels = p1Team.map((p) => Math.min(100, Math.max(1, Number(p.level ?? 1))));
  const p2AllLevels = p2Team.map((p) => Math.min(100, Math.max(1, Number(p.level ?? 1))));

  // A Pokemon is considered defeated if it fainted (hp <= 0 or is_fainted === true).
  // If a player won the match, all opponent team members count as defeated!
  const p2DefeatedLevels: number[] = [];
  for (const p of p2Team) {
    const curHp = Number(p.hp ?? p.rem_hel ?? 100);
    const isFainted = curHp <= 0 || p.is_fainted === true;
    if (isFainted || p1Outcome === "WIN") {
      p2DefeatedLevels.push(Math.min(100, Math.max(1, Number(p.level ?? 1))));
    }
  }

  const p1DefeatedLevels: number[] = [];
  for (const p of p1Team) {
    const curHp = Number(p.hp ?? p.rem_hel ?? 100);
    const isFainted = curHp <= 0 || p.is_fainted === true;
    if (isFainted || p2Outcome === "WIN") {
      p1DefeatedLevels.push(Math.min(100, Math.max(1, Number(p.level ?? 1))));
    }
  }

  // 4. Calculate Battle XP rewards based on all defeated opponent Pokémon
  const p1EarnedXP = calculateBattleXP({
    outcome: p1Outcome,
    defeatedOpponentLevels: p2DefeatedLevels,
    allOpponentLevels: p2AllLevels,
  });

  const p2EarnedXP = calculateBattleXP({
    outcome: p2Outcome,
    defeatedOpponentLevels: p1DefeatedLevels,
    allOpponentLevels: p1AllLevels,
  });

  // 5. Helper to process a single player's Pokémon progression
  async function processPlayerProgression(
    userId: string,
    userPokemonId: string,
    outcome: BattleOutcome,
    earnedXP: number,
    fallbackLevel: number,
    isBench: boolean = false
  ): Promise<PlayerProgressionResult> {
    // Fetch latest user_pokemon row from DB
    let dbUserPoke: any = null;
    if (userPokemonId && userPokemonId.includes("-")) {
      const { data } = await supabase
        .from("user_pokemon")
        .select(`
          id,
          user_id,
          pokemon_id,
          nickname,
          level,
          xp,
          current_hp,
          bonus_attack,
          bonus_defense,
          bonus_speed,
          pokemon:pokemon (
            id,
            name,
            hp,
            attack,
            defense,
            special_attack,
            special_defense,
            speed,
            sprite_url
          )
        `)
        .eq("id", userPokemonId)
        .maybeSingle();
      dbUserPoke = data;
    }

    // Fallback lookup if ID not found by UUID
    if (!dbUserPoke) {
      const { data } = await supabase
        .from("user_pokemon")
        .select(`
          id,
          user_id,
          pokemon_id,
          nickname,
          level,
          xp,
          current_hp,
          bonus_attack,
          bonus_defense,
          bonus_speed,
          pokemon:pokemon (
            id,
            name,
            hp,
            attack,
            defense,
            special_attack,
            special_defense,
            speed,
            sprite_url
          )
        `)
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("acquired_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      dbUserPoke = data;
    }

    const currentLevel = Math.min(100, Math.max(1, Number(dbUserPoke?.level ?? fallbackLevel ?? 1)));
    const currentXP = Number(dbUserPoke?.xp ?? 0);
    const species = dbUserPoke?.pokemon as any;
    const speciesId = String(dbUserPoke?.pokemon_id || species?.id || "");
    const pokeName = String(dbUserPoke?.nickname || species?.name || "POKÉMON").toUpperCase();

    // Process Level-Up with leftover XP carryover and level 100 cap
    const levelUp = processLevelUp(currentLevel, currentXP, earnedXP);

    // Calculate Stats Before & After
    const bonuses = {
      bonus_attack: dbUserPoke?.bonus_attack,
      bonus_defense: dbUserPoke?.bonus_defense,
      bonus_speed: dbUserPoke?.bonus_speed,
    };

    const statsBefore = calculatePokemonStats(
      species || { hp: 50, attack: 50, defense: 50, speed: 50 },
      levelUp.previousLevel,
      bonuses
    );

    const statsAfter = calculatePokemonStats(
      species || { hp: 50, attack: 50, defense: 50, speed: 50 },
      levelUp.newLevel,
      bonuses
    );

    // Calculate consistent HP update & post-battle health restoration
    let newCurrentHp = Number(dbUserPoke?.current_hp ?? statsBefore.maxHp);
    if (newCurrentHp <= 0 || outcome === "LOSS") {
      newCurrentHp = statsAfter.maxHp;
    } else if (levelUp.leveledUp && species?.hp) {
      const hpResult = calculateUpdatedHp({
        oldBaseHp: species.hp,
        oldLevel: levelUp.previousLevel,
        newBaseHp: species.hp,
        newLevel: levelUp.newLevel,
        currentHp: newCurrentHp,
      });
      newCurrentHp = hpResult.currentHp;
    }

    // Persist new level, XP, and HP in user_pokemon
    if (dbUserPoke?.id) {
      const { error: updateErr } = await supabase
        .from("user_pokemon")
        .update({
          level: levelUp.newLevel,
          xp: levelUp.remainingXP,
          current_hp: newCurrentHp,
        })
        .eq("id", dbUserPoke.id);

      if (updateErr) {
        console.error(`[Progression] DB update error for ${dbUserPoke.id}:`, updateErr);
      }
    }

    // Check newly unlocked level-up moves
    const effectiveUpId = dbUserPoke?.id || userPokemonId;
    const unlockedMovesResult = await getUnlockedMoves({
      supabase,
      userPokemonId: effectiveUpId,
      speciesId,
      previousLevel: levelUp.previousLevel,
      newLevel: levelUp.newLevel,
    });

    // Auto-equip unlocked moves into empty slots if < 4 moves equipped
    const autoEquipped: any[] = [];
    if (unlockedMovesResult.autoEquipMoves.length > 0 && dbUserPoke?.id) {
      const { data: curEquipped } = await supabase
        .from("user_pokemon_moves")
        .select("slot")
        .eq("user_pokemon_id", dbUserPoke.id);
      const usedSlots = new Set((curEquipped || []).map((m: any) => Number(m.slot)));
      const emptySlots = [1, 2, 3, 4].filter((s) => !usedSlots.has(s));

      for (const mv of unlockedMovesResult.autoEquipMoves) {
        if (emptySlots.length > 0) {
          const slotToUse = emptySlots.shift()!;
          const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
            user_pokemon_id: dbUserPoke.id,
            attack_id: mv.attack_id,
            slot: slotToUse,
            current_pp: mv.pp,
          });
          if (!insErr) {
            autoEquipped.push(mv);
          }
        }
      }
    }

    // Check evolution eligibility whenever species conditions are met (whether leveled up in this match or already at/above required level)
    let evoResult = { isEligible: false, candidates: [] as any[] };
    if (speciesId) {
      evoResult = await checkEvolutionEligibility({
        supabase,
        speciesId,
        currentLevel: levelUp.newLevel,
        userId,
      });
      evoResult.candidates.forEach((c) => {
        c.fromPokemonName = pokeName;
      });
    }

    const spriteUrl = species?.sprite_url || species?.id || dbUserPoke?.pokemon_id || "25";
    const pokedexId = species?.id || dbUserPoke?.pokemon_id || "25";

    return {
      userId,
      userPokemonId: effectiveUpId,
      pokemonId: pokedexId,
      spriteUrl,
      pokemonName: pokeName,
      isBench,
      outcome,
      earnedXP,
      levelUp,
      statsBefore,
      statsAfter,
      newMovesUnlocked: unlockedMovesResult.unlockedMoves,
      newMovesAutoEquipped: autoEquipped,
      pendingMoveReplacements: unlockedMovesResult.replacementRequiredMoves,
      evolution: evoResult,
    };
  }

  // Award progression to active Pokémon for both players
  const [p1Result, p2Result] = await Promise.all([
    processPlayerProgression(p1UserId, p1UserPokemonId, p1Outcome, p1EarnedXP, p1Level, false),
    processPlayerProgression(p2UserId, p2UserPokemonId, p2Outcome, p2EarnedXP, p2Level, false),
  ]);

  // Check if a team member entered the field or fought in battle
  function didPokemonParticipate(member: any, index: number, activeIdx: number): boolean {
    if (index === 0 || index === activeIdx) return true;
    if (member?.hasParticipated) return true;
    const curHp = Number(member?.hp ?? member?.rem_hel ?? 100);
    const maxHp = Number(member?.max_hp ?? 100);
    if (curHp < maxHp || member?.is_fainted) return true;
    if (Array.isArray(member?.moves)) {
      for (const m of member.moves) {
        if (m.current_pp != null && m.pp != null && Number(m.current_pp) < Number(m.pp)) {
          return true;
        }
      }
    }
    return false;
  }

  // Also award XP to the rest of the 3-Pokémon deck so the entire team progresses!
  async function awardTeamMembersXP(
    userId: string,
    team: any[],
    baseEarnedXP: number,
    outcome: BattleOutcome,
    activeUpId: string,
    activeIdx: number
  ): Promise<PlayerProgressionResult[]> {
    if (!Array.isArray(team) || team.length <= 1) return [];

    const seenIds = new Set<string>([activeUpId]);
    const eligibleMembers: Array<{ member: any; index: number; memberUpId: string }> = [];

    for (let i = 0; i < team.length; i++) {
      const member = team[i];
      const memberUpId = await resolveUserPokemonId(userId, member);
      if (memberUpId && !seenIds.has(memberUpId)) {
        seenIds.add(memberUpId);
        eligibleMembers.push({ member, index: i, memberUpId });
      }
    }

    const benchPromises = eligibleMembers.map(async ({ member, index, memberUpId }) => {
      try {
        const participated = didPokemonParticipate(member, index, activeIdx);
        // 100% XP if participated in battle; 75% XP if stayed on bench the whole time!
        const xpToAward = participated ? baseEarnedXP : Math.floor(baseEarnedXP * 0.75);

        return await processPlayerProgression(
          userId,
          memberUpId,
          outcome,
          xpToAward,
          Number(member.level ?? 1),
          !participated
        );
      } catch (err) {
        console.warn("[Progression] Bench member progression error:", err);
        return null;
      }
    });

    const results = await Promise.all(benchPromises);
    return results.filter(Boolean) as PlayerProgressionResult[];
  }

  let p1Bench: PlayerProgressionResult[] = [];
  let p2Bench: PlayerProgressionResult[] = [];
  try {
    [p1Bench, p2Bench] = await Promise.all([
      awardTeamMembersXP(p1UserId, u1.team, p1EarnedXP, p1Outcome, p1UserPokemonId, p1ActiveIdx),
      awardTeamMembersXP(p2UserId, u2.team, p2EarnedXP, p2Outcome, p2UserPokemonId, p2ActiveIdx),
    ]);
  } catch (teamProgErr) {
    console.warn("[Progression] Team XP award notice:", teamProgErr);
  }

  const p1ActiveClean = { ...p1Result };
  delete (p1ActiveClean as any).teamProgression;
  p1Result.teamProgression = [p1ActiveClean, ...p1Bench];

  const p2ActiveClean = { ...p2Result };
  delete (p2ActiveClean as any).teamProgression;
  p2Result.teamProgression = [p2ActiveClean, ...p2Bench];

  const betAmount = Number(battleState.coin_bet || battleState.betAmount || 200);
  const settlementTimestamp = new Date().toISOString();

  const finalSettlement: BattleSettlementResult = {
    roomId,
    alreadySettled: false,
    settledAt: settlementTimestamp,
    betAmount,
    winnerId,
    loserId,
    isDraw,
    players: {
      [p1UserId]: p1Result,
      [p2UserId]: p2Result,
    },
    userProgression: {
      [p1UserId]: p1Result,
      [p2UserId]: p2Result,
    },
  } as any;

  // 7. Store in in-memory cache and Redis to guarantee zero duplicate reward processing
  memorySettledBattles.set(roomId, finalSettlement);

  if (redisClient) {
    try {
      const seen = new WeakSet();
      const serialized = JSON.stringify(finalSettlement, (key, value) => {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) return undefined;
          seen.add(value);
        }
        return value;
      });
      await redisClient.setex(lockKey, 86400, serialized);
    } catch (redisErr) {
      console.warn("[Progression] Redis setex error:", redisErr);
    }
  }

  return finalSettlement;
}
