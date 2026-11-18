import type { SupabaseClient } from "@supabase/supabase-js";
import { handlePostgresError, NotFoundError } from "@/lib/api/errors";
import { getPokemonSpriteUrl } from "@/lib/pokemon/sprites";

export interface AssignPokemonParams {
	userId: string;
	pokemonId: string;
	nickname?: string | null;
	level?: number;
	xp?: number;
	isActive?: boolean;
}

export interface UserPokemonMove {
	attack_id: string;
	slot: number;
	current_pp: number;
	pp?: number;
	name?: string;
	damage?: number;
	accuracy?: number;
	category?: string;
	type?: string;
	priority?: number;
}

export interface UserPokemonRecord {
	id: string;
	user_id: string;
	pokemon_id: string;
	nickname: string | null;
	level: number;
	xp: number;
	current_hp: number;
	is_active: boolean;
	acquired_at?: string;
	pokemon?: {
		id: string | number;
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
	};
	moves?: UserPokemonMove[];
}

export interface StarterPokemonRecord {
	id: string;
	pokedex_id?: number;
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
 * Fetches all starter Pokemon (where isstarter is true).
 * Flattens type1 and type2 to their type names (e.g. type1: "Grass").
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
      type1_id,
      type2_id,
      sprite_url
    `,
		)
		.eq("isstarter", true)
		.order("sprite_url", { ascending: true });

	if (error) {
		throw handlePostgresError(error);
	}

	const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
	const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

	return ((data as any[]) ?? []).map((p) => {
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
			type1: p.type1_id ? typeMap.get(Number(p.type1_id)) || null : null,
			type2: p.type2_id ? typeMap.get(Number(p.type2_id)) || null : null,
			sprite_url: String(pokedexNum),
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
		const targetPokemonId =
			typeof params.pokemonId === "string" &&
				!params.pokemonId.includes("-") &&
				!isNaN(Number(params.pokemonId))
				? Number(params.pokemonId)
				: params.pokemonId;

		// 1. Try atomic PostgreSQL RPC `assign_starter_pokemon` first if available
		const { data: rpcData, error: rpcError } = await supabase.rpc("assign_starter_pokemon", {
			p_pokemon_id: targetPokemonId,
			p_nickname: params.nickname ?? null,
			p_user_id: params.userId ?? null,
		});

		if (!rpcError && rpcData) {
			return { data: rpcData as UserPokemonRecord, error: null };
		}

		// 2. Fallback to direct table operations if RPC does not exist
		if (params.isActive) {
			const { data: existingRows } = await supabase
				.from("user_pokemon")
				.select("id, user_id, pokemon_id, nickname, level, xp, is_active, current_hp")
				.eq("user_id", params.userId)
				.limit(1);

			if (existingRows && existingRows.length > 0) {
				return { data: existingRows[0] as UserPokemonRecord, error: null };
			}
		}

		const level = params.level ?? 1;
		const xp = params.xp ?? 0;
		const isActive = params.isActive ?? true;

		const { data: basePokemon } = await supabase
			.from("pokemon")
			.select("hp")
			.eq("id", targetPokemonId)
			.maybeSingle();

		const initialHp = basePokemon?.hp ?? 100;

		const { data: userPokemon, error: insertError } = await supabase
			.from("user_pokemon")
			.insert({
				user_id: params.userId,
				pokemon_id: targetPokemonId,
				nickname: params.nickname ?? null,
				level,
				xp,
				is_active: isActive,
				current_hp: initialHp,
			})
			.select()
			.maybeSingle();

		if (insertError) {
			return {
				data: null,
				error: new Error(insertError.message),
			};
		}

		const createdPokemon = userPokemon || {
			id: "up-" + Date.now(),
			user_id: params.userId,
			pokemon_id: String(targetPokemonId),
			nickname: params.nickname ?? null,
			level,
			xp,
			is_active: isActive,
			current_hp: initialHp,
		};

		let assignedMoves: UserPokemonMove[] = [];

		const { data: initialAttacks } = await supabase
			.from("pokemon_attacks")
			.select(
				`
        attack_id,
        unlock_level,
        attacks:attacks!pokemon_attacks_attack_id_fkey (
          id,
          name,
          damage,
          accuracy,
          pp,
          category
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
					user_pokemon_id: createdPokemon.id,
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
				...createdPokemon,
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

/**
 * Fetches user's active team (up to 3 active Pokémon for the platforms & arena).
 */
export async function getUserTeam(
	supabase: SupabaseClient,
	userId: string,
): Promise<UserPokemonRecord[]> {
	const { data: rows, error } = await supabase
		.from("user_pokemon")
		.select(
			`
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
      acquired_at,
      pokemon:pokemon (
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        type1_id,
        type2_id,
        sprite_url
      )
    `,
		)
		.eq("user_id", userId)
		.eq("is_active", true)
		.order("acquired_at", { ascending: true })
		.limit(10);

	if (error) {
		console.error("[getUserTeam Error]:", error);
		return [];
	}

	if (!rows || rows.length === 0) {
		return [];
	}

	// Fetch types map
	const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
	const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

	// Fetch moves for these user_pokemon
	const upIds = rows.map((r: any) => r.id);
	let movesData: any[] | null = null;
	const { data: pMoves, error: pErr } = await supabase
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
				priority
			)
		`)
		.in("user_pokemon_id", upIds)
		.order("slot", { ascending: true });

	if (!pErr && pMoves) {
		movesData = pMoves;
	} else {
		// Safe fallback if priority column is not yet added in Supabase
		const { data: fallbackMoves } = await supabase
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
					type_id
				)
			`)
			.in("user_pokemon_id", upIds)
			.order("slot", { ascending: true });
		movesData = fallbackMoves;
	}

	const movesByUpId: Record<string, any[]> = {};
	for (const m of movesData || []) {
		if (!movesByUpId[m.user_pokemon_id]) movesByUpId[m.user_pokemon_id] = [];
		movesByUpId[m.user_pokemon_id].push(m);
	}

	// Deduplicate by pokemon_id to prevent duplicate Pokémon display
	const seenSpecies = new Set<string>();
	const uniqueRows: any[] = [];
	for (const row of rows) {
		const key = String(row.pokemon_id);
		if (!seenSpecies.has(key)) {
			seenSpecies.add(key);
			uniqueRows.push(row);
			if (uniqueRows.length >= 3) break;
		}
	}

	return uniqueRows.map((row) => {
		const poke = row.pokemon;
		const userMoves = movesByUpId[row.id] || [];
		const formattedMoves: UserPokemonMove[] = userMoves.map((m: any) => {
			const maxPp = Number(m.attacks?.pp ?? m.pp ?? 30);
			const currentPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
			return {
				attack_id: m.attack_id,
				slot: m.slot,
				pp: maxPp,
				current_pp: currentPp,
				name: m.attacks?.name ?? "Tackle",
				damage: m.attacks?.damage ?? 40,
				accuracy: m.attacks?.accuracy ?? 100,
				category: m.attacks?.category ?? "physical",
				type: m.attacks?.type_id ? typeMap.get(Number(m.attacks.type_id)) || "normal" : "normal",
				priority: Number(m.attacks?.priority ?? 0),
			};
		});

		return {
			id: row.id,
			user_id: row.user_id,
			pokemon_id: row.pokemon_id,
			nickname: row.nickname,
			level: row.level ?? 1,
			xp: row.xp ?? 0,
			is_active: Boolean(row.is_active),
			current_hp: row.current_hp ?? poke?.hp ?? 100,
			acquired_at: row.acquired_at,
			pokemon: poke
				? {
						id: poke.id,
						name: poke.name,
						hp: poke.hp,
						attack: (poke.attack ?? 50) + (row.bonus_attack ?? 0),
						defense: (poke.defense ?? 50) + (row.bonus_defense ?? 0),
						special_attack: poke.special_attack,
						special_defense: poke.special_defense,
						speed: (poke.speed ?? 50) + (row.bonus_speed ?? 0),
						sprite_url: poke.sprite_url,
						type1: poke.type1_id ? typeMap.get(Number(poke.type1_id)) || null : null,
						type2: poke.type2_id ? typeMap.get(Number(poke.type2_id)) || null : null,
				  }
				: undefined,
			moves: formattedMoves,
		};
	});
}

/**
 * Fetches all Pokémon in the player's collection (up to 6 deck slots).
 */
export async function getUserDeck(
	supabase: SupabaseClient,
	userId: string,
): Promise<UserPokemonRecord[]> {
	const { data: rows, error } = await supabase
		.from("user_pokemon")
		.select(
			`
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
      acquired_at,
      pokemon:pokemon (
        id,
        name,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        type1_id,
        type2_id,
        sprite_url
      )
    `,
		)
		.eq("user_id", userId)
		.order("acquired_at", { ascending: true })
		.limit(12);

	if (error) {
		console.error("[getUserDeck Error]:", error);
		return [];
	}

	if (!rows || rows.length === 0) {
		return [];
	}

	// Fetch types map
	const { data: typesData } = await supabase.from("pokemon_types").select("id, name");
	const typeMap = new Map<number, string>((typesData || []).map((t: any) => [Number(t.id), t.name]));

	// Fetch moves for these user_pokemon
	const upIds = rows.map((r: any) => r.id);
	let movesData: any[] | null = null;
	const { data: pMoves, error: pErr } = await supabase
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
				priority
			)
		`)
		.in("user_pokemon_id", upIds)
		.order("slot", { ascending: true });

	if (!pErr && pMoves) {
		movesData = pMoves;
	} else {
		// Fallback without priority column if user hasn't added it yet
		const { data: fallbackMoves } = await supabase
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
					type_id
				)
			`)
			.in("user_pokemon_id", upIds)
			.order("slot", { ascending: true });
		movesData = fallbackMoves;
	}

	const movesByUpId: Record<string, any[]> = {};
	for (const m of movesData || []) {
		if (!movesByUpId[m.user_pokemon_id]) movesByUpId[m.user_pokemon_id] = [];
		movesByUpId[m.user_pokemon_id].push(m);
	}

	// Deduplicate by pokemon_id so player never sees multiple copies of the same Pokémon
	const seenSpecies = new Set<string>();
	const uniqueRows: any[] = [];
	for (const row of rows) {
		const key = String(row.pokemon_id);
		if (!seenSpecies.has(key)) {
			seenSpecies.add(key);
			uniqueRows.push(row);
			if (uniqueRows.length >= 6) break;
		}
	}

	return uniqueRows.map((row) => {
		const poke = row.pokemon;
		const userMoves = movesByUpId[row.id] || [];
		const formattedMoves: UserPokemonMove[] = userMoves.map((m: any) => {
			const maxPp = Number(m.attacks?.pp ?? m.pp ?? 30);
			const currentPp = m.current_pp != null ? Number(m.current_pp) : maxPp;
			return {
				attack_id: m.attack_id,
				slot: m.slot,
				pp: maxPp,
				current_pp: currentPp,
				name: m.attacks?.name ?? "Tackle",
				damage: m.attacks?.damage ?? 40,
				accuracy: m.attacks?.accuracy ?? 100,
				category: m.attacks?.category ?? "physical",
				type: m.attacks?.type_id ? typeMap.get(Number(m.attacks.type_id)) || "normal" : "normal",
				priority: Number(m.attacks?.priority ?? 0),
			};
		});

		return {
			id: row.id,
			user_id: row.user_id,
			pokemon_id: row.pokemon_id,
			nickname: row.nickname,
			level: row.level ?? 1,
			xp: row.xp ?? 0,
			is_active: Boolean(row.is_active),
			current_hp: row.current_hp ?? poke?.hp ?? 100,
			acquired_at: row.acquired_at,
			pokemon: poke
				? {
						id: poke.id,
						name: poke.name,
						hp: poke.hp,
						attack: (poke.attack ?? 50) + (row.bonus_attack ?? 0),
						defense: (poke.defense ?? 50) + (row.bonus_defense ?? 0),
						special_attack: poke.special_attack,
						special_defense: poke.special_defense,
						speed: (poke.speed ?? 50) + (row.bonus_speed ?? 0),
						sprite_url: poke.sprite_url,
						type1: poke.type1_id ? typeMap.get(Number(poke.type1_id)) || null : null,
						type2: poke.type2_id ? typeMap.get(Number(poke.type2_id)) || null : null,
				  }
				: undefined,
			moves: formattedMoves,
		};
	});
}

/**
 * Updates the user's active battle deck. Exactly 3 Pokémon must be set as active.
 */
export async function updateActiveDeck(
	supabase: SupabaseClient,
	userId: string,
	activePokemonIds: string[],
): Promise<{ success: boolean; error?: string }> {
	if (!Array.isArray(activePokemonIds) || activePokemonIds.length !== 3) {
		return { success: false, error: "You must choose exactly 3 active Pokémon for your battle deck." };
	}

	// 1. Try secure atomic SECURITY DEFINER RPC first if user session client is available
	try {
		const { data: rpcData, error: rpcError } = await supabase.rpc(
			"update_battle_deck",
			{ p_active_ids: activePokemonIds }
		);

		if (!rpcError && rpcData?.success) {
			return { success: true };
		}
	} catch {
		// Fall through to direct database update
	}

	// 2. Reset all Pokémon for this user to is_active = false
	const { error: resetError } = await supabase
		.from("user_pokemon")
		.update({ is_active: false })
		.eq("user_id", userId);

	if (resetError) {
		return { success: false, error: resetError.message };
	}

	// 3. Set the 3 selected Pokémon to is_active = true
	const { error: setActiveError } = await supabase
		.from("user_pokemon")
		.update({ is_active: true })
		.eq("user_id", userId)
		.in("id", activePokemonIds);

	if (setActiveError) {
		return { success: false, error: setActiveError.message };
	}

	return { success: true };
}

/**
 * Releases/retires a Pokémon from the user's deck to free up space (must retain at least 3 Pokémon).
 */
export async function releasePokemonFromDeck(
	supabase: SupabaseClient,
	userId: string,
	userPokemonId: string,
): Promise<{ success: boolean; error?: string; remainingCount?: number }> {
	// 1. Try secure atomic SECURITY DEFINER RPC first if possible
	try {
		const { data: rpcData, error: rpcError } = await supabase.rpc(
			"release_deck_pokemon",
			{ p_user_pokemon_id: userPokemonId }
		);

		if (!rpcError && rpcData?.success) {
			return {
				success: true,
				remainingCount: rpcData.remaining_deck_count,
			};
		}
	} catch {
		// Fall through to direct database update
	}

	const { data: deck, error: deckError } = await supabase
		.from("user_pokemon")
		.select("id, is_active")
		.eq("user_id", userId);

	if (deckError || !deck) {
		return { success: false, error: "Failed to load Pokémon deck." };
	}

	if (deck.length <= 3) {
		return {
			success: false,
			error: "You cannot release this Pokémon! You must always keep at least 3 Pokémon to fight in battles.",
		};
	}

	const target = deck.find((p) => p.id === userPokemonId);
	if (!target) {
		return { success: false, error: "Pokémon not found in your deck." };
	}

	// Delete moves
	await supabase
		.from("user_pokemon_moves")
		.delete()
		.eq("user_pokemon_id", userPokemonId);

	// Delete user_pokemon
	const { error: deleteError } = await supabase
		.from("user_pokemon")
		.delete()
		.eq("id", userPokemonId)
		.eq("user_id", userId);

	if (deleteError) {
		return { success: false, error: deleteError.message };
	}

	// If released Pokemon was active, auto-activate another one
	if (target.is_active) {
		const remainingInactive = deck.find(
			(p) => p.id !== userPokemonId && !p.is_active,
		);
		if (remainingInactive) {
			await supabase
				.from("user_pokemon")
				.update({ is_active: true })
				.eq("id", remainingInactive.id);
		}
	}

	return { success: true, remainingCount: deck.length - 1 };
}
