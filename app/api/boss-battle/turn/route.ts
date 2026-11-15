import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isBossBattleLocked } from "@/lib/pokemon/bossBattleAccess";
import { getTypeEffectiveness } from "@/lib/pokemon/typeChart";
import {
  calculateBossDamage,
  getActiveTeamIndex,
  MEWTWO_MOVES,
  normalisePokemonType,
  type BossState,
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
    const { battleId, moveId } = body;

    if (
      typeof battleId !== "string" ||
      typeof moveId !== "string"
    ) {
      return NextResponse.json(
        { error: "Battle ID and move ID are required." },
        { status: 400 }
      );
    }

    const { data: battle, error: battleError } = await supabase
      .from("boss_battles")
      .select("id, trainer_id, battle_state, status")
      .eq("id", battleId)
      .eq("owner_id", user.id)
      .single();

    if (battleError || !battle) {
      return NextResponse.json(
        { error: "Boss Battle not found." },
        { status: 404 }
      );
    }

    if (battle.status !== "active") {
      return NextResponse.json(
        { error: "This Boss Battle has already ended." },
        { status: 400 }
      );
    }

    const state = battle.battle_state as BossState;

    if (state.status !== "active") {
      return NextResponse.json(
        { error: "This battle is no longer active." },
        { status: 400 }
      );
    }

    const currentPokemon = state.team[state.active_index];

    const activeIndex =
      currentPokemon && currentPokemon.current_hp > 0
        ? state.active_index
        : getActiveTeamIndex(state);

    if (activeIndex === -1) {
      state.status = "lost";
    } else {
      state.active_index = activeIndex;

      const player = state.team[activeIndex];

      const playerMove = player.moves.find(
        (move) => move.id === moveId
      );

      if (!playerMove) {
        return NextResponse.json(
          { error: "Invalid move for this Pokémon." },
          { status: 400 }
        );
      }

      const log: string[] = [];

      // Player's turn
      if (Math.random() * 100 <= playerMove.accuracy) {
        const effectiveness = getTypeEffectiveness(
          playerMove.type,
          ["psychic"]
        );

        const damage = calculateBossDamage(
          player.attack,
          state.boss.defense,
          playerMove.power,
          effectiveness,
          1
        );

        state.boss.current_hp = Math.max(
          0,
          state.boss.current_hp - damage
        );

        log.push(
          `${player.name} used ${playerMove.name}! It dealt ${damage} damage.`
        );

        if (effectiveness > 1) {
          log.push("It's super effective!");
        } else if (effectiveness < 1) {
          log.push("It's not very effective...");
        }
      } else {
        log.push(`${player.name}'s ${playerMove.name} missed!`);
      }

      // Check if Mewtwo has been defeated
      if (state.boss.current_hp <= 0) {
        state.status = "won";
        log.push(
          "Mewtwo has been defeated! You won the Boss Battle!"
        );
      } else {
        // Phase 2 starts below 40% HP
        if (
          state.boss.current_hp <= state.boss.max_hp * 0.4 &&
          state.boss.phase === 1
        ) {
          state.boss.phase = 2;
          log.push(
            "Mewtwo is enraged! Its attack power has increased!"
          );
        }

        // Mewtwo's turn
        const playerTypes = normalisePokemonType(player.type);

        const bossMove = [...MEWTWO_MOVES].sort((a, b) => {
          const effectA = getTypeEffectiveness(
            a.type,
            playerTypes
          );

          const effectB = getTypeEffectiveness(
            b.type,
            playerTypes
          );

          return (
            b.power * effectB * b.accuracy -
            a.power * effectA * a.accuracy
          );
        })[0];

        if (Math.random() * 100 <= bossMove.accuracy) {
          const effectiveness = getTypeEffectiveness(
            bossMove.type,
            playerTypes
          );

          const phaseMultiplier =
            state.boss.phase === 2 ? 1.35 : 1;

          const rawDamage = calculateBossDamage(
            state.boss.attack,
            player.defense,
            bossMove.power,
            effectiveness,
            phaseMultiplier
          );

          const damageCap = Math.ceil(
            player.max_hp *
              (state.boss.phase === 2 ? 0.23 : 0.18)
          );

          const damage = Math.min(rawDamage, damageCap);

          player.current_hp = Math.max(
            0,
            player.current_hp - damage
          );

          log.push(
            `Mewtwo used ${bossMove.name}! ${player.name} lost ${damage} HP.`
          );

          if (effectiveness > 1) {
            log.push("Mewtwo's attack was super effective!");
          } else if (effectiveness < 1) {
            log.push("Mewtwo's attack was not very effective.");
          }
        } else {
          log.push(`Mewtwo's ${bossMove.name} missed!`);
        }

        // Switch to the next healthy Pokémon if the active one faints
        if (player.current_hp <= 0) {
          log.push(`${player.name} fainted!`);

          let nextIndex = -1;

          for (
            let offset = 1;
            offset <= state.team.length;
            offset++
          ) {
            const candidate =
              (activeIndex + offset) % state.team.length;

            if (state.team[candidate].current_hp > 0) {
              nextIndex = candidate;
              break;
            }
          }

          if (nextIndex === -1) {
            state.status = "lost";
            log.push(
              "All your Pokémon have fainted. Mewtwo wins this battle."
            );
          } else {
            state.active_index = nextIndex;
            log.push(
              `${state.team[nextIndex].name} enters the battle!`
            );
          }
        }
      }

      state.turn += 1;
      state.log = [...state.log, ...log].slice(-30);
    }

    // Persist the HP of all three Pokémon
    for (const pokemon of state.team) {
      const { error: hpError } = await supabase
        .from("trainer_pokemon")
        .update({ current_hp: pokemon.current_hp })
        .eq("id", pokemon.id)
        .eq("trainer_id", battle.trainer_id);

      if (hpError) {
        throw hpError;
      }
    }

    // Save the updated battle state
    const { error: updateError } = await supabase
      .from("boss_battles")
      .update({
        battle_state: state,
        status: state.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", battleId)
      .eq("owner_id", user.id);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ state });
  } catch (error) {
    console.error("Boss battle turn error:", error);

    return NextResponse.json(
      { error: "Unable to process this battle turn." },
      { status: 500 }
    );
  }
}