import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { executeEvolution } from "@/lib/progression";

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase, supabase } = await requireAuth();
  const body = await request.json().catch(() => ({}));
  const { userPokemonId, targetPokemonId, itemId } = body;

  if (!userPokemonId || !targetPokemonId) {
    throw new BadRequestError("Missing required parameters: userPokemonId and targetPokemonId.");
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
