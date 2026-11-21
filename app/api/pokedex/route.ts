import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCachedPokedexCatalog, getPokedexCatalog } from "@/lib/services";

export async function GET() {
  try {
    const pokemon =
      (await getCachedPokedexCatalog()) ??
      (await getPokedexCatalog(await createClient()));

    return NextResponse.json(
      {
        success: true,
        data: {
          pokemon,
          total: pokemon.length,
        },
      },
      {
        headers: {
          "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
        },
      }
    );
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
