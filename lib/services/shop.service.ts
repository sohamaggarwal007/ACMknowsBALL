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
  sprite_url: string;
  orbLetter: string;
  orbGradient: string;
}

export interface ShopItemRecord {
  id: string;
  name: string;
  category: "potion" | "stone" | "gem";
  price: number;
  description: string;
  sprite_url: string;
  effect_type: "heal" | "evolve" | "boost_atk" | "boost_def" | "boost_spd";
  effect_value: number;
  effects?: {
    pokemon_name: string;
    target_pokemon_name: string;
    description?: string;
  }[];
}

export interface ShopCatalogResult {
  pokemon: ShopPokemonItem[];
  potions: ShopItemRecord[];
  stones: ShopItemRecord[];
  gems: ShopItemRecord[];
  rotationWindow: number;
  rotationIntervalMinutes: number;
  minutesUntilRotation: number;
}

const TYPE_GRADIENTS: Record<string, string> = {
  fire: "radial-gradient(circle at 35% 30%, #fca5a5 0%, #ef4444 40%, #b91c1c 80%, #7f1d1d 100%)",
  water: "radial-gradient(circle at 35% 30%, #93c5fd 0%, #3b82f6 40%, #1d4ed8 80%, #1e3a8a 100%)",
  grass: "radial-gradient(circle at 35% 30%, #86efac 0%, #22c55e 40%, #15803d 80%, #14532d 100%)",
  electric: "radial-gradient(circle at 35% 30%, #fef08a 0%, #eab308 40%, #a16207 80%, #713f12 100%)",
  ghost: "radial-gradient(circle at 35% 30%, #d8b4fe 0%, #9333ea 40%, #6b21a8 80%, #3b0764 100%)",
  psychic: "radial-gradient(circle at 35% 30%, #f472b6 0%, #ec4899 40%, #be185d 80%, #831843 100%)",
  dragon: "radial-gradient(circle at 35% 30%, #a5b4fc 0%, #6366f1 40%, #3730a3 80%, #1e1b4b 100%)",
  normal: "radial-gradient(circle at 35% 30%, #e2e8f0 0%, #94a3b8 40%, #475569 80%, #1e293b 100%)",
};

/**
 * Returns the dynamic store catalog from public.shop_pokemon and public.shop_items.
 * Pure dynamic data straight from the database.
 */
export async function getShopCatalog(supabase: SupabaseClient): Promise<ShopCatalogResult> {
  const now = Date.now();
  const rotationPeriodMs = 30 * 60 * 1000;
  const rotationWindow = Math.floor(now / rotationPeriodMs);
  const nextRotationMs = (rotationWindow + 1) * rotationPeriodMs;
  const minutesUntilRotation = Math.max(1, Math.ceil((nextRotationMs - now) / 60000));

  const rotatedPokemon: ShopPokemonItem[] = [];

  // Fetch types map
  const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
  const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

  // 1. Try fetching from public.shop_pokemon table (new schema)
  const { data: shopPokemonRows } = await supabase
    .from("shop_pokemon")
    .select(`
      id,
      pokemon_id,
      price,
      is_available,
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
    .eq("is_available", true);

  if (shopPokemonRows && shopPokemonRows.length > 0) {
    for (const row of shopPokemonRows) {
      const p = (row as any).pokemon;
      if (!p) continue;
      const pokedexNum =
        typeof p.sprite_url === "number"
          ? p.sprite_url
          : parseInt(String(p.sprite_url), 10) || 1;

      const type1 = (p.type1_id ? typeMap.get(Number(p.type1_id)) : "normal")?.toLowerCase() || "normal";
      const types = [(p.type1_id ? typeMap.get(Number(p.type1_id)) || "NORMAL" : "NORMAL").toUpperCase()];
      if (p.type2_id && typeMap.has(Number(p.type2_id))) {
        types.push((typeMap.get(Number(p.type2_id))!).toUpperCase());
      }

      const rawPrice = Number(row.price);
      // Ensure price is reasonably affordable (20-35 coins)
      const price = rawPrice > 0 ? rawPrice : 25;

      rotatedPokemon.push({
        id: p.id,
        pokedex_id: pokedexNum,
        name: p.name.toUpperCase(),
        types,
        hp: p.hp || 50,
        attack: p.attack || 50,
        defense: p.defense || 50,
        speed: p.speed || 50,
        price,
        sprite_url: getPokemonSpriteUrl(pokedexNum),
        orbLetter: p.name.charAt(0).toUpperCase(),
        orbGradient: TYPE_GRADIENTS[type1] || TYPE_GRADIENTS.normal,
      });
    }
  } else {
    // Dynamic fallback when shop_pokemon is awaiting rows: fetch non-starter Pokémon from pokemon table
    const { data: allPokemon } = await supabase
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
        type2_id
      `)
      .eq("isstarter", false);

    const pool = allPokemon || [];
    if (pool.length > 0) {
      const targetCount = Math.min(24, pool.length);
      const indices = new Set<number>();
      let seed = rotationWindow;
      while (indices.size < targetCount) {
        seed = (seed * 9301 + 49297) % 233280;
        const index = Math.floor((seed / 233280) * pool.length);
        indices.add(index);
      }

      for (const idx of indices) {
        const p = pool[idx];
        const pokedexNum =
          typeof p.sprite_url === "number"
            ? p.sprite_url
            : parseInt(String(p.sprite_url), 10) || (idx + 1);

        const type1 = (p.type1_id ? typeMap.get(Number(p.type1_id)) : "normal")?.toLowerCase() || "normal";
        const types = [(p.type1_id ? typeMap.get(Number(p.type1_id)) || "NORMAL" : "NORMAL").toUpperCase()];
        if (p.type2_id && typeMap.has(Number(p.type2_id))) {
          types.push((typeMap.get(Number(p.type2_id))!).toUpperCase());
        }

        const statTotal = (p.hp || 50) + (p.attack || 50) + (p.defense || 50) + (p.speed || 50);
        // Affordable pricing: 20-35 coins per Pokémon so players can buy with 100 coins
        const price = Math.min(35, Math.max(20, Math.round(statTotal / 12)));

        rotatedPokemon.push({
          id: p.id,
          pokedex_id: pokedexNum,
          name: p.name.toUpperCase(),
          types,
          hp: p.hp || 50,
          attack: p.attack || 50,
          defense: p.defense || 50,
          speed: p.speed || 50,
          price,
          sprite_url: getPokemonSpriteUrl(pokedexNum),
          orbLetter: p.name.charAt(0).toUpperCase(),
          orbGradient: TYPE_GRADIENTS[type1] || TYPE_GRADIENTS.normal,
        });
      }
    }
  }

  // 2. Fetch items from public.shop_items joining public.items
  const itemsList: ShopItemRecord[] = [];

  const { data: dbShopItems } = await supabase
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
    .eq("is_available", true);

  if (dbShopItems && dbShopItems.length > 0) {
    for (const row of dbShopItems) {
      const it = (row as any).item;
      if (!it) continue;
      const effectObj = it.effect || {};
      itemsList.push({
        id: it.id,
        name: it.name,
        category: (it.category || "potion") as any,
        price: Number(row.price),
        description: it.description || "",
        sprite_url: it.sprite_url || "",
        effect_type: effectObj.type || "heal",
        effect_value: Number(effectObj.value || 0),
        effects: effectObj.effects || [],
      });
    }
  } else {
    // Dynamic query from public.items if shop_items has no configured rows yet
    const { data: rawItems } = await supabase
      .from("items")
      .select("*");

    if (rawItems && rawItems.length > 0) {
      for (const it of rawItems) {
        const effectObj = it.effect || {};
        itemsList.push({
          id: it.id,
          name: it.name,
          category: (it.category || "potion") as any,
          price: 50, // default fallback price
          description: it.description || "",
          sprite_url: it.sprite_url || "",
          effect_type: effectObj.type || "heal",
          effect_value: Number(effectObj.value || 0),
          effects: effectObj.effects || [],
        });
      }
    }
  }

  return {
    pokemon: rotatedPokemon,
    potions: itemsList.filter((i) => i.category === "potion"),
    stones: itemsList.filter((i) => i.category === "stone"),
    gems: itemsList.filter((i) => i.category === "gem"),
    rotationWindow,
    rotationIntervalMinutes: 30,
    minutesUntilRotation,
  };
}

/**
 * Purchases a Pokémon or Item, verifies balance, deducts coins, and updates DB.
 * Pure dynamic data driven operations.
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
    // 1. Try secure atomic SECURITY DEFINER RPC first
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "buy_shop_pokemon",
      { p_pokemon_id: purchase.itemId }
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
  } else {
    // 1. Try secure atomic SECURITY DEFINER RPC first
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "buy_shop_item",
      { p_item_id: purchase.itemId }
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
  }

  // 1. Verify user record and coins
  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("coins")
    .eq("id", userId)
    .maybeSingle();

  if (userError || !userRow) {
    throw new Error("User record not found");
  }

  const currentCoins = Number(userRow.coins ?? 0);

  if (purchase.type === "pokemon") {
    // Determine authoritative price from shop_pokemon if configured
    let price = purchase.price;
    const { data: shopPoke } = await supabase
      .from("shop_pokemon")
      .select("price")
      .eq("pokemon_id", purchase.itemId)
      .eq("is_available", true)
      .maybeSingle();

    if (shopPoke && typeof shopPoke.price === "number" && shopPoke.price > 0) {
      price = Number(shopPoke.price);
    } else {
      const { data: pokeBase } = await supabase
        .from("pokemon")
        .select("hp, attack, defense, speed")
        .eq("id", purchase.itemId)
        .maybeSingle();

      if (pokeBase) {
        const statTotal = (pokeBase.hp || 50) + (pokeBase.attack || 50) + (pokeBase.defense || 50) + (pokeBase.speed || 50);
        price = Math.min(35, Math.max(20, Math.round(statTotal / 12)));
      } else {
        price = Math.min(35, Math.max(20, price || 25));
      }
    }

    if (currentCoins < price) {
      throw new Error(`Insufficient coins! You have ${currentCoins} coins, but need ${price}.`);
    }

    // Check max 6 Pokemon limit
    const { count } = await supabase
      .from("user_pokemon")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    if ((count ?? 0) >= 6) {
      throw new Error("Your deck already has 6 Pokémon (maximum limit)! You can only hold 6 Pokémon at a time, and choose 3 to battle.");
    }

    // Check duplicate ownership
    const { data: alreadyOwned } = await supabase
      .from("user_pokemon")
      .select("id")
      .eq("user_id", userId)
      .eq("pokemon_id", purchase.itemId)
      .limit(1);

    if (alreadyOwned && alreadyOwned.length > 0) {
      throw new Error("You already own this Pokémon in your deck!");
    }

    // Check active count to auto-activate if under 3
    const { count: activeCount } = await supabase
      .from("user_pokemon")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_active", true);

    const autoActivate = (activeCount ?? 0) < 3;

    // Fetch species base HP and details
    const { data: pokeBase } = await supabase
      .from("pokemon")
      .select("id, name, hp")
      .eq("id", purchase.itemId)
      .maybeSingle();

    const initialHp = pokeBase?.hp ?? 100;
    const newCoins = currentCoins - price;

    // Deduct coins from users table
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

    // Insert newly acquired Pokémon into user_pokemon
    const { data: newPoke, error: assignError } = await supabase
      .from("user_pokemon")
      .insert({
        user_id: userId,
        pokemon_id: purchase.itemId,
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

    if (assignError) {
      throw new Error(assignError.message || "Failed to add Pokémon to collection");
    }

    // Assign initial moves from pokemon_attacks if present
    if (newPoke) {
      const { data: initialAttacks } = await supabase
        .from("pokemon_attacks")
        .select("attack_id, unlock_level, attacks(id, name, pp, damage)")
        .eq("pokemon_id", purchase.itemId)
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
    }

    return {
      success: true,
      coins: newCoins,
      pokemon: newPoke,
    };
  } else {
    // Item purchase
    let price = purchase.price;
    const { data: shopItem } = await supabase
      .from("shop_items")
      .select("price")
      .eq("item_id", purchase.itemId)
      .eq("is_available", true)
      .maybeSingle();

    if (shopItem && typeof shopItem.price === "number") {
      price = Number(shopItem.price);
    }

    if (currentCoins < price) {
      throw new Error(`Insufficient coins! You have ${currentCoins} coins, but need ${price}.`);
    }

    const newCoins = currentCoins - price;

    // Deduct coins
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

    // Increment item quantity in user_items
    const { data: existingItem } = await supabase
      .from("user_items")
      .select("id, quantity")
      .eq("user_id", userId)
      .eq("item_id", purchase.itemId)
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
          item_id: purchase.itemId,
          quantity: 1,
          acquired_at: new Date().toISOString(),
        });
    }

    return {
      success: true,
      coins: newCoins,
      itemId: purchase.itemId,
    };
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
    const healAmount = effectVal >= 999 ? maxHp : (effectVal || 60);
    const newHp = Math.min(maxHp, (ownedPoke.current_hp || 0) + healAmount);
    await supabase.from("user_pokemon").update({ current_hp: newHp }).eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()} healed to ${newHp} HP!`;
  } else if (effectType === "boost_atk") {
    const newBonus = (ownedPoke.bonus_attack || 0) + (effectVal || 10);
    await supabase.from("user_pokemon").update({ bonus_attack: newBonus }).eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Attack boosted by +${effectVal || 10}!`;
  } else if (effectType === "boost_def") {
    const newBonus = (ownedPoke.bonus_defense || 0) + (effectVal || 10);
    await supabase.from("user_pokemon").update({ bonus_defense: newBonus }).eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Defense boosted by +${effectVal || 10}!`;
  } else if (effectType === "boost_spd") {
    const newBonus = (ownedPoke.bonus_speed || 0) + (effectVal || 10);
    await supabase.from("user_pokemon").update({ bonus_speed: newBonus }).eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()}'s Speed boosted by +${effectVal || 10}!`;
  } else if (effectType === "evolve" || itemData?.category === "stone") {
    // Check pokemon_evolutions table
    const { data: evo } = await supabase
      .from("pokemon_evolutions")
      .select("to_pokemon_id, to_pokemon:pokemon!to_pokemon_id(*)")
      .eq("from_pokemon_id", ownedPoke.pokemon_id)
      .maybeSingle();

    if (!evo || !evo.to_pokemon_id) {
      throw new Error(`This stone cannot evolve ${ownedPoke.pokemon?.name?.toUpperCase()}!`);
    }

    await supabase.from("user_pokemon").update({ pokemon_id: evo.to_pokemon_id }).eq("id", userPokemonId);
    message = `${ownedPoke.pokemon?.name?.toUpperCase()} evolved into ${(evo as any).to_pokemon?.name?.toUpperCase() || "a new Pokémon"}!`;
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

