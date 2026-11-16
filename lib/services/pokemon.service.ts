import type { SupabaseClient } from "@supabase/supabase-js";
import { handlePostgresError } from "@/lib/api/errors";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";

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
	current_hp: number;
	is_active: boolean;
	acquired_at?: string;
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
		sprite_url: p.sprite_url || getPokemonSpriteUrl(p.id),
	}));
}

/**
 * Assigns a Pokemon to a user and sets up its initial unlocked moves.
 * Uses the atomic PostgreSQL RPC `assign_starter_pokemon`.
 */
export async function assignPokemonToUser(
	supabase: SupabaseClient,
	params: AssignPokemonParams,
): Promise<{ data: UserPokemonRecord | null; error: Error | null }> {
	try {
		const numericPokemonId =
			typeof params.pokemonId === "string"
				? parseInt(params.pokemonId, 10)
				: params.pokemonId;

		const { data, error } = await supabase.rpc("assign_starter_pokemon", {
			p_pokemon_id: numericPokemonId,
			p_nickname: params.nickname ?? null,
			p_user_id: params.userId ?? null,
		});

		if (error) {
			return { data: null, error: handlePostgresError(error) };
		}

		return {
			data: data as UserPokemonRecord,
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
