
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const pokemonId = body.pokemonId;

    if (!pokemonId || typeof pokemonId !== "string") {
      return NextResponse.json(
        { error: "A valid Pokémon ID is required." },
        { status: 400 }
      );
    }

    const { data: trainer, error: trainerError } = await supabase
      .from("trainers")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (trainerError || !trainer) {
      return NextResponse.json(
        { error: "Trainer profile not found." },
        { status: 404 }
      );
    }

    const { data: pokemon, error: pokemonError } = await supabase
      .from("trainer_pokemon")
      .select("id, trainer_id, current_hp, max_hp, is_released")
      .eq("id", pokemonId)
      .eq("trainer_id", trainer.id)
      .single();

    if (pokemonError || !pokemon) {
      return NextResponse.json(
        { error: "Pokémon not found in your collection." },
        { status: 404 }
      );
    }

    if (pokemon.is_released) {
      return NextResponse.json(
        { error: "Released Pokémon cannot be healed." },
        { status: 400 }
      );
    }

    // TODO:
    // Check your actual active battle/match table here.
    // Do not enable healing until this check is implemented.

    return NextResponse.json(
      {
        error:
          "Healing is temporarily unavailable until active-battle protection is configured.",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error("Pokémon Centre error:", error);

    return NextResponse.json(
      { error: "Something went wrong at the Pokémon Centre." },
      { status: 500 }
    );
  }
}
