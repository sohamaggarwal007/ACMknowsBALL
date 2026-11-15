
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const pokemonId = body.pokemonId;

    if (!pokemonId || typeof pokemonId !== "string") {
      return NextResponse.json(
        { error: "Invalid Pokémon ID." },
        { status: 400 }
      );
    }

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

    const { data, error } = await supabase.rpc(
      "release_pokemon",
      {
        p_pokemon_id: pokemonId,
      }
    );

    if (error) {
      console.error("Pokémon release error:", error.message);

      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      refund: Number(data.refund),
      purchasePrice: Number(data.purchase_price),
      message: `Pokémon released successfully. ${data.refund} coins refunded.`,
    });
  } catch (error) {
    console.error("Release API error:", error);

    return NextResponse.json(
      { error: "Something went wrong while releasing Pokémon." },
      { status: 500 }
    );
  }
}
