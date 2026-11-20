import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getShopPokemon, buyShopPokemon } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { adminSupabase } = await requireAuth();
  const pokemon = await getShopPokemon(adminSupabase);
  return {
    pokemon,
    total: pokemon.length,
  };
});

const buyPokemonSchema = z.object({
  pokemonId: z.string().optional(),
  pokemon_id: z.string().optional(),
  price: z.number().min(0).optional(),
  selectedAttackIds: z.array(z.string()).optional(),
  selected_attack_ids: z.array(z.string()).optional(),
}).refine((data) => data.pokemonId || data.pokemon_id, {
  message: "pokemonId is required",
  path: ["pokemonId"],
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, buyPokemonSchema);
  const targetPokemonId = (body.pokemonId || body.pokemon_id)!;
  const attackIds = body.selectedAttackIds || body.selected_attack_ids;

  const result = await buyShopPokemon(
    adminSupabase,
    user.id,
    targetPokemonId,
    body.price,
    attackIds
  );

  return result;
});
