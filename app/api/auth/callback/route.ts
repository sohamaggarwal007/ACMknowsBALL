
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");
  const mode = requestUrl.searchParams.get("mode");
  const trainerName = requestUrl.searchParams.get("trainerName")?.trim();

  const redirectTo = (status: string) => {
  if (status === "welcome") {
    return NextResponse.redirect(
      new URL("/dashboard", requestUrl.origin)
    );
  }

  const url = new URL("/", requestUrl.origin);
  url.searchParams.set("status", status);

  return NextResponse.redirect(url);
};

  if (!code || !trainerName || !mode) {
    return redirectTo("auth-error");
  }

  if (mode !== "new" && mode !== "existing") {
    return redirectTo("auth-error");
  }

  const supabase = await createClient();

  // Exchange Google OAuth code for a Supabase session
  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error("Authentication error:", exchangeError.message);
    return redirectTo("auth-error");
  }

  // Get authenticated Google user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return redirectTo("auth-error");
  }

  const normalizedName = trainerName.toLowerCase();

  // NEW TRAINER REGISTRATION
  if (mode === "new") {

    // Check whether this Google account already has a trainer profile
    const { data: existingUser } = await supabase
      .from("trainers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingUser) {
      return redirectTo("already-registered");
    }

    // Create the trainer profile
    const { error: insertError } = await supabase
      .from("trainers")
      .insert({
        user_id: user.id,
        trainer_name: trainerName,
      });

    if (insertError) {
      if (insertError.code === "23505") {
        return redirectTo("name-taken");
      }

      console.error("Trainer registration error:", insertError.message);
      return redirectTo("registration-error");
    }

    return redirectTo("welcome");
  }

  // EXISTING TRAINER LOGIN
  if (mode === "existing") {

    const { data: trainer, error: trainerError } = await supabase
      .from("trainers")
      .select("id, trainer_name")
      .eq("user_id", user.id)
      .eq("trainer_name_normalized", normalizedName)
      .maybeSingle();

    if (trainerError) {
      console.error("Trainer lookup error:", trainerError.message);
      return redirectTo("auth-error");
    }

    if (!trainer) {
      return redirectTo("not-registered");
    }

    return redirectTo("welcome");
  }

  return redirectTo("auth-error");
}
