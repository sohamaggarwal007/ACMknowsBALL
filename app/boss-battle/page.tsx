"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import TeamSelection, {
  type BattlePokemon,
} from "@/app/components/pokemon/TeamSelection";
import {
  MEWTWO_IMAGE,
  type BossState,
} from "@/lib/pokemon/bossBattle";

interface OwnedPokemon extends BattlePokemon {
  attack: number;
  defense: number;
}

interface BossBattleResponse {
  battleId: string;
  state: BossState;
}

export default function BossBattlePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [pokemon, setPokemon] = useState<OwnedPokemon[]>([]);
  const [battleId, setBattleId] = useState<string | null>(null);
  const [battle, setBattle] = useState<BossState | null>(null);

  const [loading, setLoading] = useState(true);
  const [bossBattleLocked, setBossBattleLocked] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [starting, setStarting] = useState(false);
  const [attacking, setAttacking] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load the trainer's selected Pokémon
  const loadPokemon = useCallback(async () => {
    if (bossBattleLocked) return;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      setError("");

      if (authError || !user) {
        router.replace("/");
        return;
      }

      const { data: trainer, error: trainerError } = await supabase
        .from("trainers")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (trainerError || !trainer) {
        throw new Error("Trainer profile not found.");
      }

      const { data: owned, error: ownedError } = await supabase
        .from("trainer_pokemon")
        .select(
          "id, species_id, level, current_hp, max_hp, attack, defense, is_released, is_selected"
        )
        .eq("trainer_id", trainer.id)
        .eq("is_selected", true)
        .eq("is_released", false)
        .order("created_at", { ascending: true });

      if (ownedError) {
        throw ownedError;
      }

      const speciesIds = (owned ?? []).map(
        (item) => item.species_id
      );

      if (speciesIds.length === 0) {
        setPokemon([]);
        return;
      }

      const { data: species, error: speciesError } = await supabase
        .from("pokemon_species")
        .select("id, name, type, image_url")
        .in("id", speciesIds);

      if (speciesError) {
        throw speciesError;
      }

      const speciesMap = new Map(
        (species ?? []).map((item) => [item.id, item])
      );

      const formatted = (owned ?? []).reduce<OwnedPokemon[]>(
        (result, item) => {
          const details = speciesMap.get(item.species_id);

          if (!details) return result;

          result.push({
            id: item.id,
            species_id: item.species_id,
            level: item.level,
            current_hp: item.current_hp,
            max_hp: item.max_hp,
            attack: item.attack,
            defense: item.defense,

            // TeamSelection requires this property.
            // Your database does not need an is_starter column.
            is_starter: false,

            is_released: item.is_released ?? false,
            is_selected: item.is_selected ?? false,

            species: {
              id: details.id,
              name: details.name,
              type: details.type,
              image_url: details.image_url,
            },
          });

          return result;
        },
        []
      );

      setPokemon(formatted);
    } catch (err) {
      console.error("Boss Battle loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your Pokémon."
      );
    } finally {
      setLoading(false);
    }
  }, [router, supabase, bossBattleLocked]);

  // Read the Boss Battle setting and listen for changes from Supabase.
  useEffect(() => {
    let isMounted = true;

    const loadBossBattleSetting = async () => {
      const { data, error: settingsError } = await supabase
        .from("game_settings")
        .select("boss_battle_enabled")
        .eq("id", "global")
        .maybeSingle();

      if (!isMounted) return;

      if (settingsError || !data) {
        console.error(
          "Could not load Boss Battle settings:",
          settingsError
        );
        setBossBattleLocked(true);
      } else {
        setBossBattleLocked(data.boss_battle_enabled !== true);
      }

      setSettingsLoaded(true);
    };

    void loadBossBattleSetting();

    const channel = supabase
      .channel("boss-battle-game-settings")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_settings",
          filter: "id=eq.global",
        },
        (payload) => {
          const updatedSetting = payload.new as {
            boss_battle_enabled?: boolean;
          };

          if (typeof updatedSetting.boss_battle_enabled === "boolean") {
            setBossBattleLocked(
              updatedSetting.boss_battle_enabled !== true
            );
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(
            "Boss Battle settings Realtime subscription:",
            status
          );
        }
      });

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    if (!settingsLoaded || bossBattleLocked) return;
    void Promise.resolve().then(() => loadPokemon());
  }, [settingsLoaded, bossBattleLocked, loadPokemon]);

  // Start Boss Battle with the three selected Pokémon
  const startBattle = async (pokemonIds: string[]) => {
    if (bossBattleLocked || starting) return;

    if (pokemonIds.length !== 3) {
      setError("Please select exactly 3 Pokémon.");
      return;
    }

    setStarting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/boss-battle/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pokemonIds }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Could not start Boss Battle."
        );
      }

      const data = result as BossBattleResponse;

      setBattleId(data.battleId);
      setBattle(data.state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start Boss Battle."
      );
    } finally {
      setStarting(false);
    }
  };

  // Send an attack to Mewtwo
  const attackMewtwo = async (moveId: string) => {
    if (
      bossBattleLocked ||
      !battleId ||
      !battle ||
      attacking
    ) {
      return;
    }

    setAttacking(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/boss-battle/turn", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ battleId, moveId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Attack failed.");
      }

      const latestState = result.state as BossState;

      setBattle(latestState);

      await loadPokemon();

      if (latestState.status === "won") {
        setMessage(
          "🏆 You defeated Mewtwo! Incredible victory!"
        );
      } else if (latestState.status === "lost") {
        setMessage(
          "Mewtwo defeated your team. Train and try again!"
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Attack failed."
      );
    } finally {
      setAttacking(false);
    }
  };

  // Return to the team selection screen
  const resetBattle = () => {
    setBattle(null);
    setBattleId(null);
    setMessage("");
    setError("");

    void loadPokemon();
  };

  // LOCK SCREEN
  // Keep this after all hooks so React hook order stays consistent.
  if (settingsLoaded && bossBattleLocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d16] px-4">
        <div className="w-full max-w-lg rounded-3xl border border-yellow-400/20 bg-[#182638] p-10 text-center shadow-2xl">
          <div className="mb-6 text-7xl">🔒</div>

          <h1 className="text-3xl font-extrabold text-yellow-400">
            Boss Battle Locked
          </h1>

          <p className="mt-4 text-gray-300">
            The challenge against Mewtwo is currently unavailable.
            The Boss Battle will be back soon!
          </p>

          <p className="mt-6 text-sm text-gray-500">
            Only the strongest trainers will face Mewtwo.
          </p>

          <button
            onClick={() => router.push("/dashboard")}
            className="mt-8 rounded-xl bg-yellow-400 px-6 py-3 font-bold text-[#17202e] transition hover:bg-yellow-300"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  if (!settingsLoaded || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b1422] text-white">
        Loading Boss Battle...
      </main>
    );
  }

  const activePokemon = battle?.team[battle.active_index];

  const bossPercentage = battle
    ? Math.max(
        0,
        Math.min(
          100,
          (battle.boss.current_hp / battle.boss.max_hp) * 100
        )
      )
    : 100;

  return (
    <main className="min-h-screen bg-[#0b1422] px-4 py-8 text-white md:px-10">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 rounded-lg border border-[#33445c] px-5 py-2 text-sm text-gray-300 transition hover:bg-[#182638]"
        >
          ← Back to Dashboard
        </button>

        <section className="mb-8 rounded-2xl border border-red-500/30 bg-gradient-to-r from-[#24172b] to-[#142338] p-6 md:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-400">
            Legendary Challenge
          </p>

          <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">
            Boss Battle
          </h1>

          <p className="mt-3 max-w-2xl text-gray-300">
            Face the legendary Mewtwo. Choose your strongest
            three Pokémon and prepare for a difficult battle.
          </p>
        </section>

        {error && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-4 text-yellow-200">
            {message}
          </div>
        )}

        {!battle && (
          <>
            <section className="mb-8 flex flex-col items-center gap-5 rounded-2xl border border-red-500/30 bg-[#182638] p-8 text-center md:flex-row md:text-left">
              <Image
                src={MEWTWO_IMAGE}
                alt="Mewtwo"
                width={190}
                height={190}
                unoptimized
                className="h-40 w-40 object-contain"
              />

              <div>
                <h2 className="text-3xl font-extrabold text-red-300">
                  MEWTWO
                </h2>

                <p className="mt-2 text-gray-300">
                  Psychic Type · Computer Boss
                </p>

                <p className="mt-3 text-sm text-gray-400">
                  Mewtwo has enormous HP, high attack and
                  defence, and becomes more dangerous when
                  its HP falls below 40%.
                </p>

                <p className="mt-3 font-bold text-yellow-400">
                  Your task: defeat Mewtwo with 3 Pokémon.
                </p>
              </div>
            </section>

            <TeamSelection
              pokemon={pokemon}
              submitting={starting}
              onConfirm={startBattle}
            />

            {pokemon.filter(
              (item) => item.current_hp > 0
            ).length < 3 && (
              <p className="mt-4 text-center text-red-300">
                You need 3 healthy active Pokémon. Visit My Pokémon
                to select your team or heal your Pokémon.
              </p>
            )}
          </>
        )}

        {battle && (
          <>
            {/* Mewtwo status */}
            <section className="mb-6 rounded-2xl border border-red-500/40 bg-[#24172b] p-6">
              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <Image
                  src={battle.boss.image_url}
                  alt="Mewtwo"
                  width={170}
                  height={170}
                  unoptimized
                  className="h-36 w-36 object-contain"
                />

                <div className="w-full flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-3xl font-extrabold">
                        MEWTWO
                      </h2>

                      <p className="text-sm text-purple-300">
                        Psychic Type · Boss
                      </p>
                    </div>

                    <span className="rounded-full bg-red-500/20 px-4 py-2 text-sm font-bold text-red-300">
                      Phase {battle.boss.phase}
                    </span>
                  </div>

                  <div className="mt-5 flex justify-between text-sm">
                    <span className="text-gray-300">Boss HP</span>

                    <span className="font-bold">
                      {battle.boss.current_hp.toLocaleString()} /{" "}
                      {battle.boss.max_hp.toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-2 h-4 overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all duration-500"
                      style={{ width: `${bossPercentage}%` }}
                    />
                  </div>

                  {battle.boss.phase === 2 && (
                    <p className="mt-3 font-bold text-red-300">
                      Mewtwo is enraged! Its attacks are stronger!
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Your three Pokémon */}
            <section className="mb-6 rounded-2xl border border-[#31445c] bg-[#142338] p-6">
              <h2 className="mb-5 text-xl font-bold text-yellow-400">
                Your Battle Team
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {battle.team.map((item, index) => {
                  const percentage =
                    item.max_hp > 0
                      ? Math.max(
                          0,
                          Math.min(
                            100,
                            (item.current_hp / item.max_hp) * 100
                          )
                        )
                      : 0;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 ${
                        index === battle.active_index &&
                        item.current_hp > 0
                          ? "border-yellow-400 bg-yellow-400/10"
                          : "border-white/10 bg-[#101c2c]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          width={70}
                          height={70}
                          unoptimized
                          className="h-16 w-16 object-contain"
                        />

                        <div>
                          <h3 className="font-bold">{item.name}</h3>

                          <p className="text-xs text-gray-400">
                            Level {item.level}
                          </p>

                          {item.current_hp <= 0 && (
                            <p className="text-xs font-bold text-red-400">
                              FAINTED
                            </p>
                          )}

                          {index === battle.active_index &&
                            item.current_hp > 0 && (
                              <p className="text-xs font-bold text-yellow-400">
                                ACTIVE
                              </p>
                            )}
                        </div>
                      </div>

                      <div className="mt-4 flex justify-between text-xs text-gray-400">
                        <span>HP</span>
                        <span>
                          {item.current_hp}/{item.max_hp}
                        </span>
                      </div>

                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-700">
                        <div
                          className={`h-full rounded-full ${
                            percentage > 50
                              ? "bg-green-400"
                              : percentage > 25
                              ? "bg-yellow-400"
                              : "bg-red-500"
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Attack controls */}
            {battle.status === "active" &&
              activePokemon &&
              activePokemon.current_hp > 0 && (
                <section className="mb-6 rounded-2xl border border-[#31445c] bg-[#182638] p-6">
                  <h2 className="text-2xl font-bold text-yellow-400">
                    {activePokemon.name}&apos;s Turn
                  </h2>

                  <p className="mt-2 text-sm text-gray-400">
                    Choose your attack. Mewtwo will counterattack
                    after your move.
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {activePokemon.moves.map((move) => (
                      <button
                        key={move.id}
                        type="button"
                        disabled={attacking}
                        onClick={() => attackMewtwo(move.id)}
                        className="rounded-xl border border-yellow-400/30 bg-[#101c2c] p-5 text-left transition hover:border-yellow-400 hover:bg-yellow-400/10 disabled:opacity-50"
                      >
                        <p className="text-lg font-bold text-white">
                          {move.name}
                        </p>

                        <p className="mt-1 text-sm capitalize text-gray-400">
                          {move.type} Type
                        </p>

                        <div className="mt-3 flex justify-between text-sm">
                          <span className="text-gray-400">
                            Power: {move.power}
                          </span>

                          <span className="text-gray-400">
                            Accuracy: {move.accuracy}%
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {attacking && (
                    <p className="mt-5 text-center text-yellow-400">
                      Battle turn in progress...
                    </p>
                  )}
                </section>
              )}

            {/* Battle log */}
            <section className="rounded-2xl border border-[#31445c] bg-[#101c2c] p-6">
              <h2 className="mb-4 text-xl font-bold">Battle Log</h2>

              <div className="max-h-64 space-y-2 overflow-y-auto">
                {battle.log
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <p
                      key={`${battle.turn}-${index}`}
                      className="rounded-lg bg-[#182638] p-3 text-sm text-gray-300"
                    >
                      {entry}
                    </p>
                  ))}
              </div>
            </section>

            {/* End of battle */}
            {battle.status !== "active" && (
              <section className="mt-6 rounded-2xl border border-yellow-400/30 bg-[#182638] p-8 text-center">
                <h2 className="text-3xl font-extrabold text-yellow-400">
                  {battle.status === "won"
                    ? "VICTORY!"
                    : "BATTLE OVER"}
                </h2>

                <p className="mt-3 text-gray-300">
                  {battle.status === "won"
                    ? "You have defeated the legendary Mewtwo!"
                    : "Your team could not defeat Mewtwo this time."}
                </p>

                <button
                  onClick={resetBattle}
                  className="mt-6 rounded-xl bg-yellow-400 px-8 py-3 font-bold text-[#101b2b] transition hover:bg-yellow-300"
                >
                  {battle.status === "won"
                    ? "Return to Boss Battle"
                    : "Try Again"}
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}