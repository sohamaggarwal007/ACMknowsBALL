import { apiHandler, requireAuth } from "@/lib/api";
import { getUserInventory } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const inventory = await getUserInventory(adminSupabase, user.id);
  return inventory;
});
