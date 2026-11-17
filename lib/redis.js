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
  console.error("[Redis Error]:", err.message);
});

redis.on("connect", () => {
  console.log("[Redis] Connected successfully to Redis server.");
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

    -- If waiting player is the same user, push back and return ALREADY_QUEUED
    if waitingPlayer.userId == currentUserId then
        redis.call('RPUSH', queueKey, waitingPlayerJson)
        return cjson.encode({ status = "ALREADY_QUEUED" })
    end

    -- Match found! Create match room and initial state
    local matchId = redis.call('INCR', matchCounterKey)
    local roomId = "battle_" .. betAmount .. "_" .. matchId

    local currentPlayer = cjson.decode(playerJson)

    local p1Poke = waitingPlayer.pokemon or {}
    local p1PokeSpecies = p1Poke.pokemon or {}
    local p1PokeId = tostring(p1PokeSpecies.id or p1Poke.pokemon_id or p1Poke.id or "25")
    local p1PokeName = tostring(p1Poke.nickname or p1PokeSpecies.name or "POKÉMON")
    local p1Hp = tonumber(p1Poke.current_hp or p1PokeSpecies.hp or 100)
    local p1MaxHp = tonumber(p1PokeSpecies.hp or p1Hp)
    local p1Sprite = tostring(p1PokeSpecies.sprite_url or p1PokeId)
    local p1Moves = p1Poke.moves or {}

    local p2Poke = currentPlayer.pokemon or {}
    local p2PokeSpecies = p2Poke.pokemon or {}
    local p2PokeId = tostring(p2PokeSpecies.id or p2Poke.pokemon_id or p2Poke.id or "16")
    local p2PokeName = tostring(p2Poke.nickname or p2PokeSpecies.name or "ENEMY")
    local p2Hp = tonumber(p2Poke.current_hp or p2PokeSpecies.hp or 100)
    local p2MaxHp = tonumber(p2PokeSpecies.hp or p2Hp)
    local p2Sprite = tostring(p2PokeSpecies.sprite_url or p2PokeId)
    local p2Moves = p2Poke.moves or {}

    local u1 = {
        id = waitingPlayer.userId,
        userId = waitingPlayer.userId,
        gameTag = waitingPlayer.gameTag,
        socketId = waitingPlayer.socketId,
        hp = p1Hp,
        maxHp = p1MaxHp,
        poke = {
            id = p1PokeId,
            name = p1PokeName,
            rem_hel = p1Hp,
            max_hp = p1MaxHp,
            sprite_url = p1Sprite,
            moves = p1Moves
        },
        pokemon = waitingPlayer.pokemon
    }

    local u2 = {
        id = currentPlayer.userId,
        userId = currentPlayer.userId,
        gameTag = currentPlayer.gameTag,
        socketId = currentPlayer.socketId,
        hp = p2Hp,
        maxHp = p2MaxHp,
        poke = {
            id = p2PokeId,
            name = p2PokeName,
            rem_hel = p2Hp,
            max_hp = p2MaxHp,
            sprite_url = p2Sprite,
            moves = p2Moves
        },
        pokemon = currentPlayer.pokemon
    }

    local battleState = {
        roomId = roomId,
        coin_bet = tonumber(betAmount),
        betAmount = tonumber(betAmount),
        pot = tonumber(betAmount) * 2,
        status = "ACTIVE",
        createdAt = redis.call('TIME')[1],
        turn = waitingPlayer.userId,
        user1 = u1,
        user2 = u2,
        player1 = u1,
        player2 = u2,
        logs = {
            "Battle commenced between " .. waitingPlayer.gameTag .. " and " .. currentPlayer.gameTag .. "!"
        }
    }

    -- Store battle state with 2 hour TTL (7200 seconds)
    redis.call('SETEX', battlePrefix .. roomId, 7200, cjson.encode(battleState))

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
    : ["queue:match:10", "queue:match:25", "queue:match:50"];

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
  const queues = ["queue:match:10", "queue:match:25", "queue:match:50"];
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
  return raw ? JSON.parse(raw) : null;
}

/**
 * Update active battle state in Redis.
 */
export async function saveBattleState(roomId, state) {
  await redis.setex(`battle:${roomId}`, 7200, JSON.stringify(state));
}
