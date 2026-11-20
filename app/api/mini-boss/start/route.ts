import { z } from "zod";
import { apiHandler, parseBody, requireAuth, BadRequestError } from "@/lib/api";
import { initMiniBossSession, getMiniBossProgress, MINI_BOSSES } from "@/lib/mini-boss";
import { getUserTeam, getUserProfile } from "@/lib/services";

const startSchema = z.object({
  bossId: z.enum(["articuno", "zapdos", "moltres"]).default("articuno"),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, startSchema).catch(() => ({ bossId: "articuno" as const }));
  const bossId = body.bossId || "articuno";

  const targetBoss = MINI_BOSSES[bossId];
  if (!targetBoss) {
    throw new BadRequestError("Invalid mini-boss selected.");
  }

  // Verify unlocking progression
  const unlockedStage = await getMiniBossProgress(user.id);
  if (unlockedStage >= 4) {
    throw new BadRequestError(
      "You have conquered all 3 Legendary Birds! The mini-boss arena is completed."
    );
  }

  if (targetBoss.stage < unlockedStage) {
    throw new BadRequestError(
      `You have already defeated ${targetBoss.name}! You cannot challenge previous mini-bosses.`
    );
  }

  if (targetBoss.stage > unlockedStage) {
    throw new BadRequestError(
      `Defeat ${unlockedStage === 1 ? "Articuno" : "Zapdos"} first to unlock ${targetBoss.name}!`
    );
  }

  const profile = await getUserProfile(adminSupabase, user.id);
  let team = await getUserTeam(adminSupabase, user.id);

  if (!team || team.length === 0) {
    const { data: fallbackPokemon } = await adminSupabase
      .from("user_pokemon")
      .select(`
        id,
        user_id,
        pokemon_id,
        nickname,
        level,
        xp,
        is_active,
        current_hp,
        bonus_attack,
        bonus_defense,
        bonus_speed,
        pokemon:pokemon (
          id,
          name,
          hp,
          attack,
          defense,
          special_attack,
          special_defense,
          speed,
          sprite_url
        )
      `)
      .eq("user_id", user.id)
      .order("level", { ascending: false })
      .limit(3);

    if (fallbackPokemon && fallbackPokemon.length > 0) {
      team = fallbackPokemon as any;
    }
  }

  if (!team || team.length === 0) {
    throw new BadRequestError("You need at least one Pokémon to fight! Please visit the shop or onboarding first.");
  }

  const res = await initMiniBossSession({
    userId: user.id,
    gameTag: profile?.game_tag || "TRAINER",
    team,
    bossId,
  });

  return res;
});
