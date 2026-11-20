import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

/**
 * Settle battle coins and leaderboard score at end of battle.
 * Loser has coins deducted, winner receives the exact bet amount in coins and score.
 */
export async function settleBattleCoins(winnerId, loserId, coinBet) {
  if (!supabase || !winnerId || !loserId) {
    console.warn("[Battle Settle] Missing supabase client or player ids:", { winnerId, loserId });
    return;
  }
  try {
    const bet = Number(coinBet) > 0 ? Number(coinBet) : 200;

    // 1. Deduct bet from loser
    const { data: loserUser, error: loserFetchErr } = await supabase
      .from("users")
      .select("coins")
      .eq("id", loserId)
      .maybeSingle();

    if (loserUser) {
      const newLoserCoins = Math.max(0, Number(loserUser.coins ?? 0) - bet);
      const { error: loserUpdateErr } = await supabase
        .from("users")
        .update({
          coins: newLoserCoins,
          updated_at: new Date().toISOString(),
        })
        .eq("id", loserId);

      if (loserUpdateErr) {
        console.error("[Battle Settle] Loser coin deduction error:", loserUpdateErr);
      } else {
        console.log(`[Battle Settle] Loser ${loserId} coins: ${loserUser.coins} -> ${newLoserCoins} (-${bet})`);
      }
    } else if (loserFetchErr) {
      console.error("[Battle Settle] Error fetching loser:", loserFetchErr);
    }

    // 2. Award exact bet and +bet score to winner
    const { data: winnerUser, error: winnerFetchErr } = await supabase
      .from("users")
      .select("coins, score")
      .eq("id", winnerId)
      .maybeSingle();

    if (winnerUser) {
      const newWinnerCoins = Number(winnerUser.coins ?? 0) + bet;
      const newScore = Number(winnerUser.score ?? 0) + bet;
      const { error: winnerUpdateErr } = await supabase
        .from("users")
        .update({
          coins: newWinnerCoins,
          score: newScore,
          updated_at: new Date().toISOString(),
        })
        .eq("id", winnerId);

      if (winnerUpdateErr) {
        console.error("[Battle Settle] Winner coins/score update error:", winnerUpdateErr);
      } else {
        console.log(`[Battle Settle] Winner ${winnerId} coins: ${winnerUser.coins} -> ${newWinnerCoins} (+${bet}), score: ${winnerUser.score} -> ${newScore} (+${bet})`);
      }
    } else if (winnerFetchErr) {
      console.error("[Battle Settle] Error fetching winner:", winnerFetchErr);
    }
  } catch (settleErr) {
    console.error("[Battle Coin Settlement Error]:", settleErr);
  }
}

/**
 * Persists final HP and PP values for all Pokemon on both teams to Supabase after battle.
 */
export async function persistBattlePokemonStats(battleState) {
  if (!supabase || !battleState) return;
  const players = [battleState.user1 || battleState.player1, battleState.user2 || battleState.player2].filter(Boolean);
  const promises = [];

  for (const player of players) {
    const team = Array.isArray(player.team) ? player.team : player.poke ? [player.poke] : [];
    for (const poke of team) {
      const userPokeId = poke.user_pokemon_id || (typeof poke.id === "string" && poke.id.includes("-") ? poke.id : null);
      if (!userPokeId) continue;

      const finalHp = Math.max(0, Number(poke.hp ?? poke.rem_hel ?? 0));
      // In competitive PvP arena, after match settlement, restore fainted Pokémon HP to full so player can battle again without being blocked
      const restoredHp = finalHp <= 0 ? Math.max(1, Number(poke.max_hp ?? poke.maxHp ?? 100)) : finalHp;
      promises.push(
        supabase
          .from("user_pokemon")
          .update({ current_hp: restoredHp })
          .eq("id", userPokeId)
      );

      if (Array.isArray(poke.moves)) {
        for (const m of poke.moves) {
          const slot = Number(m.slot);
          const curPp = m.current_pp != null ? Number(m.current_pp) : null;
          if (curPp != null && slot >= 1 && slot <= 4) {
            promises.push(
              supabase
                .from("user_pokemon_moves")
                .update({ current_pp: Math.max(0, curPp) })
                .eq("user_pokemon_id", userPokeId)
                .eq("slot", slot)
            );
          }
        }
      }
    }
  }

  if (promises.length > 0) {
    try {
      await Promise.allSettled(promises);
    } catch (err) {
      console.error("[Persist Battle Stats Error]:", err);
    }
  }
}
