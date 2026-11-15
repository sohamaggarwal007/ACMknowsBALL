import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export async function isBossBattleLocked(
  supabase: SupabaseServerClient
): Promise<boolean> {
  const { data, error } = await supabase
    .from("game_settings")
    .select("boss_battle_enabled")
    .eq("id", "global")
    .maybeSingle();

  if (error) {
    console.error("Could not read Boss Battle settings:", error);
    return true;
  }

  return data?.boss_battle_enabled !== true;
}