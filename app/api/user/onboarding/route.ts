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
  // 1. Authenticate user
  const { user, adminSupabase } = await requireAuth();

  // 2. Validate request body
  const { game_tag, starter_pokemon_id } = await parseBody(
    request,
    onboardingSchema
  );

  // 3. Upsert user in public.users via admin client (bypasses RLS)
  const updatedUser = await onboardUser(adminSupabase, {
    userId: user.id,
    gameTag: game_tag,
  });

  // 4. Assign starter Pokemon and its initial moves via pokemon service
  const { data: assignedPokemon, error: pokemonError } =
    await assignPokemonToUser(adminSupabase, {
      userId: user.id,
      pokemonId: starter_pokemon_id,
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
