import { apiHandler, requireAuth } from "@/lib/api";
import { getUserProfile } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const player = await getUserProfile(adminSupabase, user.id);

  if (!player || !player.onboarding) {
    return {
      player: "onboarding",
    };
  }

  return {
    player,
  };
});
