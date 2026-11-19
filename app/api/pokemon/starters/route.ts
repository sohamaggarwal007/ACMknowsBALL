import { apiHandler, requireAuth } from "@/lib/api";
import { getStarterPokemons } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { adminSupabase } = await requireAuth();
  const starters = await getStarterPokemons(adminSupabase);

  return {
    starters,
    total: starters.length,
  };
});
