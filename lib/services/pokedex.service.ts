import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { handlePostgresError } from "@/lib/api/errors";
import { createAdminClient } from "@/lib/supabase/admin";

export const POKEDEX_CACHE_TAG = "pokedex";

export interface PokedexAttack {
  id: string;
  name: string;
  damage: number | null;
  accuracy: number | null;
  pp: number;
  type: string;
  category: "physical" | "special" | "status" | string;
  effect: string | null;
  description: string | null;
  unlock_level: number;
  learn_method: "level_up" | string;
  priority?: number;
}

export interface PokedexEvolutionRequirement {
  condition_type: "level" | "item" | string;
  condition_value: string | null;
  required_item?: {
    id: string;
    name: string;
    category: string;
    sprite_url: string | null;
  } | null;
}

export interface PokedexEvolutionTreeNode {
  pokemon_id: string;
  name: string;
  pokedex_id: number;
  types: string[];
  requirement?: PokedexEvolutionRequirement | null;
  evolves_to: PokedexEvolutionTreeNode[];
}

export interface PokedexPokemon {
  id: string;
  pokedex_id: number;
  name: string;
  types: string[];
  type1: string;
  type2: string | null;
  hp: number;
  attack: number;
  defense: number;
  special_attack: number;
  special_defense: number;
  speed: number;
  total_stats: number;
  isstarter: boolean;
  sprite_url: number;

  // Attack lists
  initial_attacks: PokedexAttack[]; // unlock_level === 1 && learn_method === 'level_up'
  level_up_attacks: PokedexAttack[]; // unlock_level > 1 && learn_method === 'level_up'
  all_attacks: PokedexAttack[];

  // Evolution chain
  evolution_tree: PokedexEvolutionTreeNode | null;
  evolves_from?: {
    pokemon_id: string;
    name: string;
    pokedex_id: number;
    requirement: PokedexEvolutionRequirement;
  } | null;
  evolves_to: Array<{
    pokemon_id: string;
    name: string;
    pokedex_id: number;
    requirement: PokedexEvolutionRequirement;
  }>;
}

/**
 * Fetches all Pokemon data, attacks, and evolution conditions,
 * and assembles the comprehensive Pokedex catalog.
 */
export async function getPokedexCatalog(supabase: SupabaseClient): Promise<PokedexPokemon[]> {
  try {
    const [
      { data: rawPokemons, error: pokeErr },
      { data: rawTypes, error: typesErr },
      { data: rawAttacks, error: attacksErr },
      { data: rawPokemonAttacks, error: paErr },
      { data: rawEvolutions, error: evoErr },
      { data: rawConditions, error: condErr },
      { data: rawItems, error: itemsErr },
    ] = await Promise.all([
      supabase.from("pokemon").select("*").order("sprite_url", { ascending: true }),
      supabase.from("pokemon_types").select("*"),
      supabase.from("attacks").select("*"),
      supabase.from("pokemon_attacks").select("*").neq("learn_method", "tm"),
      supabase.from("pokemon_evolutions").select("*"),
      supabase.from("evolution_conditions").select("*"),
      supabase.from("items").select("*"),
    ]);

    if (pokeErr) throw handlePostgresError(pokeErr);
    if (typesErr) throw handlePostgresError(typesErr);
    if (attacksErr) throw handlePostgresError(attacksErr);
    if (paErr) throw handlePostgresError(paErr);
    if (evoErr) throw handlePostgresError(evoErr);
    if (condErr) throw handlePostgresError(condErr);
    if (itemsErr) throw handlePostgresError(itemsErr);

    const typeMap = new Map<number, string>(
      (rawTypes || []).map((t: any) => [Number(t.id), String(t.name)])
    );

    const attackMap = new Map<string, any>(
      (rawAttacks || []).map((a: any) => [String(a.id), a])
    );

    const itemMap = new Map<string, any>(
      (rawItems || []).map((i: any) => [String(i.id), i])
    );

    const pokemonMap = new Map<string, any>(
      (rawPokemons || []).map((p: any) => [String(p.id), p])
    );

    const condMap = new Map<string, any>(
      (rawConditions || []).map((c: any) => [String(c.evolution_id), c])
    );

    // Evolution Graph
    const parentMap = new Map<string, { from_id: string; req: PokedexEvolutionRequirement }>();
    const childrenMap = new Map<string, Array<{ to_id: string; req: PokedexEvolutionRequirement }>>();

    for (const evo of rawEvolutions || []) {
      const cond = condMap.get(String(evo.id));
      const reqItem = cond?.required_item_id ? itemMap.get(String(cond.required_item_id)) : null;

      const req: PokedexEvolutionRequirement = {
        condition_type: cond?.condition_type || "level",
        condition_value: cond?.condition_value ? String(cond.condition_value) : null,
        required_item: reqItem
          ? {
              id: String(reqItem.id),
              name: String(reqItem.name),
              category: String(reqItem.category || "evolution_stone"),
              sprite_url: reqItem.sprite_url ? String(reqItem.sprite_url) : null,
            }
          : null,
      };

      const fromId = String(evo.from_pokemon_id);
      const toId = String(evo.to_pokemon_id);

      if (!childrenMap.has(fromId)) {
        childrenMap.set(fromId, []);
      }
      childrenMap.get(fromId)!.push({ to_id: toId, req });
      parentMap.set(toId, { from_id: fromId, req });
    }

    // Helper: Find Root of lineage
    function getLineageRoot(pokeId: string): string {
      let current = pokeId;
      const visited = new Set<string>();
      while (parentMap.has(current) && !visited.has(current)) {
        visited.add(current);
        current = parentMap.get(current)!.from_id;
      }
      return current;
    }

    // Helper: Build Evolution Tree recursively
    function buildEvolutionTree(
      pokeId: string,
      requirement: PokedexEvolutionRequirement | null = null,
      visited: Set<string> = new Set()
    ): PokedexEvolutionTreeNode | null {
      if (visited.has(pokeId)) return null;
      visited.add(pokeId);

      const poke = pokemonMap.get(pokeId);
      if (!poke) return null;

      const types: string[] = [];
      if (poke.type1_id && typeMap.has(Number(poke.type1_id))) {
        types.push(typeMap.get(Number(poke.type1_id))!);
      }
      if (poke.type2_id && typeMap.has(Number(poke.type2_id))) {
        types.push(typeMap.get(Number(poke.type2_id))!);
      }

      const children = childrenMap.get(pokeId) || [];
      const evolves_to: PokedexEvolutionTreeNode[] = [];

      for (const child of children) {
        const subtree = buildEvolutionTree(child.to_id, child.req, new Set(visited));
        if (subtree) {
          evolves_to.push(subtree);
        }
      }

      return {
        pokemon_id: pokeId,
        name: poke.name,
        pokedex_id: Number(poke.sprite_url || 1),
        types,
        requirement,
        evolves_to,
      };
    }

    // Group attacks by Pokemon ID (excluding TM attacks)
    const pokemonAttacksMap = new Map<string, PokedexAttack[]>();
    for (const pa of rawPokemonAttacks || []) {
      if (pa.learn_method === "tm") continue;
      const pId = String(pa.pokemon_id);
      const rawAtk = attackMap.get(String(pa.attack_id));
      if (!rawAtk) continue;

      const atkType = rawAtk.type_id ? typeMap.get(Number(rawAtk.type_id)) || "Normal" : "Normal";

      const parsedAttack: PokedexAttack = {
        id: String(rawAtk.id),
        name: String(rawAtk.name),
        damage: rawAtk.damage !== null ? Number(rawAtk.damage) : null,
        accuracy: rawAtk.accuracy !== null ? Number(rawAtk.accuracy) : null,
        pp: Number(rawAtk.pp || 20),
        type: atkType,
        category: String(rawAtk.category || "physical").toLowerCase(),
        effect: rawAtk.effect ? String(rawAtk.effect) : null,
        description: rawAtk.description ? String(rawAtk.description) : null,
        unlock_level: Number(pa.unlock_level || 1),
        learn_method: String(pa.learn_method || "level_up"),
        priority: Number(rawAtk.priority || 0),
      };

      if (!pokemonAttacksMap.has(pId)) {
        pokemonAttacksMap.set(pId, []);
      }
      pokemonAttacksMap.get(pId)!.push(parsedAttack);
    }

    // Assemble complete PokedexPokemon objects
    const result: PokedexPokemon[] = (rawPokemons || []).map((poke: any) => {
      const pId = String(poke.id);
      const pokedexNum = Number(poke.sprite_url || 1);

      const type1 = poke.type1_id ? typeMap.get(Number(poke.type1_id)) || "Normal" : "Normal";
      const type2 = poke.type2_id ? typeMap.get(Number(poke.type2_id)) || null : null;
      const types = [type1];
      if (type2) types.push(type2);

      const hp = Number(poke.hp || 50);
      const attack = Number(poke.attack || 50);
      const defense = Number(poke.defense || 50);
      const special_attack = Number(poke.special_attack || 50);
      const special_defense = Number(poke.special_defense || 50);
      const speed = Number(poke.speed || 50);
      const total_stats = hp + attack + defense + special_attack + special_defense + speed;

      const allAttacks = (pokemonAttacksMap.get(pId) || []).sort(
        (a, b) => a.unlock_level - b.unlock_level
      );

      const initial_attacks = allAttacks.filter(
        (a) => a.unlock_level <= 1
      );
      const level_up_attacks = allAttacks.filter(
        (a) => a.unlock_level > 1
      );

      // Evolution tree for this lineage
      const rootId = getLineageRoot(pId);
      const evolution_tree = buildEvolutionTree(rootId);

      // Direct parent and children
      const parent = parentMap.get(pId);
      let evolves_from: PokedexPokemon["evolves_from"] = null;
      if (parent) {
        const pObj = pokemonMap.get(parent.from_id);
        if (pObj) {
          evolves_from = {
            pokemon_id: parent.from_id,
            name: pObj.name,
            pokedex_id: Number(pObj.sprite_url || 1),
            requirement: parent.req,
          };
        }
      }

      const children = childrenMap.get(pId) || [];
      const evolves_to = children.map((c) => {
        const childObj = pokemonMap.get(c.to_id);
        return {
          pokemon_id: c.to_id,
          name: childObj?.name || "Unknown",
          pokedex_id: Number(childObj?.sprite_url || 1),
          requirement: c.req,
        };
      });

      return {
        id: pId,
        pokedex_id: pokedexNum,
        name: poke.name,
        types,
        type1,
        type2,
        hp,
        attack,
        defense,
        special_attack,
        special_defense,
        speed,
        total_stats,
        isstarter: Boolean(poke.isstarter),
        sprite_url: pokedexNum,
        initial_attacks,
        level_up_attacks,
        all_attacks: allAttacks,
        evolution_tree,
        evolves_from,
        evolves_to,
      };
    });

    return result;
  } catch (err: any) {
    console.error("Failed to fetch Pokedex catalog:", err);
    throw err;
  }
}


/**
 * Cached Pokedex catalog. Built once with the admin client and reused across
 * requests. Invalidate on demand with revalidateTag(POKEDEX_CACHE_TAG).
 * Returns null when no service-role key is configured so the caller can fall
 * back to an uncached, cookie-scoped client.
 */
export async function getCachedPokedexCatalog(): Promise<PokedexPokemon[] | null> {
  "use cache";
  cacheLife("days");
  cacheTag(POKEDEX_CACHE_TAG);

  const admin = createAdminClient();
  if (!admin) return null;
  return getPokedexCatalog(admin);
}
