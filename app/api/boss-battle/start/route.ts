import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isBossBattleLocked } from "@/lib/pokemon/bossBattleAccess";
import {
  MEWTWO_IMAGE,
  MEWTWO_MAX_HP,
  getMovesForPokemon,
  type BossState,
  type BossTeamPokemon,
} from "@/lib/pokemon/bossBattle";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    // Enforce the Boss Battle setting on the server as well as the UI.
    if (await isBossBattleLocked(supabase)) {
      return NextResponse.json(
        { error: "Boss Battle is currently locked. Please try again later." },
        { status: 423 }
      );
    }

    const body = await request.json();
    const pokemonIds = body.pokemonIds;

    if (
      !Array.isArray(pokemonIds) ||
      pokemonIds.length !== 3 ||
      new Set(pokemonIds).size !== 3 ||
      pokemonIds.some((id: unknown) => typeof id !== "string")
    ) {
      return NextResponse.json(
        { error: "Select exactly 3 different Pokémon." },
        { status: 400 }
      );
    }

    const { data: trainer, error: trainerError } = await supabase
      .from("trainers")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (trainerError || !trainer) {
      return NextResponse.json(
        { error: "Trainer profile not found." },
        { status: 404 }
      );
    }

    const { data: owned, error: ownedError } = await supabase
      .from("trainer_pokemon")
      .select(
        "id, species_id, level, current_hp, max_hp, attack, defense, is_released, is_selected"
      )
      .eq("trainer_id", trainer.id)
      .in("id", pokemonIds);

    if (ownedError) {
      throw ownedError;
    }

    if (
      !owned ||
      owned.length !== 3 ||
      owned.some(
        (pokemon) =>
          pokemon.is_released ||
          !pokemon.is_selected ||
          pokemon.current_hp <= 0
      )
    ) {
      return NextResponse.json(
        {
          error:
            "All 3 Pokémon must belong to you, be active, unreleased, and have HP remaining.",
        },
        { status: 400 }
      );
    }

    const speciesIds = owned.map((pokemon) => pokemon.species_id);

    const { data: species, error: speciesError } = await supabase
      .from("pokemon_species")
      .select("id, name, type, image_url")
      .in("id", speciesIds);

    if (speciesError) {
      throw speciesError;
    }

    const speciesMap = new Map(
      (species || []).map((item) => [item.id, item])
    );

    const team: BossTeamPokemon[] = owned.map((pokemon) => {
      const details = speciesMap.get(pokemon.species_id);

      if (!details) {
        throw new Error("A Pokémon species record could not be found.");
      }

      return {
        id: pokemon.id,
        name: details.name,
        image_url: details.image_url,
        type: details.type,
        level: pokemon.level,
        current_hp: pokemon.current_hp,
        max_hp: pokemon.max_hp,
        attack: pokemon.attack,
        defense: pokemon.defense,
        moves: getMovesForPokemon(details.type),
      };
    });

    const state: BossState = {
      boss: {
        name: "Mewtwo",
        image_url: MEWTWO_IMAGE,
        current_hp: MEWTWO_MAX_HP,
        max_hp: MEWTWO_MAX_HP,
        attack: 165,
        defense: 145,
        phase: 1,
      },
      team,
      active_index: 0,
      turn: 0,
      log: ["Mewtwo appears! The Boss Battle has begun!"],
      status: "active",
    };

    const { data: battle, error: insertError } = await supabase
      .from("boss_battles")
      .insert({
        owner_id: user.id,
        trainer_id: trainer.id,
        status: "active",
        battle_state: state,
      })
      .select("id, battle_state")
      .single();

    if (insertError) {
      throw insertError;
    }

    return NextResponse.json({
      battleId: battle.id,
      state: battle.battle_state,
    });
  } catch (error) {
    console.error("Boss battle start error:", error);

    return NextResponse.json(
      { error: "Unable to start the Boss Battle." },
      { status: 500 }
    );
  }
}