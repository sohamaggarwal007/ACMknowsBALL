import { redis } from "../redis.js";
import { calculateDamage } from "../battle/calculateDamage.js";
import { calculatePokemonStats } from "../progression/calculatePokemonStats.ts";

export const MEWTWO_MAX_HP = 850;
export const MEWTWO_LEVEL = 50;

export const MEWTWO_MOVES = [
  { name: "PSYSTRIKE", damage: 85, type: "psychic", category: "special" },
  { name: "SHADOW BALL", damage: 80, type: "ghost", category: "special" },
  { name: "AURA SPHERE", damage: 75, type: "fighting", category: "special" },
  { name: "RECOVER", damage: 0, type: "normal", category: "status" },
];

/**
 * Checks if the global tournament has already been won.
 */
export async function getTournamentWinner() {
  try {
    const raw = await redis.get("tournament:mewtwo:winner");
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("[Boss] Redis winner check error:", err);
    return null;
  }
}

/**
 * Initializes a player's raid session against Mewtwo in Redis.
 * Incorporates each Pokémon's evolved species stats and actual PvP levels.
 */
export async function initBossSession({ userId, gameTag, team }) {
  // Format team using exact evolved base stats and scaled levels
  const formattedTeam = (team || []).slice(0, 3).map((p) => {
    const species = p.pokemon || {};
    const lvl = Math.max(1, Number(p.level || 5));
    const bonuses = {
      bonus_attack: p.bonus_attack || 0,
      bonus_defense: p.bonus_defense || 0,
      bonus_speed: p.bonus_speed || 0,
    };

    const scaledStats = calculatePokemonStats(
      {
        hp: species.hp || 50,
        attack: species.attack || 50,
        defense: species.defense || 50,
        special_attack: species.special_attack || species.attack || 50,
        special_defense: species.special_defense || species.defense || 50,
        speed: species.speed || 50,
      },
      lvl,
      bonuses
    );

    const moves = (p.moves && p.moves.length > 0)
      ? p.moves.map((m) => ({
          name: (m.name || m.attacks?.name || "TACKLE").toUpperCase(),
          damage: Number(m.damage || m.attacks?.damage || 45),
          type: String(m.type || m.attacks?.type?.name || m.attacks?.type || "normal").toLowerCase(),
          category: String(m.category || m.attacks?.category || "physical").toLowerCase(),
          pp: Number(m.pp || m.attacks?.pp || 25),
          current_pp: Number(m.current_pp ?? m.attacks?.pp ?? 25),
        }))
      : [
          { name: "TACKLE", damage: 45, type: "normal", category: "physical", pp: 35, current_pp: 35 },
          { name: "SLAM", damage: 55, type: "normal", category: "physical", pp: 20, current_pp: 20 },
          { name: "SWIFT", damage: 60, type: "normal", category: "special", pp: 20, current_pp: 20 },
          { name: "HEADBUTT", damage: 70, type: "normal", category: "physical", pp: 15, current_pp: 15 },
        ];

    return {
      id: String(p.id),
      name: (p.nickname || species.name || "POKÉMON").toUpperCase(),
      level: lvl,
      maxHp: scaledStats.maxHp + 60, // raid buffer
      currentHp: scaledStats.maxHp + 60,
      attack: scaledStats.attack,
      defense: scaledStats.defense,
      special_attack: scaledStats.special_attack,
      special_defense: scaledStats.special_defense,
      speed: scaledStats.speed,
      spriteUrl: species.sprite_url || species.id || "25",
      type: String(species.type1_id ? "normal" : species.type1 || "normal").toLowerCase(),
      moves,
    };
  });

  const session = {
    userId,
    gameTag,
    team: formattedTeam,
    activeIdx: 0,
    mewtwoHp: MEWTWO_MAX_HP,
    status: "ACTIVE",
    createdAt: Date.now(),
  };

  await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));

  return {
    success: true,
    tournamentOver: false,
    session,
  };
}

/**
 * Processes one turn of the boss fight server-authoritatively.
 * Returns damage dealt, boss reaction, and awards score, XP, and coins on victory.
 */
export async function processBossAttack({ userId, moveIndex, supabase }) {
  // 1. Fetch player's active boss session from Redis
  const rawSession = await redis.get(`boss_session:${userId}`);
  if (!rawSession) {
    return { success: false, error: "No active boss session found. Please enter the arena again." };
  }

  const session = JSON.parse(rawSession);
  if (session.status !== "ACTIVE") {
    return { success: false, error: "This boss battle has already ended." };
  }

  const activePoke = session.team[session.activeIdx];
  if (!activePoke || activePoke.currentHp <= 0) {
    return { success: false, error: "Active Pokémon has fainted." };
  }

  const playerMove = activePoke.moves[moveIndex] || activePoke.moves[0];
  if (playerMove.current_pp <= 0) {
    return { success: false, error: "No PP left for this move." };
  }

  playerMove.current_pp = Math.max(0, playerMove.current_pp - 1);

  // 3. Server-side damage calculation against Mewtwo (Psychic type, Def 90, SpDef 90)
  const isSpecial = playerMove.category === "special";
  const pAtk = isSpecial ? activePoke.special_attack : activePoke.attack;
  const mDef = isSpecial ? 90 : 90;

  const dmgResult = calculateDamage({
    level: activePoke.level,
    power: playerMove.damage,
    category: playerMove.category,
    attackStat: pAtk,
    defenseStat: mDef,
    moveType: playerMove.type,
    attackerType1: activePoke.type,
    attackerType2: null,
    defenderType1: "psychic",
    defenderType2: null,
  });

  const playerDmg = Math.max(8, dmgResult.finalDamage);
  session.mewtwoHp = Math.max(0, session.mewtwoHp - playerDmg);

  let isFirstWinner = false;
  let bossMove = null;
  let bossDmg = 0;
  let bossHealed = 0;

  // 4. Check if Mewtwo was defeated by this attack
  if (session.mewtwoHp <= 0) {
    session.status = "VICTORY";
    session.mewtwoHp = 0;

    const COINS_REWARD = 100;
    const SCORE_REWARD = 150;
    const XP_REWARD = 500;

    if (supabase) {
      try {
        // 1. Award coins and leaderboard score
        const { data: userRow } = await supabase
          .from("users")
          .select("coins, score")
          .eq("id", userId)
          .maybeSingle();

        if (userRow) {
          await supabase
            .from("users")
            .update({
              coins: Math.max(0, Number(userRow.coins || 0) + COINS_REWARD),
              score: Math.max(0, Number(userRow.score || 0) + SCORE_REWARD),
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId);
        }

        // 2. Award XP to each Pokemon on the team
        for (const p of session.team) {
          if (p.id) {
            const { data: upRow } = await supabase
              .from("user_pokemon")
              .select("id, xp")
              .eq("id", p.id)
              .maybeSingle();

            if (upRow) {
              const newXp = Number(upRow.xp || 0) + XP_REWARD;
              await supabase
                .from("user_pokemon")
                .update({ xp: newXp })
                .eq("id", p.id);
            }
          }
        }
      } catch (awardErr) {
        console.error("[Boss Settle Rewards Error]:", awardErr);
      }
    }

    await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));

    return {
      success: true,
      outcome: "VICTORY",
      rewards: {
        coins: COINS_REWARD,
        score: SCORE_REWARD,
        xp: XP_REWARD,
      },
      playerMove: playerMove.name,
      playerDmg,
      effectiveness: dmgResult.effectivenessDesc,
      mewtwoHp: 0,
      activePokemonHp: activePoke.currentHp,
      team: session.team,
      activeIdx: session.activeIdx,
      message: `🏆 VICTORY! You defeated Mewtwo! Earned ${COINS_REWARD} Coins, +${SCORE_REWARD} Score & ${XP_REWARD} XP!`,
    };
  }

  // 5. Mewtwo Counter-attack AI
  if (session.mewtwoHp < 420 && Math.random() < 0.25) {
    // Mewtwo uses RECOVER
    bossMove = { name: "RECOVER", type: "normal", damage: 0 };
    bossHealed = 90;
    session.mewtwoHp = Math.min(MEWTWO_MAX_HP, session.mewtwoHp + bossHealed);
  } else {
    // Mewtwo uses an offensive special move (Psystrike, Shadow Ball, Aura Sphere)
    const attackOptions = MEWTWO_MOVES.filter((m) => m.damage > 0);
    bossMove = attackOptions[Math.floor(Math.random() * attackOptions.length)];

    const mDmgResult = calculateDamage({
      level: MEWTWO_LEVEL,
      power: bossMove.damage,
      category: "special",
      attackStat: 154, // Mewtwo Base SpAtk
      defenseStat: activePoke.special_defense || activePoke.defense || 50,
      moveType: bossMove.type,
      attackerType1: "psychic",
      attackerType2: null,
      defenderType1: activePoke.type,
      defenderType2: null,
    });

    bossDmg = Math.max(12, mDmgResult.finalDamage);
    activePoke.currentHp = Math.max(0, activePoke.currentHp - bossDmg);
  }

  // 6. Check if player's active Pokémon fainted
  let nextPokemonName = null;
  let allFainted = false;

  if (activePoke.currentHp <= 0) {
    const nextAliveIndex = session.team.findIndex((p, idx) => idx > session.activeIdx && p.currentHp > 0);
    const fallbackAliveIndex = session.team.findIndex((p) => p.currentHp > 0);
    const targetIdx = nextAliveIndex !== -1 ? nextAliveIndex : fallbackAliveIndex;

    if (targetIdx !== -1) {
      session.activeIdx = targetIdx;
      nextPokemonName = session.team[targetIdx].name;
    } else {
      session.status = "DEFEAT";
      allFainted = true;
    }
  }

  await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));

  return {
    success: true,
    tournamentOver: false,
    outcome: allFainted ? "DEFEAT" : null,
    playerMove: playerMove.name,
    playerDmg,
    effectiveness: dmgResult.effectivenessDesc,
    bossMove: bossMove.name,
    bossDmg,
    bossHealed,
    mewtwoHp: session.mewtwoHp,
    activePokemonHp: activePoke.currentHp,
    team: session.team,
    activeIdx: session.activeIdx,
    nextPokemonName,
    message: allFainted
      ? "Your team was wiped out by Mewtwo's psychic might!"
      : nextPokemonName
      ? `${activePoke.name} fainted! Go, ${nextPokemonName}!`
      : `MEWTWO struck back with ${bossMove.name}!`,
  };
}
