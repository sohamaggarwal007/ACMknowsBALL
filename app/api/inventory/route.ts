import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getUserInventory, useItemOnPokemon } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const inventory = await getUserInventory(adminSupabase, user.id);
  return inventory;
});

const useItemSchema = z.object({
  itemId: z.string().min(1),
  userPokemonId: z.string().min(1),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { itemId, userPokemonId } = await parseBody(request, useItemSchema);

  const result = await useItemOnPokemon(adminSupabase, user.id, itemId, userPokemonId);
  return result;
});
