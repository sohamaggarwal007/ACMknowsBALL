import { z } from "zod";
import { apiHandler, parseBody, requireAuth, BadRequestError } from "@/lib/api";
import { initMiniBossSession } from "@/lib/mini-boss";
import { getUserTeam, getUserProfile, getUserBossProgress, getBossStats } from "@/lib/services";

const startSchema = z.object({
  bossId: z.enum(["articuno", "zapdos", "moltres"]).default("articuno"),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const body = await parseBody(request, startSchema).catch(() => ({ bossId: "articuno" as const }));
  const bossId = body.bossId || "articuno";

  // Check if user has already defeated this mini-boss
  const userProgress = await getUserBossProgress(user.id, adminSupabase);
  if (userProgress.defeated.includes(bossId)) {
    throw new BadRequestError("You have already defeated this mini-boss! You cannot fight it again.");
  }

  const targetBoss = await getBossStats(bossId, adminSupabase);
  if (!targetBoss) {
    throw new BadRequestError("Invalid mini-boss selected.");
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
    supabase: adminSupabase,
  });

  return res;
});
