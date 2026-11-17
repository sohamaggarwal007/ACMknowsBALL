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

  let res;
  if (existingUser) {
    res = await supabase
      .from("users")
      .update({
        game_tag: params.gameTag,
        onboarding: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.userId)
      .select()
      .single();
  } else {
    res = await supabase
      .from("users")
      .insert({
        id: params.userId,
        game_tag: params.gameTag,
        onboarding: true,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
  }

  const { data: updatedUser, error: userError } = res;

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
