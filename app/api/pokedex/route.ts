import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getPokedexCatalog } from "@/lib/services";

export async function GET() {
  try {
    const adminSupabase = createAdminClient();
    const fallbackClient = adminSupabase || (await createClient());

    const pokemon = await getPokedexCatalog(fallbackClient);

    return NextResponse.json({
      success: true,
      data: {
        pokemon,
        total: pokemon.length,
      },
    });
  } catch (error: any) {
    console.error("[Pokedex API Error]:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "POKEDEX_ERROR",
          message: error.message || "Failed to fetch Pokedex data",
        },
      },
      { status: 500 }
    );
  }
}

