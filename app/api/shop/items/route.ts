import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getShopItems, buyShopItem } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { adminSupabase } = await requireAuth();
  const items = await getShopItems(adminSupabase);

  return {
    items,
    total: items.length,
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

const buyItemSchema = z.object({
  itemId: z.string().optional(),
  item_id: z.string().optional(),
  price: z.number().min(0).optional(),
}).refine((data) => data.itemId || data.item_id, {
  message: "itemId is required",
  path: ["itemId"],
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, buyItemSchema);
  const targetItemId = (body.itemId || body.item_id)!;

  const result = await buyShopItem(
    adminSupabase,
    user.id,
    targetItemId,
    body.price
  );

  return result;
});
