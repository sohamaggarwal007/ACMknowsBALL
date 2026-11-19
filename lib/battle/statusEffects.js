/**
 * Status Effects & Stat Modifiers Engine for Pokémon PvP Battles.
 * Parses and executes database effects:
 * e.g. "raise_attack:2", "raise_spatk_spdef:1", "sleep:1", "badly_poison:1",
 * "protect:1", "burn:10", "paralyze:30", "freeze:10", "drain:50", "recoil:33".
 */

/**
 * Standard Pokémon Gen 5 stat stage multipliers for stages -6 to +6.
 */
export function getStatMultiplier(stage) {
  const s = Math.max(-6, Math.min(6, Number(stage || 0)));
  return s >= 0 ? (2 + s) / 2 : 2 / (2 + Math.abs(s));
}

/**
 * Parses database move effect string (handles compound effects separated by ';').
 * @param {string | null | undefined} effectString
 * @returns {Array<{ name: string, value: number }>}
 */
export function parseMoveEffects(effectString) {
  if (!effectString || typeof effectString !== "string") return [];
  return effectString
    .split(";")
    .map((part) => {
      const [name, val] = part.trim().split(":");
      return {
        name: (name || "").toLowerCase().trim(),
        value: Number(val) || 1,
      };
    })
    .filter((e) => Boolean(e.name));
}

/**
 * Ensures active Pokémon has stat stages and status tracking initialized.
 */
export function ensureStatusState(poke) {
  if (!poke) return;
  if (!poke.statStages) {
    poke.statStages = {
      attack: 0,
      defense: 0,
      special_attack: 0,
      special_defense: 0,
      speed: 0,
      accuracy: 0,
    };
  }
  if (poke.statusCondition === undefined) {
    poke.statusCondition = null; // "burn" | "paralysis" | "poison" | "sleep" | "freeze"
  }
}

/**
 * Checks if the active Pokémon can move this turn or is incapacitated.
 * @returns {{ canMove: boolean, reason?: string }}
 */
export function checkPreTurnIncapacitation(poke, roundLogs) {
  ensureStatusState(poke);
  const name = poke.name || poke.nickname || "Pokémon";

  // 1. Flinch (from faster opponent using Bite, Rock Slide, Waterfall, etc.)
  if (poke.isFlinched) {
    poke.isFlinched = false;
    roundLogs.push(`${name} flinched and couldn't move!`);
    return { canMove: false, reason: "flinch" };
  }

  // 2. Sleep
  if (poke.statusCondition === "sleep") {
    poke.sleepTurns = (poke.sleepTurns ?? 1) - 1;
    if (poke.sleepTurns > 0) {
      roundLogs.push(`${name} is fast asleep!`);
      return { canMove: false, reason: "sleep" };
    } else {
      poke.statusCondition = null;
      roundLogs.push(`${name} woke up!`);
    }
  }

  // 3. Freeze
  if (poke.statusCondition === "freeze") {
    // 20% chance to thaw out naturally each turn
    if (Math.random() < 0.20) {
      poke.statusCondition = null;
      roundLogs.push(`${name} thawed out!`);
    } else {
      roundLogs.push(`${name} is frozen solid!`);
      return { canMove: false, reason: "freeze" };
    }
  }

  // 4. Paralysis (25% chance of being fully paralyzed)
  if (poke.statusCondition === "paralysis") {
    if (Math.random() < 0.25) {
      roundLogs.push(`${name} is fully paralyzed! It can't move!`);
      return { canMove: false, reason: "paralysis" };
    }
  }

  return { canMove: true };
}

/**
 * Executes a pure status move (category === "status").
 */
export function executeStatusMove(attackerPoke, defenderPoke, move, roundLogs) {
  ensureStatusState(attackerPoke);
  ensureStatusState(defenderPoke);

  const atkName = attackerPoke.name || attackerPoke.nickname || "Pokémon";
  const defName = defenderPoke.name || defenderPoke.nickname || "Opponent";
  const effects = parseMoveEffects(move.effect);

  // If no effect string, fallback based on name
  if (effects.length === 0) {
    const moveLower = (move.name || "").toLowerCase().trim();
    if (moveLower === "swords dance") effects.push({ name: "raise_attack", value: 2 });
    else if (moveLower === "sleep powder" || moveLower === "hypnosis") effects.push({ name: "sleep", value: 1 });
    else if (moveLower === "toxic") effects.push({ name: "badly_poison", value: 1 });
    else if (moveLower === "calm mind") effects.push({ name: "raise_spatk_spdef", value: 1 });
    else if (moveLower === "protect") effects.push({ name: "protect", value: 1 });
    else if (moveLower === "recover" || moveLower === "synthesis") effects.push({ name: "heal", value: 50 });
  }

  if (effects.length === 0) {
    roundLogs.push(`${atkName} used ${move.name}, but it failed!`);
    return { success: true };
  }

  for (const eff of effects) {
    switch (eff.name) {
      // 1. Stat Buffs
      case "raise_attack": {
        const cur = attackerPoke.statStages.attack || 0;
        attackerPoke.statStages.attack = Math.min(6, cur + eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${atkName}'s Attack rose sharply!`);
        break;
      }
      case "raise_defense": {
        const cur = attackerPoke.statStages.defense || 0;
        attackerPoke.statStages.defense = Math.min(6, cur + eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${atkName}'s Defense rose!`);
        break;
      }
      case "raise_speed": {
        const cur = attackerPoke.statStages.speed || 0;
        attackerPoke.statStages.speed = Math.min(6, cur + eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${atkName}'s Speed rose sharply!`);
        break;
      }
      case "raise_spatk_spdef": {
        const curSpa = attackerPoke.statStages.special_attack || 0;
        const curSpd = attackerPoke.statStages.special_defense || 0;
        attackerPoke.statStages.special_attack = Math.min(6, curSpa + eff.value);
        attackerPoke.statStages.special_defense = Math.min(6, curSpd + eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${atkName}'s Sp. Atk and Sp. Def rose!`);
        break;
      }

      // 2. Stat Debuffs (Opponent)
      case "lower_defense": {
        const cur = defenderPoke.statStages.defense || 0;
        defenderPoke.statStages.defense = Math.max(-6, cur - eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${defName}'s Defense fell!`);
        break;
      }
      case "lower_attack": {
        const cur = defenderPoke.statStages.attack || 0;
        defenderPoke.statStages.attack = Math.max(-6, cur - eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${defName}'s Attack fell!`);
        break;
      }
      case "lower_speed": {
        const cur = defenderPoke.statStages.speed || 0;
        defenderPoke.statStages.speed = Math.max(-6, cur - eff.value);
        roundLogs.push(`${atkName} used ${move.name}! ${defName}'s Speed fell!`);
        break;
      }

      // 3. Status Conditions
      case "sleep": {
        if (!defenderPoke.statusCondition) {
          defenderPoke.statusCondition = "sleep";
          defenderPoke.sleepTurns = Math.floor(Math.random() * 3) + 1; // 1-3 turns
          roundLogs.push(`${atkName} used ${move.name}! ${defName} fell asleep!`);
        } else {
          roundLogs.push(`${defName} is already afflicted by ${defenderPoke.statusCondition.toUpperCase()}!`);
        }
        break;
      }
      case "badly_poison":
      case "poison": {
        const defType1 = (defenderPoke.type1 || "").toLowerCase();
        const defType2 = (defenderPoke.type2 || "").toLowerCase();
        if (defType1 === "poison" || defType2 === "poison" || defType1 === "steel" || defType2 === "steel") {
          roundLogs.push(`${atkName} used ${move.name}! It doesn't affect ${defName}...`);
        } else if (!defenderPoke.statusCondition) {
          defenderPoke.statusCondition = "poison";
          defenderPoke.toxicCounter = eff.name === "badly_poison" ? 1 : null;
          roundLogs.push(`${atkName} used ${move.name}! ${defName} was badly poisoned!`);
        } else {
          roundLogs.push(`${defName} is already afflicted by ${defenderPoke.statusCondition.toUpperCase()}!`);
        }
        break;
      }
      case "protect": {
        attackerPoke.isProtected = true;
        roundLogs.push(`${atkName} used ${move.name}! It protected itself!`);
        break;
      }
      case "heal": {
        const maxHp = Number(attackerPoke.maxHp || attackerPoke.max_hp || attackerPoke.hp || 100);
        const healAmt = Math.floor(maxHp * (eff.value / 100));
        const curHp = Number(attackerPoke.hp ?? attackerPoke.rem_hel ?? maxHp);
        attackerPoke.hp = Math.min(maxHp, curHp + healAmt);
        attackerPoke.rem_hel = attackerPoke.hp;
        roundLogs.push(`${atkName} used ${move.name} and restored ${healAmt} HP!`);
        break;
      }
      default:
        roundLogs.push(`${atkName} used ${move.name}!`);
        break;
    }
  }

  return { success: true };
}

/**
 * Applies secondary effects after a damaging attack lands.
 */
export function applySecondaryEffects(attackerPoke, defenderPoke, move, damage, roundLogs) {
  ensureStatusState(attackerPoke);
  ensureStatusState(defenderPoke);

  const atkName = attackerPoke.name || attackerPoke.nickname || "Pokémon";
  const defName = defenderPoke.name || defenderPoke.nickname || "Opponent";
  const effects = parseMoveEffects(move.effect);

  for (const eff of effects) {
    const roll = Math.random() * 100;

    switch (eff.name) {
      // Burn (e.g. burn:10)
      case "burn": {
        const defType1 = (defenderPoke.type1 || "").toLowerCase();
        const defType2 = (defenderPoke.type2 || "").toLowerCase();
        if (roll < eff.value && !defenderPoke.statusCondition && defType1 !== "fire" && defType2 !== "fire") {
          defenderPoke.statusCondition = "burn";
          roundLogs.push(`${defName} was burned!`);
        }
        break;
      }

      // Paralyze (e.g. paralyze:30)
      case "paralyze": {
        const defType1 = (defenderPoke.type1 || "").toLowerCase();
        const defType2 = (defenderPoke.type2 || "").toLowerCase();
        if (roll < eff.value && !defenderPoke.statusCondition && defType1 !== "electric" && defType2 !== "electric" && defType1 !== "ground" && defType2 !== "ground") {
          defenderPoke.statusCondition = "paralysis";
          roundLogs.push(`${defName} is paralyzed!`);
        }
        break;
      }

      // Freeze (e.g. freeze:10)
      case "freeze": {
        const defType1 = (defenderPoke.type1 || "").toLowerCase();
        const defType2 = (defenderPoke.type2 || "").toLowerCase();
        if (roll < eff.value && !defenderPoke.statusCondition && defType1 !== "ice" && defType2 !== "ice") {
          defenderPoke.statusCondition = "freeze";
          roundLogs.push(`${defName} was frozen solid!`);
        }
        break;
      }

      // Flinch (e.g. flinch:30)
      case "flinch": {
        if (roll < eff.value) {
          defenderPoke.isFlinched = true;
        }
        break;
      }

      // Drain HP (e.g. drain:50)
      case "drain": {
        const heal = Math.max(1, Math.floor(damage * (eff.value / 100)));
        const maxHp = Number(attackerPoke.maxHp || attackerPoke.max_hp || attackerPoke.hp || 100);
        const curHp = Number(attackerPoke.hp ?? attackerPoke.rem_hel ?? maxHp);
        attackerPoke.hp = Math.min(maxHp, curHp + heal);
        attackerPoke.rem_hel = attackerPoke.hp;
        roundLogs.push(`${atkName} regained ${heal} HP from ${defName}!`);
        break;
      }

      // Recoil Damage (e.g. recoil:33)
      case "recoil": {
        const recoil = Math.max(1, Math.floor(damage * (eff.value / 100)));
        const curHp = Number(attackerPoke.hp ?? attackerPoke.rem_hel ?? 100);
        attackerPoke.hp = Math.max(0, curHp - recoil);
        attackerPoke.rem_hel = attackerPoke.hp;
        roundLogs.push(`${atkName} was hit with ${recoil} recoil damage!`);
        break;
      }

      // Stat Drops on Defender (e.g. lower_speed:100, lower_spdef:10, lower_defense:20)
      case "lower_speed": {
        if (roll < eff.value) {
          defenderPoke.statStages.speed = Math.max(-6, (defenderPoke.statStages.speed || 0) - 1);
          roundLogs.push(`${defName}'s Speed fell!`);
        }
        break;
      }
      case "lower_defense": {
        if (roll < eff.value) {
          defenderPoke.statStages.defense = Math.max(-6, (defenderPoke.statStages.defense || 0) - 1);
          roundLogs.push(`${defName}'s Defense fell!`);
        }
        break;
      }
      case "lower_spdef": {
        if (roll < eff.value) {
          defenderPoke.statStages.special_defense = Math.max(-6, (defenderPoke.statStages.special_defense || 0) - 1);
          roundLogs.push(`${defName}'s Sp. Def fell!`);
        }
        break;
      }
      case "lower_spatk": {
        if (roll < eff.value) {
          defenderPoke.statStages.special_attack = Math.max(-6, (defenderPoke.statStages.special_attack || 0) - 1);
          roundLogs.push(`${defName}'s Sp. Atk fell!`);
        }
        break;
      }

      // Stat Raises on Attacker (e.g. raise_attack:10)
      case "raise_attack": {
        if (roll < eff.value) {
          attackerPoke.statStages.attack = Math.min(6, (attackerPoke.statStages.attack || 0) + 1);
          roundLogs.push(`${atkName}'s Attack rose!`);
        }
        break;
      }
      default:
        break;
    }
  }
}

/**
 * Executes end-of-round damage from Burn and Poison conditions.
 */
export function applyEndOfRoundStatusDamage(player1, player2, roundLogs) {
  for (const player of [player1, player2]) {
    if (!player) continue;
    const poke = player.activePokemon || player.poke || player.pokemon || (player.team && player.team[player.activeIdx || 0]);
    if (!poke) continue;
    ensureStatusState(poke);

    const name = poke.name || poke.nickname || "Pokémon";
    const curHp = Number(poke.hp ?? poke.rem_hel ?? 0);
    if (curHp <= 0) continue;

    const maxHp = Number(poke.maxHp || poke.max_hp || 100);

    // Burn Tick: 1/16 Max HP
    if (poke.statusCondition === "burn") {
      const dot = Math.max(1, Math.floor(maxHp / 16));
      poke.hp = Math.max(0, curHp - dot);
      poke.rem_hel = poke.hp;
      roundLogs.push(`${name} was hurt by its burn! (-${dot} HP)`);
      if (poke.hp <= 0) {
        poke.is_fainted = true;
        roundLogs.push(`${name} fainted from its burn!`);
      }
    }

    // Poison Tick: 1/8 Max HP (or toxic escalation)
    else if (poke.statusCondition === "poison") {
      const factor = poke.toxicCounter ? poke.toxicCounter / 16 : 1 / 8;
      const dot = Math.max(1, Math.floor(maxHp * factor));
      poke.hp = Math.max(0, curHp - dot);
      poke.rem_hel = poke.hp;
      if (poke.toxicCounter) poke.toxicCounter += 1;
      roundLogs.push(`${name} was hurt by poison! (-${dot} HP)`);
      if (poke.hp <= 0) {
        poke.is_fainted = true;
        roundLogs.push(`${name} fainted from poison!`);
      }
    }

    // Clear Protect at the end of the round
    poke.isProtected = false;
  }
}
