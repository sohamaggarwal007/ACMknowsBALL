import type { SupabaseClient } from "@supabase/supabase-js";
import { handlePostgresError } from "@/lib/api/errors";

export interface AssignPokemonParams {
	userId: string;
	pokemonId: string | number;
	nickname?: string | null;
	level?: number;
	xp?: number;
	isActive?: boolean;
}

export interface UserPokemonMove {
	attack_id: string;
	slot: number;
	current_pp: number;
}

export interface UserPokemonRecord {
	id: string;
	user_id: string;
	pokemon_id: string | number;
	nickname: string | null;
	level: number;
	xp: number;
	is_active: boolean;
	acquired_at: string;
	moves?: UserPokemonMove[];
}

export interface StarterPokemonRecord {
	id: number;
	name: string;
	hp: number;
	attack: number;
	defense: number;
	special_attack: number;
	special_defense: number;
	speed: number;
	type1: string | null;
	type2: string | null;
	sprite_url: string;
}

interface RawPokemonRow {
	id: number;
	name: string;
	hp: number;
	attack: number;
	defense: number;
	special_attack: number;
	special_defense: number;
	speed: number;
	type1: { name: string } | null;
	type2: { name: string } | null;
	sprite_url: string;
}

/**
 * Fetches all starter Pokemon (where isStarter is true).
 * Flattens type1 and type2 to their type names (e.g. type1: "Water").
 */
export async function getStarterPokemons(
	supabase: SupabaseClient,
): Promise<StarterPokemonRecord[]> {
	const { data, error } = await supabase
		.from("pokemon")
		.select(
			`
      id,
      name,
      hp,
      attack,
      defense,
      special_attack,
      special_defense,
      speed,
      type1:pokemon_types!pokemon_type1_id_fkey(name),
      type2:pokemon_types!pokemon_type2_id_fkey(name),
      sprite_url
    `,
		)
		.eq("isstarter", true)
		.order("name", { ascending: true });

	if (error) {
		throw handlePostgresError(error);
	}

	return ((data as unknown as RawPokemonRow[]) ?? []).map((p) => ({
		id: p.id,
		name: p.name,
		hp: p.hp,
		attack: p.attack,
		defense: p.defense,
		special_attack: p.special_attack,
		special_defense: p.special_defense,
		speed: p.speed,
		type1: p.type1?.name ?? null,
		type2: p.type2?.name ?? null,
		sprite_url: p.sprite_url,
	}));
}

/**
 * Assigns a Pokemon to a user and sets up its initial unlocked moves.
 */
export async function assignPokemonToUser(
	supabase: SupabaseClient,
	params: AssignPokemonParams,
): Promise<{ data: UserPokemonRecord | null; error: Error | null }> {
	try {
		const level = params.level ?? 1;
		const xp = params.xp ?? 0;
		const isActive = params.isActive ?? false;

		// 1. Insert into public.user_pokemon
		const { data: userPokemon, error: insertError } = await supabase
			.from("user_pokemon")
			.insert({
				user_id: params.userId,
				pokemon_id: params.pokemonId,
				nickname: params.nickname ?? null,
				level,
				xp,
				is_active: isActive,
			})
			.select()
			.single();

		if (insertError || !userPokemon) {
			return {
				data: null,
				error: insertError
					? new Error(insertError.message)
					: new Error("Failed to insert user pokemon"),
			};
		}

		// 2. Fetch and assign initial moves available at this Pokemon's level
		let assignedMoves: UserPokemonMove[] = [];

		const { data: initialAttacks } = await supabase
			.from("pokemon_attacks")
			.select(
				`
        attack_id,
        unlock_level,
        attacks:attacks (
          id,
          pp
        )
      `,
			)
			.eq("pokemon_id", params.pokemonId)
			.lte("unlock_level", level)
			.order("unlock_level", { ascending: true })
			.limit(4);

		if (initialAttacks && initialAttacks.length > 0) {
			const movesToInsert = initialAttacks.map((item, index) => {
				const attackInfo = item.attacks as { pp?: number } | null;
				return {
					user_pokemon_id: userPokemon.id,
					attack_id: item.attack_id,
					current_pp: attackInfo?.pp ?? 20,
					slot: index + 1,
				};
			});

			const { data: insertedMoves, error: movesError } = await supabase
				.from("user_pokemon_moves")
				.insert(movesToInsert)
				.select();

			if (!movesError && insertedMoves) {
				assignedMoves = insertedMoves.map((m) => ({
					attack_id: m.attack_id,
					slot: m.slot,
					current_pp: m.current_pp,
				}));
			}
		}

		return {
			data: {
				...userPokemon,
				moves: assignedMoves,
			},
			error: null,
		};
	} catch (err: unknown) {
		return {
			data: null,
			error:
				err instanceof Error
					? err
					: new Error("Unknown error while assigning pokemon"),
		};
	}
}
