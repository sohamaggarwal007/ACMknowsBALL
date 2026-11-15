import { apiHandler } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { getStarterPokemons } from "@/lib/services";

export const GET = apiHandler(async () => {
  const supabase = await createClient();
  const starters = await getStarterPokemons(supabase);

  return {
    starters,
    total: starters.length,
  };
});
