import Redis from "ioredis";

// Initialize Redis Client
const redisUrl = process.env.REDIS_URL;
const redisConfig = redisUrl
  ? redisUrl
  : {
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
      password: process.env.REDIS_PASSWORD || undefined,
      lazyConnect: false,
    };

export const redis = new Redis(redisConfig);

redis.on("error", (err) => {
  if (process.env.NODE_ENV !== "production") {
    console.warn("[Redis Error]:", err?.message || err);
  }
});

/**
 * Atomic Lua Script for Matchmaking:
 * KEYS[1] = queueKey ("queue:match:10", etc.)
 * KEYS[2] = matchCounterKey ("match:counter")
 * KEYS[3] = battlePrefix ("battle:")
 * ARGV[1] = betAmount ("10", "25", "50")
 * ARGV[2] = playerJson ('{"userId":"...","gameTag":"...","socketId":"...","pokemon":{...}}')
 * ARGV[3] = userId
 */
const MATCHMAKING_LUA = `
local queueKey = KEYS[1]
local matchCounterKey = KEYS[2]
local battlePrefix = KEYS[3]

local betAmount = ARGV[1]
local playerJson = ARGV[2]
local currentUserId = ARGV[3]

-- Fetch waiting player from right side of queue
local waitingPlayerJson = redis.call('RPOP', queueKey)

if waitingPlayerJson then
    local waitingPlayer = cjson.decode(waitingPlayerJson)

    -- If waiting player is the same user, replace with newer player data and keep queuing
    if waitingPlayer.userId == currentUserId then
        redis.call('LPUSH', queueKey, playerJson)
        return cjson.encode({ status = "QUEUED", queue = queueKey })
    end

    -- Match found! Create match room and initial state
    local matchId = redis.call('INCR', matchCounterKey)
    local roomId = "battle_" .. betAmount .. "_" .. matchId

    local currentPlayer = cjson.decode(playerJson)

    -- Clean helper to strip cjson.null, 'null', and empty strings
    local function cleanString(val)
        if val == nil or val == cjson.null then
            return nil
        end
        local s = tostring(val)
        if s == "" or s == "null" or s == "undefined" or string.find(s, "userdata:") then
            return nil
        end
        return s
    end

    -- Helper to format any Pokemon record into a BattlePokemon entry
    local function formatPokemonEntry(raw, fallbackId, fallbackName)
        raw = raw or {}
        local spec = raw.pokemon or {}
        local userPokeId = cleanString(raw.user_pokemon_id) or cleanString(raw.id)
        local pId = cleanString(spec.id) or cleanString(raw.pokemon_id) or fallbackId
        local rawNick = cleanString(raw.nickname)
        local rawN = cleanString(raw.name)
        local specN = cleanString(spec.name)
        local pName = fallbackName

        if rawNick and rawNick ~= "POKÉMON" and rawNick ~= "Pokemon" then
            pName = rawNick
        elseif specN and specN ~= "POKÉMON" and specN ~= "Pokemon" then
            pName = specN
        elseif rawN and rawN ~= "POKÉMON" and rawN ~= "Pokemon" then
            pName = rawN
        elseif specN then
            pName = specN
        elseif rawN then
            pName = rawN
        end

        local curHp = tonumber(raw.current_hp or spec.hp or raw.hp or 100)
        local maxHp = tonumber(spec.hp or raw.max_hp or curHp or 100)
        local sprite = cleanString(spec.sprite_url) or cleanString(raw.sprite_url) or pId
        local moves = raw.moves or {}

        if type(moves) ~= "table" then
            moves = {}
        end

        local lvl = tonumber(raw.level)
        if not lvl or lvl < 1 then lvl = 1 end
        if lvl > 100 then lvl = 100 end

        local curXp = tonumber(raw.xp)
        if not curXp then curXp = 0 end

        return {
            id = userPokeId or pId,
            user_pokemon_id = userPokeId,
            pokemon_id = pId,
            name = pName,
            nickname = cleanString(raw.nickname),
            level = lvl,
            xp = curXp,
            hp = curHp,
            rem_hel = curHp,
            max_hp = maxHp,
            attack = tonumber(spec.attack or raw.attack or 50),
            defense = tonumber(spec.defense or raw.defense or 50),
            special_attack = tonumber(spec.special_attack or raw.special_attack or spec.attack or 50),
            special_defense = tonumber(spec.special_defense or raw.special_defense or spec.defense or 50),
            speed = tonumber(spec.speed or raw.speed or 50),
            type1 = cleanString(spec.type1) or cleanString(raw.type1) or "normal",
            type2 = cleanString(spec.type2) or cleanString(raw.type2),
            sprite_url = sprite,
            moves = moves,
            is_fainted = false,
            pokemon = {
                id = pId,
                user_pokemon_id = userPokeId,
                name = pName,
                sprite_url = sprite,
                hp = maxHp,
                level = lvl,
                xp = curXp
            }
        }
    end

    -- Build P1 3-Pokemon Team
    local p1Team = {}
    if waitingPlayer.team and #waitingPlayer.team > 0 then
        for i = 1, #waitingPlayer.team do
            p1Team[i] = formatPokemonEntry(waitingPlayer.team[i], "25", "POKÉMON")
        end
    else
        p1Team[1] = formatPokemonEntry(waitingPlayer.pokemon, "25", "POKÉMON")
    end

    -- Build P2 3-Pokemon Team
    local p2Team = {}
    if currentPlayer.team and #currentPlayer.team > 0 then
        for i = 1, #currentPlayer.team do
            p2Team[i] = formatPokemonEntry(currentPlayer.team[i], "16", "ENEMY")
        end
    else
        p2Team[1] = formatPokemonEntry(currentPlayer.pokemon, "16", "ENEMY")
    end

    local u1 = {
        id = waitingPlayer.userId,
        userId = waitingPlayer.userId,
        gameTag = waitingPlayer.gameTag,
        socketId = waitingPlayer.socketId,
        activePokemonIndex = 0,
        team = p1Team,
        hp = p1Team[1].hp,
        maxHp = p1Team[1].max_hp,
        poke = p1Team[1],
        ready = false,
        selectedAction = nil,
        selectedMove = nil,
        pokemon = waitingPlayer.pokemon or waitingPlayer.team
    }

    local u2 = {
        id = currentPlayer.userId,
        userId = currentPlayer.userId,
        gameTag = currentPlayer.gameTag,
        socketId = currentPlayer.socketId,
        activePokemonIndex = 0,
        team = p2Team,
        hp = p2Team[1].hp,
        maxHp = p2Team[1].max_hp,
        poke = p2Team[1],
        ready = false,
        selectedAction = nil,
        selectedMove = nil,
        pokemon = currentPlayer.pokemon or currentPlayer.team
    }

    local battleState = {
        roomId = roomId,
        coin_bet = tonumber(betAmount),
        betAmount = tonumber(betAmount),
        pot = tonumber(betAmount) * 2,
        status = "ACTIVE",
        round = 1,
        lastResolvedRound = 0,
        phase = "SELECTION",
        forcedSwitchPlayers = {},
        createdAt = redis.call('TIME')[1],
        user1 = u1,
        user2 = u2,
        player1 = u1,
        player2 = u2,
        logs = {
            "Round 1: Select your attack or switch!"
        }
    }

    -- Store battle state with 2 hour TTL (7200 seconds)
    redis.call('SETEX', battlePrefix .. roomId, 7200, cjson.encode(battleState))
    redis.call('SETEX', 'user:battle:' .. waitingPlayer.userId, 7200, roomId)
    redis.call('SETEX', 'user:battle:' .. currentPlayer.userId, 7200, roomId)

    return cjson.encode({
        status = "MATCH_FOUND",
        roomId = roomId,
        coin_bet = tonumber(betAmount),
        betAmount = tonumber(betAmount),
        user1 = u1,
        user2 = u2,
        player1 = u1,
        player2 = u2,
        battleState = battleState
    })
else
    -- Queue was empty, add player to left side
    redis.call('LPUSH', queueKey, playerJson)
    return cjson.encode({ status = "QUEUED", queue = queueKey })
end
`;

/**
 * Atomic Lua Script to Leave Queue:
 * KEYS[1] = queueKey
 * ARGV[1] = userId
 */
const LEAVE_QUEUE_LUA = `
local queueKey = KEYS[1]
local userId = ARGV[1]
local items = redis.call('LRANGE', queueKey, 0, -1)

for i, item in ipairs(items) do
    local player = cjson.decode(item)
    if player.userId == userId then
        redis.call('LREM', queueKey, 1, item)
        return 1
    end
end
return 0
`;

/**
 * Attempt to match a player atomically using Redis Lua.
 */
export async function matchPlayer({ betAmount, player }) {
  const bet = String(betAmount);
  const queueKey = `queue:match:${bet}`;
  const matchCounterKey = "match:counter";
  const battlePrefix = "battle:";

  const playerJson = JSON.stringify({
    userId: player.userId,
    gameTag: player.gameTag,
    socketId: player.socketId,
    team: Array.isArray(player.team) && player.team.length > 0 ? player.team : null,
    pokemon: player.pokemon || null,
  });

  const rawResult = await redis.eval(
    MATCHMAKING_LUA,
    3,
    queueKey,
    matchCounterKey,
    battlePrefix,
    bet,
    playerJson,
    player.userId
  );

  return JSON.parse(rawResult);
}

/**
 * Remove a player from a specific bet queue or all queues.
 */
export async function leaveQueue({ betAmount, userId }) {
  const queues = betAmount
    ? [`queue:match:${betAmount}`]
    : [
        "queue:match:200",
        "queue:match:500",
        "queue:match:1000",
        "queue:match:10",
        "queue:match:25",
        "queue:match:50",
      ];

  let removed = false;
  for (const q of queues) {
    const res = await redis.eval(LEAVE_QUEUE_LUA, 1, q, userId);
    if (res === 1) removed = true;
  }
  return removed;
}

/**
 * Remove player from all queues by socketId (used on socket disconnect).
 */
export async function removeBySocketId(socketId) {
  const queues = [
    "queue:match:200",
    "queue:match:500",
    "queue:match:1000",
    "queue:match:10",
    "queue:match:25",
    "queue:match:50",
  ];
  for (const queueKey of queues) {
    const items = await redis.lrange(queueKey, 0, -1);
    for (const item of items) {
      try {
        const player = JSON.parse(item);
        if (player.socketId === socketId) {
          await redis.lrem(queueKey, 1, item);
        }
      } catch (err) {
        // ignore parse error
      }
    }
  }
}

/**
 * Retrieve active battle state from Redis.
 */
export async function getBattleState(roomId) {
  const raw = await redis.get(`battle:${roomId}`);
  if (!raw) return null;
  try {
    const state = JSON.parse(raw);
    if (state && !Array.isArray(state.forcedSwitchPlayers)) {
      state.forcedSwitchPlayers =
        state.forcedSwitchPlayers && typeof state.forcedSwitchPlayers === "object"
          ? Object.keys(state.forcedSwitchPlayers).filter((k) => state.forcedSwitchPlayers[k])
          : [];
    }
    return state;
  } catch {
    return null;
  }
}

/**
 * Update active battle state in Redis.
 */
export async function saveBattleState(roomId, state) {
  try {
    await redis.setex(`battle:${roomId}`, 7200, JSON.stringify(state));
  } catch (err) {
    if (err && err.message && err.message.includes("circular")) {
      const seen = new WeakSet();
      const safeStr = JSON.stringify(state, (key, value) => {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) return undefined;
          seen.add(value);
        }
        return value;
      });
      await redis.setex(`battle:${roomId}`, 7200, safeStr);
    } else {
      throw err;
    }
  }
}

/**
 * Delete battle state from Redis.
 */
export async function deleteBattleState(roomId) {
  if (!roomId) return;
  await redis.del(`battle:${roomId}`);
}

/**
 * Remove a player from all matchmaking queues by userId.
 */
export async function removePlayerFromAllQueues(userId) {
  if (!userId) return;
  const queues = [
    "queue:match:200",
    "queue:match:500",
    "queue:match:1000",
    "queue:match:10",
    "queue:match:25",
    "queue:match:50",
  ];
  for (const queueKey of queues) {
    const items = await redis.lrange(queueKey, 0, -1);
    for (const item of items) {
      try {
        const player = JSON.parse(item);
        if (player.userId === userId) {
          await redis.lrem(queueKey, 1, item);
        }
      } catch (err) {}
    }
  }
}

/**
 * Maps a user to their active ongoing battle room.
 */
export async function setUserActiveBattle(userId, roomId) {
  if (!userId || !roomId) return;
  await redis.setex(`user:battle:${userId}`, 7200, roomId);
}

/**
 * Gets the active battle roomId for a given user.
 */
export async function getUserActiveBattle(userId) {
  if (!userId) return null;
  return await redis.get(`user:battle:${userId}`);
}

/**
 * Clears the active battle mapping for a given user.
 */
export async function clearUserActiveBattle(userId) {
  if (!userId) return;
  await redis.del(`user:battle:${userId}`);
}
