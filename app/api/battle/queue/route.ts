
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();

    // Verify the logged-in user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in before entering the Battle Arena." },
        { status: 401 }
      );
    }

    // The database function checks:
    // 1. Trainer ownership
    // 2. At least 3 active Pokémon
    // 3. Whether the trainer is already waiting or battling
    // 4. Whether an opponent is available
    const { data, error } = await supabase.rpc("join_battle_queue");

    if (error) {
      console.error("Battle queue error:", error);

      const message = error.message || "Unable to enter the Battle Arena.";

      return NextResponse.json(
        { error: message },
        { status: message.includes("at least 3") ? 400 : 500 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Battle queue server error:", error);

    return NextResponse.json(
      { error: "Something went wrong while entering the Battle Arena." },
      { status: 500 }
    );
  }
}
