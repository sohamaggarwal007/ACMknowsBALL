import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";

export const POST = apiHandler(async (request: Request) => {
  const { supabase, user } = await requireAuth();
  const userId = user.id;
  const body = await request.json().catch(() => ({}));
  const { userPokemonId, attackId } = body;

  if (!userPokemonId || !attackId) {
    throw new BadRequestError("Missing required parameters: userPokemonId and attackId.");
  }

  // Verify ownership
  const { data: userPoke } = await supabase
    .from("user_pokemon")
    .select("id, user_id")
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!userPoke || userPoke.user_id !== userId) {
    throw new BadRequestError("You do not own this Pokémon.");
  }

  return {
    success: true,
    message: "Move learning declined.",
  };
});
