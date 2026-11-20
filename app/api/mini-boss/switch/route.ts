import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { switchMiniBossPokemon } from "@/lib/mini-boss";

const switchSchema = z.object({
  targetIdx: z.number().int().min(0).max(2),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { targetIdx } = await parseBody(request, switchSchema);

  const res = await switchMiniBossPokemon({
    userId: user.id,
    targetIdx,
    supabase: adminSupabase,
  });

  return res;
});
