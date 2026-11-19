import { apiHandler, requireAuth, BadRequestError, NotFoundError } from "@/lib/api";

export const POST = apiHandler(async (_request: Request) => {
  const { user, adminSupabase } = await requireAuth();

  // 1. Fetch current user balance
  const { data: userData, error: userError } = await adminSupabase
    .from("users")
    .select("coins")
    .eq("id", user.id)
    .single();

  if (userError || !userData) {
    throw new NotFoundError("User not found");
  }

  const currentCoins = Number(userData.coins ?? 0);

  // 2. Enforce coins < 200 restriction
  if (currentCoins >= 200) {
    throw new BadRequestError(
      "Petting for coins is only available when your balance is below 200 coins!"
    );
  }

  // 3. Add 10 coins, capped at 200 max balance via petting
  const coinsToAdd = Math.min(10, 200 - currentCoins);
  const newCoins = currentCoins + coinsToAdd;

  // 4. Update balance in database
  const { error: updateError } = await adminSupabase
    .from("users")
    .update({
      coins: newCoins,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (updateError) {
    throw new BadRequestError("Failed to update coins: " + updateError.message);
  }

  return {
    success: true,
    coins: newCoins,
    coinsAdded: coinsToAdd,
    message: `You petted your Pokémon! It looks happy (+${coinsToAdd} coins)!`,
  };
});
