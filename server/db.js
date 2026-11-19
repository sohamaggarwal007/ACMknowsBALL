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
    const bet = Number(coinBet) > 0 ? Number(coinBet) : 10;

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
