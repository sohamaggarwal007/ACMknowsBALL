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
  const { data: updatedUser, error: userError } = await supabase
    .from("users")
    .upsert(
      {
        id: params.userId,
        game_tag: params.gameTag,
        onboarding: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (userError) {
    throw handlePostgresError(userError, {
      uniqueConstraintMessages: {
        users_game_tag_key: "This game tag is already taken.",
      },
    });
  }

  return updatedUser;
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
