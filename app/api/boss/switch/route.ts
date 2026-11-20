import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { switchBossPokemon } from "@/lib/boss";

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();

  const body = await request.json().catch(() => ({}));
  const targetIdx = Number(body.targetIdx);

  if (isNaN(targetIdx) || targetIdx < 0) {
    throw new BadRequestError("Invalid Pokémon index.");
  }

  const result = await switchBossPokemon({
    userId: user.id,
    targetIdx,
    supabase: adminSupabase,
  });

  if (!result.success) {
    throw new BadRequestError(result.error || "Failed to switch Pokémon.");
  }

  return result;
});
