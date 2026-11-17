-- ==============================================================================
-- Migration: Settle Battle Result
-- Atomically deducts coins from the loser and awards the pot to the winner.
-- ==============================================================================

CREATE OR REPLACE FUNCTION settle_battle_result(
  p_winner_id uuid,
  p_loser_id uuid,
  p_coin_bet integer
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pot integer;
  v_winner_coins integer;
  v_loser_coins integer;
BEGIN
  v_pot := p_coin_bet * 2;

  -- Deduct coin_bet from loser
  UPDATE public.users
  SET coins = GREATEST(0, coins - p_coin_bet),
      updated_at = now()
  WHERE id = p_loser_id
  RETURNING coins INTO v_loser_coins;

  -- Award pot (coin_bet * 2) to winner and increase score by 25
  UPDATE public.users
  SET coins = coins + v_pot,
      score = score + 25,
      updated_at = now()
  WHERE id = p_winner_id
  RETURNING coins INTO v_winner_coins;

  RETURN json_build_object(
    'success', true,
    'winner_id', p_winner_id,
    'winner_coins', v_winner_coins,
    'loser_id', p_loser_id,
    'loser_coins', v_loser_coins,
    'pot_transferred', v_pot
  );
END;
$$;
