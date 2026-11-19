import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { useEtherItem } from "@/lib/services";

const schema = z.object({
  itemId: z.string().min(1, "Item ID is required"),
  userPokemonId: z.string().min(1, "User Pokémon ID is required"),
  moveSlot: z.number().int().min(1).max(4).optional(),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { itemId, userPokemonId, moveSlot } = await parseBody(request, schema);

  const result = await useEtherItem(adminSupabase, user.id, {
    itemId,
    userPokemonId,
    moveSlot,
  });

  return result;
});
