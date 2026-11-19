import { apiHandler, requireAuth } from "@/lib/api";
import { getUserOwnedPokemon } from "@/lib/services";

export const GET = apiHandler(
  async (_request: Request, context: { params: Promise<{ id: string }> }) => {
    // 1. Authenticate caller and obtain admin client to query database
    const { user, adminSupabase } = await requireAuth();

    // 2. Await dynamic route parameter (Next.js 15/16 convention)
    const { id } = await context.params;

    // 3. Resolve 'me' to the current authenticated user's ID
    const targetIdentifier = id.toLowerCase() === "me" ? user.id : id;

    // 4. Fetch owned Pokemon data (supports user_id or user_pokemon.id)
    const result = await getUserOwnedPokemon(adminSupabase, targetIdentifier);

    return result;
  }
);
