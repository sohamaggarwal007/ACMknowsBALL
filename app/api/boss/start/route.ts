import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { initBossSession, getTournamentWinner } from "@/lib/boss";
import { getUserTeam, getUserProfile } from "@/lib/services";

export const POST = apiHandler(async () => {
  const { user, adminSupabase } = await requireAuth();

  const winner = await getTournamentWinner();
  if (winner) {
    return {
      success: false,
      tournamentOver: true,
      winner,
      message: `Tournament has already ended! Winner: ${winner.gameTag}`,
    };
  }

  // Load player profile and active team (including evolutions and levels)
  const profile = await getUserProfile(adminSupabase, user.id);
  const team = await getUserTeam(adminSupabase, user.id);

  if (!team || team.length < 3) {
    throw new BadRequestError("You must have exactly 3 Pokémon in your active deck to fight Mewtwo.");
  }

  // Verify combined cumulative XP
  const MEWTWO_REQUIRED_XP = 30000;
  const combinedTeamXp = team.slice(0, 3).reduce((sum, p) => {
    const lvl = Number(p.level || 1);
    const cumulativeLevelXp = 50 * (lvl - 1) * lvl;
    const currentXp = Number(p.xp || 0);
    return sum + cumulativeLevelXp + currentXp;
  }, 0);

  if (combinedTeamXp < MEWTWO_REQUIRED_XP) {
    throw new BadRequestError(
      `Your team is not strong enough yet! Combined XP: ${Math.floor(combinedTeamXp).toLocaleString()} / ${MEWTWO_REQUIRED_XP.toLocaleString()} XP.`
    );
  }

  const res = await initBossSession({
    userId: user.id,
    gameTag: profile?.game_tag || "TRAINER",
    team,
  });

  return res;
});
