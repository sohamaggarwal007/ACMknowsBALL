import { z } from "zod";
import { apiHandler, parseBody, requireAuth } from "@/lib/api";
import { assignPokemonToUser } from "@/lib/services";

const buySchema = z.object({
  pokemon_id: z.union([z.string(), z.number()]),
  price: z.number().min(0),
});

export const POST = apiHandler(async (request: Request) => {
  const { user, adminSupabase } = await requireAuth();
  const { pokemon_id, price } = await parseBody(request, buySchema);

  // 1. Check user coins
  const { data: userData, error: userError } = await adminSupabase
    .from("users")
    .select("coins")
    .eq("id", user.id)
    .single();

  if (userError || !userData) {
    throw new Error("User record not found");
  }

  const currentCoins = Number(userData.coins ?? 0);
  if (currentCoins < price) {
    throw new Error("Insufficient coins to buy this Pokémon");
  }

  // 2. Check maximum 6 pokemons owned
  const { count, error: countError } = await adminSupabase
    .from("user_pokemon")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (!countError && (count ?? 0) >= 6) {
    throw new Error("You can only have up to 6 Pokémon in your deck!");
  }

  // 3. Deduct coins in users table
  const newCoins = currentCoins - price;
  await adminSupabase
    .from("users")
    .update({ coins: newCoins, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  // 4. Assign Pokemon to user in database
  const { data: assignedPokemon, error: assignError } = await assignPokemonToUser(
    adminSupabase,
    {
      userId: user.id,
      pokemonId: String(pokemon_id),
      isActive: false,
      level: 5,
    }
  );

  if (assignError) {
    throw assignError;
  }

  return {
    success: true,
    coins: newCoins,
    pokemon: assignedPokemon,
  };
});
