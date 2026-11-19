import { apiHandler, requireAuth, BadRequestError, NotFoundError } from "@/lib/api";
import { getBattleState } from "@/lib/redis";

export const GET = apiHandler(async (request: Request) => {
  await requireAuth();

  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId");

  if (!roomId) {
    throw new BadRequestError("Missing roomId query parameter");
  }

  const battleState = await getBattleState(roomId);
  if (!battleState) {
    throw new NotFoundError("Match not found or expired");
  }

  return battleState;
});
