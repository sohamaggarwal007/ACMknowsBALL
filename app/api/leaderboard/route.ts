import { apiHandler } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import getAuthenticatedUser from "@/lib/auth";
import { getLeaderboardUsers } from "@/lib/services";

export const GET = apiHandler(async () => {
  const adminClient = createAdminClient();
  const { supabase } = await getAuthenticatedUser();
  const client = adminClient || supabase;

  if (!client) {
    return { leaders: [] };
  }

  const leaders = await getLeaderboardUsers(client, 6);

  return {
    leaders,
  };
});
