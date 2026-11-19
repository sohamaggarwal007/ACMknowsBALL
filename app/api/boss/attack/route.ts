import { apiHandler, requireAuth, BadRequestError } from "@/lib/api";
import { processBossAttack } from "@/lib/boss";

export const POST = apiHandler(async (request: Request) => {
  const { user } = await requireAuth();
  const body = await request.json().catch(() => ({}));
  const { moveIndex } = body;

  if (moveIndex === undefined || moveIndex === null) {
    throw new BadRequestError("Missing required parameter: moveIndex.");
  }

  const result = await processBossAttack({
    userId: user.id,
    moveIndex: Number(moveIndex),
  });

  return result;
});
