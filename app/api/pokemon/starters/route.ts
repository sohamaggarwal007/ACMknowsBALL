import { apiHandler } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStarterPokemons } from "@/lib/services";

export const GET = apiHandler(async () => {
  const supabase = createAdminClient();
  const starters = await getStarterPokemons(supabase);

  return {
    starters,
    total: starters.length,
  };
});
