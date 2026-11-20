import { apiHandler } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import getAuthenticatedUser from "@/lib/auth";
import { getLeaderboardUsers, getUserRank } from "@/lib/services";

export const GET = apiHandler(async () => {
  const adminClient = createAdminClient();
  const { user, supabase } = await getAuthenticatedUser();
  const client = adminClient || supabase;

  if (!client) {
    return { leaders: [], userRank: null };
  }

  const leaders = await getLeaderboardUsers(client, 6);

  let userRank = null;
  if (user?.id) {
    try {
      userRank = await getUserRank(client, user.id);
    } catch {
      // Ignored
    }
  }

  return {
    leaders,
    userRank,
  };
});
