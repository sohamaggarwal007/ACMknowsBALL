
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // Verify logged-in user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in to view the leaderboard." },
        { status: 401 }
      );
    }

    // Fetch all trainers and their statistics
    const { data: trainers, error: trainersError } = await supabase
      .from("trainers")
      .select(
        "id, user_id, trainer_name, points, wins, draws, losses"
      )
      .order("points", { ascending: false })
      .order("wins", { ascending: false })
      .order("draws", { ascending: false });

    if (trainersError) {
      console.error("Leaderboard fetch error:", trainersError);
      return NextResponse.json(
        { error: "Unable to fetch leaderboard." },
        { status: 500 }
      );
    }

    const leaderboard = (trainers || []).map((trainer, index) => ({
      id: trainer.id,
      trainer_name: trainer.trainer_name,
      points: trainer.points ?? 0,
      wins: trainer.wins ?? 0,
      draws: trainer.draws ?? 0,
      losses: trainer.losses ?? 0,
      rank: index + 1,
    }));

    // Identify the currently logged-in trainer
    const currentTrainer = (trainers || []).find(
      (trainer) => trainer.user_id === user.id
    );

    const currentRank = currentTrainer
      ? leaderboard.find(
          (trainer) => trainer.id === currentTrainer.id
        )?.rank ?? null
      : null;

    return NextResponse.json({
      leaderboard,
      currentTrainerId: currentTrainer?.id ?? null,
      currentRank,
    });
  } catch (error) {
    console.error("Leaderboard API error:", error);

    return NextResponse.json(
      { error: "Something went wrong while loading the leaderboard." },
      { status: 500 }
    );
  }
}
