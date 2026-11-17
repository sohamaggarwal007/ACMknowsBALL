import { NextRequest } from "next/server";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import {
  getUserDeck,
  getUserTeam,
  updateActiveDeck,
  releasePokemonFromDeck,
} from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();

  const deck = await getUserDeck(adminSupabase, user.id);
  const activeTeam = await getUserTeam(adminSupabase, user.id);

  return {
    deck,
    activeTeam,
  };
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();

  const body = await parseBody<{ activeIds: string[] }>(request);
  const { activeIds } = body || {};

  if (!Array.isArray(activeIds) || activeIds.length !== 3) {
    throw new Error("You must choose exactly 3 active Pokémon for your battle deck.");
  }

  const result = await updateActiveDeck(adminSupabase, user.id, activeIds);
  if (!result.success) {
    throw new Error(result.error || "Failed to update active battle deck.");
  }

  const updatedActiveTeam = await getUserTeam(adminSupabase, user.id);

  return {
    success: true,
    message: "Battle deck updated successfully",
    activeTeam: updatedActiveTeam,
  };
});

export const DELETE = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id) {
    throw new Error("Missing Pokémon ID to release");
  }

  const result = await releasePokemonFromDeck(adminSupabase, user.id, id);
  if (!result.success) {
    throw new Error(result.error || "Failed to release Pokémon");
  }

  const updatedDeck = await getUserDeck(adminSupabase, user.id);
  const updatedActiveTeam = await getUserTeam(adminSupabase, user.id);

  return {
    success: true,
    message: "Pokémon released successfully",
    deck: updatedDeck,
    activeTeam: updatedActiveTeam,
  };
});
