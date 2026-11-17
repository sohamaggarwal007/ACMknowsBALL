import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { processPurchase } from "@/lib/services/shop.service";

const buySchema = z.object({
  pokemon_id: z.union([z.string(), z.number()]),
  price: z.number().min(0),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, supabase, adminSupabase } = await requireAuth();
  const { pokemon_id, price } = await parseBody(request, buySchema);

  const client = adminSupabase || supabase;
  const result = await processPurchase(client, user.id, {
    type: "pokemon",
    itemId: String(pokemon_id),
    price,
  });

  return result;
});
