import { apiHandler, requireAuth } from "@/lib/api";
import { getUserRank } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();

  const rankData = await getUserRank(adminSupabase, user.id);

  return rankData || {
    rank: 1,
    totalUsers: 1,
    score: 0,
    game_tag: "---",
  };
});
