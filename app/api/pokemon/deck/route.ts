import { NextRequest } from "next/server";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import {
  getUserDeck,
  getUserTeam,
  updateActiveDeck,
  releasePokemonFromDeck,
} from "@/lib/services";

export const GET = apiHandler(async () => {
  const { supabase, user } = await requireAuth();

  const deck = await getUserDeck(supabase, user.id);
  const activeTeam = await getUserTeam(supabase, user.id);

  return {
    deck,
    activeTeam,
  };
});

export const POST = apiHandler(async (request: Request) => {
  const { supabase, user } = await requireAuth();

  const body = await parseBody<{ activeIds: string[] }>(request);
  const { activeIds } = body || {};

  if (!Array.isArray(activeIds) || activeIds.length !== 3) {
    throw new Error("You must choose exactly 3 active Pokémon for your battle deck.");
  }

  const result = await updateActiveDeck(supabase, user.id, activeIds);
  if (!result.success) {
    throw new Error(result.error || "Failed to update active battle deck.");
  }

  const updatedActiveTeam = await getUserTeam(supabase, user.id);

  return {
    success: true,
    message: "Battle deck updated successfully",
    activeTeam: updatedActiveTeam,
  };
});

export const DELETE = apiHandler(async (request: Request) => {
  const { supabase, user } = await requireAuth();
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id) {
    throw new Error("Missing Pokémon ID to release");
  }

  const result = await releasePokemonFromDeck(supabase, user.id, id);
  if (!result.success) {
    throw new Error(result.error || "Failed to release Pokémon");
  }

  const updatedDeck = await getUserDeck(supabase, user.id);
  const updatedActiveTeam = await getUserTeam(supabase, user.id);

  return {
    success: true,
    message: "Pokémon released successfully",
    deck: updatedDeck,
    activeTeam: updatedActiveTeam,
  };
});
