import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { executeEvolution } from "@/lib/progression";
import { evolveEeveeWithStone } from "@/lib/services";

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase, supabase } = await requireAuth();
  const body = await request.json().catch(() => ({}));
  const { userPokemonId, targetPokemonId, itemId, useCoins } = body;

  if (!userPokemonId || !targetPokemonId) {
    throw new BadRequestError("Missing required parameters: userPokemonId and targetPokemonId.");
  }

  if (useCoins) {
    const result = await evolveEeveeWithStone(
      adminSupabase || supabase,
      user.id,
      userPokemonId,
      targetPokemonId
    );
    return result;
  }

  const result = await executeEvolution({
    supabase: adminSupabase || supabase,
    userId: user.id,
    userPokemonId,
    targetPokemonId,
    itemId,
  });

  return result;
});
