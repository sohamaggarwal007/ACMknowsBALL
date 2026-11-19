import { getActivePokemon } from "../lib/battle/index.js";

/**
 * Normalizes Pokemon objects directly from the database record for battle.
 * Uses the authentic species attributes, names, and moves from the database.
 */
export function normalizePokemonForBattle(raw, fallbackId = "25", fallbackName = "POKÉMON") {
  if (!raw || typeof raw !== "object") {
    raw = {};
  }
  const spec = raw.pokemon || {};
  const cleanStr = (val) => {
    if (!val || val === "null" || val === "undefined") return null;
    const s = String(val).trim();
    return s === "" || s.toLowerCase() === "null" || s.toLowerCase() === "undefined" ? null : s;
  };

  const nickname = cleanStr(raw.nickname);
  const rawName = cleanStr(raw.name);
  const specName = cleanStr(spec.name);

  const finalName = nickname || specName || rawName || fallbackName;

  const pId = cleanStr(spec.id) || cleanStr(raw.pokemon_id) || fallbackId;
  const userPokemonId = cleanStr(raw.user_pokemon_id) || cleanStr(raw.id) || null;
  const sprite = cleanStr(spec.sprite_url) || cleanStr(raw.sprite_url) || pId;

  const curHp = Math.max(1, Number(raw.current_hp ?? spec.hp ?? raw.hp ?? 100));
  const maxHp = Math.max(curHp, Number(raw.max_hp ?? spec.hp ?? curHp ?? 100));

  const rawMoves = Array.isArray(raw.moves)
    ? raw.moves
    : raw.moves && typeof raw.moves === "object"
    ? Object.values(raw.moves)
    : [];

  const cleanMoves = rawMoves.map((m, idx) => {
    const maxPp = Number(m.pp || m.attacks?.pp || 30);
    const curPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
    const mName = cleanStr(m.attacks?.name) || cleanStr(m.name) || "";
    return {
      attack_id: cleanStr(m.attack_id) || cleanStr(m.id) || cleanStr(m.attacks?.id) || "",
      slot: Number(m.slot || idx + 1),
      user_pokemon_id: cleanStr(m.user_pokemon_id) || cleanStr(raw.id) || null,
      name: mName,
      damage: Number(m.damage != null ? m.damage : m.attacks?.damage != null ? m.attacks.damage : 0),
      accuracy: Number(m.accuracy ?? m.attacks?.accuracy ?? 100),
      priority: Number(m.priority ?? m.attacks?.priority ?? 0),
      pp: maxPp,
      current_pp: curPp,
      type: (cleanStr(m.type) || cleanStr(m.attacks?.type?.name) || cleanStr(m.attacks?.type) || "normal").toLowerCase(),
      category: (cleanStr(m.category) || cleanStr(m.attacks?.category) || "physical").toLowerCase(),
    };
  });

  const level = Math.min(100, Math.max(1, Number(raw.level ?? 1)));
  const xp = Math.max(0, Number(raw.xp ?? 0));

  return {
    id: userPokemonId || pId,
    user_pokemon_id: userPokemonId,
    pokemon_id: pId,
    pokedex_id: pId,
    name: finalName,
    nickname,
    level,
    xp,
    hp: curHp,
    rem_hel: curHp,
    max_hp: maxHp,
    attack: Number(spec.attack || raw.attack || 50),
    defense: Number(spec.defense || raw.defense || 50),
    special_attack: Number(spec.special_attack || raw.special_attack || spec.attack || 50),
    special_defense: Number(spec.special_defense || raw.special_defense || spec.defense || 50),
    speed: Number(spec.speed || raw.speed || 50),
    type1: (cleanStr(spec.type1) || cleanStr(raw.type1) || "normal").toLowerCase(),
    type2: cleanStr(spec.type2) || cleanStr(raw.type2) ? (cleanStr(spec.type2) || cleanStr(raw.type2)).toLowerCase() : null,
    sprite_url: sprite,
    moves: cleanMoves,
    is_fainted: false,
    pokemon: {
      id: pId,
      user_pokemon_id: userPokemonId,
      name: finalName,
      sprite_url: sprite,
      hp: maxHp,
      attack: Number(spec.attack || raw.attack || 50),
      defense: Number(spec.defense || raw.defense || 50),
      speed: Number(spec.speed || raw.speed || 50),
      level,
      xp,
    },
  };
}

/**
 * Normalizes player's active pokemon moves to an array.
 */
export function getPlayerMovesArray(player) {
  const currentPoke = getActivePokemon(player);
  const moves = currentPoke?.moves;
  if (Array.isArray(moves)) return moves;
  if (moves && typeof moves === "object") return Object.values(moves);
  return [];
}

/**
 * Picks a safe fallback move if a player times out during selection phase.
 */
export function getDefaultMoveForPlayer(player) {
  const moves = getPlayerMovesArray(player);
  const withPP = moves.find((m) => (m.current_pp ?? m.pp ?? 1) > 0);
  if (withPP) {
    return {
      name: withPP.name || "Tackle",
      damage: Number(withPP.damage || 40),
      accuracy: Number(withPP.accuracy ?? 100),
      priority: Number(withPP.priority || 0),
      category: withPP.category || "physical",
      type: withPP.type || "normal",
      current_pp: Number(withPP.current_pp ?? withPP.pp ?? 30),
      pp: Number(withPP.pp ?? 30),
      attack_id: withPP.attack_id || withPP.id,
    };
  }
  return {
    name: "Tackle",
    damage: 40,
    accuracy: 100,
    priority: 0,
    category: "physical",
    type: "normal",
    pp: 35,
    current_pp: 35,
  };
}

/**
 * Extracts the match bet safely from roomId or state (defaulting to 10, never 25).
 */
export function getMatchBet(roomId, state) {
  const roomMatch = String(roomId || "").match(/battle_(\d+)_/);
  if (roomMatch && roomMatch[1]) {
    const num = parseInt(roomMatch[1], 10);
    if (!isNaN(num) && num > 0) return num;
  }
  const stateBet = Number(state?.coin_bet ?? state?.betAmount);
  if (!isNaN(stateBet) && stateBet > 0) {
    return stateBet;
  }
  return 10;
}
