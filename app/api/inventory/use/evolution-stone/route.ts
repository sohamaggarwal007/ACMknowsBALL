import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { useEvolutionStoneItem } from "@/lib/services";

const schema = z.object({
  itemId: z.string().min(1, "Item ID is required"),
  userPokemonId: z.string().min(1, "User Pokémon ID is required"),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { itemId, userPokemonId } = await parseBody(request, schema);

  const result = await useEvolutionStoneItem(adminSupabase, user.id, {
    itemId,
    userPokemonId,
  });

  return result;
});
