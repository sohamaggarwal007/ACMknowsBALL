import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { initBossSession } from "@/lib/boss";
import { getUserTeam, getUserProfile } from "@/lib/services";

export const POST = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();

  // Load player profile and active team (including evolutions and levels)
  const profile = await getUserProfile(adminSupabase, user.id);
  let team = await getUserTeam(adminSupabase, user.id);

  // If user hasn't selected an active deck of 3 yet, pull whatever Pokémon they own (up to 3)
  if (!team || team.length === 0) {
    const { data: fallbackPokemon } = await adminSupabase
      .from("user_pokemon")
      .select(`
        id,
        user_id,
        pokemon_id,
        nickname,
        level,
        xp,
        is_active,
        current_hp,
        bonus_attack,
        bonus_defense,
        bonus_speed,
        pokemon:pokemon (
          id,
          name,
          hp,
          attack,
          defense,
          special_attack,
          special_defense,
          speed,
          sprite_url
        )
      `)
      .eq("user_id", user.id)
      .order("level", { ascending: false })
      .limit(3);

    if (fallbackPokemon && fallbackPokemon.length > 0) {
      team = fallbackPokemon as any;
    }
  }

  if (!team || team.length === 0) {
    throw new BadRequestError("You need at least one Pokémon to challenge Mewtwo! Visit onboarding or the shop first.");
  }

  const res = await initBossSession({
    userId: user.id,
    gameTag: profile?.game_tag || "TRAINER",
    team,
    supabase: adminSupabase,
  });

  return res;
});
