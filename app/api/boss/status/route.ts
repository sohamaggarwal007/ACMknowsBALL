import { apiHandler } from "@/lib/api";
import { getTournamentWinner } from "@/lib/boss";

export const GET = apiHandler(async () => {
  const winner = await getTournamentWinner();
  return {
    isOver: Boolean(winner),
    winner,
  };
});
