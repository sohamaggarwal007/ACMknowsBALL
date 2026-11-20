import { redis } from "../redis.js";
import { calculateDamage } from "../battle/calculateDamage.js";
import { calculatePokemonStats } from "../progression/calculatePokemonStats.ts";
import { awardBossVictoryProgression } from "../progression/awardBossProgression.ts";

export const MEWTWO_MAX_HP = 3500;
export const MEWTWO_LEVEL = 70;
export const COINS_REWARD = 1000;
export const SCORE_REWARD = 1500;
export const XP_REWARD = 4500;

export const MEWTWO_MOVES = [
  { name: "PSYSTRIKE", damage: 95, type: "psychic", category: "special" },
  { name: "SHADOW BALL", damage: 85, type: "ghost", category: "special" },
  { name: "AURA SPHERE", damage: 80, type: "fighting", category: "special" },
  { name: "RECOVER", damage: 0, type: "normal", category: "status" },
];

/**
 * Global boss battle is repeatable at all times for leaderboard scoring.
 */
export async function getTournamentWinner() {
  return null;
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
      ? p.moves.map((m, idx) => ({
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
      maxHp: scaledStats.maxHp + 60, // raid buffer
      currentHp: scaledStats.maxHp + 60,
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
    team: formattedTeam,
    activeIdx: 0,
    mewtwoHp: MEWTWO_MAX_HP,
    mewtwoMaxHp: MEWTWO_MAX_HP,
    mewtwoLevel: MEWTWO_LEVEL,
    recoverUses: 0,
    turnsSinceRecover: 99,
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
    const hasAlive = session.team.some((p) => p.currentHp > 0);
    if (hasAlive) {
      return {
        success: true,
        needsSwitch: true,
        mewtwoHp: session.mewtwoHp,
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

    let progressionResult = null;
    if (supabase) {
      try {
        // Full PvP-style progression: coins, score, level up, moves, evolution
        progressionResult = await awardBossVictoryProgression({
          supabase,
          userId,
          team: session.team,
          rewards: {
            coins: COINS_REWARD,
            score: SCORE_REWARD,
            xp: XP_REWARD,
          },
        });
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
      progression: progressionResult?.teamProgression || [],
      playerMove: playerMove.name,
      playerDmg,
      effectiveness: dmgResult.effectivenessDesc,
      mewtwoHp: 0,
      activePokemonHp: activePoke.currentHp,
      team: session.team,
      activeIdx: session.activeIdx,
      message: `VICTORY! Defeated Mewtwo! Earned +${SCORE_REWARD} Score, ${COINS_REWARD} Coins & ${XP_REWARD} XP!`,
    };
  }

  // 5. Mewtwo Counter-attack AI with strict anti-spam limits
  const recoverUses = session.recoverUses || 0;
  const turnsSinceRecover = session.turnsSinceRecover ?? 99;

  // Max 2 Recovers per entire battle + 3-turn cooldown between uses
  if (session.mewtwoHp < 1000 && recoverUses < 2 && turnsSinceRecover >= 3 && Math.random() < 0.25) {
    bossMove = { name: "RECOVER", type: "normal", damage: 0 };
    bossHealed = 200;
    session.mewtwoHp = Math.min(MEWTWO_MAX_HP, session.mewtwoHp + bossHealed);
    session.recoverUses = recoverUses + 1;
    session.turnsSinceRecover = 0;
  } else {
    session.turnsSinceRecover = turnsSinceRecover + 1;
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

  // 6. Check if player's active Pokémon fainted - NO auto-switch; require player choice
  let allFainted = false;
  let needsSwitch = false;

  if (activePoke.currentHp <= 0) {
    const hasAlive = session.team.some((p) => p.currentHp > 0);
    if (!hasAlive) {
      session.status = "DEFEAT";
      allFainted = true;

      // In PvP, even on LOSS, participation XP is awarded!
      const damageDealt = Math.max(0, MEWTWO_MAX_HP - session.mewtwoHp);
      const damageRatio = Math.min(1, damageDealt / MEWTWO_MAX_HP);
      const participationXP = Math.max(100, 50 + MEWTWO_LEVEL * 5); // 400 XP
      const damageXP = Math.floor(damageRatio * (XP_REWARD * 0.4));
      const lossEarnedXP = Math.max(100, participationXP + damageXP);

      let progressionResult = null;
      if (supabase) {
        try {
          progressionResult = await awardBossVictoryProgression({
            supabase,
            userId,
            team: session.team,
            rewards: {
              coins: Math.floor(damageRatio * COINS_REWARD * 0.3),
              score: Math.floor(damageRatio * SCORE_REWARD * 0.3),
              xp: lossEarnedXP,
            },
          });
        } catch (awardErr) {
          console.error("[Boss] Defeat Progression Error:", awardErr);
        }
      }

      // Clean up Redis session immediately on defeat so rematch starts 100% fresh
      await redis.del(`boss_session:${userId}`);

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
        mewtwoHp: session.mewtwoHp,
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
    await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));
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
    mewtwoHp: session.mewtwoHp,
    activePokemonHp: activePoke.currentHp,
    team: session.team,
    activeIdx: session.activeIdx,
    faintedPokemonName: activePoke.currentHp <= 0 ? activePoke.name : null,
    message: allFainted
      ? "Your team fainted."
      : needsSwitch
      ? `${activePoke.name} fainted! Choose your next Pokémon!`
      : `MEWTWO used ${bossMove.name}!`,
  };
}

/**
 * Handles manual and forced switching of Pokémon during boss battle.
 */
export async function switchBossPokemon({ userId, targetIdx, supabase }) {
  const rawSession = await redis.get(`boss_session:${userId}`);
  if (!rawSession) {
    return { success: false, error: "No active boss session found." };
  }

  const session = JSON.parse(rawSession);
  if (session.status !== "ACTIVE") {
    return { success: false, error: "This boss battle has already ended." };
  }

  if (targetIdx < 0 || targetIdx >= session.team.length) {
    return { success: false, error: "Invalid Pokémon selection." };
  }

  const targetPoke = session.team[targetIdx];
  if (!targetPoke || targetPoke.currentHp <= 0) {
    return { success: false, error: "Cannot switch to a fainted Pokémon!" };
  }

  const prevPoke = session.team[session.activeIdx];
  const isForcedSwitch = !prevPoke || prevPoke.currentHp <= 0;

  session.activeIdx = targetIdx;

  let bossMove = null;
  let bossDmg = 0;
  let allFainted = false;

  // If voluntary switch (not forced by faint), Mewtwo counter-attacks the switch-in
  if (!isForcedSwitch) {
    const attackOptions = MEWTWO_MOVES.filter((m) => m.damage > 0);
    bossMove = attackOptions[Math.floor(Math.random() * attackOptions.length)];

    const mDmgResult = calculateDamage({
      level: MEWTWO_LEVEL,
      power: bossMove.damage,
      category: "special",
      attackStat: 154,
      defenseStat: targetPoke.special_defense || targetPoke.defense || 50,
      moveType: bossMove.type,
      attackerType1: "psychic",
      attackerType2: null,
      defenderType1: targetPoke.type,
      defenderType2: null,
    });

    bossDmg = Math.max(12, mDmgResult.finalDamage);
    targetPoke.currentHp = Math.max(0, targetPoke.currentHp - bossDmg);

    if (targetPoke.currentHp <= 0) {
      const anyAlive = session.team.some((p) => p.currentHp > 0);
      if (!anyAlive) {
        session.status = "DEFEAT";
        allFainted = true;

        const damageDealt = Math.max(0, MEWTWO_MAX_HP - session.mewtwoHp);
        const damageRatio = Math.min(1, damageDealt / MEWTWO_MAX_HP);
        const participationXP = Math.max(100, 50 + MEWTWO_LEVEL * 5);
        const damageXP = Math.floor(damageRatio * (XP_REWARD * 0.4));
        const lossEarnedXP = Math.max(100, participationXP + damageXP);

        let progressionResult = null;
        if (supabase) {
          try {
            progressionResult = await awardBossVictoryProgression({
              supabase,
              userId,
              team: session.team,
              rewards: {
                coins: Math.floor(damageRatio * COINS_REWARD * 0.3),
                score: Math.floor(damageRatio * SCORE_REWARD * 0.3),
                xp: lossEarnedXP,
              },
            });
          } catch (awardErr) {
            console.error("[Boss] Switch Defeat Progression Error:", awardErr);
          }
        }

        await redis.del(`boss_session:${userId}`);

        return {
          success: true,
          outcome: "DEFEAT",
          earnedXP: lossEarnedXP,
          progression: progressionResult?.teamProgression || [],
          isForcedSwitch,
          bossMove: bossMove ? bossMove.name : null,
          bossDmg,
          mewtwoHp: session.mewtwoHp,
          activeIdx: session.activeIdx,
          activePokemonHp: 0,
          team: session.team,
          switchedToName: targetPoke.name,
          message: `Your team fainted! Earned +${lossEarnedXP} Battle XP for participating.`,
        };
      } else {
        await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));
        return {
          success: true,
          outcome: null,
          needsSwitch: true,
          isForcedSwitch: true,
          bossMove: bossMove ? bossMove.name : null,
          bossDmg,
          mewtwoHp: session.mewtwoHp,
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

  await redis.setex(`boss_session:${userId}`, 3600, JSON.stringify(session));

  return {
    success: true,
    outcome: allFainted ? "DEFEAT" : null,
    isForcedSwitch,
    bossMove: bossMove ? bossMove.name : null,
    bossDmg,
    mewtwoHp: session.mewtwoHp,
    activeIdx: session.activeIdx,
    activePokemonHp: targetPoke.currentHp,
    team: session.team,
    switchedToName: targetPoke.name,
    message: isForcedSwitch
      ? `Go, ${targetPoke.name}!`
      : bossMove
      ? `Switched to ${targetPoke.name}! MEWTWO attacked with ${bossMove.name} for ${bossDmg} DMG!`
      : `Switched to ${targetPoke.name}!`,
  };
}

/**
 * Persists player team HP and PP to Supabase after boss battle actions.
 */
export async function persistBossPokemonStats(supabase, team) {
  if (!supabase || !Array.isArray(team)) return;
  const promises = [];
  for (const p of team) {
    if (!p.id || !String(p.id).includes("-")) continue;
    promises.push(
      supabase
        .from("user_pokemon")
        .update({ current_hp: Math.max(0, Number(p.currentHp ?? 0)) })
        .eq("id", p.id)
    );

    if (Array.isArray(p.moves)) {
      for (let idx = 0; idx < p.moves.length; idx++) {
        const m = p.moves[idx];
        const slot = Number(m.slot || idx + 1);
        if (m.current_pp != null && slot >= 1 && slot <= 4) {
          promises.push(
            supabase
              .from("user_pokemon_moves")
              .update({ current_pp: Math.max(0, Number(m.current_pp)) })
              .eq("user_pokemon_id", p.id)
              .eq("slot", slot)
          );
        }
      }
    }
  }

  if (promises.length > 0) {
    try {
      await Promise.allSettled(promises);
    } catch (err) {
      console.error("[Boss Persist Error]:", err);
    }
  }
}

