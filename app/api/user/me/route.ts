import { apiHandler, requireAuth } from "@/lib/api";
import { getUserProfile } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { supabase, user } = await requireAuth();
  const player = await getUserProfile(supabase, user.id);

  if (!player || !player.onboarding) {
    return {
      player: "onboarding",
    };
  }

  return {
    player,
  };
});
