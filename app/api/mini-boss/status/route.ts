import { apiHandler, requireAuth } from "@/lib/api";
import { getAllBossStats, getUserBossProgress } from "@/lib/services";

export const GET = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();
  const progress = await getUserBossProgress(user.id, adminSupabase);
  const allStats = await getAllBossStats(adminSupabase);

  const miniBosses = [allStats.articuno, allStats.zapdos, allStats.moltres].filter(Boolean);
  const defeatedBosses = progress.defeated || [];
  const availableBosses = miniBosses.filter((b) => !defeatedBosses.includes(b.id));

  return {
    defeatedBosses,
    foughtBosses: progress.fought || [],
    availableBosses,
    bosses: availableBosses,
    allMiniBosses: miniBosses,
    isCompleted: availableBosses.length === 0,
    unlockedStage: defeatedBosses.length + 1,
  };
});
