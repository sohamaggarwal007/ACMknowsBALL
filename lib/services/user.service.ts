import type { SupabaseClient } from "@supabase/supabase-js";
import { handlePostgresError } from "@/lib/api/errors";

export interface OnboardUserParams {
  userId: string;
  gameTag: string;
}

/**
 * Service for user profile and onboarding queries.
 */
export async function onboardUser(
  supabase: SupabaseClient,
  params: OnboardUserParams
) {
  // Check if profile row already exists in users table
  const { data: existingUser } = await supabase
    .from("users")
    .select("id")
    .eq("id", params.userId)
    .maybeSingle();

  if (existingUser) {
    const { error: updateError } = await supabase
      .from("users")
      .update({
        game_tag: params.gameTag,
        onboarding: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.userId);

    if (updateError) {
      throw handlePostgresError(updateError, {
        uniqueConstraintMessages: {
          users_game_tag_key: "This game tag is already taken.",
        },
      });
    }
  } else {
    const { error: insertError } = await supabase
      .from("users")
      .insert({
        id: params.userId,
        game_tag: params.gameTag,
        onboarding: true,
        updated_at: new Date().toISOString(),
      });

    if (insertError) {
      throw handlePostgresError(insertError, {
        uniqueConstraintMessages: {
          users_game_tag_key: "This game tag is already taken.",
        },
      });
    }
  }

  // Fetch updated profile or construct return record
  const { data: profile } = await supabase
    .from("users")
    .select("id, game_tag, coins, score, onboarding")
    .eq("id", params.userId)
    .maybeSingle();

  return profile || {
    id: params.userId,
    game_tag: params.gameTag,
    coins: 100,
    score: 0,
    onboarding: true,
  };
}

export async function getUserProfile(
  supabase: SupabaseClient,
  userId: string
) {
  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw handlePostgresError(error);
  }

  return user;
}

export async function getLeaderboardUsers(
  supabase: SupabaseClient,
  limit = 6
) {
  const { data, error } = await supabase
    .from("users")
    .select("game_tag, score")
    .order("score", { ascending: false })
    .limit(limit);

  if (error) {
    throw handlePostgresError(error);
  }

  return (data ?? []).map((user, index) => ({
    rank: index + 1,
    game_tag: user.game_tag ?? "---",
    score: Number(user.score ?? 0),
  }));
}
