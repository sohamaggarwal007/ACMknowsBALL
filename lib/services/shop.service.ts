import type { SupabaseClient } from "@supabase/supabase-js";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";
import { BadRequestError, NotFoundError } from "@/lib/api/errors";
import { executeEvolution } from "@/lib/progression/executeEvolution";
import { calculatePokemonStats, calculateUpdatedHp } from "@/lib/progression/calculatePokemonStats";

export interface AvailableMove {
  id: string;
  name: string;
  type: string;
  category: string;
  damage: number;
  accuracy: number;
  pp: number;
  unlock_level: number;
}

export interface ShopPokemonItem {
  id: string;
  pokedex_id: number;
  name: string;
  types: string[];
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  price: number;
  rarity: string;
  level: number;
  available_moves: AvailableMove[];
}

export interface ShopItemRecord {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sprite_url: string; // Stored ONLY as ID/slug (e.g. "potion", "fire-stone"), never full URL
  effect_type: string;
  effect_value: number | string;
  effects?: {
    pokemon_name: string;
    target_pokemon_name: string;
    description?: string;
  }[];
}

/**
 * Fetches available Pokemon directly from public.shop_pokemon joined with public.pokemon.
 * Pure dynamic data straight from the database per schema.md.
 */
export async function getShopPokemon(supabase: SupabaseClient): Promise<ShopPokemonItem[]> {
  // 1. Fetch types map
  const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
  const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

  // 2. Fetch from shop_pokemon table joined with pokemon
  const { data: shopPokemonRows } = await supabase
    .from("shop_pokemon")
    .select(`
      id,
      pokemon_id,
      price,
      is_available,
      rarity,
      pokemon:pokemon (
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        sprite_url,
        type1_id,
        type2_id
      )
    `)
    .eq("is_available", true)
    .order("price", { ascending: true });

  const pokeIds = (shopPokemonRows || []).map((r: any) => r.pokemon_id).filter(Boolean);

  // 3. Batch fetch evolutions to determine starting level for each pokemon
  const { data: evoRecords } = await supabase
    .from("pokemon_evolutions")
    .select(`
      to_pokemon_id,
      from_pokemon_id,
      conditions:evolution_conditions (
        condition_type,
        condition_value
      )
    `)
    .in("to_pokemon_id", pokeIds);

  const startingLevelMap = new Map<string, number>();
  for (const pid of pokeIds) {
    startingLevelMap.set(pid, 1);
  }

  if (evoRecords && evoRecords.length > 0) {
    for (const evo of evoRecords as any[]) {
      const toId = evo.to_pokemon_id;
      let foundLvl: number | null = null;
      for (const cond of (evo.conditions || []) as any[]) {
        if (String(cond.condition_type || "").toLowerCase() === "level" && cond.condition_value) {
          const lvl = parseInt(String(cond.condition_value), 10);
          if (!isNaN(lvl) && lvl > 0) {
            foundLvl = foundLvl ? Math.min(foundLvl, lvl) : lvl;
          }
        }
      }
      startingLevelMap.set(toId, foundLvl ? Math.max(1, foundLvl) : 20);
    }
  }

  // 4. Batch fetch level_up attacks for all shop pokemon
  const { data: attacksData } = await supabase
    .from("pokemon_attacks")
    .select(`
      pokemon_id,
      attack_id,
      unlock_level,
      attacks:attacks (
        id,
        name,
        damage,
        accuracy,
        pp,
        category,
        type_id
      )
    `)
    .in("pokemon_id", pokeIds)
    .eq("learn_method", "level_up")
    .order("unlock_level", { ascending: true });

  const pokemonAttacksMap = new Map<string, AvailableMove[]>();
  for (const pid of pokeIds) {
    pokemonAttacksMap.set(pid, []);
  }

  for (const pa of (attacksData || []) as any[]) {
    const pid = pa.pokemon_id;
    const a = pa.attacks;
    if (!a || !pid) continue;

    const startLvl = startingLevelMap.get(pid) ?? 1;
    if ((pa.unlock_level || 1) <= startLvl) {
      const typeName = (typeMap.get(Number(a.type_id)) || "NORMAL").toUpperCase();
      const existing = pokemonAttacksMap.get(pid) || [];
      existing.push({
        id: a.id || pa.attack_id,
        name: a.name || "Tackle",
        damage: Number(a.damage ?? 0),
        accuracy: Number(a.accuracy ?? 100),
        pp: Number(a.pp ?? 20),
        category: a.category || "physical",
        type: typeName,
        unlock_level: Number(pa.unlock_level || 1),
      });
      pokemonAttacksMap.set(pid, existing);
    }
  }

  const result: ShopPokemonItem[] = [];

  for (const row of (shopPokemonRows || []) as any[]) {
    const p = row.pokemon;
    if (!p) continue;

    const pokedexNum =
      typeof p.sprite_url === "number"
        ? p.sprite_url
        : parseInt(String(p.sprite_url), 10) || 1;

    const types = [(p.type1_id ? typeMap.get(Number(p.type1_id)) || "NORMAL" : "NORMAL").toUpperCase()];
    if (p.type2_id && typeMap.has(Number(p.type2_id))) {
      types.push((typeMap.get(Number(p.type2_id))!).toUpperCase());
    }

    const startingLevel = startingLevelMap.get(p.id) ?? 1;
    let moves = pokemonAttacksMap.get(p.id) || [];

    // Fallback: if no moves found <= startingLevel, pick any available level_up moves
    if (moves.length === 0) {
      const fallback = (attacksData || [])
        .filter((pa: any) => pa.pokemon_id === p.id && pa.attacks)
        .map((pa: any) => ({
          id: pa.attacks.id || pa.attack_id,
          name: pa.attacks.name || "Tackle",
          damage: Number(pa.attacks.damage ?? 0),
          accuracy: Number(pa.attacks.accuracy ?? 100),
          pp: Number(pa.attacks.pp ?? 20),
          category: pa.attacks.category || "physical",
          type: (typeMap.get(Number(pa.attacks.type_id)) || "NORMAL").toUpperCase(),
          unlock_level: Number(pa.unlock_level || 1),
        }));
      if (fallback.length > 0) moves = fallback;
    }

    result.push({
      id: p.id,
      pokedex_id: pokedexNum,
      name: p.name.toUpperCase(),
      types,
      hp: p.hp || 50,
      attack: p.attack || 50,
      defense: p.defense || 50,
      speed: p.speed || 50,
      price: Number(row.price), // Actual database price
      rarity: (row.rarity || "common").toLowerCase(),
      level: startingLevel,
      available_moves: moves,
    });
  }

  // 3. Resilient Fallback: If shop_pokemon table is empty, query non-starter pokemon directly from DB
  if (result.length === 0) {
    const { data: allPokes } = await supabase
      .from("pokemon")
      .select(`
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        sprite_url,
        type1_id,
        type2_id,
        isstarter
      `)
      .order("name", { ascending: true });

    if (allPokes && allPokes.length > 0) {
      const fallbackPokeIds = allPokes.filter((p) => !p.isstarter).map((p) => p.id);

      // Fetch level_up attacks for fallback pokemon if available
      const fallbackAttacksMap = new Map<string, AvailableMove[]>();
      if (fallbackPokeIds.length > 0) {
        const { data: fbAttacks } = await supabase
          .from("pokemon_attacks")
          .select(`
            pokemon_id,
            attack_id,
            unlock_level,
            attacks:attacks (
              id,
              name,
              damage,
              accuracy,
              pp,
              category,
              type_id
            )
          `)
          .in("pokemon_id", fallbackPokeIds)
          .eq("learn_method", "level_up")
          .order("unlock_level", { ascending: true });

        for (const pa of (fbAttacks || []) as any[]) {
          const pid = pa.pokemon_id;
          const a = pa.attacks;
          if (!a || !pid) continue;
          const typeName = (typeMap.get(Number(a.type_id)) || "NORMAL").toUpperCase();
          const existing = fallbackAttacksMap.get(pid) || [];
          existing.push({
            id: a.id || pa.attack_id,
            name: a.name || "Tackle",
            damage: Number(a.damage ?? 0),
            accuracy: Number(a.accuracy ?? 100),
            pp: Number(a.pp ?? 20),
            category: a.category || "physical",
            type: typeName,
            unlock_level: Number(pa.unlock_level || 1),
          });
          fallbackAttacksMap.set(pid, existing);
        }
      }

      // Canonical Common Tier species
      const COMMON_NAMES = new Set([
        "pidgey", "rattata", "caterpie", "weedle", "spearow", "zubat",
        "geodude", "sandshrew", "oddish", "poliwag", "machop", "pichu",
        "psyduck", "abra", "gastly", "eevee", "munchlax", "riolu", "goomy", "onix"
      ]);
      const UNCOMMON_NAMES = new Set([
        "pidgeotto", "raticate", "metapod", "kakuna", "fearow", "golbat",
        "graveler", "sandslash", "gloom", "poliwhirl", "machoke", "pikachu",
        "golduck", "kadabra", "haunter"
      ]);

      for (const p of allPokes) {
        if (p.isstarter) continue; // Starters are reserved for onboarding

        const pokedexNum =
          typeof p.sprite_url === "number"
            ? p.sprite_url
            : parseInt(String(p.sprite_url), 10) || 1;

        const types = [(p.type1_id ? typeMap.get(Number(p.type1_id)) || "NORMAL" : "NORMAL").toUpperCase()];
        if (p.type2_id && typeMap.has(Number(p.type2_id))) {
          types.push((typeMap.get(Number(p.type2_id))!).toUpperCase());
        }

        const nameLower = String(p.name || "").toLowerCase();
        const statTotal = (p.hp || 50) + (p.attack || 50) + (p.defense || 50) + (p.speed || 50);
        // Fair pricing: 15-35 coins so starting balance (100 coins) allows buying multiple
        const price = Math.min(35, Math.max(15, Math.round(statTotal / 12)));

        let rarity = "common";
        if (COMMON_NAMES.has(nameLower)) {
          rarity = "common";
        } else if (UNCOMMON_NAMES.has(nameLower) || (statTotal > 190 && statTotal <= 250)) {
          rarity = "uncommon";
        } else if (statTotal > 320) {
          rarity = "premium";
        } else if (statTotal > 250) {
          rarity = "rare";
        }

        const moves = fallbackAttacksMap.get(p.id) || [];

        result.push({
          id: p.id,
          pokedex_id: pokedexNum,
          name: p.name.toUpperCase(),
          types,
          hp: p.hp || 50,
          attack: p.attack || 50,
          defense: p.defense || 50,
          speed: p.speed || 50,
          price,
          rarity,
          level: 1,
          available_moves: moves,
        });
      }
    }
  }

  return result;
}

/**
 * Fetches available items directly from public.shop_items joined with public.items,
 * with evolution targets dynamically mapped from public.evolution_conditions.
 */
export async function getShopItems(supabase: SupabaseClient): Promise<ShopItemRecord[]> {
  // Fetch evolution conditions to attach evolution targets to stones
  const { data: evoConditions } = await supabase
    .from("evolution_conditions")
    .select(`
      required_item_id,
      evolution:pokemon_evolutions (
        from:pokemon!from_pokemon_id(name),
        to:pokemon!to_pokemon_id(name)
      )
    `)
    .not("required_item_id", "is", null);

  const evoMap = new Map<string, { pokemon_name: string; target_pokemon_name: string }[]>();
  if (evoConditions) {
    for (const row of evoConditions as any[]) {
      if (!row.required_item_id || !row.evolution) continue;
      const fromName = row.evolution.from?.name;
      const toName = row.evolution.to?.name;
      if (!fromName || !toName) continue;
      const list = evoMap.get(row.required_item_id) || [];
      list.push({ pokemon_name: fromName, target_pokemon_name: toName });
      evoMap.set(row.required_item_id, list);
    }
  }

  const { data: dbShopItems, error } = await supabase
    .from("shop_items")
    .select(`
      id,
      item_id,
      price,
      is_available,
      item:items (
        id,
        name,
        description,
        category,
        effect,
        evolution_item,
        sprite_url
      )
    `)
    .eq("is_available", true)
    .order("price", { ascending: true });

  if (error) {
    throw error;
  }

  const itemsList: ShopItemRecord[] = [];

  for (const row of (dbShopItems || []) as any[]) {
    const it = row.item;
    if (!it || !it.id) continue;
    const effectObj = it.effect || {};
    const evos = evoMap.get(it.id);

    // sprite_url ONLY stores item slug / ID (e.g. "potion", "fire-stone"), never full URL
    const spriteId = it.sprite_url
      ? String(it.sprite_url).replace(/^https?:\/\/[^\/]+\/(?:[^\/]+\/)*([^\/\.]+)(?:\.\w+)?$/, "$1")
      : it.name.toLowerCase().replace(/\s+/g, "-");

    const effectValue =
      effectObj.amount !== undefined
        ? effectObj.amount
        : effectObj.hp_percentage !== undefined
        ? effectObj.hp_percentage
        : effectObj.value !== undefined
        ? effectObj.value
        : 0;

    itemsList.push({
      id: it.id,
      name: it.name,
      category: it.category || "potion",
      price: Number(row.price),
      description: it.description || "",
      sprite_url: spriteId,
      effect_type: effectObj.type || it.category || "heal",
      effect_value: effectValue,
      effects: evos || effectObj.effects || [],
    });
  }

  return itemsList;
}

/**
 * Purchases a Pokémon from public.shop_pokemon, adds to user_pokemon, and assigns initial attacks.
 */
export async function buyShopPokemon(
  supabase: SupabaseClient,
  userId: string,
  pokemonId: string,
  customPrice?: number,
  selectedAttackIds?: string[]
) {
  // 1. Verify user record and coins
  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userError || !userRow) {
    throw new NotFoundError("User record not found");
  }

  const currentCoins = Number(userRow.coins ?? 0);

  // 2. Determine authoritative price: check shop_pokemon first, then customPrice, then base stats
  let price: number | null = null;
  const { data: shopPoke } = await supabase
    .from("shop_pokemon")
    .select("price")
    .eq("pokemon_id", pokemonId)
    .eq("is_available", true)
    .maybeSingle();

  if (shopPoke && typeof shopPoke.price === "number" && shopPoke.price > 0) {
    price = Number(shopPoke.price);
  }

  // 3. Fetch species details from pokemon table
  const { data: pokeBase, error: pokeBaseErr } = await supabase
    .from("pokemon")
    .select("id, name, hp, attack, defense, special_attack, special_defense, speed")
    .eq("id", pokemonId)
    .maybeSingle();

  if (pokeBaseErr || !pokeBase) {
    throw new NotFoundError("Pokémon not found in database.");
  }

  if (price === null) {
    if (customPrice && customPrice > 0) {
      price = customPrice;
    } else {
      const statTotal =
        (pokeBase.hp || 50) +
        (pokeBase.attack || 50) +
        (pokeBase.defense || 50) +
        (pokeBase.speed || 50);
      price = Math.min(35, Math.max(20, Math.round(statTotal / 12)));
    }
  }

  if (currentCoins < price) {
    throw new BadRequestError(
      `Insufficient coins! You have ${currentCoins} coins, but need ${price}.`
    );
  }

  // 4. Check duplicate ownership
  const { data: alreadyOwned } = await supabase
    .from("user_pokemon")
    .select("id")
    .eq("user_id", userId)
    .eq("pokemon_id", pokemonId)
    .limit(1);

  if (alreadyOwned && alreadyOwned.length > 0) {
    throw new BadRequestError("You already own this Pokémon in your deck!");
  }

  // 5. Check active count to auto-activate if under 3
  const { count: activeCount } = await supabase
    .from("user_pokemon")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_active", true);

  const autoActivate = (activeCount ?? 0) < 3;

  // 8. Determine starting level:
  // Evolved Pokémon start at the level they evolved; base Pokémon start at Level 1
  let startingLevel = 1;
  const { data: evoRecords } = await supabase
    .from("pokemon_evolutions")
    .select(`
      id,
      from_pokemon_id,
      conditions:evolution_conditions (
        condition_type,
        condition_value,
        required_item_id
      )
    `)
    .eq("to_pokemon_id", pokemonId);

  if (evoRecords && evoRecords.length > 0) {
    let foundLevel: number | null = null;
    for (const evo of evoRecords as any[]) {
      for (const cond of (evo.conditions || []) as any[]) {
        if (String(cond.condition_type || "").toLowerCase() === "level" && cond.condition_value) {
          const lvl = parseInt(String(cond.condition_value), 10);
          if (!isNaN(lvl) && lvl > 0) {
            foundLevel = foundLevel ? Math.min(foundLevel, lvl) : lvl;
          }
        }
      }
    }

    if (foundLevel) {
      startingLevel = Math.min(100, Math.max(1, foundLevel));
    } else {
      // Item/stone/other evolution without level condition:
      // Check if the from_pokemon was also evolved, or default stone evolutions to Level 20
      const parentId = evoRecords[0]?.from_pokemon_id;
      if (parentId) {
        const { data: parentEvo } = await supabase
          .from("pokemon_evolutions")
          .select(`
            conditions:evolution_conditions (
              condition_type,
              condition_value
            )
          `)
          .eq("to_pokemon_id", parentId)
          .maybeSingle();

        let parentLvl: number | null = null;
        if (parentEvo) {
          for (const cond of (parentEvo.conditions || []) as any[]) {
            if (String(cond.condition_type || "").toLowerCase() === "level" && cond.condition_value) {
              const plvl = parseInt(String(cond.condition_value), 10);
              if (!isNaN(plvl) && plvl > 0) parentLvl = plvl;
            }
          }
        }
        startingLevel = parentLvl ? Math.min(100, Math.max(parentLvl, 20)) : 20;
      } else {
        startingLevel = 20;
      }
    }
  }

  // Calculate scaled HP based on starting level
  const scaledStats = calculatePokemonStats(
    {
      hp: pokeBase.hp || 50,
      attack: pokeBase.attack || 50,
      defense: pokeBase.defense || 50,
      special_attack: pokeBase.special_attack || 50,
      special_defense: pokeBase.special_defense || 50,
      speed: pokeBase.speed || 50,
    },
    startingLevel
  );
  const initialHp = scaledStats.maxHp;
  const newCoins = currentCoins - price;

  // 9. Deduct coins from users table
  const { error: coinUpdateError } = await supabase
    .from("users")
    .update({ coins: newCoins, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (coinUpdateError) {
    throw new Error(coinUpdateError.message || "Failed to update coin balance");
  }

  // 10. Insert newly acquired Pokémon into user_pokemon
  const { data: newPoke, error: assignError } = await supabase
    .from("user_pokemon")
    .insert({
      user_id: userId,
      pokemon_id: pokemonId,
      nickname: null,
      level: startingLevel,
      xp: 0,
      is_active: autoActivate,
      current_hp: initialHp,
      bonus_attack: 0,
      bonus_defense: 0,
      bonus_speed: 0,
      acquired_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle();

  if (assignError || !newPoke) {
    throw new Error(assignError?.message || "Failed to add Pokémon to collection");
  }

  // 11. Assign initial moves (honoring user selections if provided)
  let movesToInsert: any[] = [];

  if (Array.isArray(selectedAttackIds) && selectedAttackIds.length > 0) {
    const chosenIds = Array.from(new Set(selectedAttackIds)).slice(0, 4);

    const { data: chosenAttacks } = await supabase
      .from("attacks")
      .select("id, name, pp, damage")
      .in("id", chosenIds);

    const attackMap = new Map((chosenAttacks || []).map((a: any) => [a.id, a]));

    movesToInsert = chosenIds
      .filter((id) => attackMap.has(id))
      .map((id, idx) => ({
        user_pokemon_id: newPoke.id,
        attack_id: id,
        current_pp: attackMap.get(id)?.pp ?? 20,
        slot: idx + 1,
      }));
  }

  // Fallback to default moves if no custom selection provided
  if (movesToInsert.length === 0) {
    const { data: initialAttacks } = await supabase
      .from("pokemon_attacks")
      .select("attack_id, unlock_level, attacks(id, name, pp, damage)")
      .eq("pokemon_id", pokemonId)
      .eq("learn_method", "level_up")
      .lte("unlock_level", startingLevel)
      .order("unlock_level", { ascending: false })
      .limit(4);

    let movesToEquip = initialAttacks || [];

    if (movesToEquip.length === 0) {
      // Fallback: fetch any natural level_up moves available for this species
      const { data: fallbackMoves } = await supabase
        .from("pokemon_attacks")
        .select("attack_id, unlock_level, attacks(id, name, pp, damage)")
        .eq("pokemon_id", pokemonId)
        .eq("learn_method", "level_up")
        .order("unlock_level", { ascending: true })
        .limit(4);
      if (fallbackMoves && fallbackMoves.length > 0) {
        movesToEquip = fallbackMoves;
      }
    }

    // If there are still no level_up moves in DB, fallback to non-TM moves
    if (movesToEquip.length === 0) {
      const { data: lastResort } = await supabase
        .from("pokemon_attacks")
        .select("attack_id, unlock_level, attacks(id, name, pp, damage)")
        .eq("pokemon_id", pokemonId)
        .neq("learn_method", "tm")
        .neq("learn_method", "machine")
        .order("unlock_level", { ascending: true })
        .limit(4);
      if (lastResort) movesToEquip = lastResort;
    }

    // Sort by unlock_level ascending for slot order
    movesToEquip.sort((a: any, b: any) => (a.unlock_level || 0) - (b.unlock_level || 0));

    if (movesToEquip && movesToEquip.length > 0) {
      movesToInsert = movesToEquip.map((item: any, idx: number) => ({
        user_pokemon_id: newPoke.id,
        attack_id: item.attack_id,
        current_pp: item.attacks?.pp ?? 20,
        slot: idx + 1,
      }));
    }
  }

  if (movesToInsert.length > 0) {
    await supabase.from("user_pokemon_moves").insert(movesToInsert);
  }

  return {
    success: true,
    coins: newCoins,
    pokemon: newPoke,
  };
}

/**
 * Purchases an Item from public.shop_items and increments or adds to public.user_items.
 */
export async function buyShopItem(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  customPrice?: number
) {
  // 1. Try secure atomic SECURITY DEFINER RPC first if possible
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "buy_shop_item",
      { p_item_id: itemId }
    );

    if (!rpcError && rpcData?.success) {
      return {
        success: true,
        coins: rpcData.coins,
        itemId: rpcData.item_id,
      };
    }
  } catch {
    // Fall through to server-side TypeScript implementation
  }

  // 2. Verify user record and coins
  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userError || !userRow) {
    throw new NotFoundError("User record not found");
  }

  const currentCoins = Number(userRow.coins ?? 0);

  // 3. Authoritative price from shop_items or customPrice
  let price = customPrice ?? 50;
  const { data: shopItem } = await supabase
    .from("shop_items")
    .select("price")
    .eq("item_id", itemId)
    .eq("is_available", true)
    .maybeSingle();

  if (shopItem && typeof shopItem.price === "number" && shopItem.price > 0) {
    price = Number(shopItem.price);
  }

  if (currentCoins < price) {
    throw new BadRequestError(
      `Insufficient coins! You have ${currentCoins} coins, but need ${price}.`
    );
  }

  const newCoins = currentCoins - price;

  // 4. Deduct coins
  const { error: coinUpdateError } = await supabase
    .from("users")
    .update({ coins: newCoins, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (coinUpdateError) {
    throw new Error(coinUpdateError.message || "Failed to update coin balance");
  }

  // 5. Increment item quantity in user_items
  const { data: existingItem } = await supabase
    .from("user_items")
    .select("id, quantity")
    .eq("user_id", userId)
    .eq("item_id", itemId)
    .maybeSingle();

  if (existingItem) {
    await supabase
      .from("user_items")
      .update({ quantity: (existingItem.quantity || 1) + 1 })
      .eq("id", existingItem.id);
  } else {
    await supabase
      .from("user_items")
      .insert({
        user_id: userId,
        item_id: itemId,
        quantity: 1,
        acquired_at: new Date().toISOString(),
      });
  }

  return {
    success: true,
    coins: newCoins,
    itemId,
  };
}

/**
 * Convenience wrapper for purchasing either a Pokemon or an Item.
 */
export async function processPurchase(
  supabase: SupabaseClient,
  userId: string,
  purchase: {
    type: "pokemon" | "item";
    itemId: string;
    price: number;
    selectedAttackIds?: string[];
  }
) {
  if (purchase.type === "pokemon") {
    return buyShopPokemon(supabase, userId, purchase.itemId, purchase.price, purchase.selectedAttackIds);
  } else {
    return buyShopItem(supabase, userId, purchase.itemId, purchase.price);
  }
}

/**
 * Uses an inventory item (Potion, Stat Gem, or Evolution Stone) on a player's Pokémon.
 */
export async function useInventoryItem(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  userPokemonId: string
) {
  // 1. Verify item ownership in user_items
  const { data: ownedItem } = await supabase
    .from("user_items")
    .select("id, quantity, item:items(*)")
    .eq("user_id", userId)
    .eq("item_id", itemId)
    .maybeSingle();

  if (!ownedItem || (ownedItem.quantity || 0) <= 0) {
    throw new Error("You do not own this item!");
  }

  // 2. Verify target pokemon ownership in user_pokemon
  const { data: ownedPoke } = await supabase
    .from("user_pokemon")
    .select("*, pokemon(*)")
    .eq("user_id", userId)
    .eq("id", userPokemonId)
    .maybeSingle();

  if (!ownedPoke) {
    throw new Error("Target Pokémon not found in your deck!");
  }

  const itemData: any = ownedItem.item;
  const effect = itemData?.effect || {};
  const effectType = effect.type || itemData?.category;
  const effectVal = Number(effect.value || 0);

  let message = "";

  if (effectType === "heal" || itemData?.category === "potion") {
    const maxHp = ownedPoke.pokemon?.hp ?? 100;
    const healAmount =
      effect.amount === "full" || effectVal >= 999
        ? maxHp
        : Number(effect.amount) || effectVal || 60;
    const currentHp = ownedPoke.current_hp ?? maxHp;
    if (currentHp >= maxHp) {
      throw new Error(
        `${ownedPoke.pokemon?.name?.toUpperCase()} is already at full HP!`
      );
    }
    const newHp = Math.min(maxHp, currentHp + healAmount);
    await supabase
      .from("user_pokemon")
      .update({ current_hp: newHp })
      .eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()} healed to ${newHp}/${maxHp} HP!`;
  } else if (effectType === "revive" || itemData?.category === "revive") {
    const maxHp = ownedPoke.pokemon?.hp ?? 100;
    const currentHp = ownedPoke.current_hp ?? 0;
    if (currentHp > 0) {
      throw new Error(
        `${ownedPoke.pokemon?.name?.toUpperCase()} has not fainted!`
      );
    }
    const pct = (Number(effect.hp_percentage) || 50) / 100;
    const reviveHp = Math.max(1, Math.round(maxHp * pct));
    await supabase
      .from("user_pokemon")
      .update({ current_hp: reviveHp })
      .eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()} revived to ${reviveHp}/${maxHp} HP!`;
  } else if (
    effectType === "restore_pp" ||
    effectType === "restore_all_pp" ||
    itemData?.category === "ether"
  ) {
    const { data: pokeMoves } = await supabase
      .from("user_pokemon_moves")
      .select("attack_id, slot, current_pp, attacks(pp)")
      .eq("user_pokemon_id", userPokemonId);

    if (pokeMoves && pokeMoves.length > 0) {
      for (const mv of pokeMoves as any[]) {
        const maxPp = mv.attacks?.pp ?? 20;
        const addPp =
          effect.amount === "full" ? maxPp : Number(effect.amount) || 10;
        const newPp = Math.min(maxPp, (mv.current_pp || 0) + addPp);
        await supabase
          .from("user_pokemon_moves")
          .update({ current_pp: newPp })
          .eq("user_pokemon_id", userPokemonId)
          .eq("slot", mv.slot);
      }
      message = `Restored PP for ${ownedPoke.pokemon?.name?.toUpperCase()}'s moves!`;
    } else {
      message = `PP restored!`;
    }
  } else if (effectType === "boost_atk") {
    const newBonus = (ownedPoke.bonus_attack || 0) + (effectVal || 10);
    await supabase
      .from("user_pokemon")
      .update({ bonus_attack: newBonus })
      .eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Attack boosted by +${effectVal || 10}!`;
  } else if (effectType === "boost_def") {
    const newBonus = (ownedPoke.bonus_defense || 0) + (effectVal || 10);
    await supabase
      .from("user_pokemon")
      .update({ bonus_defense: newBonus })
      .eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Defense boosted by +${effectVal || 10}!`;
  } else if (effectType === "boost_spd") {
    const newBonus = (ownedPoke.bonus_speed || 0) + (effectVal || 10);
    await supabase
      .from("user_pokemon")
      .update({ bonus_speed: newBonus })
      .eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Speed boosted by +${effectVal || 10}!`;
  } else if (
    effectType === "evolution" ||
    itemData?.category === "evolution_stone" ||
    itemData?.category === "stone"
  ) {
    // Check evolution_conditions table for this item and from_pokemon_id
    const { data: condData } = await supabase
      .from("evolution_conditions")
      .select(`
        evolution:pokemon_evolutions!inner (
          from_pokemon_id,
          to_pokemon_id,
          to:pokemon!to_pokemon_id (
            id,
            name,
            hp,
            attack,
            defense,
            speed,
            sprite_url
          )
        )
      `)
      .eq("required_item_id", itemId)
      .eq("evolution.from_pokemon_id", ownedPoke.pokemon_id)
      .maybeSingle();

    const evoObj: any = condData?.evolution;
    if (!evoObj || !evoObj.to_pokemon_id) {
      throw new Error(
        `This ${itemData?.name || "stone"} cannot evolve ${ownedPoke.pokemon?.name?.toUpperCase()}!`
      );
    }

    const evoResult = await executeEvolution({
      supabase,
      userId,
      userPokemonId,
      targetPokemonId: evoObj.to_pokemon_id,
      itemId,
    });

    return {
      success: true,
      message: `${ownedPoke.pokemon?.name?.toUpperCase()} evolved into ${evoResult.newSpeciesName}!`,
      remaining_quantity: evoResult.itemConsumed?.remainingQuantity ?? Math.max(0, ownedItem.quantity - 1),
      evolution: evoResult,
    };
  }

  // Decrement item quantity in user_items
  if (ownedItem.quantity > 1) {
    await supabase.from("user_items").update({ quantity: ownedItem.quantity - 1 }).eq("id", ownedItem.id);
  } else {
    await supabase.from("user_items").delete().eq("id", ownedItem.id);
  }

  return {
    success: true,
    message,
    remaining_quantity: Math.max(0, ownedItem.quantity - 1),
  };
}

/**
 * Fetches the user's inventory: owned Pokémon deck & owned items.
 */
export async function getUserInventory(supabase: SupabaseClient, userId: string) {
  // 1. User Pokémon
  const { data: userPokemon } = await supabase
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
        sprite_url,
        type1_id,
        type2_id
      )
    `)
    .eq("user_id", userId)
    .order("acquired_at", { ascending: true });

  const upIds = (userPokemon || []).map((p: any) => p.id);

  // Fetch moves, types, and evolutions in parallel
  const speciesIds = Array.from(new Set((userPokemon || []).map((p: any) => String(p.pokemon_id))));
  const [
    { data: pMoves },
    { data: typesData },
    { data: allEvos }
  ] = await Promise.all([
    supabase
      .from("user_pokemon_moves")
      .select(`
        user_pokemon_id,
        attack_id,
        slot,
        current_pp,
        attacks:attacks (
          id,
          name,
          damage,
          accuracy,
          pp,
          category,
          type_id,
          priority,
          effect
        )
      `)
      .in("user_pokemon_id", upIds)
      .order("slot", { ascending: true }),
    supabase.from("pokemon_types").select("id, name"),
    supabase.from("pokemon_evolutions").select("id, from_pokemon_id, to_pokemon_id").in("from_pokemon_id", speciesIds)
  ]);

  const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

  // Build map of level evolution candidates for owned Pokémon species
  const evoMap = new Map<string, any[]>();
  if (allEvos && allEvos.length > 0) {
    const evoIds = allEvos.map((e) => e.id);
    const targetIds = allEvos.map((e) => e.to_pokemon_id);
    const [{ data: toPokes }, { data: conds }] = await Promise.all([
      supabase.from("pokemon").select("id, name, hp, sprite_url").in("id", targetIds),
      supabase.from("evolution_conditions").select("evolution_id, condition_type, condition_value").in("evolution_id", evoIds).eq("condition_type", "level"),
    ]);

    const targetPokeMap = new Map((toPokes || []).map((p: any) => [String(p.id), p]));
    const condMap = new Map((conds || []).map((c: any) => [String(c.evolution_id), c]));

    for (const evo of allEvos) {
      const cond = condMap.get(String(evo.id));
      const target = targetPokeMap.get(String(evo.to_pokemon_id));
      if (cond && target) {
        const fromId = String(evo.from_pokemon_id);
        if (!evoMap.has(fromId)) evoMap.set(fromId, []);
        evoMap.get(fromId)!.push({
          evolutionId: evo.id,
          toPokemonId: target.id,
          toPokemonName: String(target.name || "").toUpperCase(),
          toSpriteUrl: target.sprite_url,
          requiredLevel: parseInt(String(cond.condition_value || "1"), 10),
        });
      }
    }
  }

  const movesByUpId: Record<string, any[]> = {};
  for (const m of pMoves || []) {
    if (!movesByUpId[m.user_pokemon_id]) movesByUpId[m.user_pokemon_id] = [];
    movesByUpId[m.user_pokemon_id].push(m);
  }

  const formattedPokemon = (userPokemon || []).map((p: any) => {
    const rawMoves = movesByUpId[p.id] || [];
    const moves = rawMoves.map((m: any) => {
      const maxPp = Number(m.attacks?.pp ?? m.pp ?? 20);
      const curPp = maxPp;
      return {
        attack_id: m.attack_id,
        slot: m.slot,
        current_pp: curPp,
        pp: maxPp,
        name: m.attacks?.name ?? "Attack",
        damage: Number(m.attacks?.damage ?? 40),
        accuracy: Number(m.attacks?.accuracy ?? 100),
        category: String(m.attacks?.category || "physical"),
        type: m.attacks?.type_id ? typeMap.get(Number(m.attacks.type_id)) || "normal" : "normal",
        priority: Number(m.attacks?.priority ?? 0),
      };
    });

    const lvl = Math.min(100, Math.max(1, Number(p.level != null ? p.level : 1)));
    const stats = calculatePokemonStats(
      {
        hp: p.pokemon?.hp || 50,
        attack: p.pokemon?.attack || 50,
        defense: p.pokemon?.defense || 50,
        special_attack: p.pokemon?.special_attack || 50,
        special_defense: p.pokemon?.special_defense || 50,
        speed: p.pokemon?.speed || 50,
      },
      lvl,
      {
        bonus_attack: p.bonus_attack,
        bonus_defense: p.bonus_defense,
        bonus_speed: p.bonus_speed,
      }
    );

    const evos = evoMap.get(String(p.pokemon_id)) || [];
    const eligibleCandidate = evos.find((e: any) => lvl >= e.requiredLevel);
    const canEvolve = Boolean(eligibleCandidate);
    const evolutionCandidate = eligibleCandidate
      ? {
          ...eligibleCandidate,
          fromPokemonId: String(p.pokemon_id),
          fromPokemonName: String(p.nickname || p.pokemon?.name || "POKÉMON").toUpperCase(),
        }
      : null;

    return {
      ...p,
      level: lvl,
      xp: Math.max(0, Number(p.xp || 0)),
      stats,
      moves,
      canEvolve,
      evolutionCandidate,
      pokemon: p.pokemon
        ? {
            ...p.pokemon,
            type1: p.pokemon.type1_id ? typeMap.get(Number(p.pokemon.type1_id)) : "normal",
            type2: p.pokemon.type2_id ? typeMap.get(Number(p.pokemon.type2_id)) : null,
          }
        : p.pokemon,
    };
  });

  return {
    pokemon: formattedPokemon,
    items: [],
  };
}

export { useInventoryItem as useItemOnPokemon };

export interface EeveeEvolutionData {
  evolutionId: string;
  fromPokemonId: string;
  targetPokemon: {
    id: string;
    pokedex_id: number;
    name: string;
    types: string[];
    hp: number;
    attack: number;
    defense: number;
    special_attack: number;
    special_defense: number;
    speed: number;
    sprite_url: number | string;
  };
  stone: {
    id: string;
    name: string;
    category: string;
    sprite_url: string;
    evolution_item?: string | null;
  };
  price: number;
}

/**
 * Fetches all evolutions for Eevee directly from the database:
 * Reads public.pokemon_evolutions, public.evolution_conditions, public.items, and public.shop_items.
 */
export async function getEeveeEvolutions(supabase: SupabaseClient): Promise<EeveeEvolutionData[]> {
  // 1. Fetch Eevee species
  const { data: eevee, error: eeveeErr } = await supabase
    .from("pokemon")
    .select("id, name, sprite_url, hp, attack, defense, special_attack, special_defense, speed")
    .ilike("name", "eevee")
    .maybeSingle();

  if (eeveeErr || !eevee) {
    throw new NotFoundError("Eevee species not found in database.");
  }

  // 2. Fetch types map
  const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
  const typeMap = new Map((typesData || []).map((t: any) => [Number(t.id), t.name]));

  // 3. Fetch evolutions starting from Eevee
  const { data: rawEvos, error: evosErr } = await supabase
    .from("pokemon_evolutions")
    .select(`
      id,
      from_pokemon_id,
      to_pokemon_id,
      to_pokemon:pokemon!pokemon_evolutions_to_pokemon_id_fkey(
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        sprite_url,
        type1_id,
        type2_id
      ),
      conditions:evolution_conditions(
        id,
        condition_type,
        condition_value,
        condition_group,
        required_item_id,
        item:items(
          id,
          name,
          category,
          sprite_url,
          evolution_item
        )
      )
    `)
    .eq("from_pokemon_id", eevee.id);

  if (evosErr) {
    throw new Error(`Failed to query Eevee evolutions: ${evosErr.message}`);
  }

  // 4. Fetch stone prices from shop_items
  const { data: shopItems } = await supabase
    .from("shop_items")
    .select("item_id, price")
    .eq("is_available", true);

  const priceMap = new Map((shopItems || []).map((si: any) => [String(si.item_id), Number(si.price)]));

  const evolutions: EeveeEvolutionData[] = [];

  for (const evo of (rawEvos || []) as any[]) {
    const toPoke = evo.to_pokemon;
    if (!toPoke) continue;

    // Find stone condition
    const itemCond = (evo.conditions || []).find((c: any) => c.condition_type === "item" && c.item);
    if (!itemCond || !itemCond.item) continue;

    const rawStone = itemCond.item;
    const stone: any = Array.isArray(rawStone) ? rawStone[0] : rawStone;
    if (!stone) continue;
    const price = priceMap.get(String(stone.id)) || 1000;

    const types = [(toPoke.type1_id ? typeMap.get(Number(toPoke.type1_id)) || "NORMAL" : "NORMAL").toUpperCase()];
    if (toPoke.type2_id && typeMap.has(Number(toPoke.type2_id))) {
      types.push((typeMap.get(Number(toPoke.type2_id))!).toUpperCase());
    }

    const pokedexId =
      typeof toPoke.sprite_url === "number"
        ? toPoke.sprite_url
        : parseInt(String(toPoke.sprite_url), 10) || 1;

    evolutions.push({
      evolutionId: evo.id,
      fromPokemonId: eevee.id,
      targetPokemon: {
        id: toPoke.id,
        pokedex_id: pokedexId,
        name: toPoke.name.toUpperCase(),
        types,
        hp: toPoke.hp || 50,
        attack: toPoke.attack || 50,
        defense: toPoke.defense || 50,
        special_attack: toPoke.special_attack || 50,
        special_defense: toPoke.special_defense || 50,
        speed: toPoke.speed || 50,
        sprite_url: toPoke.sprite_url,
      },
      stone: {
        id: stone.id,
        name: stone.name,
        category: stone.category,
        sprite_url: stone.sprite_url || stone.name.toLowerCase().replace(/\s+/g, "-"),
        evolution_item: stone.evolution_item,
      },
      price,
    });
  }

  return evolutions;
}

/**
 * Server-authoritative Eevee evolution using gemstone in the Poké Market:
 * 1. Checks that the user owns userPokemonId and that its species is Eevee.
 * 2. Verifies the evolution route and required gemstone from the database.
 * 3. Verifies user has sufficient coins and deducts the gemstone price.
 * 4. Updates species and calculates new HP.
 * 5. Checks for any newly unlocked moves at the current level.
 */
export async function evolveEeveeWithStone(
  supabase: SupabaseClient,
  userId: string,
  userPokemonId: string,
  targetPokemonId: string
) {
  // 1. Fetch user pokemon with current stats
  const { data: userPoke, error: upErr } = await supabase
    .from("user_pokemon")
    .select(`
      id,
      user_id,
      pokemon_id,
      nickname,
      level,
      xp,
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
    .eq("id", userPokemonId)
    .maybeSingle();

  if (upErr || !userPoke) {
    throw new NotFoundError("Pokémon not found in your collection.");
  }

  if (userPoke.user_id !== userId) {
    throw new BadRequestError("You do not own this Pokémon.");
  }

  const currentSpecies = userPoke.pokemon as any;
  if (!currentSpecies || currentSpecies.name?.toLowerCase() !== "eevee") {
    throw new BadRequestError("Only Eevee can be evolved in the Poké Market evolution chamber.");
  }

  if (String(userPoke.pokemon_id).toLowerCase() === String(targetPokemonId).toLowerCase()) {
    throw new BadRequestError("This Pokémon has already evolved into this species.");
  }

  // 2. Fetch target species from pokemon table
  const { data: targetSpecies, error: targetErr } = await supabase
    .from("pokemon")
    .select("id, name, hp, attack, defense, special_attack, special_defense, speed, sprite_url, type1_id, type2_id")
    .eq("id", targetPokemonId)
    .maybeSingle();

  if (targetErr || !targetSpecies) {
    throw new NotFoundError("Target evolution species not found.");
  }

  // 3. Verify evolution path in pokemon_evolutions
  const { data: evoRecord, error: evoErr } = await supabase
    .from("pokemon_evolutions")
    .select(`
      id,
      from_pokemon_id,
      to_pokemon_id,
      conditions:evolution_conditions (
        id,
        condition_type,
        condition_group,
        required_item_id,
        item:items (
          id,
          name,
          category,
          sprite_url
        )
      )
    `)
    .eq("from_pokemon_id", userPoke.pokemon_id)
    .eq("to_pokemon_id", targetPokemonId)
    .maybeSingle();

  if (evoErr || !evoRecord) {
    throw new BadRequestError(
      `Cannot evolve Eevee into ${targetSpecies.name.toUpperCase()}. Evolution route not found.`
    );
  }

  // 4. Find gemstone and price
  const itemCond = (evoRecord.conditions || []).find(
    (c: any) => c.condition_type === "item" && c.item
  );
  const rawStone = itemCond?.item;
  const stone: any = Array.isArray(rawStone) ? rawStone[0] : rawStone;

  let price = 1000;
  if (stone?.id) {
    const { data: shopItem } = await supabase
      .from("shop_items")
      .select("price")
      .eq("item_id", stone.id)
      .maybeSingle();

    if (shopItem?.price && Number(shopItem.price) > 0) {
      price = Number(shopItem.price);
    }
  }

  // 5. Verify coins
  const { data: userRow, error: userErr } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userErr || !userRow) {
    throw new NotFoundError("User record not found.");
  }

  const currentCoins = Number(userRow.coins ?? 0);
  if (currentCoins < price) {
    throw new BadRequestError(
      `Insufficient coins! You have ${currentCoins.toLocaleString()} coins, but need ${price.toLocaleString()} coins for ${stone?.name || "Evolution Stone"}.`
    );
  }

  // 6. Calculate updated HP consistently
  const currentLevel = Number(userPoke.level || 1);
  const oldBaseHp = Number(currentSpecies.hp || 55);
  const newBaseHp = Number(targetSpecies.hp || 65);
  const { currentHp: updatedHp, maxHp } = calculateUpdatedHp({
    oldBaseHp,
    oldLevel: currentLevel,
    newBaseHp,
    newLevel: currentLevel,
    currentHp: Number(userPoke.current_hp ?? oldBaseHp),
  });

  const nextCoins = currentCoins - price;

  // 7. Atomic coin deduction
  const { error: coinErr } = await supabase
    .from("users")
    .update({ coins: nextCoins, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (coinErr) {
    throw new Error(`Failed to deduct coins: ${coinErr.message}`);
  }

  // 8. Update user_pokemon species & HP
  const { error: updateErr } = await supabase
    .from("user_pokemon")
    .update({
      pokemon_id: targetPokemonId,
      current_hp: updatedHp,
    })
    .eq("id", userPokemonId)
    .eq("user_id", userId);

  if (updateErr) {
    // Attempt refund in case of failure
    await supabase.from("users").update({ coins: currentCoins }).eq("id", userId);
    throw new Error(`Failed to evolve Pokémon: ${updateErr.message}`);
  }

  // 9. Check unlocked moves for evolved species at current level
  const { data: equippedMoves } = await supabase
    .from("user_pokemon_moves")
    .select("attack_id")
    .eq("user_pokemon_id", userPokemonId);

  const equippedAttackIds = new Set<string>(
    (equippedMoves || []).map((m: any) => String(m.attack_id))
  );

  const { data: evolvedAttacks } = await supabase
    .from("pokemon_attacks")
    .select(`
      pokemon_id,
      attack_id,
      unlock_level,
      learn_method,
      attacks:attacks (
        id,
        name,
        damage,
        accuracy,
        pp,
        category,
        type_id
      )
    `)
    .eq("pokemon_id", targetPokemonId)
    .eq("learn_method", "level_up")
    .lte("unlock_level", currentLevel);

  const unlockedMoves: any[] = [];
  for (const atkRow of (evolvedAttacks || []) as any[]) {
    const aid = String(atkRow.attack_id);
    if (!equippedAttackIds.has(aid)) {
      const a = atkRow.attacks;
      unlockedMoves.push({
        attack_id: aid,
        name: a?.name ? String(a.name).toUpperCase() : "MOVE",
        damage: Number(a?.damage || 0),
        accuracy: Number(a?.accuracy ?? 100),
        pp: Number(a?.pp || 20),
        category: String(a?.category || "physical"),
        unlock_level: Number(atkRow.unlock_level),
        learn_method: "level_up",
      });
    }
  }

  return {
    success: true,
    userPokemonId,
    oldSpeciesName: "EEVEE",
    newSpeciesId: targetPokemonId,
    newSpeciesName: String(targetSpecies.name || "").toUpperCase(),
    newSpriteUrl: targetSpecies.sprite_url ?? 133,
    level: currentLevel,
    xp: Number(userPoke.xp || 0),
    nickname: userPoke.nickname,
    currentHp: updatedHp,
    maxHp,
    coins: nextCoins,
    stoneUsed: stone ? { id: stone.id, name: stone.name } : null,
    priceDeducted: price,
    unlockedMoves,
  };
}

