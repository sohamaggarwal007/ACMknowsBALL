import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { processMiniBossAttack } from "@/lib/mini-boss";

const attackSchema = z.object({
  moveIndex: z.number().int().min(0).max(3),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { moveIndex } = await parseBody(request, attackSchema);

  const res = await processMiniBossAttack({
    userId: user.id,
    moveIndex,
    supabase: adminSupabase,
  });

  return res;
});
