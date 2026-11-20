import { apiHandler, requireAuth } from "@/lib/api";
import { getMiniBossProgress, MINI_BOSSES } from "@/lib/mini-boss";

export const GET = apiHandler(async () => {
  const { user } = await requireAuth();
  const unlockedStage = await getMiniBossProgress(user.id);
  const isCompleted = unlockedStage >= 4;

  const currentBossId =
    unlockedStage === 1
      ? "articuno"
      : unlockedStage === 2
      ? "zapdos"
      : unlockedStage === 3
      ? "moltres"
      : null;

  return {
    unlockedStage,
    isCompleted,
    currentBossId,
    bosses: Object.values(MINI_BOSSES),
  };
});
