import type { SupabaseClient } from "@supabase/supabase-js";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";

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
  const { data: shopPokemonRows, error } = await supabase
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

  if (error) {
    throw error;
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
    });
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
  customPrice?: number
) {
  // 1. Try secure atomic SECURITY DEFINER RPC first
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "buy_shop_pokemon",
    { p_pokemon_id: pokemonId }
  );

  if (!rpcError && rpcData?.success) {
    return {
      success: true,
      coins: rpcData.coins,
      pokemon: { id: rpcData.user_pokemon_id, name: rpcData.pokemon_name },
    };
  }

  if (
    rpcError &&
    rpcError.message &&
    !rpcError.message.includes("function") &&
    !rpcError.message.includes("schema cache") &&
    !rpcError.message.includes("forbidden")
  ) {
    throw new Error(rpcError.message);
  }

  // 2. Verify user record and coins
  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userError || !userRow) {
    throw new Error("User record not found");
  }

  const currentCoins = Number(userRow.coins ?? 0);

  // 3. Determine authoritative price directly from shop_pokemon in DB
  const { data: shopPoke, error: priceError } = await supabase
    .from("shop_pokemon")
    .select("price")
    .eq("pokemon_id", pokemonId)
    .eq("is_available", true)
    .maybeSingle();

  if (priceError || !shopPoke || typeof shopPoke.price !== "number") {
    throw new Error("Pokémon is currently unavailable in the shop.");
  }

  const price = Number(shopPoke.price);

  if (currentCoins < price) {
    throw new Error(`Insufficient coins! You have ${currentCoins} coins, but need ${price}.`);
  }

  // 4. Check max 6 Pokemon limit
  const { count } = await supabase
    .from("user_pokemon")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if ((count ?? 0) >= 6) {
    throw new Error(
      "Your deck already has 6 Pokémon (maximum limit)! You can only hold 6 Pokémon at a time, and choose 3 to battle."
    );
  }

  // 5. Check duplicate ownership
  const { data: alreadyOwned } = await supabase
    .from("user_pokemon")
    .select("id")
    .eq("user_id", userId)
    .eq("pokemon_id", pokemonId)
    .limit(1);

  if (alreadyOwned && alreadyOwned.length > 0) {
    throw new Error("You already own this Pokémon in your deck!");
  }

  // 6. Check active count to auto-activate if under 3
  const { count: activeCount } = await supabase
    .from("user_pokemon")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_active", true);

  const autoActivate = (activeCount ?? 0) < 3;

  // 7. Fetch species base HP
  const { data: pokeBase } = await supabase
    .from("pokemon")
    .select("id, name, hp")
    .eq("id", pokemonId)
    .maybeSingle();

  const initialHp = pokeBase?.hp ?? 100;
  const newCoins = currentCoins - price;

  // 8. Deduct coins from users table
  const { error: coinUpdateError } = await supabase
    .from("users")
    .update({ coins: newCoins, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (coinUpdateError) {
    const { error: rpcErr } = await supabase.rpc("deduct_user_coins", {
      p_user_id: userId,
      p_amount: price,
    });
    if (rpcErr) {
      throw new Error(coinUpdateError.message || rpcErr.message || "Failed to update coin balance");
    }
  }

  // 9. Insert newly acquired Pokémon into user_pokemon
  const { data: newPoke, error: assignError } = await supabase
    .from("user_pokemon")
    .insert({
      user_id: userId,
      pokemon_id: pokemonId,
      nickname: null,
      level: 5,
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

  // 10. Assign initial moves from pokemon_attacks if present
  const { data: initialAttacks } = await supabase
    .from("pokemon_attacks")
    .select("attack_id, unlock_level, attacks(id, name, pp, damage)")
    .eq("pokemon_id", pokemonId)
    .lte("unlock_level", 5)
    .order("unlock_level", { ascending: true })
    .limit(4);

  if (initialAttacks && initialAttacks.length > 0) {
    const movesToInsert = initialAttacks.map((item: any, idx: number) => ({
      user_pokemon_id: newPoke.id,
      attack_id: item.attack_id,
      current_pp: item.attacks?.pp ?? 20,
      slot: idx + 1,
    }));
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
  // 1. Try secure atomic SECURITY DEFINER RPC first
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

  if (
    rpcError &&
    rpcError.message &&
    !rpcError.message.includes("function") &&
    !rpcError.message.includes("schema cache") &&
    !rpcError.message.includes("forbidden")
  ) {
    throw new Error(rpcError.message);
  }

  // 2. Verify user record and coins
  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userError || !userRow) {
    throw new Error("User record not found");
  }

  const currentCoins = Number(userRow.coins ?? 0);

  // 3. Authoritative price from shop_items
  let price = customPrice ?? 50;
  const { data: shopItem } = await supabase
    .from("shop_items")
    .select("price")
    .eq("item_id", itemId)
    .eq("is_available", true)
    .maybeSingle();

  if (shopItem && typeof shopItem.price === "number") {
    price = Number(shopItem.price);
  }

  if (currentCoins < price) {
    throw new Error(`Insufficient coins! You have ${currentCoins} coins, but need ${price}.`);
  }

  const newCoins = currentCoins - price;

  // 4. Deduct coins
  const { error: coinUpdateError } = await supabase
    .from("users")
    .update({ coins: newCoins, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (coinUpdateError) {
    const { error: rpcErr } = await supabase.rpc("deduct_user_coins", {
      p_user_id: userId,
      p_amount: price,
    });
    if (rpcErr) {
      throw new Error(coinUpdateError.message || rpcErr.message || "Failed to update coin balance");
    }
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
  }
) {
  if (purchase.type === "pokemon") {
    return buyShopPokemon(supabase, userId, purchase.itemId, purchase.price);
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

    await supabase
      .from("user_pokemon")
      .update({
        pokemon_id: evoObj.to_pokemon_id,
        current_hp: evoObj.to?.hp ?? ownedPoke.current_hp,
      })
      .eq("id", userPokemonId);

    const newName = evoObj.to?.name?.toUpperCase() || "a new Pokémon";
    message = `${ownedPoke.pokemon?.name?.toUpperCase()} evolved into ${newName}!`;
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
        speed,
        sprite_url
      )
    `)
    .eq("user_id", userId)
    .order("acquired_at", { ascending: true });

  // 2. User Items
  const { data: userItems } = await supabase
    .from("user_items")
    .select(`
      id,
      user_id,
      item_id,
      quantity,
      acquired_at,
      item:items (
        id,
        name,
        description,
        category,
        effect,
        sprite_url
      )
    `)
    .eq("user_id", userId);

  return {
    pokemon: userPokemon || [],
    items: userItems || [],
  };
}

export { useInventoryItem as useItemOnPokemon };

