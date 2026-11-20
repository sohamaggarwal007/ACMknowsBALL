import { apiHandler, requireAuth } from "@/lib/api";
import { getMiniBossProgress, MINI_BOSSES } from "@/lib/mini-boss";

export const GET = apiHandler(async () => {
  const { user } = await requireAuth();
  const unlockedStage = await getMiniBossProgress(user.id);

  return {
    unlockedStage,
    bosses: Object.values(MINI_BOSSES),
  };
});
