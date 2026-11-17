import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getShopPokemon, getShopItems, processPurchase } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { adminSupabase } = await requireAuth();
  const [pokemon, items] = await Promise.all([
    getShopPokemon(adminSupabase),
    getShopItems(adminSupabase),
  ]);

  return {
    pokemon,
    items,
    potions: items.filter((i) =>
      ["potion", "revive", "ether"].includes(i.category.toLowerCase())
    ),
    stones: items.filter((i) =>
      ["evolution_stone", "stone"].includes(i.category.toLowerCase())
    ),
    gems: items.filter(
      (i) =>
        !["potion", "revive", "ether", "evolution_stone", "stone"].includes(
          i.category.toLowerCase()
        )
    ),
  };
});

const buySchema = z.object({
  type: z.enum(["pokemon", "item"]),
  itemId: z.string().min(1),
  price: z.number().min(0),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, buySchema);

  const result = await processPurchase(adminSupabase, user.id, body);
  return result;
});
