import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getShopCatalog, processPurchase } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { supabase } = await requireAuth();
  const catalog = await getShopCatalog(supabase);
  return catalog;
});

const buySchema = z.object({
  type: z.enum(["pokemon", "item"]),
  itemId: z.string().min(1),
  price: z.number().min(0),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, supabase, adminSupabase } = await requireAuth();
  const body = await parseBody(request, buySchema);

  const client = adminSupabase || supabase;
  const result = await processPurchase(client, user.id, body);
  return result;
});
