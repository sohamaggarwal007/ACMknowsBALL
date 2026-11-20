import { redis } from "../redis.js";
import { calculateDamage } from "../battle/calculateDamage.js";
import { calculatePokemonStats } from "../progression/calculatePokemonStats.ts";
import { awardBossVictoryProgression } from "../progression/awardBossProgression.ts";

export interface MiniBossConfig {
  id: "articuno" | "zapdos" | "moltres";
  name: string;
  title: string;
  stage: number;
  pokedexId: number;
  type: string;
  type2: string;
  level: number;
  maxHp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  moves: Array<{
    name: string;
    damage: number;
    type: string;
    category: "physical" | "special" | "status";
    heal?: number;
  }>;
  rewards: {
    score: number;
    coins: number;
    xp: number;
    unlocksStage: number;
  };
}

export const MINI_BOSSES: Record<string, MiniBossConfig> = {
  articuno: {
    id: "articuno",
    name: "ARTICUNO",
    title: "The Freeze Pokémon",
    stage: 1,
    pokedexId: 144,
    type: "ice",
    type2: "flying",
    level: 25,
    maxHp: 1200,
    attack: 85,
    defense: 100,
    special_attack: 95,
    special_defense: 125,
    speed: 85,
    moves: [
      { name: "ICE BEAM", damage: 90, type: "ice", category: "special" },
      { name: "BLIZZARD", damage: 110, type: "ice", category: "special" },
      { name: "AERIAL ACE", damage: 60, type: "flying", category: "physical" },
      { name: "ROOST", damage: 0, type: "flying", category: "status", heal: 150 },
    ],
    rewards: {
      score: 250,
      coins: 150,
      xp: 1800,
      unlocksStage: 2,
    },
  },
  zapdos: {
    id: "zapdos",
    name: "ZAPDOS",
    title: "The Electric Pokémon",
    stage: 2,
    pokedexId: 145,
    type: "electric",
    type2: "flying",
    level: 45,
    maxHp: 2000,
    attack: 90,
    defense: 85,
    special_attack: 125,
    special_defense: 90,
    speed: 100,
    moves: [
      { name: "THUNDERBOLT", damage: 90, type: "electric", category: "special" },
      { name: "THUNDER", damage: 110, type: "electric", category: "special" },
      { name: "DRILL PECK", damage: 80, type: "flying", category: "physical" },
      { name: "CHARGE", damage: 0, type: "electric", category: "status", heal: 180 },
    ],
    rewards: {
      score: 500,
      coins: 300,
      xp: 2800,
      unlocksStage: 3,
    },
  },
  moltres: {
    id: "moltres",
    name: "MOLTRES",
    title: "The Flame Pokémon",
    stage: 3,
    pokedexId: 146,
    type: "fire",
    type2: "flying",
    level: 60,
    maxHp: 2800,
    attack: 100,
    defense: 90,
    special_attack: 125,
    special_defense: 85,
    speed: 90,
    moves: [
      { name: "FLAMETHROWER", damage: 90, type: "fire", category: "special" },
      { name: "FIRE BLAST", damage: 110, type: "fire", category: "special" },
      { name: "AIR SLASH", damage: 75, type: "flying", category: "special" },
      { name: "ROOST", damage: 0, type: "flying", category: "status", heal: 200 },
    ],
    rewards: {
      score: 800,
      coins: 500,
      xp: 3700,
      unlocksStage: 3,
    },
  },
};

const inMemoryProgressMap = new Map<string, number>();

/**
 * Gets user's current mini-boss unlocked stage:
 * 1 = Articuno, 2 = Zapdos, 3 = Moltres, 4 = All 3 Defeated (Completed).
 */
export async function getMiniBossProgress(userId: string): Promise<number> {
  let stage = inMemoryProgressMap.get(userId) || 1;
  try {
    const raw = await redis.get(`mini_boss_unlocked:${userId}`);
    if (raw) {
      const parsed = Number(raw);
      if (!isNaN(parsed) && parsed > stage) {
        stage = parsed;
      }
    }
  } catch (err) {
    console.warn("[MiniBoss] Progress get error:", err);
  }
  stage = Math.max(1, Math.min(4, isNaN(stage) ? 1 : stage));
  inMemoryProgressMap.set(userId, stage);
  return stage;
}

/**
 * Unlocks the next mini-boss stage for user (advances up to 4 when Moltres is defeated).
 */
export async function unlockNextMiniBoss(userId: string, currentBossStage: number): Promise<number> {
  const curUnlocked = await getMiniBossProgress(userId);
  const nextStage = Math.max(curUnlocked, Math.min(4, currentBossStage + 1));
  inMemoryProgressMap.set(userId, nextStage);
  try {
    await redis.set(`mini_boss_unlocked:${userId}`, String(nextStage));
  } catch (err) {
    console.warn("[MiniBoss] Progress save error:", err);
  }
  return nextStage;
}

/**
 * Initializes a player's mini boss session.
 * Fresh encounter every time — repeatable as many times as desired!
 */
export async function initMiniBossSession({
  userId,
  gameTag,
  team,
  bossId = "articuno",
}: {
  userId: string;
  gameTag: string;
  team: any[];
  bossId?: string;
}) {
  const boss = MINI_BOSSES[bossId] || MINI_BOSSES.articuno;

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

    const moves =
      p.moves && p.moves.length > 0
        ? p.moves.map((m: any, idx: number) => ({
            slot: Number(m.slot || idx + 1),
            name: (m.name || m.attacks?.name || "TACKLE").toUpperCase(),
            damage: Number(m.damage || m.attacks?.damage || 45),
            accuracy: Number(m.accuracy || m.attacks?.accuracy || 100),
            priority: Number(m.priority || m.attacks?.priority || 0),
            type: String(m.type || m.attacks?.type?.name || m.attacks?.type || "normal").toLowerCase(),
            category: String(m.category || m.attacks?.category || "physical").toLowerCase(),
            pp: Number(m.pp || m.attacks?.pp || 25),
            current_pp: Number(m.pp || m.attacks?.pp || 25),
          }))
        : [
            { slot: 1, name: "TACKLE", damage: 45, accuracy: 100, priority: 0, type: "normal", category: "physical", pp: 35, current_pp: 35 },
            { slot: 2, name: "SLAM", damage: 55, accuracy: 80, priority: 0, type: "normal", category: "physical", pp: 20, current_pp: 20 },
            { slot: 3, name: "SWIFT", damage: 60, accuracy: 100, priority: 0, type: "normal", category: "special", pp: 20, current_pp: 20 },
            { slot: 4, name: "HEADBUTT", damage: 70, accuracy: 100, priority: 0, type: "normal", category: "physical", pp: 15, current_pp: 15 },
          ];

    return {
      id: String(p.id),
      name: (p.nickname || species.name || "POKÉMON").toUpperCase(),
      level: lvl,
      maxHp: scaledStats.maxHp + 40,
      currentHp: scaledStats.maxHp + 40,
      attack: scaledStats.attack,
      defense: scaledStats.defense,
      special_attack: scaledStats.special_attack,
      special_defense: scaledStats.special_defense,
      speed: scaledStats.speed,
      spriteUrl: species.sprite_url || p.sprite_url || p.pokemon?.sprite_url || "25",
      type: String(species.type1_id ? "normal" : species.type1 || "normal").toLowerCase(),
      moves,
    };
  });

  const session = {
    userId,
    gameTag,
    bossId: boss.id,
    bossName: boss.name,
    bossPokedexId: boss.pokedexId,
    bossType1: boss.type,
    bossType2: boss.type2,
    bossLevel: boss.level,
    bossHp: boss.maxHp,
    bossMaxHp: boss.maxHp,
    team: formattedTeam,
    activeIdx: 0,
    healUses: 0,
    turnsSinceHeal: 99,
    status: "ACTIVE",
    createdAt: Date.now(),
  };

  await redis.setex(`mini_boss_session:${userId}`, 3600, JSON.stringify(session));

  return {
    success: true,
    session,
    boss,
  };
}

/**
 * Processes one turn of attack against mini boss.
 */
export async function processMiniBossAttack({
  userId,
  moveIndex,
  supabase,
}: {
  userId: string;
  moveIndex: number;
  supabase: any;
}) {
  const rawSession = await redis.get(`mini_boss_session:${userId}`);
  if (!rawSession) {
    return { success: false, error: "No active mini-boss session found. Please choose a boss to battle." };
  }

  const session = JSON.parse(rawSession);
  if (session.status !== "ACTIVE") {
    return { success: false, error: "This battle has already ended." };
  }

  const boss = MINI_BOSSES[session.bossId] || MINI_BOSSES.articuno;
  const activePoke = session.team[session.activeIdx];
  if (!activePoke || activePoke.currentHp <= 0) {
    const hasAlive = session.team.some((p: any) => p.currentHp > 0);
    if (hasAlive) {
      return {
        success: true,
        needsSwitch: true,
        bossHp: session.bossHp,
        activeIdx: session.activeIdx,
        activePokemonHp: 0,
        team: session.team,
        message: `${activePoke?.name || "Active Pokémon"} has fainted! Choose your next Pokémon!`,
      };
    }
  }

  const playerMove = activePoke.moves[moveIndex] || activePoke.moves[0];
  if (playerMove.current_pp <= 0) {
    return { success: false, error: "No PP left for this move." };
  }

  playerMove.current_pp = Math.max(0, playerMove.current_pp - 1);

  // Player damage against mini boss
  const isSpecial = playerMove.category === "special";
  const pAtk = isSpecial ? activePoke.special_attack : activePoke.attack;
  const bDef = isSpecial ? boss.special_defense : boss.defense;

  const dmgResult = calculateDamage({
    level: activePoke.level,
    power: playerMove.damage,
    category: playerMove.category,
    attackStat: pAtk,
    defenseStat: bDef,
    moveType: playerMove.type,
    attackerType1: activePoke.type,
    attackerType2: null,
    defenderType1: boss.type,
    defenderType2: boss.type2,
  });

  const playerDmg = Math.max(8, dmgResult.finalDamage);
  session.bossHp = Math.max(0, session.bossHp - playerDmg);

  let bossMove: any = null;
  let bossDmg = 0;
  let bossHealed = 0;

  // Check Victory
  if (session.bossHp <= 0) {
    session.status = "VICTORY";
    session.bossHp = 0;

    // Unlock next stage
    const nextUnlockedStage = await unlockNextMiniBoss(userId, boss.stage);

    let progressionResult: any = null;
    if (supabase) {
      try {
        progressionResult = await awardBossVictoryProgression({
          supabase,
          userId,
          team: session.team,
          rewards: {
            coins: boss.rewards.coins,
            score: boss.rewards.score,
            xp: boss.rewards.xp,
          },
        });
      } catch (awardErr) {
        console.error("[MiniBoss] Rewards Error:", awardErr);
      }
    }

    await redis.setex(`mini_boss_session:${userId}`, 3600, JSON.stringify(session));

    return {
      success: true,
      outcome: "VICTORY",
      rewards: boss.rewards,
      unlockedStage: nextUnlockedStage,
      progression: progressionResult?.teamProgression || [],
      playerMove: playerMove.name,
      playerDmg,
      effectiveness: dmgResult.effectivenessDesc,
      bossHp: 0,
      activePokemonHp: activePoke.currentHp,
      team: session.team,
      activeIdx: session.activeIdx,
      message: `VICTORY! Defeated ${boss.name}! Earned +${boss.rewards.score} Score, ${boss.rewards.coins} Coins & ${boss.rewards.xp} XP!`,
    };
  }

  // Mini Boss Counter Attack
  const healUses = session.healUses || 0;
  const turnsSinceHeal = session.turnsSinceHeal ?? 99;
  const statusMove = boss.moves.find((m) => m.category === "status");

  if (session.bossHp < boss.maxHp * 0.4 && healUses < 2 && turnsSinceHeal >= 3 && Math.random() < 0.25 && statusMove) {
    bossMove = statusMove;
    bossHealed = statusMove.heal || 150;
    session.bossHp = Math.min(boss.maxHp, session.bossHp + bossHealed);
    session.healUses = healUses + 1;
    session.turnsSinceHeal = 0;
  } else {
    session.turnsSinceHeal = turnsSinceHeal + 1;
    const attackOptions = boss.moves.filter((m) => m.damage > 0);
    bossMove = attackOptions[Math.floor(Math.random() * attackOptions.length)];

    const isBossSpecial = bossMove.category === "special";
    const bAtk = isBossSpecial ? boss.special_attack : boss.attack;
    const pDef = isBossSpecial
      ? activePoke.special_defense || activePoke.defense || 50
      : activePoke.defense || 50;

    const bDmgResult = calculateDamage({
      level: boss.level,
      power: bossMove.damage,
      category: bossMove.category,
      attackStat: bAtk,
      defenseStat: pDef,
      moveType: bossMove.type,
      attackerType1: boss.type,
      attackerType2: boss.type2,
      defenderType1: activePoke.type,
      defenderType2: null,
    });

    bossDmg = Math.max(10, bDmgResult.finalDamage);
    activePoke.currentHp = Math.max(0, activePoke.currentHp - bossDmg);
  }

  let allFainted = false;
  let needsSwitch = false;

  if (activePoke.currentHp <= 0) {
    const hasAlive = session.team.some((p: any) => p.currentHp > 0);
    if (!hasAlive) {
      session.status = "DEFEAT";
      allFainted = true;

      // In PvP, even on LOSS, participation XP is awarded!
      // Base 50 XP + (boss.level * 5) + proportional damage XP
      const damageDealt = Math.max(0, boss.maxHp - session.bossHp);
      const damageRatio = Math.min(1, damageDealt / boss.maxHp);
      const participationXP = Math.max(50, 50 + boss.level * 5);
      const damageXP = Math.floor(damageRatio * (boss.rewards.xp * 0.4));
      const lossEarnedXP = Math.max(50, participationXP + damageXP);

      let progressionResult: any = null;
      if (supabase) {
        try {
          progressionResult = await awardBossVictoryProgression({
            supabase,
            userId,
            team: session.team,
            rewards: {
              coins: Math.floor(damageRatio * boss.rewards.coins * 0.3),
              score: Math.floor(damageRatio * boss.rewards.score * 0.3),
              xp: lossEarnedXP,
            },
          });
        } catch (awardErr) {
          console.error("[MiniBoss] Defeat Progression Error:", awardErr);
        }
      }

      // Clean up Redis session immediately on defeat so rematch starts fresh
      await redis.del(`mini_boss_session:${userId}`);

      return {
        success: true,
        outcome: "DEFEAT",
        earnedXP: lossEarnedXP,
        progression: progressionResult?.teamProgression || [],
        needsSwitch: false,
        playerMove: playerMove.name,
        playerDmg,
        effectiveness: dmgResult.effectivenessDesc,
        bossMove: bossMove.name,
        bossDmg,
        bossHealed,
        bossHp: session.bossHp,
        activePokemonHp: 0,
        team: session.team,
        activeIdx: session.activeIdx,
        faintedPokemonName: activePoke.name,
        message: `Your team fainted! Earned +${lossEarnedXP} Battle XP for participating.`,
      };
    } else {
      needsSwitch = true;
    }
  }

  if (!allFainted) {
    await redis.setex(`mini_boss_session:${userId}`, 3600, JSON.stringify(session));
  }

  return {
    success: true,
    outcome: allFainted ? "DEFEAT" : null,
    needsSwitch,
    playerMove: playerMove.name,
    playerDmg,
    effectiveness: dmgResult.effectivenessDesc,
    bossMove: bossMove.name,
    bossDmg,
    bossHealed,
    bossHp: session.bossHp,
    activePokemonHp: activePoke.currentHp,
    team: session.team,
    activeIdx: session.activeIdx,
    faintedPokemonName: activePoke.currentHp <= 0 ? activePoke.name : null,
    message: allFainted
      ? "Your team fainted."
      : needsSwitch
      ? `${activePoke.name} fainted! Choose your next Pokémon!`
      : `${boss.name} used ${bossMove.name}!`,
  };
}

/**
 * Handles switching Pokémon during mini boss battle.
 */
export async function switchMiniBossPokemon({
  userId,
  targetIdx,
  supabase,
}: {
  userId: string;
  targetIdx: number;
  supabase?: any;
}) {
  const rawSession = await redis.get(`mini_boss_session:${userId}`);
  if (!rawSession) {
    return { success: false, error: "No active battle session found." };
  }

  const session = JSON.parse(rawSession);
  if (session.status !== "ACTIVE") {
    return { success: false, error: "This battle has already ended." };
  }

  if (targetIdx < 0 || targetIdx >= session.team.length) {
    return { success: false, error: "Invalid Pokémon selection." };
  }

  const targetPoke = session.team[targetIdx];
  if (!targetPoke || targetPoke.currentHp <= 0) {
    return { success: false, error: "Cannot switch to a fainted Pokémon!" };
  }

  const boss = MINI_BOSSES[session.bossId] || MINI_BOSSES.articuno;
  const prevPoke = session.team[session.activeIdx];
  const isForcedSwitch = !prevPoke || prevPoke.currentHp <= 0;

  session.activeIdx = targetIdx;

  let bossMove: any = null;
  let bossDmg = 0;
  let allFainted = false;

  if (!isForcedSwitch) {
    const attackOptions = boss.moves.filter((m) => m.damage > 0);
    bossMove = attackOptions[Math.floor(Math.random() * attackOptions.length)];

    const isBossSpecial = bossMove.category === "special";
    const bAtk = isBossSpecial ? boss.special_attack : boss.attack;
    const pDef = isBossSpecial
      ? targetPoke.special_defense || targetPoke.defense || 50
      : targetPoke.defense || 50;

    const bDmgResult = calculateDamage({
      level: boss.level,
      power: bossMove.damage,
      category: bossMove.category,
      attackStat: bAtk,
      defenseStat: pDef,
      moveType: bossMove.type,
      attackerType1: boss.type,
      attackerType2: boss.type2,
      defenderType1: targetPoke.type,
      defenderType2: null,
    });

    bossDmg = Math.max(10, bDmgResult.finalDamage);
    targetPoke.currentHp = Math.max(0, targetPoke.currentHp - bossDmg);

    if (targetPoke.currentHp <= 0) {
      const anyAlive = session.team.some((p: any) => p.currentHp > 0);
      if (!anyAlive) {
        session.status = "DEFEAT";
        allFainted = true;

        const damageDealt = Math.max(0, boss.maxHp - session.bossHp);
        const damageRatio = Math.min(1, damageDealt / boss.maxHp);
        const participationXP = Math.max(50, 50 + boss.level * 5);
        const damageXP = Math.floor(damageRatio * (boss.rewards.xp * 0.4));
        const lossEarnedXP = Math.max(50, participationXP + damageXP);

        let progressionResult: any = null;
        if (supabase) {
          try {
            progressionResult = await awardBossVictoryProgression({
              supabase,
              userId,
              team: session.team,
              rewards: {
                coins: Math.floor(damageRatio * boss.rewards.coins * 0.3),
                score: Math.floor(damageRatio * boss.rewards.score * 0.3),
                xp: lossEarnedXP,
              },
            });
          } catch (awardErr) {
            console.error("[MiniBoss] Switch Defeat Progression Error:", awardErr);
          }
        }

        await redis.del(`mini_boss_session:${userId}`);

        return {
          success: true,
          outcome: "DEFEAT",
          earnedXP: lossEarnedXP,
          progression: progressionResult?.teamProgression || [],
          isForcedSwitch,
          bossMove: bossMove ? bossMove.name : null,
          bossDmg,
          bossHp: session.bossHp,
          activeIdx: session.activeIdx,
          activePokemonHp: 0,
          team: session.team,
          switchedToName: targetPoke.name,
          message: `Your team fainted! Earned +${lossEarnedXP} Battle XP for participating.`,
        };
      } else {
        await redis.setex(`mini_boss_session:${userId}`, 3600, JSON.stringify(session));
        return {
          success: true,
          outcome: null,
          needsSwitch: true,
          isForcedSwitch: true,
          bossMove: bossMove ? bossMove.name : null,
          bossDmg,
          bossHp: session.bossHp,
          activeIdx: session.activeIdx,
          activePokemonHp: 0,
          team: session.team,
          switchedToName: targetPoke.name,
          faintedPokemonName: targetPoke.name,
          message: `${targetPoke.name} fainted! Choose your next Pokémon!`,
        };
      }
    }
  }

  await redis.setex(`mini_boss_session:${userId}`, 3600, JSON.stringify(session));

  return {
    success: true,
    outcome: allFainted ? "DEFEAT" : null,
    isForcedSwitch,
    bossMove: bossMove ? bossMove.name : null,
    bossDmg,
    bossHp: session.bossHp,
    activeIdx: session.activeIdx,
    activePokemonHp: targetPoke.currentHp,
    team: session.team,
    switchedToName: targetPoke.name,
    message: isForcedSwitch
      ? `Go, ${targetPoke.name}!`
      : bossMove
      ? `Switched to ${targetPoke.name}! ${boss.name} attacked with ${bossMove.name} for ${bossDmg} DMG!`
      : `Switched to ${targetPoke.name}!`,
  };
}
