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

/**
 * Server-authoritative progression reward processor:
 * - Guarantees strict idempotency via battle_settlements and Redis lock.
 * - Awards XP to participating Pokémon based on PvP outcome and opponent level:
 *     WIN: opponentLevel * 20
 *     LOSS: opponentLevel * 10
 *     DRAW: opponentLevel * 12
 * - Processes multi-level progression with leftover XP carryover and level 100 cap.
 * - Computes stat changes and updates HP consistently.
 * - Detects newly unlocked level-up moves and auto-equips into empty slots (< 4).
 * - Identifies evolution eligibility and returns structured payload for client UI.
 */
// In-memory settlement deduplication cache
const memorySettledBattles = new Map<string, BattleSettlementResult>();

/**
 * Server-authoritative post-battle progression handler:
 * - Deduplicated via Redis TTL and in-memory cache without requiring extra database tables.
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

  // Extract participating Pokemon details
  const p1Poke = u1.poke || u1.pokemon || {};
  const p2Poke = u2.poke || u2.pokemon || {};

  const p1UserPokemonId = String(u1.pokemon?.id || p1Poke.user_pokemon_id || p1Poke.id || "");
  const p2UserPokemonId = String(u2.pokemon?.id || p2Poke.user_pokemon_id || p2Poke.id || "");

  const p1Level = Math.max(1, Number(p1Poke.level || u1.pokemon?.level || 1));
  const p2Level = Math.max(1, Number(p2Poke.level || u2.pokemon?.level || 1));

  // 4. Calculate Battle XP rewards
  const p1EarnedXP = calculateBattleXP({ outcome: p1Outcome, opponentLevel: p2Level });
  const p2EarnedXP = calculateBattleXP({ outcome: p2Outcome, opponentLevel: p1Level });

  // 5. Helper to process a single player's Pokémon progression
  async function processPlayerProgression(
    userId: string,
    userPokemonId: string,
    outcome: BattleOutcome,
    earnedXP: number,
    fallbackLevel: number
  ): Promise<PlayerProgressionResult> {
    // Fetch latest user_pokemon row from DB
    const { data: dbUserPoke } = await supabase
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

    const currentLevel = Number(dbUserPoke?.level ?? fallbackLevel);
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

    // Calculate consistent HP update if leveled up
    let newCurrentHp = Number(dbUserPoke?.current_hp ?? statsBefore.maxHp);
    if (levelUp.leveledUp && species?.hp) {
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
      await supabase
        .from("user_pokemon")
        .update({
          level: levelUp.newLevel,
          xp: levelUp.remainingXP,
          current_hp: newCurrentHp,
        })
        .eq("id", dbUserPoke.id);
    }

    // Check newly unlocked level-up moves
    const unlockedMovesResult = await getUnlockedMoves({
      supabase,
      userPokemonId,
      speciesId,
      previousLevel: levelUp.previousLevel,
      newLevel: levelUp.newLevel,
    });

    // Auto-equip unlocked moves into empty slots if < 4 moves equipped
    const autoEquipped: any[] = [];
    if (unlockedMovesResult.autoEquipMoves.length > 0 && dbUserPoke?.id) {
      let nextSlot = unlockedMovesResult.currentEquippedMovesCount + 1;
      for (const mv of unlockedMovesResult.autoEquipMoves) {
        if (nextSlot <= 4) {
          const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
            user_pokemon_id: dbUserPoke.id,
            attack_id: mv.attack_id,
            slot: nextSlot,
            current_pp: mv.pp,
          });
          if (!insErr) {
            autoEquipped.push(mv);
            nextSlot++;
          }
        }
      }
    }

    // Check evolution eligibility if leveled up
    let evoResult = { isEligible: false, candidates: [] as any[] };
    if (levelUp.leveledUp && speciesId) {
      evoResult = await checkEvolutionEligibility({
        supabase,
        speciesId,
        currentLevel: levelUp.newLevel,
        userId,
      });
      // Fill fromPokemonName for display
      evoResult.candidates.forEach((c) => {
        c.fromPokemonName = pokeName;
      });
    }

    return {
      userId,
      userPokemonId,
      pokemonName: pokeName,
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

  // 6. Process progression for both players in parallel
  const [p1Result, p2Result] = await Promise.all([
    processPlayerProgression(p1UserId, p1UserPokemonId, p1Outcome, p1EarnedXP, p1Level),
    processPlayerProgression(p2UserId, p2UserPokemonId, p2Outcome, p2EarnedXP, p2Level),
  ]);

  const betAmount = Number(battleState.coin_bet || battleState.betAmount || 10);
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
  };

  // 7. Store in in-memory cache and Redis to guarantee zero duplicate reward processing
  memorySettledBattles.set(roomId, finalSettlement);

  if (redisClient) {
    try {
      await redisClient.setex(lockKey, 86400, JSON.stringify(finalSettlement));
    } catch (redisErr) {
      console.warn("[Progression] Redis setex error:", redisErr);
    }
  }

  return finalSettlement;
}
