import type { SupabaseClient } from "@supabase/supabase-js";
import { handlePostgresError, NotFoundError } from "@/lib/api/errors";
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
	id: string;
	pokedex_id: number;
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
	id: string | number;
	name: string;
	hp: number;
	attack: number;
	defense: number;
	special_attack: number;
	special_defense: number;
	speed: number;
	type1: { name: string } | null;
	type2: { name: string } | null;
	sprite_url: string | number;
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
		.order("sprite_url",{ascending:true});

	if (error) {
		throw handlePostgresError(error);
	}

	return ((data as unknown as RawPokemonRow[]) ?? []).map((p) => {
		const pokedexNum =
			typeof p.sprite_url === "number"
				? p.sprite_url
				: parseInt(String(p.sprite_url), 10) || 1;
		const fullSpriteUrl =
			typeof p.sprite_url === "string" && p.sprite_url.startsWith("http")
				? p.sprite_url
				: getPokemonSpriteUrl(pokedexNum);

		return {
			id: String(p.id),
			pokedex_id: pokedexNum,
			name: p.name,
			hp: p.hp,
			attack: p.attack,
			defense: p.defense,
			special_attack: p.special_attack,
			special_defense: p.special_defense,
			speed: p.speed,
			type1: p.type1?.name ?? null,
			type2: p.type2?.name ?? null,
			sprite_url: fullSpriteUrl,
		};
	});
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
		const { data, error } = await supabase.rpc("assign_starter_pokemon", {
			p_pokemon_id: params.pokemonId,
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

export interface ActivePokemonMove {
	slot: number;
	current_pp: number;
	name: string;
	damage: number | null;
}

export interface ActiveOwnedPokemon {
	id: string; // user_pokemon id
	name: string;
	nickname: string | null;
	level: number;
	xp: number;
	current_hp: number;
	sprite_url: number | string; // raw ID e.g. 158
	type1: string | null;
	type2: string | null;
	attack: number;
	defense: number;
	special_attack: number;
	special_defense: number;
	speed: number;
	moves: ActivePokemonMove[];
}

export interface UserActivePokemonResult {
	user_id: string;
	total: number;
	pokemon: ActiveOwnedPokemon[];
}

interface RawOwnedPokemonRow {
	id: string;
	nickname: string | null;
	level: number;
	xp: number;
	current_hp: number | null;
	pokemon: {
		name: string;
		attack: number;
		defense: number;
		special_attack: number;
		special_defense: number;
		speed: number;
		sprite_url: number | string | null;
		type1: { name: string } | null;
		type2: { name: string } | null;
	} | null;
	moves:
		| {
				slot: number;
				current_pp: number;
				attacks: {
					name: string;
					damage: number | null;
				} | null;
		  }[]
		| null;
}

function formatOwnedPokemon(row: RawOwnedPokemonRow): ActiveOwnedPokemon {
	const spec = row.pokemon;

	const moves: ActivePokemonMove[] = (row.moves ?? []).map((m) => ({
		slot: m.slot,
		current_pp: m.current_pp,
		name: m.attacks?.name ?? "Unknown",
		damage: m.attacks?.damage ?? null,
	}));

	return {
		id: row.id,
		name: spec?.name ?? "Unknown",
		nickname: row.nickname,
		level: row.level,
		xp: row.xp,
		current_hp: row.current_hp ?? 50,
		sprite_url: spec?.sprite_url ?? 1,
		type1: spec?.type1?.name ?? null,
		type2: spec?.type2?.name ?? null,
		attack: spec?.attack ?? 0,
		defense: spec?.defense ?? 0,
		special_attack: spec?.special_attack ?? 0,
		special_defense: spec?.special_defense ?? 0,
		speed: spec?.speed ?? 0,
		moves,
	};
}

/**
 * Fetches active Pokemon owned by a user (or by a specific user_pokemon instance ID).
 * Only returns active pokemons, raw sprite_url ID, minimal required IDs, and single current_hp.
 */
export async function getUserOwnedPokemon(
	supabase: SupabaseClient,
	identifier: string,
): Promise<UserActivePokemonResult> {
	const selectQuery = [
		"id",
		"nickname",
		"level",
		"xp",
		"current_hp",
		"pokemon:pokemon ( name, attack, defense, special_attack, special_defense, speed, sprite_url, type1:pokemon_types!pokemon_type1_id_fkey(name), type2:pokemon_types!pokemon_type2_id_fkey(name) )",
		"moves:user_pokemon_moves ( slot, current_pp, attacks:attacks ( name, damage ) )",
	].join(", ");

	// 1. Query active pokemon owned by user
	const { data: byUser, error: userError } = await supabase
		.from("user_pokemon")
		.select(selectQuery)
		.eq("user_id", identifier)
		.eq("is_active", true)
		.order("acquired_at", { ascending: true });

	if (userError) {
		throw handlePostgresError(userError);
	}

	if (byUser && byUser.length > 0) {
		return {
			user_id: identifier,
			total: byUser.length,
			pokemon: (byUser as unknown as RawOwnedPokemonRow[]).map(formatOwnedPokemon),
		};
	}

	// 2. Query single active pokemon if identifier is a user_pokemon instance ID
	const { data: singlePokemon, error: singleError } = await supabase
		.from("user_pokemon")
		.select(selectQuery)
		.eq("id", identifier)
		.eq("is_active", true)
		.maybeSingle();

	if (singleError) {
		throw handlePostgresError(singleError);
	}

	if (singlePokemon) {
		const formatted = formatOwnedPokemon(
			singlePokemon as unknown as RawOwnedPokemonRow,
		);
		return {
			user_id: identifier,
			total: 1,
			pokemon: [formatted],
		};
	}

	// 3. If user exists in users table but has 0 active pokemon
	const { data: userRow } = await supabase
		.from("users")
		.select("id")
		.eq("id", identifier)
		.maybeSingle();

	if (userRow) {
		return {
			user_id: identifier,
			total: 0,
			pokemon: [],
		};
	}

	throw new NotFoundError(
		`No active owned Pokémon found for ID: ${identifier}`,
	);
}
