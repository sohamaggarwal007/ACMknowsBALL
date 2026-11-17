import { apiHandler, requireAuth } from "@/lib/api";
import { getUserProfile, getUserTeam } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const player = await getUserProfile(adminSupabase, user.id);

  if (!player || !player.onboarding) {
    return {
      player: "onboarding",
    };
  }

  // Fetch player's Pokémon team from database (no hardcoding)
  const team = await getUserTeam(adminSupabase, user.id);

  return {
    player: {
      ...player,
      team,
    },
  };
});
