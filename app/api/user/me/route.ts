import { apiHandler, requireAuth } from "@/lib/api";
import { getUserProfile, getUserTeam } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const player = await getUserProfile(adminSupabase, user.id);

  if (!player || !player.onboarding) {
    return {
      userId: user.id,
      player: "onboarding",
    };
  }

  // Fetch player's Pokémon team from database (no hardcoding)
  let team = await getUserTeam(adminSupabase, user.id);

  if (!team || team.length === 0) {
    // Check if user owns any pokemon at all
    const { count } = await adminSupabase
      .from("user_pokemon")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (!count || count === 0) {
      // User has no starter pokemon - prompt onboarding / starter selection
      return {
        player: {
          ...player,
          onboarding: false,
          team: [],
        },
      };
    }

    // If user has pokemon but none active, set first one active as starter
    const { data: firstPoke } = await adminSupabase
      .from("user_pokemon")
      .select("id")
      .eq("user_id", user.id)
      .order("acquired_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (firstPoke) {
      await adminSupabase
        .from("user_pokemon")
        .update({ is_active: true })
        .eq("id", firstPoke.id);

      team = await getUserTeam(adminSupabase, user.id);
    }
  }

  return {
    userId: user.id,
    player: {
      id: user.id,
      ...player,
      coins: Number(player?.coins ?? 100),
      score: Number(player?.score ?? 0),
      team,
    },
  };
});
