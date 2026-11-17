import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { assignPokemonToUser, onboardUser } from "@/lib/services";

const onboardingSchema = z.object({
  game_tag: z
    .string({
      error: "Game tag is required",
    })
    .trim()
    .min(3, "Game tag must be at least 3 characters")
    .max(20, "Game tag cannot exceed 20 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Game tag can only contain letters, numbers, and underscores"
    ),
  starter_pokemon_id: z.union([
    z.number({
      error: "Starter Pokemon ID is required",
    }),
    z.string({
      error: "Starter Pokemon ID is required",
    }).min(1, "Starter Pokemon ID cannot be empty"),
  ]),
});

export const POST = apiHandler(async (request) => {
  // 1. Authenticate user with their session
  const { user, supabase } = await requireAuth();

  // 2. Validate request body
  const { game_tag, starter_pokemon_id } = await parseBody(
    request,
    onboardingSchema
  );

  // Check if user already owns any starter/pokemon to prevent duplicate starters
  const { data: existingTeam } = await supabase
    .from("user_pokemon")
    .select("id, pokemon_id, is_active")
    .eq("user_id", user.id)
    .order("acquired_at", { ascending: true })
    .limit(1);

  if (existingTeam && existingTeam.length > 0) {
    const updatedUser = await onboardUser(supabase, {
      userId: user.id,
      gameTag: game_tag,
    });
    return {
      message: "Onboarding completed successfully",
      user: updatedUser,
      pokemon: existingTeam[0],
    };
  }

  // 3. Try atomic PostgreSQL RPC first if available
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "complete_user_onboarding",
    {
      p_game_tag: game_tag,
      p_starter_pokemon_id: starter_pokemon_id,
    }
  );

  if (!rpcError && rpcData) {
    return {
      message: "Onboarding completed successfully",
      user: rpcData.user,
      pokemon: rpcData.pokemon,
    };
  }

  // 4. Create/update user profile using authenticated client (auth.uid() = user.id)
  const updatedUser = await onboardUser(supabase, {
    userId: user.id,
    gameTag: game_tag,
  });

  // 5. Assign starter Pokemon and initial unlocked attacks
  const { data: assignedPokemon, error: pokemonError } =
    await assignPokemonToUser(supabase, {
      userId: user.id,
      pokemonId: String(starter_pokemon_id),
      isActive: true,
      level: 1,
    });

  if (pokemonError) {
    throw pokemonError;
  }

  return {
    message: "Onboarding completed successfully",
    user: updatedUser,
    pokemon: assignedPokemon,
  };
});
