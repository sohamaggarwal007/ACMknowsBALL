import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { getEeveeEvolutions, evolveEeveeWithStone } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { adminSupabase } = await requireAuth();
  const evolutions = await getEeveeEvolutions(adminSupabase);
  return {
    evolutions,
    total: evolutions.length,
  };
});

const evolveSchema = z.object({
  userPokemonId: z.string().min(1, "userPokemonId is required"),
  targetPokemonId: z.string().min(1, "targetPokemonId is required"),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, evolveSchema);

  const result = await evolveEeveeWithStone(
    adminSupabase,
    user.id,
    body.userPokemonId,
    body.targetPokemonId
  );

  return result;
});

