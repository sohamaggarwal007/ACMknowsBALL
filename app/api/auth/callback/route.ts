
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");
  const mode = requestUrl.searchParams.get("mode");
  const trainerName = requestUrl.searchParams
    .get("trainerName")
    ?.trim();

  const redirectTo = (path: string) => {
    return NextResponse.redirect(
      new URL(path, requestUrl.origin)
    );
  };

  if (!code || !trainerName || !mode) {
    return redirectTo("/?status=auth-error");
  }

  if (mode !== "new" && mode !== "existing") {
    return redirectTo("/?status=auth-error");
  }

  const supabase = await createClient();

  // Exchange Google OAuth code for session.
  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error("OAuth exchange error:", exchangeError.message);
    return redirectTo("/?status=auth-error");
  }

  // Get authenticated user.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return redirectTo("/?status=auth-error");
  }

  const normalizedName = trainerName.toLowerCase().trim();

  // =====================================
  // NEW TRAINER
  // =====================================

  if (mode === "new") {
    // Check whether this Google account already has a trainer.
    const { data: existingUser, error: lookupError } =
      await supabase
        .from("trainers")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (lookupError) {
      console.error(
        "Existing trainer lookup error:",
        lookupError.message
      );

      return redirectTo("/?screen=new-trainer&status=registration-check-error");
    }

    // Do not allow an existing trainer to register again.
    if (existingUser) {
      return redirectTo("/?screen=new-trainer&status=already-registered");
    }

    // Create the new trainer.
    const { error: insertError } = await supabase
      .from("trainers")
      .insert({
        user_id: user.id,
        trainer_name: trainerName,
      });

    if (insertError) {
      console.error(
        "Trainer registration error:",
        insertError.message
      );

      if (insertError.code === "23505") {
        // Check whether this user was registered by another request.
        const { data: trainerForUser, error: duplicateCheckError } =
          await supabase
            .from("trainers")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (duplicateCheckError) {
          console.error(duplicateCheckError.message);
          return redirectTo("/?screen=new-trainer&status=registration-check-error");
        }

        if (trainerForUser) {
          return redirectTo("/?screen=new-trainer&status=already-registered");
        }

        return redirectTo("/?screen=new-trainer&status=name-taken");
      }

      return redirectTo("/?screen=new-trainer&status=registration-error");
    }

    // New trainers must choose a starter Pokemon.
    return redirectTo("/choose-starter");
  }

  // =====================================
  // EXISTING TRAINER
  // =====================================

  if (mode === "existing") {
    const { data: trainer, error: trainerError } =
      await supabase
        .from("trainers")
        .select("id")
        .eq("user_id", user.id)
        .eq("trainer_name_normalized", normalizedName)
        .maybeSingle();

    if (trainerError) {
      console.error(
        "Existing trainer login error:",
        trainerError.message
      );

      return redirectTo("/?status=auth-error");
    }

    if (!trainer) {
      return redirectTo("/?status=not-registered");
    }

    return redirectTo("/dashboard");
  }

  return redirectTo("/?status=auth-error");
}
