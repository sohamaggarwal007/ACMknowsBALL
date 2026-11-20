import type { SupabaseClient } from "@supabase/supabase-js";
import { processLevelUp } from "./processLevelUp.ts";
import { calculatePokemonStats, calculateUpdatedHp } from "./calculatePokemonStats.ts";
import { getUnlockedMoves } from "./getUnlockedMoves.ts";
import { checkEvolutionEligibility } from "./checkEvolutionEligibility.ts";

export interface AwardBossProgressionParams {
  supabase: SupabaseClient;
  userId: string;
  team: any[];
  rewards: {
    coins: number;
    score: number;
    xp: number;
  };
}

/**
 * Server-authoritative victory rewards for Boss and Mini-Boss battles:
 * - Awards coins and score to player
 * - Distributes earned XP to each team Pokémon
 * - Processes multiple level-ups and leftover XP carryover
 * - Automatically learns level-up moves if empty move slots exist (< 4)
 * - Identifies evolution eligibility and returns candidates for client EvolutionModal
 */
export async function awardBossVictoryProgression({
  supabase,
  userId,
  team,
  rewards,
}: AwardBossProgressionParams) {
  if (!supabase || !userId) {
    return { success: false, error: "Missing supabase or userId" };
  }

  // 1. Award coins and score to user profile (runs concurrently with team progression)
  const updateUserProfilePromise = (async () => {
    let newCoins = 0;
    let newScore = 0;
    try {
      const { data: userRow } = await supabase
        .from("users")
        .select("coins, score")
        .eq("id", userId)
        .maybeSingle();

      newCoins = Math.max(0, Number(userRow?.coins || 0) + Number(rewards.coins || 0));
      newScore = Math.max(0, Number(userRow?.score || 0) + Number(rewards.score || 0));

      await supabase
        .from("users")
        .update({
          coins: newCoins,
          score: newScore,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
    } catch (userErr) {
      console.error("[BossProgression] Error updating user profile:", userErr);
    }
    return { newCoins, newScore };
  })();

  // 2. Award XP, process level-ups and evolution eligibility for each team member in parallel
  const teamProgressionPromise = Promise.all(
    (team || []).map(async (member) => {
      const memberId = member?.id;
      if (!memberId) return null;

      try {
        let { data: dbPoke } = await supabase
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
          .eq("id", memberId)
          .maybeSingle();

        if (!dbPoke) {
          // Fallback by user_id and active status
          const { data: fallbackPoke } = await supabase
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
            .limit(1)
            .maybeSingle();
          dbPoke = fallbackPoke;
        }

        if (!dbPoke) return null;

        const curLevel = Math.min(100, Math.max(1, Number(dbPoke.level || 1)));
        const curXp = Number(dbPoke.xp || 0);
        const earnedXp = Number(rewards.xp || 0);

        const levelUp = processLevelUp(curLevel, curXp, earnedXp);
        const species = dbPoke.pokemon as any;
        const speciesId = String(dbPoke.pokemon_id || species?.id || "");
        const pokeName = String(dbPoke.nickname || species?.name || "POKÉMON").toUpperCase();

        const bonuses = {
          bonus_attack: dbPoke?.bonus_attack || 0,
          bonus_defense: dbPoke?.bonus_defense || 0,
          bonus_speed: dbPoke?.bonus_speed || 0,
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

        // Recalculate HP if leveled up or restore if fainted
        let newCurrentHp = Number(dbPoke.current_hp ?? statsBefore.maxHp);
        if (newCurrentHp <= 0) {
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

        // Update in user_pokemon
        await supabase
          .from("user_pokemon")
          .update({
            level: levelUp.newLevel,
            xp: levelUp.remainingXP,
            current_hp: newCurrentHp,
          })
          .eq("id", dbPoke.id);

        // Check newly unlocked moves
        const unlockedMovesResult = await getUnlockedMoves({
          supabase,
          userPokemonId: dbPoke.id,
          speciesId,
          previousLevel: levelUp.previousLevel,
          newLevel: levelUp.newLevel,
        });

        // Auto-equip into empty slots if < 4
        const autoEquipped: any[] = [];
        if (unlockedMovesResult.autoEquipMoves.length > 0) {
          let nextSlot = unlockedMovesResult.currentEquippedMovesCount + 1;
          for (const mv of unlockedMovesResult.autoEquipMoves) {
            if (nextSlot <= 4) {
              const { error: insErr } = await supabase.from("user_pokemon_moves").insert({
                user_pokemon_id: dbPoke.id,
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

        // Check evolution eligibility
        let evoResult: any = { isEligible: false, candidates: [] };
        if (speciesId) {
          evoResult = await checkEvolutionEligibility({
            supabase,
            speciesId,
            currentLevel: levelUp.newLevel,
            userId,
          });
          evoResult.candidates.forEach((c: any) => {
            c.fromPokemonName = pokeName;
          });
        }

        return {
          userPokemonId: dbPoke.id,
          pokemonId: speciesId,
          pokemonName: pokeName,
          spriteUrl: species?.sprite_url || speciesId || "25",
          earnedXP: earnedXp,
          levelUp,
          statsBefore,
          statsAfter,
          newMovesUnlocked: unlockedMovesResult.unlockedMoves,
          newMovesAutoEquipped: autoEquipped,
          pendingMoveReplacements: unlockedMovesResult.replacementRequiredMoves,
          evolution: evoResult,
        };
      } catch (pokeErr) {
        console.error(`[BossProgression] Error updating Pokémon ${memberId}:`, pokeErr);
        return null;
      }
    })
  );

  const [{ newCoins, newScore }, rawTeamProgression] = await Promise.all([
    updateUserProfilePromise,
    teamProgressionPromise,
  ]);

  const teamProgression = (rawTeamProgression || []).filter(Boolean);

  return {
    success: true,
    coins: newCoins,
    score: newScore,
    teamProgression,
  };
}
