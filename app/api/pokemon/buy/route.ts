import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { processPurchase } from "@/lib/services/shop.service";

const buySchema = z.object({
  pokemon_id: z.union([z.string(), z.number()]),
  price: z.number().min(0),
  selectedAttackIds: z.array(z.string()).optional(),
  selected_attack_ids: z.array(z.string()).optional(),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { pokemon_id, price, selectedAttackIds, selected_attack_ids } = await parseBody(request, buySchema);

  const result = await processPurchase(adminSupabase, user.id, {
    type: "pokemon",
    itemId: String(pokemon_id),
    price,
    selectedAttackIds: selectedAttackIds || selected_attack_ids,
  });

  return result;
});
